# Part B — Stage B2 — Prompt Size Audit

Measured directly from a real captured draft-generation call (the positive-control brief from Part A — same session, same model, same code path; `system_prompt` = `prompts.COPILOT_DRAFT` unmodified, `user_message` built by the same logic as `routes.py`'s `copilot_draft()`).

## Composition breakdown

| Component | Chars | % of total |
|---|---:|---:|
| Fixed `COPILOT_DRAFT` instruction text (format template, style rules, hallucination policy, etc.) | 7,267 | 69.3% |
| Retrieved context (3 example GR excerpts) | 2,082 | 19.9% |
| Scaffolding labels (department/language/date/officer name+designation/standard phrases) | 616 | 5.9% |
| The brief itself (`User Prompt`) | 521 | 5.0% |
| **Total sent to the model (system + user)** | **10,486** | **100%** |
| Rough token estimate (mixed Devanagari/Latin, ~2.5 chars/token) | ~4,194 tokens | |

**The fixed instruction text dominates the prompt — nearly 70% of everything sent to the model on every single draft-generation call, regardless of brief length.** The brief itself (the one part that varies meaningfully by officer input) is only ~5%.

## Is retrieved chunk text truncated before injection, or inserted at full length?

**Truncated, twice, at two different layers:**

1. `backend/retrieval.py` truncates every chunk's `snippet` field to **800 characters** at the point of retrieval (`snippet=chunk.get("text", "")[:800]`, three call sites — lines 172, 238, 268).
2. `routes.py`'s `copilot_draft()` (and this investigation's `build_draft()`, which reproduces it exactly) truncates **again** to **400 characters** per example when building the prompt: `f"Excerpt: {hit.snippet[:400]}\n\n"`.

So each of the 3 retrieved examples contributes at most ~400 chars of excerpt plus ~150 chars of title/department/GR-number/date labeling — confirmed above at 2,082 chars total for all 3 examples combined, well within that bound. **Retrieved content is not the prompt-size problem; it's already fairly aggressively truncated.**

## Implication for Stage B3

Because the fixed instruction block (7,267 chars, ~5,800 tokens by itself) is more than 3x the size of everything else in the prompt combined, **the only large lever available from prompt-size reduction is trimming `COPILOT_DRAFT` itself** — not the retrieved context (already small) and not the brief (inherently short and not the app's to shrink). See `summary.md` for how much latency this could plausibly buy, weighed against network/connection-reuse and structural (parallelization) levers.
