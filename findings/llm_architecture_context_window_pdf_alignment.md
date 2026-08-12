# LLM Call Architecture, Context Window, Preload Feasibility + PDF Subject-Box Fix

**Status: Parts A-C investigation complete (no code changed). Part D fix implemented and verified with production code.**

## Part A — How LLM calls are actually triggered

**Every call goes through `llm.py`'s `_call_ollama()`**, POSTing to `{OLLAMA_BASE_URL}/api/chat` (never `/api/generate`), always `"stream": false`, always the full `system_prompt` + `user_message` sent fresh — no `context` token array, no session concept. Confirmed via `httpx.post(url, json=payload, timeout=120.0)` — the bare module-level function, not a stored `Client`.

**Every trigger point**, traced end to end:

| Caller | Calls per invocation |
|---|---:|
| `copilot_draft` (draft generation) | 1 |
| `detect_cross_department_conflicts` (per clause, per candidate) | up to `MAX_CLAUSES_FOR_LLM`(12) × `CANDIDATES_PER_CLAUSE`(3) = **36** |
| `map_terminology` | 1 |
| `CONFLICT_RESOLUTION` (per-clause resolve action) | 1 per clause resolved |
| `ocr_ingest/metadata.py` | 1 (OCR upload path only) |

**Worst case for a single "Generate Draft" action** (draft + full analysis, as `DraftContext.jsx` triggers automatically): 1 (draft) + up to 36 (conflicts) + 1 (terminology) = **up to 38 sequential calls**.

**Confirmed (re-verified on this branch): no persistent `httpx.Client`, no `asyncio.gather`/concurrency anywhere.** `grep` across the codebase and full git history (`git log --all`) turned up zero comments, commits, or prior attempts referencing LLM-call concurrency — it isn't a deliberate decision that was reverted, it's simply never been implemented.

### Empirical test: does the remote server even support concurrent inference?

This is the question that actually determines whether concurrency is worth doing, so it was tested directly (diagnostic only, no app code touched):

| Concurrent requests | Total wall time | Per-request average |
|---:|---:|---:|
| 2 sequential | 21.85s | 10.9s |
| 2 concurrent | 5.50s | 2.75s effective |
| 4 concurrent | 10.68s | 2.67s effective |
| 8 concurrent | 21.53s | ~2x the 4-concurrent time |

All responses verified complete and correct (not truncated/errored). **The server genuinely parallelizes up to ~4 concurrent requests** (4-concurrent ≈ same wall time as 1 sequential call) but **8-concurrent took ~2x the 4-concurrent time** — consistent with an effective concurrency ceiling around 4 (a very plausible `OLLAMA_NUM_PARALLEL=4` server-side default), after which excess requests queue.

### Recommendation

**Highest-leverage change: bounded `asyncio.gather()` (semaphore-limited to ~4 concurrent), not a persistent `httpx.Client`.**

- **Persistent client**: saves only per-call TCP+TLS handshake overhead (typically 100-300ms for a remote HTTPS host). Across 36 calls, that's at most a few seconds total — small relative to calls that individually take 9-18s.
- **Bounded concurrency**: based on the measured ~4x parallelism, a real draft's conflict-detection stage (12-15 actual calls, per earlier live testing) run in batches of 4 would take roughly 3-4 batches × ~10-18s ≈ **40-70s**, down from the ~150-260s observed sequentially — a ~3-4x reduction, the largest lever available by a wide margin.
- Implement bounded concurrency first. If a persistent client were added too, it would still only shave a few more seconds off — worth doing eventually, not worth doing before concurrency.

**Not implemented — recommendation only, per this task's explicit scope.**

## Part B — Is the context window the bottleneck?

**Actual runtime context window (queried live via `/api/ps` on the loaded model): `context_length: 32768`.** Not the model's architectural maximum (`gemma4.context_length: 262144` per `/api/show`'s `model_info` — that's the model's own ceiling, not what's actually allocated at runtime).

**Current prompt size (per the earlier prompt-size audit): ~4,194 tokens.** Against the actual 32,768-token runtime window: **~12.8% utilized.** Against the architectural max: ~1.6%. Either way, nowhere close to the ceiling.

**Reconciling with the prior b3-summary finding (decode dominates, not prefill):** directly measured via Ollama's own per-call timing fields (`prompt_eval_duration`/`eval_duration`, returned in every non-streaming response — not previously captured in the earlier investigation):

- Prefill: **~2ms/token**
- Decode: **~10.3ms/token** — ~5x slower per token than prefill

