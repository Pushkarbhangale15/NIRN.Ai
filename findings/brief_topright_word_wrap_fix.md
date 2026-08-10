# Brief Block — Fixed 4-Words-Per-Line Wrapping

**Outcome: implemented. One file touched, scoped entirely to `buildBriefBlockHtml()`
in `DraftViewer.jsx`.**

## Grounding — confirmed before changing anything

Re-read the current implementation. It was:
```js
const buildBriefBlockHtml = (briefText) => {
  if (!briefText || !briefText.trim()) return '';
  const lines = briefText.split('\n').map(escapeHtml);
  return `<p style="text-align: right; max-width: 50%; margin-left: auto;"><strong>${lines.join('<br>')}</strong></p>`;
};
```
Confirmed: it only ever split on the officer's own embedded newlines (`\n`), and
relied entirely on `max-width: 50%` + `margin-left: auto` (box-width constraint) +
`text-align: right` for wrapping — line breaks were a browser reflow side-effect of
available width, not something the code controlled directly. Matches the task's
description exactly.

## Exact change

**Before:**
```js
const buildBriefBlockHtml = (briefText) => {
  if (!briefText || !briefText.trim()) return '';
  const lines = briefText.split('\n').map(escapeHtml);
  return `<p style="text-align: right; max-width: 50%; margin-left: auto;"><strong>${lines.join('<br>')}</strong></p>`;
};
```

**After:**
```js
const BRIEF_WORDS_PER_LINE = 4;

const buildBriefBlockHtml = (briefText) => {
  if (!briefText || !briefText.trim()) return '';
  const wordChunkedLines = briefText.split('\n').flatMap((line) => {
    const words = line.trim().split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += BRIEF_WORDS_PER_LINE) {
      chunks.push(words.slice(i, i + BRIEF_WORDS_PER_LINE).join(' '));
    }
    return chunks;
  });
  const lines = wordChunkedLines.map(escapeHtml);
  return `<p style="text-align: right; overflow-wrap: break-word;"><strong>${lines.join('<br>')}</strong></p>`;
};
```

Each of the officer's own original lines (if the brief has embedded newlines from
the input textarea) is handled independently — split into words, regrouped into
chunks of exactly `BRIEF_WORDS_PER_LINE` (4), each chunk becomes one `<br>`-separated
line. A brief with no embedded newlines (the common case) is just one long word
stream chunked straight through.

## Verification — ran the real logic against real/representative text, not asserted

Copied the exact function (matching the live file) into a Node script and ran it
against five cases:

**Typical (real generated draft's actual brief, 12 words):**
```
Establish a helpline number     (4 words)
for farmers to report           (4 words)
crop damage due to              (4 words)
unseasonal hailstorms           (2 words)
```
Every line ≤ 4 words. ✓

**Short (3 words total — fewer than one full group):**
```
input:  "Approve annual budget."
output: single line, "Approve annual budget." — no stray <br>, no error.
```
✓ Renders correctly as one line, exactly as the task required.

**Mixed English + Marathi** (`माहिती तंत्रज्ञान विभागातील कर्मचाऱ्यांसाठी Work From Home आणि लवचिक कामाच्या तासांचे धोरण तयार करणे`, 15 words spanning both scripts):
```
माहिती तंत्रज्ञान विभागातील कर्मचाऱ्यांसाठी     (4 words)
Work From Home आणि                        (4 words, straddles the script boundary mid-line — correct, since word count doesn't care about script)
लवचिक कामाच्या तासांचे धोरण                  (4 words)
तयार करणे                                  (2 words)
```
✓ Confirms word-splitting is genuinely script-agnostic in practice, not just in
theory — a group even mixed English and Marathi words together correctly, since
`\s+` splitting only cares about whitespace, never script.

**Pure Marathi** (the real `DEFAULT_BRIEFS` Healthcare Infrastructure test brief, 27
words including punctuation-attached tokens like `करावी.` and `(अ)`):
```
आदिवासी बहुल भागातील आरोग्य        (4)
सुविधा बळकट करण्यासाठी सर्वसमावेशक    (4)
योजना जाहीर करावी. या             (4)
योजनेअंतर्गत (अ) आदिवासी उपयोजनांतर्गत (4)
प्राथमिक आरोग्य केंद्रांचे बांधकाम     (4)
व श्रेणीवाढ करावी.                (3)
```
✓ Confirms Devanagari word-boundary splitting on real, unmodified project test data
— not a synthetic example — works correctly, including tokens with attached
punctuation (`करावी.`, `(अ)`) being treated as single words, same as English would
be.

**Empty/whitespace-only input:** returns `''` (unchanged behavior, guarded by the
existing `if (!briefText || !briefText.trim()) return '';` check) — no crash, no
empty `<p>` tag rendered.

**Full-document sanity check**: built the complete `formattedHtml` (brief block +
`convertGRToHTML(...)`) against a real generated draft pulled fresh from the
database and confirmed: brief block is still the first element, still right-aligned
(now via word-count-driven short lines rather than a width-constrained box), and
the masthead (`महाराष्ट्र शासन`), `वाचा:` section, and clause markers (`०१.`) are all
still present and unchanged afterward — nothing else shifted or broke.

## `max-width` — removed, not kept

Removed both `max-width: 50%` and `margin-left: auto`. Reasoning:

- **Why removing was necessary, not just a cleanup**: with line breaks now fixed
  by word count, a box-width constraint actively fights the new rule. If a
  particular 4-word group happens to be wider than 50% of the editor's content
  width (plausible for longer English words, or Marathi with more conjuncts), the
  browser would wrap it a **second time** inside that box — producing a line with
  fewer than 4 words where the rule said there should be exactly 4, silently
  breaking the "at most 4 words per line" guarantee the task asked for. Keeping the
  old width constraint would have undermined the very feature being added.
- **Why no visual regression results from removing it**: a `<p>` element has no
  visible border or background, so its underlying box being full-width vs.
  half-width is invisible on its own. The visual "compact block on the right"
  effect described in the earlier width-fix task now comes from each *line's
  content* being short (≤4 words) combined with `text-align: right`, not from
  constraining the box itself. `margin-left: auto` becomes a no-op once there's no
  width constraint to push around, so it was removed alongside `max-width` rather
  than left in as dead code.
- **What was added instead**: `overflow-wrap: break-word`, specifically for the
  edge case the task named — "a 4-word line with very long words." `max-width`
  alone would not actually have solved that (it constrains the box, but doesn't
  make an unbreakable run of characters wrap internally); `overflow-wrap` is the
  correct CSS tool for that specific problem, so it replaces `max-width` as the
  safety net rather than sitting alongside it.

## Applies consistently across rendering surfaces

Unchanged from the prior width-fix task's finding: `pdfExport.js`'s
`generateGRDocumentPDF` exports whatever `editor.getHTML()` currently holds — it
doesn't reconstruct the brief block independently, so this change is inherited by
PDF export automatically, with no separate edit needed there. `export_docx.py` was
never wired to this block by any prior task, so nothing to update there either.

## Edge cases found

- **A single unusually long word could still stretch a "4-word" line wide**, since
  word *count* is fixed but word *length* isn't bounded. `overflow-wrap: break-word`
  prevents that word from overflowing the container by allowing it to break
  mid-word if truly necessary, but a line like "Establishment-of-a-comprehensive-interdepartmental-committee
  for" would still visually read as a noticeably longer line than its 4-word
  neighbors. This is an inherent tradeoff of switching from width-based to
  count-based wrapping (the task's own framing), not a bug — flagging it as
  expected behavior, not something silently patched further.
- **Punctuation-attached tokens count as one "word"** — e.g. `करावी.` or `(अ)` count
  toward the 4-word limit as a single unit, same as how a human would count them
  when reading. Not treated as a problem, just noting the exact counting rule in
  case it matters later (e.g. if a very punctuation-heavy brief is tested).

## Files touched

- `frontend/src/components/drafting/DraftViewer.jsx` (one function, `buildBriefBlockHtml`)

**Not touched**: `grFormat.js`, `pdfExport.js`, `export_docx.py`, `DraftContext.jsx`,
`History.jsx`, anything in `backend/` (including the separate in-progress
signature-block work in `prompts.py`/`routes.py`, left untouched as instructed), and
no change to how/where the brief text is sourced. Confirmed via `git status` —
`DraftViewer.jsx` is the only file this task modified.
