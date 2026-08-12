# Signatory Block Fix — Regression Check

**Status: Stage 2 fix implemented and verified against the same 3 real drafts pulled in Stage 1. No unintended changes elsewhere in the document.**

See `findings/signatory_block_audit.md` for the Stage 1 grounding this fix is based on.

## What changed

- `backend/template_rules.py` — added `resolve_designation(designation, is_marathi)`. **Correction from the original plan:** the initial implementation used a hand-written map (`Deputy Secretary → उप सचिव`, `Section Officer → कक्ष अधिकारी`, `Desk Officer → कार्यासन अधिकारी`, which you confirmed). While verifying the running backend after restart, its startup log ("Knowledge Base ... 25 designations") surfaced `backend/data/glossary/office_designations.json` — a real, GR-sourced glossary of 25 English/Marathi designation pairs, plus an existing `KnowledgeService.find_designation()` lookup already used elsewhere (e.g. `find_department()` in routes.py) — that Stage 1 grounding missed despite `backend/knowledge/*.py` appearing in the initial file search. `resolve_designation()` now calls `find_designation()` against that authoritative source instead. Two consequences: "Deputy Secretary" and "Section Officer" resolve identically to what you confirmed (उप सचिव / कक्ष अधिकारी — both are in the real glossary), but **"Desk Officer" is not in the glossary at all** — "कार्यासन अधिकारी" was never a sourced term, it was invented for the hand-written map. It now correctly falls through to the generic fallback (`शासनाचे अवर सचिव`) like any other unmapped designation, rather than emitting an unverified translation.
- `backend/routes.py` — the LLM prompt's `Signing Officer Designation` input now goes through `resolve_designation()` before being handed to the model, so the value the LLM is told to use verbatim is already in the correct script for the draft's language.
- `backend/export_docx.py` — replaced the duplicate-producing structure (LLM's own inline closing+signature text rendered as a JUSTIFY body paragraph, *plus* a separately-appended right-aligned trailer after the प्रत list) with a single path: `_split_off_signature()` cuts the closing-line-through-designation text out of the content before body rendering (handles both raw plain text and Tiptap-saved HTML), and the new `_add_closing_and_signature_block()` renders the closing line + `(name)` + designation — resolved via `resolve_designation()` — as one right-aligned block in the correct document position (immediately after the operative clauses, immediately before प्रत). The old `_add_signature_block()` is removed, not left behind.
- `frontend/src/utils/grFormat.js` — `convertGRToHTML()`'s line classifier now tracks an `inSignatoryBlock` state starting at the closing-benediction line and ending at the next known heading (प्रत,/Copy to:/etc.), instead of relying on each line individually matching a designation keyword. This is what both the Tiptap editor and PDF export render from, so both get the same fix.

## Before / after — same 3 drafts as Stage 1

**MR1** (`705fbff9-d631-4201-861f-acb19206cca8`, Priya Sharma / DB designation "Section Officer"):

| | Before | After |
|---|---|---|
| Closing line | DOCX: JUSTIFY. PDF/editor: right (already correct) | Right-aligned in both |
| Name | DOCX: merged into one JUSTIFY paragraph with designation. PDF/editor: JUSTIFY (fell through the old keyword check) | Own right-aligned paragraph, directly under the closing line |
| Designation | "Section Officer" (English, in a Marathi document) | "कक्ष अधिकारी" (Marathi) |
| Occurrences (DOCX) | **2** (inline + trailer, trailer misplaced after प्रत) | **1**, correctly positioned before प्रत |

**MR2** (`83a953e8-cd65-4800-b3c4-b2ca216a9a1f`, System Administrator / DB designation "Deputy Secretary"): identical pattern — designation now renders "उप सचिव" instead of "Deputy Secretary"; DOCX duplicate eliminated; name/designation right-aligned directly under the closing line in DOCX, PDF, and the editor.

**EN** (`3066633d-6c3c-49c0-be41-a4ca3c561f08`, System Administrator / DB designation "Deputy Secretary", drawn from actual Tiptap-saved HTML):

| | Before | After |
|---|---|---|
| Closing line ("By order...") | DOCX: JUSTIFY (Path A had no right-align logic at all, even for the closing line itself). PDF/editor: already right | Right-aligned in both |
| Name + designation | DOCX: one un-bold JUSTIFY paragraph, "System Administrator Deputy Secretary". PDF/editor: name fell into a JUSTIFY paragraph, designation got its own right-aligned paragraph — split across 2 alignment styles | One right-aligned block: name, then designation, directly under the closing line |
| Designation script | English (correct — English draft) | Unchanged: "Deputy Secretary" (English drafts are not remapped, only Marathi ones are) |
| Occurrences (DOCX) | **2** | **1** |

Verified directly against the real, unmodified `generate_gr_docx()` and `convertGRToHTML()` functions (not replicas) — DOCX via `python-docx` re-opening the generated file and inspecting each paragraph's raw `<w:jc>` alignment value and text; PDF/editor via Node, calling the actual `grFormat.js` module.

## Confirming nothing else changed

Same before/after DOCX paragraph dump for MR1, full document:

```
[0] align=right  चाचणी                                         <- subject line, unchanged
[1] align=center महाराष्ट्र शासन                                 <- header, unchanged
[2] align=center Government of Maharashtra                      <- header, unchanged
[3] align=center Higher and Technical Education Department      <- header, unchanged
[4] align=center शासन निर्णय क्रमांक: ... दिनांक: ...             <- header, unchanged
[6] align=both   शासन निर्णय: पार्श्वभूमी परिच्छेद उदाहरण.        <- body, unchanged
[7] align=both   ०१./०२./०३. operative clauses                  <- body, unchanged
[8] align=right  महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने. <- FIXED (was JUSTIFY/duplicated)
[9] align=right  (Priya Sharma)                                 <- FIXED (was JUSTIFY, merged with designation)
[10] align=right कक्ष अधिकारी                                    <- FIXED (was English "Section Officer")
[11] align=right महाराष्ट्र शासन                                 <- unchanged (already existed in the trailer)
[12] align=both  प्रत, १./२./३. copy-to list                     <- unchanged, now correctly positioned AFTER signature
```

Header block, references section, and operative-clause body paragraphs are byte-identical in content and alignment to the Stage 1 baseline for all 3 drafts — only the closing-line-through-designation span changed. The प्रत/copy-to list content itself is untouched; only its position relative to the (now-singular, correctly-placed) signature block changed, which is the intended structural fix.

`prompts.py`, conflict detection, retrieval, and embeddings were not touched, per the task's explicit constraint.

## Known, pre-existing, out-of-scope gap (not touched)

`backend/template_rules.py`'s `_check_mop010_signatory_block` and `backend/template_rules_marathi.py`'s `_check_mr009_signature_block` (MOP-010 / MOP-MR-009 compliance checks) only recognize designations containing "secretary"/सचिव. They did **not** recognize "Section Officer"/"Desk Officer" before this fix either — this is a pre-existing gap this task didn't introduce, and now also doesn't recognize "कक्ष अधिकारी"/"कार्यासन अधिकारी". Flagging since it's adjacent, but out of the stated scope (signature block generation and export formatting, not template compliance rules) — left untouched.

## Not done, per explicit instruction

No PDF rendered as part of this verification (Markdown/JSON findings only, per the task). The PDF *rasterization* path itself (html2canvas sizing options fixed in an earlier task, `findings/llm_architecture_context_window_pdf_alignment.md` Part D) was not touched by this fix — only the upstream HTML string `convertGRToHTML` produces changed, which was verified directly via Node without a full render.
