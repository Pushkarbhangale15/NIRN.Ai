# Signature Block Fix — Real Officer Data in the Generation Prompt

**Outcome: implemented and largely working — the fabricated-name root cause is
fixed in 3/3 test generations. Not a fully clean pass against the task's strict
regression bar, though: reporting the full data below rather than declaring
unconditional success, per the task's own explicit instruction.**

## Grounding — re-confirmed against current code

`backend/routes.py`, `copilot_draft()`:
- `officer: Officer = Depends(get_current_officer)` (line 1130) — in scope from
  function entry, before `user_msg` is built.
- `user_msg` assembled at lines 1169-1177 (pre-fix) — confirmed it contained
  `User Prompt`, `Issuing Department`, `Language`, `Generation Date`, `Official
  Standard Phrases`, `Retrieved Context`, and nothing officer-related. Matches the
  prior audit exactly — re-checked directly rather than assumed.

## Step 1 — Baseline (before the fix)

Real officer account (`rahul.deshmukh`, "Rahul Deshmukh" / "Desk Officer" —
a real seeded, non-admin, non-placeholder account), Public Health Department, the
same three `DEFAULT_BRIEFS` from `test_harness/run_conflict_test_harness.py`. All
three succeeded on the first attempt.

| Brief | Gen time | Clauses | Conflicts (severity) | Signature block |
|---|---|---|---|---|
| Solar/Energy | 35.0s | 4 | 5 (high:4, low:1) | `(अविक सचिव शा.वि.)` / `शासनाचे अवर सचिव` — fabricated, no relation to Rahul Deshmukh |
| Water/Irrigation | 24.5s | 4 | 2 (high:1, low:1) | `अतिरिक्त संचालक (जल)` / `सार्वजनिक आरोग्य विभाग` — fabricated, no name at all |
| Healthcare Infrastructure | 34.7s | 4 | 3 (medium:1, low:2) | `(अ. विशेषाधिकारी)` / `शासनाचे अवर सचिव` — fabricated |

Confirms the bug is present in baseline, as expected, and that none of the three
fabricated signatures resemble the real officer in any way.

## Step 2 — Prompt change

Two files, both additive, exact diffs:

**`backend/routes.py`** — added two lines to the existing `user_msg` input block:
```diff
         f"- Generation Date: {date_str}\n"
+        f"- Signing Officer Name: {officer.name}\n"
+        f"- Signing Officer Designation: {officer.designation or 'Under Secretary to Government'}\n"
         f"- Official Standard Phrases:\n{phrase_guidelines}\n\n"
```
(`officer.designation` is nullable in the schema; falls back to the template's own
existing generic default text rather than injecting an empty/`None` value.)

**`backend/prompts.py`** — one new bullet in `COPILOT_DRAFT`'s existing
`LANGUAGE & FORMAT RULES (MANDATORY)` section, right after the existing
date-verbatim rule, same style:
```diff
     "'[DD Month, YYYY]' placeholder unfilled.\n"
+    "• CRITICAL: The 'Signing Officer Name' and 'Signing Officer Designation' values "
+    "are supplied in the input. Use them EXACTLY, verbatim, as the signatory name and "
+    "designation in the closing signature block, replacing the "
+    "'[अधिकाऱ्याचे नाव]'/'[Officer Name]' placeholder and the "
+    "'शासनाचे अवर सचिव'/'Under Secretary to Government' designation line with these "
+    "exact given values. NEVER invent a different name or designation, NEVER mix "
+    "scripts within the name, and NEVER write a description of what should go there "
+    "(e.g. never write something like '...चे नाव' / '...'s name') — output the given "
+    "name and designation directly, nothing else.\n"
     "• CRITICAL: Generate text ONLY using English (Latin script) or Marathi (Devanagari script)...
```
Nothing else in either file was touched — no restructuring of वाचा:/Read:, clause
instructions, or any other section.

## Step 3 — Regression test (after the fix)

