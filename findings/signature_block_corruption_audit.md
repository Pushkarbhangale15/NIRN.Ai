# Signature Block Corruption — Diagnostic Audit

**Diagnostic only. No code was touched — every finding below comes from real DB
queries and reading existing files.**

## Grounding — confirmed in real stored data

Found the **exact draft** that produced the reported string:
`generated_draft_id = 798c5ac9-7f00-4d0c-af21-4809ff92346f` (Higher and Technical
Education Department, brief: a scholarship scheme for economically weaker
technical-degree students, drafted by officer **Priya Sharma**, Section Officer).
Its stored `content` signature block, verbatim (three separate lines in storage —
reads identically to the reported string once flattened):
```
अविनाशPowell
अवर सचिव यांचे नाव
शासनाचे अवर सचिव
```

**This is not an isolated one-off.** Searched all 23 `generated_drafts` rows in the
DB directly:

- **4 of 23 (~17%)** contain the literal leftover-text marker `यांचे नाव` verbatim:
  `2045ee3e`, `541a7499`, `6ee059fb`, `798c5ac9`.
- **2 more (`4a0f8772`, `428e4123`)** — identical content, generated twice —  show a
  related but distinct variant: `अवर सचिवचे नाव: श्री. अरविंदKumar Sharma` (a
  colon-suffixed descriptive label, PLUS a mixed-script name jammed exactly like the
  reported bug: `अरविंदKumar` with no space).
- So **at least 6 of 23 (~26%)** show some form of this failure family. Rate is
  inherently fuzzy because this is non-deterministic LLM output, confirmed directly:
  two near-identical WFH-policy briefs for the same department produced one clean
  signature (`7b91e987`/`7c9e6f3f`: `श्री. अविनाश पाटील` / `शासनाचे अवर सचिव` — correct,
  clean, no artifacts) and one corrupted one (`6ee059fb`, same brief pattern) —
  **same prompt shape, different outcome, same session.** This is not tied to a
  specific brief or department; it's sampling variance.

## Is it LLM-generated, template-substituted, or both?

**Entirely (a) — LLM-generated.** Confirmed three independent ways:

1. **The prompt sent to the model has no name data to substitute from at all.**
   Read `routes.py`'s `copilot_draft()` `user_msg` construction (lines ~1166-1177):
   it contains only `User Prompt`, `Issuing Department`, `Language`,
   `Generation Date`, `Official Standard Phrases`, and `Retrieved Context`. No
   officer name, no designation, nothing signature-related. There is no
   placeholder-substitution step anywhere in this path — the model is 100%
   inventing the entire signature block, name included, from nothing.
2. **Genuine variation across drafts** — different invented names each time
   (`अविनाश कोकरे`, `अरविंद Sharma`, `अनिल कुंभार`, `अविनाश पाटील`, `अविनाशPowell`,
   `अरविंदKumar Sharma`), sometimes clean, sometimes corrupted, for similar or
   identical briefs. A template-substitution bug would produce the *same* broken
   output deterministically; this doesn't.
3. **There IS a real name-substitution mechanism in this codebase — but it's a
   completely separate code path that never touches `content`.**
   `backend/export_docx.py`'s `_add_signature_block()` takes real
   `officer_name`/`officer_designation` (sourced from `row.officer.name` /
   `row.officer.designation` — real, admin-configured `Officer` table columns,
   confirmed to exist and be populated) and renders a correct signature — but only
   when exporting to **DOCX**. It runs *after* `_render_html_body()` renders the
   draft's own `content` (which still has the LLM's own garbled attempt embedded in
   it as ordinary body text). A DOCX export of one of these corrupted drafts would
   show **both**: the garbled LLM-invented line as part of the body, followed by a
   second, correct, real-officer-name signature block appended afterward. This
   substitution mechanism has no connection whatsoever to what the model itself
   writes, or to what's stored in `content`/shown in the TipTap editor.

## Root cause, per symptom (three separate causes, not one bug)

### 1. Garbled/mixed-script name (`अविनाशPowell`, `अरविंदKumar`)

`COPILOT_DRAFT`'s template gives the model a bracketed placeholder —
`[अधिकाऱ्याचे नाव]` (Marathi) / `[Officer Name]` (English) — with **no instruction
anywhere about what script or format the invented name should take**, and (per
above) no real name to draw from. Checked the `HALLUCINATION POLICY` section, which
covers unknown department names and GR numbers explicitly, but has no equivalent
rule for officer names. With nothing constraining it and nothing to substitute, the
small local model (gemma3:4b) sometimes writes a clean Marathi name, sometimes
switches to an English-script surname mid-name, and sometimes drops the space
between the Devanagari and Latin runs entirely, producing the jammed
`अविनाशPowell`/`अरविंदKumar` pattern. This is a prompt-guidance gap, not a
parsing/substitution bug.

