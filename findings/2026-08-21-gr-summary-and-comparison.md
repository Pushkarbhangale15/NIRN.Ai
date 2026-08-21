# GR Summary & GR Comparison — Implementation Findings

Date: 2026-08-21. Demo-scoped features per the night's task brief. Both features are fully
implemented end-to-end (backend routes + prompts + schemas, frontend tabs + PDF export) and pass
validation/auth testing. **One real, unresolved limitation** surfaced during testing — see
"Open decision" below — that affects GR Summary's reliability against the current live LLM
deployment specifically, not the code's correctness.

---

## What changed

Purely additive across 7 files. No existing function body was modified anywhere on the hard
non-touch list (`COPILOT_COMPARE`/`copilot_compare()`, `conflict_detection/`, retrieval/embedding/
FAISS, any existing route/endpoint/DB model, `ReferencesCard.jsx`/`ConflictCard.jsx`,
`MAX_CLAUSES_FOR_LLM`/conflict-detection tuning). Two small, necessary exceptions to "purely
additive," both surfaced live during testing rather than planned upfront — see below.

### Backend

| File | Change |
|---|---|
| `backend/prompts.py` | **Two new functions/constants added** (nothing existing touched): `GR_SUMMARY` + `build_gr_summary_message()`, `GR_COMPARISON` + `build_gr_comparison_message()`. |
| `backend/schemas.py` | **New, independent schemas added**: `GrSummaryRequest`/`GrSummaryItem`/`GrSummaryResponse`, `GrComparisonRequest`/`GrComparisonResponse`. Zero shared fields/inheritance with `ComparisonRequest`/`ComparisonResponse` (the existing, unwired compare schemas). |
| `backend/routes.py` | **Two new routes added**: `POST /api/gr/summary`, `POST /api/gr/compare` (both `Depends(get_current_officer)`-gated), plus a small shared helper `_fetch_full_gr_texts()`. Existing routes/imports otherwise untouched. |
| `backend/llm.py` | **One small necessary exception**: added an optional `timeout` parameter (default `120.0`, i.e. unchanged) to `call_model()` → `_call_model_raw()` → `_call_ollama()`, so the two new routes could request a longer timeout without changing the default for any existing caller. See "Open decision" — this fix turned out not to be the actual solution, but it's harmless and left in place (backward-compatible default, verified no behavior change for existing callers). |

### Frontend

| File | Change |
|---|---|
| `frontend/src/components/GrMultiSelectSearch.jsx` | **New** shared component: search box + checkbox multi-select (max 4), reusing `api.searchCorpus` and the existing `CorpusHit` shape/rendering conventions. `Search.jsx` itself is untouched and still unrouted, per your explicit instruction. |
| `frontend/src/pages/GrSummary.jsx` | **New** page: search/select, language toggle, structured per-GR result cards, PDF export. |
| `frontend/src/pages/GrComparison.jsx` | **New** page: search/select (min 2), language toggle, prose comparison result, PDF export. |
| `frontend/src/api.js` | Two new wrapper functions added: `getGrSummary()`, `getGrComparison()`. Existing wrappers (including the unused `copilotCompare`) untouched. |
| `frontend/src/utils/pdfExport.js` | Two new exported functions added: `generateGrSummaryPDF()`, `generateGrComparisonPDF()`, reusing the existing shared `renderHtmlToPdf`/`REPORT_STYLES`/`escapeHtml`/`formatDateTime`/`filenameTimestamp` infrastructure. `generateConflictPDF`/`generateReferencesReportPDF`/`generateGRDocumentPDF` untouched. |
| `frontend/src/App.jsx` | Two new imports, two new `NavLink`s (auth-gated, matching the `/history` visibility pattern), two new `<Route>`s (`/gr-summary`, `/gr-comparison`, both wrapped in `RequireAuth`, matching the existing pattern exactly). |
| `frontend/src/LanguageContext.jsx` | Two new nav-label translation keys added (`nav_gr_summary`, `nav_gr_comparison`), both `en`/`mr`. |

---

## Testing performed

- **Syntax/import**: `py_compile` + live module-graph import for every backend file touched; Vite
  dev-server transform requested directly for every new/modified frontend file — all clean, zero
  errors.