This **quantifies and confirms** the prior finding precisely. Since context-window headroom is enormous (87%+ free) and prefill was never the bottleneck to begin with, **reducing prompt size would only shrink prefill time** (already small — see Part C's direct measurement: ~400-600ms out of a 20-40+ second call, 1-3%) — **it would not meaningfully reduce total latency**, because total latency is decode-bound (output token count), not input-size-bound.

## Part C — Can template/glossary context be "preloaded" once?

**Confirmed: no. Not with this server setup, and it wouldn't matter much even if it worked.**

- **No `context` array threading** — confirmed by reading `_call_ollama()`: every call builds a fresh `messages` array from `system_prompt`/`user_message`, nothing persisted or passed from a prior response.
- **Directly tested whether Ollama/llama.cpp does automatic prefix caching** across independent HTTP requests: sent 5 consecutive calls with the exact same ~2,505-token system prompt (the real `COPILOT_DRAFT`, unmodified) and only a small varying user suffix, reading each response's own `prompt_eval_count`.

| Call | `prompt_eval_count` | `prompt_eval_duration` |
|---|---:|---:|
| 1 | 2505 | 587.0ms |
| 2 | 2510 | 388.5ms |
| 3 | 2511 | 418.0ms |
| 4 | 2511 | 405.3ms |
| 5 | 2511 | 386.2ms |

**`prompt_eval_count` never dropped** — if prefix caching were active, repeat calls sharing the same ~2,500-token prefix would show a count near just the new suffix (~10-15 tokens), not the near-full prompt every time. The ~30% *duration* variance is normal call-to-call noise (server load, per Part A), not evidence of caching — the actual token-count metric proves the full prompt is re-evaluated from scratch on every single call.

**The honest answer, stated plainly: preloading/caching the fixed instruction text is not available with this server setup.** Each HTTP call is genuinely independent — there is no session, no server-side memory of prior requests.

**Would it matter if it did work?** No, only marginally. Prefill (which is all caching could ever eliminate) is 400-600ms out of 20-40+ second calls — the same 1-3% conclusion as Part B, for the same underlying reason: **the bottleneck is decode (output generation), and no amount of input-side caching touches decode time.**

**Unprompted but relevant finding:** `gemma4:26b`'s responses include a `"thinking"` field — the model performs internal chain-of-thought reasoning that consumes real decode time and tokens beyond what's shown in the final visible output (confirmed directly: a 1-word "Hello." answer still cost 79 `eval_count` tokens, almost entirely spent on an unshown reasoning block). This is relevant context for why decode times are as high as observed, independent of anything prompt-size or caching related.

## Part D — PDF subject-box alignment fix

### Stage D0 — Grounding: the bug is not what the task assumed

Read `pdfExport.js`'s `generateGRDocumentPDF()`/`buildGrDocumentHtml()`/`GR_DOC_STYLES`, and `DraftViewer.jsx`'s `buildSubjectLineHtml()`. **The raw CSS positioning is correct** — direct DOM measurement (`getBoundingClientRect()`, real browser layout, before any rasterization) confirmed the subject line's right edge sits exactly 4px from the container's right edge, matching the CSS padding exactly, for every test case, every language, every content length. **There is no margin/width-assumption mismatch between the subject box and the header block** — both are children of the same `.nirn-gr-doc` container, same 720px width, same 4px padding, no separate coordinate system.

**The actual bug, found through empirical rendering (not code reading alone):** using a headless-Chromium test harness running the *real* `html2pdf.js`/`html2canvas` bundle from `node_modules` (Brave Browser, `--headless=new --dump-dom`, since no Playwright/Puppeteer is installed in this environment) to actually render test PDFs and inspect them as images:

- The subject line was either **completely missing** or **clipped mid-word**, while the header (centered) always rendered fully.
- Systematically ruled out, each confirmed by a real render+measure test: not a timing/paint race (a 300ms pre-capture delay changed nothing), not document position (identical clipping whether the subject line was first, last, or the only element), not viewport size (identical clipping at both default and 1400×1600 windows), not script-specific (English text clipped identically to Marathi).
- **Isolated the actual trigger: any content flush against the container's true right edge clips, regardless of the CSS mechanism used to get it there.** `text-align: right`, `margin-left: auto` on a shrink-to-fit block, and flexbox `justify-content: flex-end` all reproduced the identical clipping point. `text-align: left` and `text-align: center` (both have natural slack on the right) never clipped.
- **Root cause: `html2canvas` was never told the container's actual design width.** Without an explicit `width`/`windowWidth` option, it sizes its internal capture window from the browser's current viewport rather than the content's real 720px width. Anything with right-side slack absorbs the resulting mismatch invisibly; anything flush against the true right edge gets cut off where the (undersized) capture boundary actually falls.

### Stage D1 — Fix (additive, `pdfExport.js` only)

Added explicit `windowWidth: 800, width: 720` to `generateGRDocumentPDF()`'s `html2canvas` options. This is a root-cause fix, not a workaround: no padding/margin numbers were changed, the box stays genuinely flush-right (matching `export_docx.py`'s real flush-right rendering of the same box), and no width is wasted.

### Stage D2 — Verify

Confirmed twice:
1. **Isolated tests** (both languages, at/near their Stage-2 character caps) — full text renders, correctly positioned, via the headless-Chromium harness.
2. **Full production-code verification** — not a replica: served a test page through the actual Vite dev server importing the *real* `generateGRDocumentPDF`/`convertGRToHTML` modules directly, called with a realistic complete GR document (header, वाचा:, clauses, signature, प्रत — the full shape `DraftViewer.jsx` actually builds) and a real Stage-5-output subject line ("कंत्राटी कर्मचारी सेवा नियमितीकरण", 33/36 chars). Rendered PDF confirmed fully correct end to end. Temporary verification file removed after use — not part of the shipped app.

**Flagged, not touched, per explicit instruction:** the known signatory-name line-break issue **is visible** in the verification render — "Prasad Aher" and "Under Secretary to Government" render on separate lines with inconsistent alignment (name left-aligned, designation right-aligned, visually disjointed). Confirmed still present; left alone as instructed.

**DOCX unaffected** — this bug is specific to `html2canvas`'s rasterization pipeline (PDF only); `export_docx.py` uses python-docx/Word's own native layout engine and was not touched in this task.
