# Part B — Stage B1 — Isolating the Variance (Healthcare Infrastructure, 5 runs)

## Methodology note — a real finding in itself

The task brief asked for "draft generation 5 times on the SAME brief." The first attempt at this (raw, unmodified sequence) produced degenerate data: run 1 took 45.4s, and runs 2–5 all returned in **0.000s**. This is not a measurement bug — it's `backend/llm.py`'s own `_LRUCache`, keyed on SHA-256(provider, system_prompt, user_message). Since the brief, retrieval results, department, and generation date are all identical across repeated runs in the same process, runs 2–5 are guaranteed cache hits that never touch the network at all. **"5 identical repeated calls" as literally specified is not a valid way to sample Ollama's real latency on this codebase — after the first call, it isn't measuring Ollama anymore, it's measuring a dict lookup.**

To get 5 genuine independent network samples, `llm._cache._cache` (the in-memory cache dict) was cleared before each of the 5 runs, in the investigation script's own process. This is a runtime reset of the app's own already-existing cache object between test iterations, not an edit to any file — no code, prompt, or config was changed.

## Results

| Run | HTTP call to Ollama (isolated) | Pipeline overhead (retrieval etc.) | Prompt size (chars) | Output length (chars) | Throughput (chars/s) | Model resident in VRAM before call? |
|---|---:|---:|---:|---:|---:|---|
| 1 | 22.024s | ~0s | 10,698 | 1,524 | 69.2 | Yes (17.4GB, full VRAM) |
| 2 | 16.613s | ~0s | 10,698 | 1,641 | 98.8 | Yes |
| 3 | 35.592s | ~0s | 10,698 | 1,574 | 44.2 | Yes |
| 4 | 30.284s | ~0s | 10,698 | 2,082 | 68.7 | Yes |
| 5 | 23.689s | ~0s | 10,698 | 1,826 | 77.1 | Yes |
| **Mean** | **25.64s** | — | 10,698 (fixed) | 1,729 avg | 71.6 avg | — |

- **Spread: 16.6s–35.6s, a 2.14x ratio.** Standard deviation 6.6s (coefficient of variation 0.26).
- **Pipeline overhead (retrieval + knowledge-service work outside the actual Ollama call) is negligible — under 2ms every run.** All of `full_build_draft_s` is the isolated HTTP call; this stage is not where the time goes.
- **The model was continuously resident in GPU memory across all 5 runs** (`GET /api/ps` before/after every run shows `gemma4:26b` loaded, `size_vram` equal to the full model size, `expires_at` extending forward each call). **Cold-load is confirmed NOT the cause of the variance seen in this batch** — there was no cold start to observe here, the model was already warm from prior activity in this session before run 1 began.
- **Correlation between output length and elapsed time: 0.21 (weak).** Throughput (chars/sec actually generated) itself varies 44.2–98.8 chars/s across runs — more than 2x — which is not explained by "it just generated more text"; something about generation *speed itself* varied run to run.

## Answering B1/B3 Q1 directly

**The 5-run same-brief variance is moderate-large (2.14x, not the ~7x of the earlier 26.6s–188.1s cross-brief spread) — and it is not attributable to connection reuse (constant across all runs — see B0, a new connection is opened every time, so this is a fixed tax on every call, not a variable one) and not attributable to cold model load (ruled out directly — the model was warm throughout).**

That leaves **server-side load/queuing on the shared remote host** as the most consistent explanation available from the client side — weak correlation with output length, no cold-load signal, and a >2x swing in raw generation throughput are all consistent with variable contention on `ollama.manishsalavkar.me` (a personal/shared server, not a dedicated single-tenant instance). **This cannot be proven conclusively from this vantage point** — the client has no visibility into that host's actual queue depth or concurrent load (`/api/ps` shows what's loaded, not what's queued), and no server-side logs were available to this investigation. The honest answer is: **connection-reuse and cold-load are both ruled out with evidence; the remaining variance is consistent with, but not proven to be, server-side contention.**

The earlier, much larger 26.6s–188.1s (cross-brief) spread observed in the prior performance-metrics run is plausibly explained by a **first-call cold-load penalty** (a 17.4GB model loading from disk into VRAM is a very plausible one-time multi-minute cost) landing on whichever brief happened to run first or after an idle gap in that session — but this investigation did not have an opportunity to directly observe a genuine cold start (the model was already warm every time it was checked here), so this remains a plausible inference from the model's size and this run's evidence, not a directly confirmed measurement.