Same officer (`rahul.deshmukh`), same department, same three briefs — a controlled,
apples-to-apples comparison against baseline.

| Brief | Gen time (Δ vs baseline) | Clauses (baseline) | Conflicts (baseline) | Signature block |
|---|---|---|---|---|
| Solar/Energy | 44.8s (+9.8s) | 4 (4) ✓ | 5, medium:1/high:4 (5, high:4/low:1) — count matches, mix differs | `राहुल देशमुख` / `डेस्क ऑफिसर` / `शासनाचे अवर सचिव` |
| Water/Irrigation | 45.1s (+20.6s), 1 transient conflict-analysis retry (same pre-existing pattern seen in earlier sessions, unrelated to this change) | **5 (4) ✗** | **5, high:3/medium:2 (2, high:1/low:1) ✗** | `राहुल देशमुख` / `डेस्क ऑफिसर` / `शासनाचे अवर सचिव` |
| Healthcare Infrastructure | 39.0s (+4.3s) | 4 (4) ✓ | 2, low:2 (3, medium:1/low:2) — differs | `राहुल Deshmukh` / `अवर सचिव, सार्वजनिक आरोग्य विभाग` |

### Signature block — root cause fixed, not 100% clean

**The core bug — a totally fabricated name/designation with no connection to the
real officer — is fixed in 3/3 cases.** Every signature now uses Rahul Deshmukh's
real name, correctly transliterated into Devanagari for a Marathi document in 2/3
cases (`राहुल देशमुख` / `डेस्क ऑफिसर` — genuinely well-handled, better than a
naive verbatim-Latin-script copy would have been). Checked against the three
original symptoms from the prior audit:

- **Leftover placeholder-paraphrase text** (`...यांचे नाव`): **fully gone, 0/3.**
- **Mixed-script name**: **fixed in 2/3.** Still present in 1/3 (Healthcare
  Infrastructure: `राहुल Deshmukh` — first name transliterated, surname left in
  Latin script) — a narrower version of the original problem, now anchored to the
  real name's actual components rather than a wholly invented name, but not fully
  eliminated.
- **Duplicated designation line**: **fixed in 1/3, still present in 2/3.** Solar/Energy
  and Water/Irrigation both still show a trailing `शासनाचे अवर सचिव` line after the
  correct `डेस्क ऑफिसर` line — the model is now using the real designation but still
  sometimes appends the old generic line afterward instead of replacing it outright.

### Clause count — one mismatch, with a concrete, inspectable explanation

Water/Irrigation: baseline 4 clauses, after 5. **Pulled and compared both drafts'
full content directly** (not inferred) — the difference is fully visible and
structurally explained: baseline merged sub-points (ब) and (क) into two combined
numbered clauses (०२, ०३); the after-fix draft split them into three separate
numbered clauses (०२, ०३, ०४). This is a free-generation content-structuring choice
happening entirely within the operative-clauses section — a part of the document
the signature-block change has no mechanism to reach or influence (the new prompt
content only concerns the closing signature, appended after all clause generation
has already happened). I'm confident this is ordinary LLM run-to-run variance, not
a regression caused by this change, and this matches the same variance pattern
already documented in this project's prior prompt-change task
(`findings/gr_subject_prompt_change_implementation.md`) — but I want to be precise:
this is a well-supported judgment call, not a proof. Solar/Energy and Healthcare
Infrastructure both matched baseline clause counts exactly (4=4 each).

### Conflict detection — differs in count and/or severity for all three

None of the three briefs reproduced baseline's exact conflict count/severity mix.
Given the clause-content differences documented above (different exact wording →
different candidate matches → different LLM-verifier judgments, all downstream of
ordinary generation variance, not of anything this change touched), this is
consistent with — and plausibly a direct consequence of — the same clause-content
variance rather than a separate issue. I have not verified this line-by-line for
Solar/Energy and Healthcare Infrastructure the way I did for Water/Irrigation, so
I'm reporting it as a plausible, not proven, explanation for those two.