### 2. Leftover placeholder-like text (`अवर सचिव यांचे नाव`, `अवर सचिवचे नाव:`)

**This is not literal placeholder leakage** — I checked `prompts.py` directly: the
exact string `यांचे नाव` does not appear anywhere in `COPILOT_DRAFT`. What's
happening instead is the model **paraphrasing the placeholder concept in free
Marathi prose** (roughly "[the] Under Secretary's name") rather than either
substituting a real value or leaving the bracketed placeholder intact. It's a novel
hallucination, not a stuck substitution.

**Why the existing safety net doesn't catch it**: `routes.py` already retries once
if `template_rules.find_placeholder_leaks()` finds unresolved placeholders (visible
in `backend.log` as `"Draft contained unrendered placeholders ['[अधिकाऱ्याचे नाव]']"`
warnings elsewhere in this session's own test runs — so the retry mechanism
does work for literal bracket leaks). But `find_placeholder_leaks()`
(`template_rules.py`) only matches bracketed patterns —
`_PLACEHOLDER_PATTERNS` is `\[DD Month,?\s*YYYY\]`, `TODO`, `FIXME`, code fences, and
`\[[^\]\n]{1,80}\]` (any bracketed text). `अवर सचिव यांचे नाव` has no brackets at all,
so this check **provably cannot and does not flag it** — confirmed by reading the
regex directly, not inferred. These drafts sailed through with a plain 200, no
retry triggered.

### 3. "अवर सचिव" appearing twice

**Same root cause as #2, not an independent bug.** There are not two separate
designation-insertion sources to deduplicate — there's exactly one LLM output. What
happens is the model inserts its extra paraphrase artifact line (which itself
happens to contain the word "अवर सचिव" as part of its own phrasing) *adjacent to* the
correctly-templated `शासनाचे अवर सचिव` line, rather than *instead of* it. Confirmed by
position: in `6ee059fb` the artifact line sits *between* the name and the correct
designation line; in `798c5ac9` it sits *after* the name and *before* the correct
designation line; in `541a7499` it sits *before* the name entirely. The artifact's
position relative to the other lines varies (further evidence of free-generation
noise, not a fixed template bug), but in every case it's one extra hallucinated line
carrying the word "अवर सचिव" a second time — not two independent sources.

## Connection to the single-admin/user-management setup

**Yes — this is the most concrete finding.** Real, admin-configured signatory data
already exists for every officer (`Officer.name`, `Officer.designation`, set at
account-creation time via the Admin dashboard — same table/fields I traced in an
earlier session's grounding work). For the exact draft matching the reported bug,
the real drafting officer was **Priya Sharma, Section Officer** — a completely
different name, in a completely different script convention, than the fabricated
`अविनाशPowell`. This isn't a failed lookup or fallback — **there is no lookup at
all**. `officer.name`/`officer.designation` are available in `copilot_draft()`'s own
scope (the `officer: Officer = Depends(get_current_officer)` dependency already
carries them) but are simply never included in `user_msg`. The real data was sitting
one line away and was never wired in.

## Observation (not implemented — diagnostic only, per scope)

Two things stood out as low-risk *detection* improvements, noted without touching
anything:
- `_PLACEHOLDER_PATTERNS` could be extended with a pattern for this specific
  paraphrase family (e.g. `.{0,15}यांचे नाव`) so the existing, already-working
  retry-once mechanism would at least catch and retry generations like these three,
  the same way it already catches literal `[...]` leaks. This would not fix the
  underlying cause (the model still has no real name to draw from, so a retry could
  produce a different but equally fabricated/garbled name) — it would only make the
  known-bad ones retry instead of shipping.
- More fundamentally: since `officer.name`/`officer.designation` are already
  in-scope, unused local variables at the exact point `user_msg` is built, actually
  including them (and instructing the model to use them verbatim rather than
  inventing anything) looks like it would eliminate the root cause for symptoms #1
  and #2 entirely, not just detect them after the fact — but that's a prompt/logic
  change, explicitly out of scope for this diagnostic task, so noting only.

## Files read during this investigation (nothing modified)

`backend/prompts.py`, `backend/routes.py`, `backend/template_rules.py`,
`backend/export_docx.py`, plus direct `psql` queries against `generated_drafts` and
`officers`. No stop-and-flag was triggered — this stayed fully within read-only
inspection, no code change was needed to complete the diagnosis.
