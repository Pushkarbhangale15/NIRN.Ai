# Duplicate/Redundancy Detection — "relation: redundant" — Implementation Log

**Status: Stages 0-3 complete (with one regression caught, fixed, retest in progress). Stage 4 (frontend) not started.**

## What was asked

Extend conflict detection so that a draft clause which restates an existing GR's policy
(same beneficiary, same scope, same operative content — a reissue, not a contradiction)
gets classified `relation: "redundant"` instead of being silently cleared as "no conflict"
or wrongly labeled a genuine conflict. Additive only, staged with explicit grounding-first
and a regression gate before any frontend work.

## Stage 0 — Grounding: the task's premise didn't fully match the code

- **The verifier prompt is not in `prompts.py`.** It's entirely inline in
  `conflict_detection/llm_verifier.py`. `prompts.py` has a different, unrelated prompt
  (`CONFLICT_RESOLUTION`, for post-flag clause rewriting) — not touched.
- **The reranker score is computed then discarded.** `reranker.py`'s `rerank_candidates()`
  scores every candidate for sorting, then returns only the reordered hit list, throwing
  the scores away. Persisting it required changing `reranker.py`'s return contract, not
  just adding a trace field.
- **A `relation` concept already existed — and was already broken.** `schemas.py`'s
  `Relation` enum already had `CONFLICT`/`OVERLAP`/`SUPERSEDES`/`UNRELATED`.  `OVERLAP`'s
  own docstring ("same subject matter, no contradiction") is almost exactly what
  "redundant" needed — but its actual trigger condition in code
  (`beneficiary_match is False and scope_match is False`) is the *opposite* input case.
  Left untouched per decision below; `REDUNDANT` added as its own value instead.
- **`relation` was never persisted.** `draft_conflicts` had no `relation` column.
  `_conflict_row_to_hit()` (DB→API path) **hardcoded `relation=Relation.OVERLAP`** for
  every row on reload, regardless of what was actually detected. True relation only ever
  survived within the same request that detected it.
- **`recommendation` wasn't even wired to the API shape.** `ConflictReportItem.recommendation`
  (backend-internal) was dropped at the `ConflictReportItem` → `ConflictHit` conversion —
  `ConflictHit` had no `recommendation` field at all before this task.
- **The real blocker: `verify_conflict_with_llm()` returned `None` (nothing to report)
  whenever `parsed.get("conflict")` was falsy** — checked *before* `beneficiary_match`/
  `scope_match` were even read. This is exactly the redundant case. Making it surface
  required changing that early-return control flow, not just adding a schema field.

**Decisions confirmed with the user before writing code:**
1. Authorize `reranker.py` for reranker-score threading. ✅
2. Add `REDUNDANT` as a new, separate `Relation` value — leave `OVERLAP`'s existing
   (buggy) wiring untouched. ✅
3. Fix persistence too (DB migration + `schemas.py` + `routes.py`), so `redundant`
   survives a page reload rather than reverting to `OVERLAP` like today's `overlap`/
   `conflict` values already correctly do. ✅

## Stage 1 — Baseline (before any code change)

Re-ran the 6 briefs from the prior conflict-detection audit (5 originals + the positive
control), reusing the exact saved draft bodies so clause content — and thus clause counts
— would be identical to whatever Stage 3 later compared against. Fresh run (not reused
verdicts) because the model is non-deterministic (temperature 1.0) and Stage 1 explicitly
wants "the current verdict set," not last week's.

| Brief | Clauses | Conflicts | Categories |
|---|---:|---:|---|
| Solar/Energy | 4 | 0 | — |
| Water/Irrigation | 5 | 0 | — |
| Healthcare Infrastructure | 5 | 3 | High Authority Conflict ×3 |
| IT/WFH | 5 | 0 | — |
| Contract Labour Regularization | 4 | 0 | — |
| Positive Control (Gram Panchayat bye-election grant, paraphrased from a real GR) | 5 | 3 | Medium Policy/Procedure Conflict, clause 2, vs 3 different GRs |

Positive control's clause 0 (the direct paraphrase of the real source GR's core decision)
reproduced the same pattern found in the original conflict-detection audit: escalated 3×
against the exact source GR (`202604211323166320`), cleared all 3 times, confirming this
was a stable, reproducible target case for the fix — not a one-off sampling fluke.

## Stage 2 — Implementation (additive, ended up touching 9 files + 1 migration)

