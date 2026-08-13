# Part A — Conflict Detection Root Cause — Summary

Read-only investigation. No code, prompt, or config was changed. Method: `conflict_detection.detect_cross_department_conflicts()` was called in-process (importing the real, unmodified backend modules) with its existing `trace=` parameter, which the app itself defines for exactly this kind of observability — no instrumentation was added. `llm.call_model` was wrapped (in the investigation script's own process only, never touching the file on disk) purely to log the raw request/response of every call. Per-brief detail is in the sibling files in this folder; raw JSON (trace + every raw Gemma response) is preserved at the bottom of each.

## Stage A0 — Grounding

- **Active model / host at time of run:** `gemma4:26b` (25.8B params, MoE, 128 experts/8 active, Q4_K_M) via `OLLAMA_BASE_URL=https://ollama.manishsalavkar.me` (remote, Ollama server v0.32.5). Confirmed via `/api/tags` and `/api/show`. Local Ollama on this machine only has `gemma3:4b` — not used for this run.
- **The exact numeric similarity/score threshold that gates LLM escalation: there isn't one.** Read directly from `backend/conflict_detection/__init__.py` and `backend/retrieval.py`:
  - `retrieval.search()` accepts `min_score` (default `0.0`) — and `detect_cross_department_conflicts()` calls it *without* passing `min_score`, so no floor is ever applied at retrieval time.
  - Escalation to the LLM is gated **purely by rank**, not score: (a) the clause must be in the top `MAX_CLAUSES_FOR_LLM` clauses by `_priority_score` (a keyword presence-count, not a score), and (b) the candidate must be in the top `CANDIDATES_PER_CLAUSE` **after cross-encoder reranking**, not by its raw bi-encoder similarity score.
  - **Consequence for this investigation:** the `score` field visible in the app's own trace is the bi-encoder score from `retrieval.search()`, but the actual gate is the reranker's score, which **is not captured anywhere** in `RetrievalCandidateTrace` — the existing observability shows *what got escalated* but not *why*, when "why" is a rerank decision. This is a real, code-confirmed observability gap, not a bug in the gating logic itself.
- **`MAX_CLAUSES_FOR_LLM` = 12** (config.py) — the "raised from 2 to 12" fix **is present** on this branch, and is now documented in code as a safety ceiling, not a coverage budget (every clause under the ceiling is LLM-eligible).
- **`CANDIDATES_PER_CLAUSE` = 3** (config.py) — this is what actually bounds LLM calls per clause, via the cross-encoder rerank of a wider `RULE_ENGINE_CANDIDATES_PER_CLAUSE` = 15 raw pool.
- **Raw Gemma response accessibility, confirmed in code before this investigation touched anything:**
  - Draft generation: `routes.py`'s `copilot_draft()` → `body_text = template_rules.strip_llm_formatting_artifacts(llm.call_model(...))` — the raw string is the direct return value of `call_model`, available before any parsing/stripping.
  - Conflict verification: `conflict_detection/llm_verifier.py`'s `verify_conflict_with_llm()` → `raw_reply = llm.call_model(...)` then `parsed = llm.parse_json_reply(raw_reply)` — raw text is a local variable one line before parsing.
  - Both were captured for this investigation by wrapping `llm.call_model` in the investigation script's own process (see method note above) — no source file was edited.
- **Officer name/designation in the draft prompt:** confirmed present — `routes.py` line ~1180-1181 builds `user_msg` with `f"- Signing Officer Name: {officer.name}\n- Signing Officer Designation: {officer.designation or ...}\n"`.
- **वाचा:/Read: citation-reading bug — not reproducible on this branch, and structurally can't be, because there is no LLM call in the citation path to fail this way.** `backend/references.py`'s `extract_references()` is **pure regex** (`_EN_PATTERN`, `_MR_PATTERN`, `_ANNOUNCE_PATTERN`) — it never calls the LLM, never asks "are there citations here," and doesn't specifically look for a `वाचा:`/`Read:` block; it scans the whole draft text for GR-number-shaped substrings anywhere. The only places `वाचा:`/`Read:` appear in code are (a) `prompts.py`, instructing the *drafting* LLM call to *produce* such a section, and (b) `template_rules.py`/`template_rules_marathi.py`, a deterministic regex presence-check that the section exists. **The prior-session bug ("model reports no GR citations found despite citations being present") must be describing a different code path than what exists on this branch today** — possibly a different branch, or a since-replaced implementation. It cannot be reproduced here because the described failure mode (an LLM misreading a citation block) has no LLM in the loop to misread anything.

## Stage A1 — Six briefs, full results

See the six sibling files in this folder for the complete per-clause, per-candidate table (raw retrieved candidates with GR id/department/score/rank, which gate excluded each non-escalated one, every escalated candidate's raw unparsed Gemma response, parsed verdict, disagreement flags, and near-duplicate flags):

- `solar_energy.md` — 0 final conflicts
- `water_irrigation.md` — 1 final conflict
- `healthcare_infrastructure.md` — 1 final conflict
- `it_wfh.md` — 0 final conflicts
- `contract_labour_regularization.md` — 0 final conflicts
- `positive_control.md` — **3 final conflicts** (positive control — see below)

## Stage A2 — Summary

**1. Escalation breakdown, 28 non-boilerplate clauses across all 6 briefs (0 clauses were boilerplate-skipped in this set):**

| | Count |
|---|---:|
| Clauses with 0 candidates escalated | **0** |
| Clauses escalated-and-cleared (every escalated candidate verdict `conflict:false`) | **25** |
| Clauses escalated-and-flagged (≥1 escalated candidate verdict `conflict:true`) | **3** |

Every single non-boilerplate clause in this run had at least one candidate escalated to the LLM — retrieval and the escalation gates never starved a clause of candidates entirely.

**Positive control, reported separately as instructed:** 1 of its 5 clauses (clause 2, a procedural "use this grant only for its designated purpose" clause) was escalated-and-flagged, matched against 3 different-but-related election-grant GRs, all "Medium" severity "Operational Conflict," confidence 0.85–0.90. **Its clause 0 — the clause built by directly paraphrasing the real source GR's core operative decision (same ₹15,000/polling-booth figure, same beneficiary, same scope) — was escalated three times against the exact source GR itself (`202604211323166320`) and cleared all three times**, despite the model's own structured output marking `beneficiary_match: true` and `scope_match: true` on all three calls. See Q6 below — this is the single most important finding in Part A.

**2. Near-threshold exclusions (candidates within ~10% of the score of the lowest-escalated candidate in their clause, but not escalated):** 111 instances (see `part-a-conflict/*.md` tables). But this needs a caveat: **since there is no score threshold (see A0), "near-threshold" is a soft, investigation-defined proxy, not a real gate the code applies.** The real gate is rank-after-rerank, so a candidate's raw bi-encoder score being close to another's is not itself meaningful to the actual decision.

**3. Did the `CANDIDATES_PER_CLAUSE` rank cap exclude a candidate that, by raw score, looked more relevant than one that WAS escalated? Yes — 226 times.** This looks alarming in isolation, but per A0's grounding, the actual selection is the cross-encoder reranker's output, not the raw bi-encoder score shown in the trace — so a "higher raw score but excluded" candidate is *expected* whenever the reranker reorders the pool, not necessarily a mis-exclusion. **The real finding here is an observability gap: this investigation cannot tell you whether any of those 226 exclusions were reranker mistakes, because the reranker's own score is never persisted in `RetrievalCandidateTrace` — only the pre-rerank bi-encoder score is.**

**4. Verdict/justification disagreements (raw evidence text implying one conclusion, parsed label saying another): 0 found** by the (deliberately conservative, keyword-based) heuristic used in the per-brief files. No JSON parse failures either (0 of 33 escalated calls). **The LLM is internally consistent about what it decided — the issue is not that it says one thing and gets labeled another.**

**5. वाचा:/Read: citation bug reproducibility: not reproducible, and structurally cannot be reproduced on this branch** — see A0. There is no LLM call in the citation-extraction path for this branch's code.

**6. Plain conclusion — where is the failure, and is it even a single failure?**

It is **not** retrieval (every clause got candidates) and it is **not** verdict parsing (0 parse failures, 0 label/justification disagreements). The evidence points at two distinct things, one structural/observability and one behavioral:

- **Escalation gating is real-rank-based but only bi-encoder-score-observable** — a genuine gap in what the app can tell you about its own decisions (A0/Q3), not proven to *cause* misses, but it means nobody can currently audit whether the reranker is dropping the right candidates without adding instrumentation.
- **Verdict generation is the more concrete, evidenced failure mode.** Across all 6 briefs, when the LLM's own structured facts agreed a candidate matched on **both** beneficiary and scope, it still returned `conflict: false` in **30 of 35 (86%)** of those cases. The positive control makes this concrete: fed a clause that is a light paraphrase of a real GR's core operative decision, retrieval correctly surfaced the exact source GR three times, the model correctly recognized identical beneficiary and scope every time, and still concluded "no conflict" every time — because the verifier prompt's bar for `conflict:true` is a **quotable, incompatible contradiction**, and a near-duplicate/reissue is not incompatible, it's redundant. The current schema has no path to surface "this looks like the same policy already exists" as anything actionable; it only distinguishes conflict / no-conflict / (post-hoc) overlap-downgrade, and the overlap-downgrade path only triggers when beneficiary+scope *don't* match, which is the opposite of what happened here. **If the product goal includes catching duplicate/redundant GRs, not just contradictory ones, that is a prompt/schema gap, not a retrieval or engineering bug** — retrieval, escalation, and parsing all did their job correctly in this case; the LLM answered the question it was actually asked, and the question doesn't cover "this is the same thing already."

## A note on a secondary, unprompted-but-material finding

While tracing candidates, every non-boilerplate clause's raw 15-slot retrieval pool was checked for same-GR duplication (adjacent chunks of the same source document filling multiple slots). **Average distinct-GR diversity was 10.8 of 15 slots (72%)** — several clauses were far worse (Healthcare Infrastructure clause 0: 2 distinct GRs in 15 slots; the positive control's own clause 0: 3 distinct GRs in 15 slots). This wasn't asked for directly, but it bears on Q3/observability: heavy chunk-level duplication from the same source GR means the reranker (and thus the LLM) may be choosing among fewer genuinely distinct candidates than "15" or even "3" suggests, for some clauses.
