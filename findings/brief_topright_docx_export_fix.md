# Brief Block — DOCX Export Parity Fix

**Outcome: implemented and verified structurally against real exports. Real brief
text now sourced server-side (already available, no new field needed), unlabeled,
right-positioned, 4-words-per-line, and justified via genuine native Word
justification — no measurement workaround needed, unlike the editor's own fix for
the same visual goal.**

## Grounding

### 1. Real brief text — already available server-side, no new field needed

`generated_drafts.brief` is a real, existing DB column (confirmed via `\d
generated_drafts`), populated with the officer's actual input text at generation
time (`brief=payload.prompt` in `routes.py`, untouched by this task). `row.brief`
is already loaded by `drafts_repo.get_draft_by_id()` (a plain `select(GeneratedDraft)`,
no column restriction) — the exact same field the frontend tasks used. **No backend
change beyond wiring this existing field through was needed**, so the grounding
step's stop condition didn't trigger.

### 2. Re-read the four prior frontend findings docs

Confirmed the exact visual target: unlabeled, bold, right-positioned block, above
the masthead, broken into groups of at most 4 words, with every full group
justified to equal width and the trailing partial group left at its natural width
(still right-flush, not stretched).

### 3. Read `_add_subject()` (and its only caller) before changing anything

Confirmed via `grep` across `backend/`: `_add_subject()` has **exactly one call
site**, inside `generate_gr_docx()` — no other usage to worry about breaking. The
old implementation: one paragraph, left-aligned (Word's default), a bold
`"Subject: "`/`"विषय: "` run followed by a bold `title` run — `title` being the
synthesized `"Draft GR: " + prompt[:50]` label used elsewhere (drafts list,
dashboard), not the real brief.

## Exact change

**Before** (`_add_subject`, left-aligned, labeled, synthesized title):
```python
def _add_subject(document: Document, title: str, is_marathi: bool) -> None:
    p = document.add_paragraph()
    label = "विषय" if is_marathi else "Subject"
    run_label = p.add_run(f"{label}: ")
    _set_run_font(run_label, size_pt=12, bold=True)
    run_title = p.add_run(title)
    _set_run_font(run_title, size_pt=12, bold=True)
```

**After** (right-positioned, unlabeled, real brief, 4-words-per-line, justified):
```python
BRIEF_WORDS_PER_LINE = 4

def _add_subject(document: Document, brief: Optional[str], is_marathi: bool) -> None:
    if not brief or not brief.strip():
        return  # No brief (OCR-uploaded drafts) -- nothing to show.

    words = brief.strip().split()
    word_groups = [words[i:i + BRIEF_WORDS_PER_LINE] for i in range(0, len(words), BRIEF_WORDS_PER_LINE)]

    p = document.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.left_indent = Inches(3.0)

    for i, group in enumerate(word_groups):
        if i > 0:
            p.add_run().add_break()
        run = p.add_run(" ".join(group))
        _set_run_font(run, size_pt=12, bold=True)
```

Also: `generate_gr_docx()`'s now-unused `title` parameter was removed (it had no
other use inside the function — confirmed by `grep`), replaced with `brief:
Optional[str]`; the route now passes `brief=row.brief` instead of `title=row.title`;
and — **a real placement bug I caught and fixed before finalizing** — the call to
`_add_subject()` was moved to run *before* `_add_header_block()`, not after. The old
code's order (header, then subject) was correct for a labeled line following the
masthead, but wrong for a block that's now supposed to sit *above* the masthead,
matching the editor/PDF. Verified via a real export that this was in fact rendering
in the wrong position before the reorder (see verification below) — this wasn't
theoretical, I generated a DOCX, inspected it, saw the brief block sitting after the
centered masthead paragraphs, and corrected it.

## Justification: full native Word justify, no workaround needed

Investigated `WD_ALIGN_PARAGRAPH.JUSTIFY` applied to a paragraph containing forced
line breaks first, as instructed — and it works completely, with no caveats. This
codebase's *own existing code*, in this exact file, already documents the relevant
Word behavior: `_plain_text_to_paragraph_html()`'s docstring describes Word
stretching every forced-break line in a justified paragraph to fill the paragraph's
width as something that had to be specifically *avoided* for body text (it was
originally an unintended bug — "text scattered all over the page"). For the brief
block, that exact same behavior is precisely what's wanted, so it's used
deliberately here.