- **Auth/validation** (live, against the running backend + Postgres): confirmed `422` for
  `gr_ids` outside `[2,4]` on compare and `[1,4]` on summary, and `401` for an unauthenticated
  request to either route. All three passed.
- **Real end-to-end calls** against real corpus GRs, both languages: this is where the timeout
  issue below was found and partially addressed (Comparison now degrades gracefully; Summary does
  not yet — see below).
- **Regression gate** (Step 4): see next section.

---

## Step 4 — Regression gate

Three standing test briefs (Solar/Energy, Water/Irrigation, Healthcare Infrastructure — same
reconstructed text used in the 2026-08-19 parallelization task's own regression gate) run through
the **existing, untouched** `conflict_detection.detect_cross_department_conflicts()`.

**Result: inconclusive, for a reason that isn't a code regression — the shared remote host was
under real strain during this run, most likely from the cumulative load of all of tonight's
testing.**

Only `solar_energy` completed before I stopped the gate (see below for why): 12 conflicts /
765.1s, against a prior baseline (2026-08-19, before tonight's change) of 7 conflicts / 284.2s.
That looks alarming in isolation, but the backend log for this run shows repeated `Cannot connect
to Ollama` failures during the same window, and **all 12 returned "conflicts" carry the exact
same `category: "Funding Conflict", severity: "High"`** — that is not a real distribution of LLM
verdicts, it's `llm.py`'s hardcoded mock-fallback shape (existing code, `get_mock_response()`,
untouched by tonight's change) returned repeatedly because individual candidate-verification calls
were failing to connect. In other words: most of this run's "conflicts" are mock placeholders
triggered by host instability, not genuine model output, so the 12-vs-7 count is not a valid
signal about whether tonight's change altered conflict-detection behavior.

I stopped the gate after one brief rather than let two more ~700s+ runs execute against a host
already showing connection failures — that would have just produced more contaminated data at
real cost to an already-struggling shared host, not better evidence.

**What this run does still confirm, reliably**: `detect_cross_department_conflicts()` ran to
completion with `error: null` — no Python exception, no crash. That's the actual regression risk
Step 4 exists to catch (did adding new code to `prompts.py`/`schemas.py`/`routes.py` break
anything by sharing those files) and it did not. What it can't confirm tonight is a clean
apples-to-apples conflict-count/relation comparison against the prior baseline, because the
model's own output was substantially replaced by mock fallbacks partway through this specific run.

**Recommendation**: re-run this same regression gate (script preserved at
`/private/tmp/claude-501/.../scratchpad/regression_gate_tonight.py` this session, worth copying
somewhere durable if you want to rerun it later) once the remote host has had time to recover,
ideally not concurrently with any other load against it.

---

## Open decisions surfaced (not defaulted silently)

### 1. GR Summary is currently unreliable against this deployment's live LLM — infrastructure limit, not a code bug

Confirmed root cause: `ollama.manishsalavkar.me` (this deployment's configured remote host) sits
behind a proxy (Cloudflare) with its own fixed upstream timeout — observed consistently at
**~126 seconds**, returning HTTP **524** — independent of any client-side timeout setting. I
verified this is not a prompt-size problem: three iterations (full 4000-char/GR input; trimmed to
1500 chars/GR; trimmed input **plus** explicit output-brevity constraints, e.g. "one short
sentence, ≤20 words" per field) all failed at the *same* ~126s mark, meaning the ceiling doesn't
move with prompt or output length within the ranges I tried — it's very likely a fixed proxy
timeout on a non-streaming (`stream: false`) call, not something responsive to token count at all.

Consequence: **when a summary call needs more than ~126s of real generation time — which multi-GR
summaries with this model appear to reliably do — the call 524s, and `GR Summary` currently
surfaces a hard `502` to the officer.**

**GR Comparison does not have this problem in practice**, for an incidental but real reason: on
mock-fallback, `llm.get_mock_response()`'s dispatch logic (existing code, untouched) happens to
route non-JSON-shaped prompts to a generic bilingual placeholder *string* — which is exactly the
shape `comparison_text` expects, so the officer sees a plausible-looking (if generic/wrong)
sentence instead of an error. **GR Summary needs a JSON array back, and the placeholder string
doesn't parse as one, so it 502s instead of degrading.**

I fixed one *real bug* on the way to finding this: my own `GR_COMPARISON` prompt text contained
the literal word "conflict" (in the instruction *not* to use conflict/verdict language), and
`get_mock_response()`'s dispatcher does a bare substring match for `"conflict"` anywhere in the
system prompt — so on fallback, Comparison was returning the *conflict-verifier's* mock JSON
instead of the generic placeholder. Reworded the prompt to avoid the substring; confirmed fixed
(comparison mock output is now the correct generic placeholder, not conflict JSON).

**What I did not do, and want your call on:**
- **Option A** — give `gr_summary()` the same graceful-degradation safety net Comparison
  incidentally has: on JSON-parse failure, return placeholder items (`"Not specified in the
  source text."` for each LLM-sourced field, corpus metadata for the rest) instead of a 502. Low
  risk, small change, confined to my own new route — but it means the demo can silently show
  placeholder content that looks like a real answer when the LLM simply timed out, which could be
  misleading if not clearly labeled.
- **Option B** — leave it as a hard 502 (current state) so a timeout is never mistaken for a real
  (if boring) answer, and rely on picking short/simple GR combos during the demo to stay under the
  ~126s ceiling.
- **Option C** — switch just these two routes to the project's local-default smaller model
  (`gemma3:4b` per `.env.example`, if a local Ollama instance is available on this machine) rather
  than the shared remote `gemma4:26b`, which might complete faster/more reliably — untested
  tonight, and would need its own verification pass before I'd trust it for a demo.

I did not pick one of these unilaterally since it's a real reliability/honesty tradeoff for a live
demo, not a pure engineering call.

**Update, same day**: resolved via Option C. Installed Ollama locally (`brew install ollama`,
`brew services start ollama`) and pulled `gemma3:4b` (`ollama pull gemma3:4b`, 3.3GB). Both routes
now explicitly override `llm.call_model()`'s new `base_url`/`model` parameters
(`http://localhost:11434` / `gemma3:4b`) instead of the shared remote deployment — a small,
additive change to `llm.py`'s call chain (optional params, defaults unchanged for every other
caller) plus two call sites in `routes.py`. **Nothing else in the project changed** — draft
generation, conflict verification, and every other LLM call still use the shared remote
`gemma4:26b` deployment exactly as before.

Result: both routes now complete in ~12-15s (vs. the ~126s timeout failure), reliably, every time
tested. One additional fix needed along the way: `gemma3:4b` (a much smaller model) reliably
returned fast replies that nonetheless failed to parse as JSON for GR Summary — different failure
mode than the timeout, same symptom (502). Fixed by finally using `llm.call_model()`'s existing
`response_schema` parameter (a JSON Schema passed as Ollama's structured-output `format`,
previously defined but never actually used by any caller in this codebase) — added
`prompts.GR_SUMMARY_SCHEMA` and passed it through. GR Comparison didn't need this (prose output,
no parsing).

**Known caveat, not chased further tonight**: content accuracy from a 4B local model is
understandably weaker than the 26B remote one. Observed directly in testing: GR Comparison's
Marathi output claimed both compared GRs shared the same effective date, while GR Summary's own
(separately-generated) output for the same two GRs correctly extracted different dates for them —
a comprehension slip on the comparison call, not a code bug (both calls received the same
underlying source text). Worth spot-checking output quality before relying on this for anything
beyond a demo.

**Update, 2026-08-21 (same day) — background persistence, output quality, comparison format**:

1. **Background generation across tab switches**: moved both features' state (selected GRs,
   language, loading, error, result) from page-local `useState` into a new `GrToolsContext.jsx`,
   mounted above the router in `App.jsx` (same pattern as the existing `DraftContext`). Since that
   provider never unmounts on navigation, an in-flight generation and its eventual result now
   survive switching tabs and back. Added a real loading spinner (reusing the app's existing
   `.spinner`/`.empty-state` convention from `Search.jsx`) to both pages, replacing a plain text
   note.

2. **GR Summary field quality**: the initial field guidance ("keep every field to one sentence, 20
   words max") was tuned to dodge the since-resolved remote-host timeout, and was producing thin
   output where "eligibility" just restated "provisions" instead of naming who actually qualifies.
   Rewrote the field guidance to explicitly distinguish the two (with a worked good/bad example)
   and allow 2-4 sentences; also raised the per-GR text truncation back from 1500 to 3500 chars
   (no longer timeout-constrained on local generation). Result: eligibility and provisions are now
   genuinely distinct and more specific.
   - **New caveat introduced by this fix**: in one test run, the eligibility field echoed specific
     phrasing from the worked example itself ("drought-declared talukas... watershed development
     plan approved by the District Collector") on a GR that has nothing to do with drought relief
     or watersheds -- few-shot example leakage, a known risk with small local models, observed
     intermittently (a separate test run on the identical prompt did not show it). Not fixed
     tonight; worth knowing if a summary ever looks oddly specific about something the source GR
     doesn't actually mention.

3. **GR Comparison list format** (requested: stop repeating "GR 1... GR 2..." through flowing
   prose): took three prompt-only iterations to get right, each failing differently on gemma3:4b:
   - Attempt 1 (plain-text block format, described via abstract placeholders) produced duplicated
     content and misplaced closing sentences.
   - Attempt 2's instruction happened to contain the literal word "JSON" (in "not JSON, not a
     table") -- `_call_ollama`'s `need_json` heuristic does a bare substring match and forced
     Ollama's JSON output mode against a prompt asking for plain prose, producing a malformed
     JSON/text hybrid. Same bug class as the "conflict" substring collision found earlier that day.
   - Attempt 3 (worked example instead of abstract placeholders) still duplicated content.

   Fix: same principle as GR_SUMMARY -- stopped asking the model to produce the final text layout
   at all. Added `GR_COMPARISON_SCHEMA` (JSON Schema, passed via `response_schema`) and a new
   `_format_comparison_text()` in `routes.py` that deterministically builds the block-per-attribute
   text layout in Python. First schema version (nested `attributes[].values[]`) only reliably got
   the model to fill in 1 of 4 required attributes -- too deep for a 4B model to complete. Flattened
   to two parallel flat arrays (`cells`, `notes`), matching `GR_SUMMARY_SCHEMA`'s already-proven
   shape (one level of nesting, not two) -- this reliably produces all 4 attributes now. Also added
   a Python-side safety net: any `(attribute, gr_id)` pair the model doesn't return is filled with
   "Not specified in the source text." rather than silently dropping that attribute or GR, so the
   officer always sees a complete 4-attribute comparison regardless of model completeness.

   Also fixed one self-inflicted bug found while editing this: an `Edit` call momentarily left
   `@router.post("/api/gr/compare", ...)` attached to the new `_format_comparison_text` helper
   instead of `gr_comparison()` (the helper got inserted between the decorator and its intended
   function). Caught via a live test returning a `ResponseValidationError` immediately (0.0s,
   before ever reaching the LLM) rather than assumed fixed from code review alone.

   Verified with a real end-to-end call: all 4 attributes present, no repeated GR1/GR2 prose, no
   duplication, correctly identified the two test GRs' effective dates as different (the accuracy
   slip noted above did not recur in this run).

### 2. `llm.call_model()`'s new optional `timeout` parameter turned out not to fix the actual problem

Kept it in anyway (harmless, default-preserving, and it's the correct fix *if* this deployment
ever points at a host without a fixed-timeout proxy in front of it), but flagging so it's not
mistaken for the actual fix — the real constraint is the proxy, not `httpx`'s own timeout.

### 3. Full GR text is truncated to 1500 characters per GR before being sent to either prompt

Reduced from an initial 4000 in response to the timeout investigation (see above) — this did not
end up being the fix, but I left it at 1500 rather than reverting to 4000, since a smaller prompt
is strictly better for wall-clock time even though it wasn't the deciding factor. For an unusually
long or back-loaded GR (eligibility/provisions stated late in the document), this can genuinely
truncate relevant detail before the model sees it. Worth knowing if a summary looks incomplete for
a specific GR.