- **`schemas.py`**: `Relation.REDUNDANT = "redundant"`; added `recommendation: Optional[str]`
  to `ConflictHit` (previously didn't exist on this schema at all).
- **`conflict_detection/reranker.py`**: `rerank_candidates()` now returns
  `(top_hits, {(gr_id, snippet): score})` instead of just `top_hits` — scores for every
  candidate it evaluated, not only the ones that made the cut.
- **`conflict_detection/models.py`**: `RetrievalCandidateTrace.reranker_score` (additive);
  `ClauseRetrievalTrace.distinct_candidate_ratio` (additive, distinct GR ids / total
  candidates in that clause's raw pool).
- **`conflict_detection/__init__.py`**: threads reranker scores into the trace for every
  candidate; computes `distinct_candidate_ratio` per clause.
- **`conflict_detection/llm_verifier.py`** (the core change):
  - New raw JSON fields from the model: `relation` ("conflict"|"redundant"|"distinct"),
    `redundant_action` ("reference_existing"|"narrow_scope"|"supersede_renew"|null),
    `new_element` (short phrase, only for narrow_scope).
  - Three contrastive worked examples in the prompt (see Stage 3 below for why there are
    three, not two).
  - Control flow: the early-return-`None` gate now also lets `relation=="redundant"`
    cases through (previously only `conflict:true` did).
  - **`recommendation` is built deterministically in Python** from `redundant_action` +
    the already-known-correct `matched_gr_id` (a function parameter) + the model's
    `new_element`, rather than trusting the model to freeform-write one of three exact
    templates and correctly echo a GR id in prose. This guarantees `recommendation` is
    always non-empty and always one of the three real actions, regardless of how well the
    model complies with instructions.
  - `ConflictReportItem.conflict` stays `True` only for genuine conflicts (was hardcoded
    `True` before because `None` was the only other path; now backward compatible by
    construction: `conflict=not is_redundant`).
- **`routes.py`**: 3-way relation mapping (was a 2-way ternary); persisted-conflict dict
  gains `relation`/`recommendation`; `_conflict_row_to_hit()` reads the real persisted
  value instead of hardcoding `OVERLAP`; **`run_full_analysis`'s blocking logic, conflict
  count, and highest-confidence stat now all exclude `relation=="redundant"` items** —
  required so a redundant warning doesn't block draft submission, matching the task's
  explicit Stage 4 requirement, without touching the existing `OVERLAP`/`CONFLICT`
  blocking behavior.
- **`db/models.py`** + **`db/repositories/drafts.py`**: two new nullable columns on
  `DraftConflict` (`relation VARCHAR(20)`, `recommendation TEXT`) — plain string, not a
  new Postgres enum like `severity`/`detected_by`, deliberately, since this taxonomy is
  still evolving and Postgres enum extension has transaction restrictions.
- **Alembic migration** `a0db9b6ad2cb`: additive, nullable, zero-downtime. Applied to the
  local DB.

## Stage 3 — Regression gate

**First clean-code run: crashed 4 times** (`'NoneType' object has no attribute 'strip'`),
silently swallowed by the existing `except Exception: return None` handler — meaning some
verification calls were vanishing as fake "no conflict" results, not genuine verdicts.
Root cause: a pre-existing latent bug (`parsed.get("evidence", "")` returns `None`, not
`""`, when the JSON key is present with an explicit `null` — `.get(k, default)` only
applies `default` when the key is *absent*). My new redundant/distinct paths gave the
model a legitimate reason to emit `"evidence": null` (no contradiction to quote), exposing
this far more often than before. Audited every `parsed.get(...)` call site in the function
and fixed all four vulnerable ones (`evidence`, `reason`, `recommendation`, `confidence` —
the last needed care since `0` is a legitimate confidence value and the naive `or` fallback
would have silently turned a real `0` into `0.70`). Two rounds of fix-and-rerun to reach a
crash-free pass.

**Clean-code regression compare vs. Stage 1 baseline:**
- **Clause counts: matched exactly** on all 6 briefs (expected — clause extraction wasn't
  touched, and it's deterministic regex, not LLM-sampled).
- **Violation found**: all 3 of the positive control's baseline `conflict:true` verdicts
  (vs. GRs `202510011303013520`, `202601221336314420`, `202602031339490220`) had become
  `relation="redundant"` for the *identical* clause/GR pairs. Not attributed to sampling
  noise — the model's own reasoning in the "after" run still described the same
  scope-narrowing distinction it used to justify `conflict:true` in baseline (draft
  restricts a grant to "voting process" expenses only; matched GR permits the broader
  "election work" expenses), but now classified it as a restatement rather than an
  incompatibility. One of the three also came back with an empty `reason` (fell through
  to the generic fallback string), a secondary sign of degraded output on that call.
- **Root cause**: the new prompt's `RESTATEMENT` example likely over-anchors on "same
  general topic, same beneficiary, same scope" as sufficient for `redundant`, without a
  strong enough signal that a *narrower or broader* version of the same requirement is
  still an incompatibility, not a reword.
- **Fix**: added a third contrastive example to the prompt (`SCOPE CONFLICT, NOT A
  RESTATEMENT`), explicitly using this exact narrow-vs-broad scope pattern, closing with
  "if one clause permits/requires MORE or LESS than the other for the same action, that is
  a conflict, not a restatement, even if both clauses are about the same scheme."
- **Retest confirmed the fix.** Positive-control-only rerun: all 3 previously-misclassified
  GRs came back `conflict=True` again, matching baseline exactly, while the genuine
  near-duplicate (`202604211323166320`) and other real matches stayed correctly
  `redundant`. Followed by one more full 6-brief run as a final check the new example
  didn't regress anything elsewhere.

**Final Stage 3 result — clean pass:**
- Clause counts: matched exactly on all 6 briefs.
- Conflict:true preservation: **0 violations.** Every baseline `conflict:true` pair that
  re-surfaced in the after-run was still `conflict:true` (one didn't re-surface at all —
  expected sampling variance, not a downgrade, since it simply wasn't re-escalated
  identically that run).
- Positive control clause 0 (the exact source-GR duplicate): all 5 escalated instances
  against `202604211323166320` correctly show `relation="redundant"`.

Gate passed — proceeding to Stage 4.

## Stage 4 — Frontend

**Implemented in `ConflictCard.jsx`.** `redundantItems` (relation === 'redundant') is
split out of `activeConflicts` so it never inflates the "Conflicts Detected" badge or
enters the resolve/select/download-report flows — matching the backend's blocking-status
fix (Stage 2/3). A small amber "N Possible Duplicates" badge was added next to the
existing red/gray badges in the header, reusing the "Low-confidence OCR" pill's exact
color pattern (`#fff7ed`/`#92400e`/`var(--yellow)`) identified in Stage 0 grounding as the
closest existing warning style, rather than inventing new UI language.

Each redundant item renders as its own amber card, always with the three required parts:
1. **WARN**: "Possible Duplicate — Similar Policy Already Exists" (bilingual)
2. **INFORM**: matched GR title, id, and date shown inline directly in the card body — no
   dropdown/expand needed. Required adding an `existing_gr_date` field that didn't exist
   anywhere before this task (see below).
3. **SUGGEST**: the backend's `recommendation` field, displayed verbatim — guaranteed
   non-generic by the Stage 2 backend design (built deterministically from a known-correct
   GR id, never trusted to freeform model text).

The section renders independently of whether real conflicts are also present, and needs no
dismissal — matches "surfaced, not gating."

**One more schema gap found and fixed along the way**: neither `ConflictReportItem` nor
`ConflictHit` carried a GR date field at all (only a combined, discarded
"id: title (dated date)" label string existed internally) — the "date shown inline"
requirement couldn't be met without one. Added `existing_gr_date` end-to-end: both
`ConflictReportItem` construction sites (rule engine + LLM verifier), `ConflictHit`,
all three routes.py conversion points, and — since `draft_conflicts.source_gr_date`
already existed as an unused DB column (`Date` type) — a defensive string→date parser in
`db/repositories/drafts.py` so persistence works without crashing on unparseable/missing
dates.

**Found but explicitly not touched**: `ConflictCard.jsx`'s existing (real) conflict cards
display a hardcoded generic string ("Refer to GAD guidelines or align the drafting clause
parameters.") instead of the backend's actual per-conflict `recommendation` text, which
*is* correctly populated (confirmed in the live verification below — e.g. "Clarify whether
the expenditure is permitted for all election-related duties..."). This is the same class
of bug as the already-tracked, explicitly out-of-scope `ReferencesCard.jsx` hardcoded
fallback — flagging it as a sibling issue, not fixing it here.

**Live end-to-end verification** (real `/api/copilot/draft` + `/api/analysis/{id}` calls,
not the bypass script used for Stages 1/3): submitted the positive-control brief fresh.
Result: 8 items `relation=redundant` (each with a real title/id/date and a specific,
non-generic recommendation; 2 legitimately have `existing_gr_date: null` where the source
chunk had no extracted date — correctly handled, not a crash), 3 items `relation=conflict`
(the same 3 GRs the Stage 3 gate confirmed), `summary.conflict_count: 3` (redundant items
correctly excluded), `summary.overall_status: "blocked"` (correctly still blocked — 3
*genuine* conflicts are present alongside the redundant ones; redundant-only would not
block). Frontend module confirmed to compile cleanly via the Vite dev server.

---
*Task complete — Stages 0 through 4 all done and verified.*