This means, unlike the editor's own fix for the identical visual goal (which needed
a custom TipTap extension plus a runtime `getBoundingClientRect()` measurement pass
— see `brief_topright_justify_english_fix_v2.md` — because CSS's `text-align:
justify` does *not* stretch forced-break lines the way Word does), **the DOCX
version achieves genuinely equal-width lines using nothing but native Word
layout** — no measurement, no estimation, no approximation, no custom code beyond
grouping words and inserting breaks. `paragraph_format.left_indent = Inches(3.0)`
narrows the paragraph so JUSTIFY's target width is roughly the right half of the
6.02"-wide text column (page width 8.27" − 1.25" left margin − 1" right margin),
with the right edge staying at the normal page margin — giving the same
right-positioned placement as the editor's block, without needing separate
right-indent logic.

**One documented, expected difference from the editor's JS version**: Word's
native JUSTIFY always exempts the paragraph's true *last* line, full stop,
regardless of its word count. The editor's custom JS logic instead exempts a group
only when it has *fewer* than 4 words (so a full-4-word group that happens to be
last still gets justified there). This is a genuine, minor divergence between the
two implementations, not a bug — flagging it as the one deliberate behavioral
difference, since it comes from relying on Word's own real justification engine
rather than reimplementing custom last-line logic to match the JS version's exact
edge-case choice.

## Verification — real exports, structurally inspected

Generated two real drafts through the live pipeline (fresh English brief: *"Revised
grant allocation for higher education research labs in state universities"*; and a
real, previously-generated Marathi brief), exported both as DOCX via the actual
`POST /api/export/docx` endpoint, then inspected the results with `python-docx` and
by unzipping and reading the raw `word/document.xml` — this file's own established
verification method (see its "How this was verified" section), since no copy of
Word is available in this environment either.

**Paragraph-level (`python-docx`), both exports — first paragraph in the document:**
```
English: align=JUSTIFY, left_indent=2743200 EMU (= 3.0in), text=
  'Revised grant allocation for\nhigher education research labs\nin state universities'
Marathi: align=JUSTIFY, left_indent=2743200 EMU (= 3.0in), text=
  'माहिती तंत्रज्ञान विभागातील कर्मचाऱ्यांसाठी\nवर्क फ्रॉम होम व\nलवचिक कामाच्या तासांचे धोरण'
```
Confirms: real brief text (not the synthesized title), no label, 4-words-per-line
grouping correct in both scripts (including the Marathi brief's embedded English
words "वर्क फ्रॉम होम", confirming script-agnostic splitting same as the editor),
and it's genuinely the *first* paragraph in the document — above the masthead.

**Raw OOXML** (`word/document.xml`), English export's first paragraph:
```xml
<w:p><w:pPr><w:ind w:left="4320"/><w:jc w:val="both"/></w:pPr>
  <w:r><w:rPr><w:b/>...<w:rFonts .../></w:rPr><w:t>Revised grant allocation for</w:t></w:r>
  <w:r><w:br/></w:r>
  <w:r><w:rPr><w:b/>...</w:rPr><w:t>higher education research labs</w:t></w:r>
  <w:r><w:br/></w:r>
  <w:r><w:rPr><w:b/>...</w:rPr><w:t>in state universities</w:t></w:r>
</w:p>
```
`w:ind w:left="4320"` = 4320 twentieths-of-a-point = 3.0in, matching the Python
setting exactly. `w:jc w:val="both"` is Word's OOXML value for justify. Each
word-group is bold (`w:b/`), all four `w:rFonts` slots set (this file's own
Devanagari-safety convention, applied consistently regardless of script). The
break structure (`<w:r><w:br/></w:r>` between text runs) is structurally identical
to the pattern this same file's `_DocxHtmlBuilder` already uses elsewhere for
`<br>` handling — a proven, already-working mechanism in this codebase, not a new
untested one. The trailing partial line has no break after it, so it's Word's true
last line and won't be stretched.

**Rest of the document unaffected**: dumped all paragraphs — masthead
(centered, now paragraphs 1-4, correctly following the brief block), the draft's own
body content, and the signature block (`(System Administrator)` / `Deputy
Secretary` / `महाराष्ट्र शासन`, right-aligned) are all present and unchanged, just
shifted down by one paragraph position as the natural, correct consequence of the
brief block now coming first.

**What I could not verify**: actual rendering fidelity in Microsoft Word itself —
no copy is available in this environment, same limitation this file's own author
already documented for the Devanagari font work. The structural checks above (OOXML
inspection, matching this codebase's own pre-established, documented understanding
of how Word handles forced-break justification) give high confidence, but this is
not a substitute for opening the file in Word.

## DOCX vs. PDF comparison

Both now source the same real brief text, use the same 4-words-per-line grouping
rule, and position the block above the masthead on the right side. The
*justification mechanism* differs (Word-native `JUSTIFY` + indent for DOCX vs. a
JS-driven `getBoundingClientRect()` measurement + custom TipTap extension for
PDF/editor), but this is because DOCX and CSS have fundamentally different
justification semantics for forced-break lines, not because of any interoperability
gap — the *visual result* both are aiming for is the same. The one known, minor
behavioral difference is the last-line exemption rule described above (Word: always
the true last line; JS: only when word count < 4).

## Confirmed out of scope, untouched

- Draft generation, `prompts.py`, parsing, conflict detection — no file in any of
  those areas touched.
- The TipTap editor (`DraftViewer.jsx`) and PDF export (`pdfExport.js`) — neither
  file touched by this task.
- The signature-block investigation/fix work (`_add_signature_block`,
  `routes.py`'s officer-name-in-prompt change) — untouched; `_add_signature_block`
  wasn't referenced or modified.

## Files touched

- `backend/export_docx.py` only (`_add_subject()` rewritten, `generate_gr_docx()`'s
  parameter and call-order updated, the route's call site updated to pass `brief`
  instead of `title`).
