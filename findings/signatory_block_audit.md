# Signatory Block Audit — Language Mismatch + Alignment Defect

**Status: Stage 1 (grounding) complete. No code modified. Two open questions block Stage 2 — see "Before Stage 2" at the bottom.**

## 1. Where officer name/designation are sourced

- `Officer.designation` (`backend/db/models.py:143`) is a single `String(120)`, nullable, **not language-keyed**. No Marathi/English variant fields exist on the model.
- It is **free text**, not a fixed enum: `OfficerCreate`/`OfficerUpdate` (`backend/schemas.py:317-330`) accept any string ≤120 chars via the admin officer-management endpoints (`backend/admin_routes.py:73-119`). An admin can set it to literally anything.
- Current live values (from DB, `officers` table): `"Deputy Secretary"`, `"Section Officer"`, `"Desk Officer"` — all English, all seeded via `backend/seed.py:72,82,92`.
- **No Marathi designation mapping/lookup exists anywhere in the codebase, used or unused.** The only Marathi designation text found is:
  - `backend/prompts.py:159` — a single hardcoded example in the Marathi format template: `शासनाचे अवर सचिव` ("Under Secretary to Government").
  - `backend/template_rules_marathi.py:246` — a **validation regex** (`सचिव|उप सचिव|सह सचिव|प्रधान सचिव|अपर मुख्य सचिव|अवर सचिव`) used only to check *that some* designation-like word is present in the closing block — not a translation table, and it doesn't even cover "Section Officer" (कक्ष अधिकारी) or "Desk Officer".
- `backend/routes.py:1205` builds the LLM prompt input as `f"- Signing Officer Designation: {officer.designation or 'Under Secretary to Government'}"` — the raw DB string, unconditionally, regardless of draft language.
- `backend/prompts.py:210-218` then instructs the LLM to use that value "EXACTLY, verbatim... NEVER invent a different name or designation." **This instruction is in direct tension with the same prompt's Marathi-only-script requirement** — for a Marathi draft, satisfying "verbatim English string" and "Devanagari only" is mutually exclusive by construction. See §4 for evidence the LLM resolves this inconsistently (sometimes verbatim-English, sometimes silently self-translated to a different value than what was given).

## 2. DOCX export path (`backend/export_docx.py`)

Traced `generate_gr_docx()` (line 381) end to end. Two independent code paths both touch the signature block, and they run **sequentially on the same document**, producing a genuine duplicate:

**Path A — inline, via the LLM's own generated text** (`_render_html_body`, line 417, calling `_plain_text_to_paragraph_html` for unedited drafts since `row.content` is raw LLM plain text until an officer saves a Tiptap edit):
- This function has **no special-casing at all** for the closing/signature block — it just splits on blank lines and merges consecutive non-blank lines into one paragraph, rendered with `_start_paragraph(style="body")`, which sets `WD_ALIGN_PARAGRAPH.JUSTIFY` (`export_docx.py:123-124`).
- Result: **even the closing line itself** ("महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.") is JUSTIFY-aligned, not right-aligned, in this path. The name+designation line (no blank line between them in the LLM's own template — see `prompts.py:157-159`) merge into **one JUSTIFY paragraph**, e.g. `"Priya Sharma Section Officer"`.

**Path B — a second, explicit trailer block** (`_add_signature_block`, line 341, called at line 418 — *after* `_render_html_body`, i.e. after the LLM's own प्रत/copy-to list has already been rendered):
- Appends `(name)` bold-right, `designation` right, `"महाराष्ट्र शासन"` bold-right — each its own paragraph, correctly right-aligned.
- Sourced from `officer_designation` (the DB field, English-only), **independently of whatever the LLM already wrote inline** in Path A.

**Verified empirically** — called the real, unmodified `generate_gr_docx()` directly (not a replica) with a representative Marathi draft body and inspected `word/document.xml`:

```
[6] align=both   text='महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.'   <- should be right, is JUSTIFY
[7] align=both   text='Priya Sharma Section Officer'                          <- Path A, misaligned + wrong language
[8] align=both   text='प्रत, १. संचालक... २. निवड फाईल.'
[9] align=right  text='(Priya Sharma)'                                        <- Path B, duplicate #1
[10] align=right text='Section Officer'                                       <- Path B, duplicate #2
[11] align=right text='महाराष्ट्र शासन'
```

**The DOCX currently renders the officer's name and designation twice** — once misaligned (Path A, JUSTIFY, immediately after the closing line as the LLM wrote it), once correctly right-aligned but in the wrong document position (Path B, appended *after* the प्रत list, which is not where a signature block belongs relative to a distribution list). This is a real defect beyond what the task description named, but squarely inside the stated scope (DOCX export formatting).

## 3. PDF export path (`frontend/src/utils/pdfExport.js` + `frontend/src/utils/grFormat.js`)

**Does not have independent template code — it reuses `convertGRToHTML()`'s output as-is** (`pdfExport.js:588-593`), which is the exact same HTML the Tiptap editor holds and displays. A code comment there notes an *earlier* version built a second, separate header/signature block and that this "previously produced a duplicated header" — so the duplication problem existing in DOCX today was already hit and deliberately avoided for PDF by not re-implementing the signature block a second time.

So PDF has **no duplication**, but **the same alignment defect as the live editor** (they share `convertGRToHTML`, `frontend/src/utils/grFormat.js:6`):
- Line-classification regex (`grFormat.js:73`) treats a line as "closing/signatory" (→ right-aligned own `<p>`) only if it matches `closingRegex` OR (is within the last 5 lines AND contains `सचिव`/`Secretary`/`कार्यासन`/`Officer`/starts with `(`).
- The closing line itself matches (`आदेशानुसार व नावाने` / `Governor of Maharashtra`) → correctly right-aligned.
- **The name-only line (e.g. "Priya Sharma") matches none of these patterns** → falls through to the generic body-paragraph rule (`grFormat.js:89-90`) → gets merged into a `text-align: justify` paragraph.
- **The designation line matches** (contains "Officer"/"Secretary"/"सचिव") → gets its own right-aligned `<p>`.
- Net effect: the closing line and the designation both render right-aligned as separate paragraphs, but the **name sits in a third, justify-aligned paragraph in between them** — visually disjointed, not "one right-aligned block."
- This was already flagged, unfixed, as an aside in an earlier unrelated task (`findings/llm_architecture_context_window_pdf_alignment.md`, Part D closing note): *"the known signatory-name line-break issue is visible... name left-aligned, designation right-aligned, visually disjointed."* Today's audit traces it to its exact root cause in `grFormat.js`.

## 4. Live evidence — 3 real drafts, verbatim (pulled directly from `generated_drafts`)

**Marathi draft 1** (`705fbff9-d631-4201-861f-acb19206cca8`, officer Priya Sharma / DB designation "Section Officer"):
```
महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.

Priya Sharma
Section Officer

प्रत,
१. संचालक, उच्च शिक्षण संचालनालय.
२. सर्व राज्य विद्यापीठे.
३. निवड फाईल.
```
Designation "Section Officer" — English, inside an otherwise fully-Marathi document. Matches the DB value exactly (LLM followed the verbatim instruction here).

**Marathi draft 2** (`83a953e8-cd65-4800-b3c4-b2ca216a9a1f`, officer System Administrator / DB designation "Deputy Secretary"):
```
महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने.

System Administrator
Deputy Secretary

प्रत,
१. संबंधित विभाग प्रमुख, माहिती तंत्रज्ञान विभाग.
२. निवड फाईल.
```
Same defect, "Deputy Secretary" in English.

**English draft** (`3066633d-6c3c-49c0-be41-a4ca3c561f08`, officer System Administrator / DB designation "Deputy Secretary") — this one has actually been through a Tiptap save, so this is the *real* `convertGRToHTML`-produced HTML an officer sees/exports today:
```html
<p style="text-align: right;"><strong>By order and in the name of the Governor of Maharashtra.</strong></p>
<p style="text-align: justify;">Shri Sanjay Kumar Under Secretary to Government</p>
```
Two things here:
1. **Alignment defect confirmed live in production-saved content**, exactly as traced in §3 — closing line right-aligned, name+designation merged into one un-bold, justify-aligned paragraph.
2. **Unprompted finding:** the name/designation shown ("Shri Sanjay Kumar", "Under Secretary to Government") match **neither** the actual officer of record (System Administrator / Deputy Secretary) **nor** any value that was ever in this database — the LLM appears to have used its own prompt-template example text verbatim instead of the injected `Signing Officer Name`/`Signing Officer Designation` values, in an English draft (so this isn't even a language-mismatch case — the "use exactly what's given" instruction was not followed at all here, independent of language). This means the designation-language fix in Stage 2 improves *what's supplied* to the LLM, but the existing evidence shows the LLM does not reliably use what's supplied in every case — worth keeping in mind, though it's a generation-reliability issue outside this task's stated scope (prompts.py is explicitly off-limits).

## Before Stage 2 — two things need your input, per the task's own instruction not to guess

**A. Confirmed Marathi designation terms.** No mapping exists in the codebase to draw from (§1). Proposed mapping, standard Maharashtra GAD administrative Marathi terms, for your confirmation before I hardcode them:

| English (current DB value) | Proposed Marathi |
|---|---|
| Deputy Secretary | उप सचिव |
| Section Officer | कक्ष अधिकारी *(also used as the task's own example)* |
| Desk Officer | कार्यासन अधिकारी |
| *(prompt's existing fallback)* Under Secretary to Government | शासनाचे अवर सचिव *(already used, unchanged)* |

Because `designation` is free text an admin can set to anything (§1), a hardcoded map can only cover these known current values — any future custom designation an admin enters would have no Marathi translation available and would need a defined fallback behavior (e.g., render as-is, or fall back to the generic "शासनाचे अवर सचिव"). Flagging this rather than deciding it myself.

**B. How to resolve the DOCX duplicate (§2).** The task scoped Stage 2 as "fix alignment" + "language-aware designation," but the duplicate itself needs an explicit decision, since removing it means changing which of the two existing code paths is treated as the source of truth:
- **Recommended:** stop the LLM's own inline text (Path A) from being treated as the final signature block — strip/detect it during `_plain_text_to_paragraph_html` (or upstream) so it isn't rendered, and let `_add_signature_block` (Path B, already correctly right-aligned) be the single source, moved to run immediately after the closing line rather than after the प्रत list.
- Alternative: keep Path A as the only signature block (drop Path B entirely) and fix its alignment/grouping instead, mirroring the PDF/editor approach (`convertGRToHTML`'s own line classifier) — but that classifier itself has the alignment bug per §3, so it would need the same fix as PDF anyway.

Both are viable; I have a lean but this changes document structure more than a pure "fix alignment" ask, so flagging for your call rather than assuming.

## Correction (post-implementation)

The Marathi designation mapping proposed above was wrong on one point: this audit said "no Marathi designation mapping exists anywhere in the codebase" — that's incorrect. `backend/data/glossary/office_designations.json` (25 entries, GR-sourced) plus `KnowledgeService.find_designation()` already existed and were missed here, despite `backend/knowledge/*.py` turning up in the initial grep. The implementation was corrected to use that real glossary instead of the hand-written map. "Deputy Secretary" and "Section Officer" resolve the same either way, but "Desk Officer → कार्यासन अधिकारी" (proposed and confirmed above) was never a sourced term — it isn't in the glossary and doesn't appear in the shipped fix; see `findings/signatory_block_fix_regression.md` for the corrected behavior.
