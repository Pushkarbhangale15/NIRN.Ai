# Part B — Stage B0 — Grounding

Read-only. All three answers come directly from reading `backend/llm.py`, `backend/conflict_detection/__init__.py`, `backend/routes.py`, and probing the remote Ollama host's own API — no file was edited.

## 1. Is the httpx.Client persisted/reused, or is a new connection opened per request?

**A new connection is opened per request. There is no persistent client anywhere in this codebase.**

`grep -n "httpx.Client\|httpx.AsyncClient\|httpx.post\|httpx.get" backend/llm.py backend/routes.py backend/conflict_detection/*.py` turns up exactly two call sites, both in `backend/llm.py`:

```
llm.py:251:  response = httpx.post(url, json=payload, timeout=120.0)   # _call_ollama
llm.py:353:  response = httpx.post(url, headers=headers, json=payload, timeout=45.0)  # Gemini path
```

Both are the bare module-level `httpx.post(...)` convenience function, not a call on a stored `httpx.Client`/`httpx.AsyncClient` instance. Per `httpx`'s own documented behavior, the module-level `post()` function opens a new `Client` (and therefore a new TCP connection, and for HTTPS a new TLS handshake) internally for every single call and tears it down when the call returns — there is no connection pool carried between requests. Every LLM call in this codebase — draft generation, every conflict-verification call, terminology mapping — pays a fresh TCP+TLS handshake cost to the remote host, every time. Whatever "first optimization round" the task brief refers to (persistent-client reuse), **it is not present in this branch's `llm.py` today.**

## 2. Does any concurrent request pattern (`asyncio.gather`, etc.) exist in the draft-generation or conflict-detection path?

**No. Confirmed absent.** `grep -n "asyncio.gather\|asyncio.create_task" backend/*.py backend/conflict_detection/*.py` returns nothing. Reading `conflict_detection/__init__.py`'s `detect_cross_department_conflicts()` directly confirms why: candidates are verified in a plain sequential `for hit in candidates:` loop (line ~303), calling `verify_conflict_with_llm()` (itself a synchronous, blocking `httpx.post` call) one at a time. With up to `CANDIDATES_PER_CLAUSE` (3) LLM calls per clause and up to `MAX_CLAUSES_FOR_LLM` (12) clauses, a single draft's conflict detection can issue up to 36 sequential LLM calls, each paying its own connection-setup cost (see #1) and its own full generation latency, one after another. Nothing in this call path is `async def` awaited concurrently or gathered — it's a synchronous chain end to end.

## 3. Ollama server version and MTP (speculative decoding) status

- **Server version:** `0.32.5`, confirmed via `GET /api/version` on the active remote host (`https://ollama.manishsalavkar.me`).
- **MTP / speculative decoding: no evidence it is configured or available, based on what's visible without touching server config.**
  - `POST /api/show {"name":"gemma4:26b"}` returns the model's `Modelfile`, `parameters` (`temperature 1`, `top_k 64`, `top_p 0.95`), and `model_info`. Nothing in any of these fields references a draft/speculative model, MTP, or lookahead decoding.
  - The `Modelfile` shows a single `FROM` blob with no companion draft-model directive (Ollama's speculative-decoding support, where present, is wired via an explicit second smaller "draft model" reference — none exists here).
  - `GET /api/ps` (currently-loaded models) returned an **empty list** at the time this was checked, i.e. no model was resident in memory between requests — see B1 for why this matters directly to latency variance.
  - This cannot be fully ruled out at the inference-engine level without server-side log/config access this investigation doesn't have, but **nothing observable via the API indicates MTP is enabled.**

## Model identity note (relevant context, not strictly asked)

`gemma4:26b`'s `model_info` reports `gemma4.expert_count: 128`, `gemma4.expert_used_count: 8` — i.e. **this is a sparse Mixture-of-Experts model** (25.8B total parameters, 8 experts active per token), not a dense model. There is no publicly released Google "Gemma 4" as of this investigation's knowledge cutoff — the `family`/`architecture` tag `gemma4` and the MoE structure suggest this is a custom or community build using that name, not a standard dense Gemma checkpoint. This doesn't change any of the above findings, but it's relevant to interpreting B1/B3's latency numbers: MoE inference has different per-token cost characteristics (routing overhead, expert-load effects) than the dense Gemma3 4B this system was originally tuned against, so latency targets calibrated on Gemma3 4B may not transfer cleanly regardless of any network/prompt-size fixes.