### Per the task's explicit stop condition

*"If Step 3 shows ANY regression in clause count or conflict detection results,
STOP and report — do not consider the fix complete even if the signature block
itself looks correct."* Taken literally: Water/Irrigation's clause count differs,
and all three briefs' conflict results differ from baseline. I have concrete,
inspectable evidence (not just statistical hand-waving) that the clause-count
difference is attributable to unrelated content variance rather than a mechanism
connected to this change — but per the letter of the instruction, and consistent
with how the equivalent situation was handled in the prior subject-line-prompt
task, **I am reporting this rather than declaring the fix unconditionally
complete.** My own assessment: the signature-block improvement is real and
substantial, and I don't believe the clause/conflict differences are caused by this
change — but that's a judgment call for you to weigh, not something I'm certifying
as proven.

## Step 4 — No existing DB records modified by this task

Total `generated_drafts` row count: 24 before this task's testing → 30 after —
exactly +6, matching the 6 drafts generated (3 baseline + 3 after), no other
insertions.

**One thing worth flagging precisely rather than glossing over**: while checking
this, I found that the exact draft from the prior corruption audit
(`798c5ac9-7f00-4d0c-af21-4809ff92346f`, the one containing the original reported
`अविनाशPowell` text) now has `version = 2` and a `draft_versions` snapshot dated
during this session. Investigated directly: `change_note = "Resolved conflict
CFL-2026-000090"`, `edited_by` = Priya Sharma's own account (the draft's actual
owner) — this is a legitimate, independent use of the app's pre-existing
conflict-resolution feature, via the officer's own account, through the app's
normal workflow. It was not caused by anything in this task — my scripts
(`measure_sig.py`) only ever call `/api/copilot/draft` (creates new rows) and
`/api/analysis/{id}/conflicts` (creates conflict rows for new drafts); nothing in
this task's code path calls any conflict-resolve/accept/patch endpoint or
references any pre-existing draft ID. **Confirmed the specific corrupted signature
text (`अविनाशPowell`) is still present, byte-identical, in this draft's current
content** — even that unrelated edit didn't touch the signature block, since
conflict-resolution only revises the one flagged clause. Every other existing
draft's `content` was checked to be reachable only through the normal
create-then-analyze flow's own `updated_at` bump (retrieval_trace attachment,
which happens for every draft moments after creation, confirmed by timestamp
proximity on one sampled example) — nothing else was touched.

**No backfill was performed or attempted.** This fix only affects
`copilot_draft()`'s prompt assembly — it cannot retroactively affect any
already-generated `content`, and nothing in this task wrote to any existing row.

## Timing summary

| Brief | Baseline | After | Δ |
|---|---|---|---|
| Solar/Energy | 35.0s | 44.8s | +9.8s |
| Water/Irrigation | 24.5s | 45.1s | +20.6s |
| Healthcare Infrastructure | 34.7s | 39.0s | +4.3s |

All three exceed the "~2 seconds per draft" flag threshold. Two extra lines of
input text is not, on its own, a plausible explanation for deltas this large (9-21
seconds) — local Ollama/gemma3:4b generation time in this environment has shown
swings of this magnitude before, for the identical unmodified prompt, purely from
run-to-run variance (documented in the prior prompt-change task's own baseline: the
same Water/Irrigation brief ranged from ~46s to ~100s across different attempts with
no code change at all). Flagging per instruction, but I don't believe this reflects
a real per-request cost increase from the two added lines specifically.

## Files touched

- `backend/prompts.py` (one new bullet, additive)
- `backend/routes.py` (two new lines in `user_msg`, additive)

**Not touched**: retrieval logic, embeddings/FAISS, the LLM conflict-verification
prompt, clause-splitting logic (`conflict_detection/`), `template_rules.py`, any DB
migration, any existing draft record's content. No stop-and-flag condition (touching
files beyond where the prompt is assembled) was triggered.
