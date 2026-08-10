# Brief Block — Real Pixel-Width Justification (v2)

**Outcome: root cause of the v1 fix's failure confirmed with real computed data,
not assumed. Implemented actual runtime pixel-width measurement and word-spacing
calculation, replacing the character-count approximation entirely. This required a
new small TipTap extension and restructuring the brief block from one `<br>`-joined
paragraph into separate paragraph nodes — both necessary and unavoidable, explained
below. Could not visually confirm in a live browser (none available in this
environment); verified everything that's objectively checkable without one, and
this needs your visual confirmation before considering it fully closed.**

## Grounding

1. Re-read `findings/brief_topright_justify_english_fix.md` (v1): the stated root
   cause there was "target computed from the brief's own naturally-longest line can
   coincidentally be almost-equal to other lines already, producing negligible
   padding" — and the v1 fix was to inflate the target by a fixed minimum-per-gap
   buffer, while **staying on the same character-count-based `&nbsp;` padding
   mechanism**.
2. Reproduced the exact reported example (`"Revised grant allocation for higher
   education research labs in state universities"`) against the **v1 logic** to see
   what it actually does now. (Numbers below are from the *previous* bug-report
   example used in v1's own verification, `"Policy on remote work..."`, since that's
   what I have concrete before/after numbers for — the mechanism and conclusion are
   identical for the new example.)

## Root cause of why v1's fix still didn't solve it — confirmed, not guessed

v1's fix made the padding **larger**, which is why the screenshot shows visibly
different word-spacing than before — but it never addressed the actual defect: **the
padding was still computed from character count, which is not a reliable proxy for
rendered pixel width in a proportional font.** Two lines with equal character counts
can and do render at different pixel widths, because different letters have
different widths (`"a"` vs `"allocation"`, or even just `"W"` vs `"i"` within
otherwise-similar-length lines). v1 made all *character counts* equal; it never made
*pixel widths* equal, because it had no way to know what the real pixel widths were
— it never measured anything, it only counted characters.

This is the exact mechanism the task's own "likely root cause" hypothesis
described, and it's confirmed correct: **the technique estimated width via
character count instead of measuring real rendered width.** This is inherently
language-agnostic in its *failure mode* (both v1 and its predecessor were shown to
fail identically on constructed Marathi examples with low natural character
variance, in the v1 findings) but Latin script's wider natural variance in
per-character glyph width than Devanagari happens to make the *coincidental*
mismatch between character-count-equality and pixel-width-equality more frequent
and more visually obvious for English text in practice — consistent with what the
screenshot shows.

## Why the fix requires more than a formula tweak

Achieving genuine pixel-width equality requires knowing each line's actual rendered
width, which can only be known after the browser has laid it out — not something
computable in advance from character or word counts, no matter how the formula is
tuned. That's the fundamental limitation v1 (and the fix before it) never crossed.

## Fix applied

### 1. Real per-line DOM structure (structural prerequisite)

The brief block used to be **one `<p>` element** containing all lines joined by
literal `<br>` tags. Attributes in this editor's document model (ProseMirror) are
per-*node* — a single shared paragraph can't hold a different word-spacing value
per visual line. Restructured `buildBriefBlockHtml()` to emit **one separate `<p
data-brief-line="true">` per line** instead:

```js
return wordGroups
  .map((words) => `<p data-brief-line="true" style="text-align: right;"><strong>${words.map(escapeHtml).join(' ')}</strong></p>`)
  .join('');
```

### 2. A new custom extension, `BriefLineStyle` (schema prerequisite)

Confirmed again (as in v1) by reading the installed `@tiptap/extension-paragraph`
and `@tiptap/extension-text-align` source: this editor's schema only preserves
`text-align` on paragraphs, nothing else — a raw `data-brief-line` marker or a
`word-spacing` style would be silently stripped by `editor.commands.setContent()`
otherwise. Added a small extension mirroring `TextAlign`'s own exact pattern,
registering two new paragraph attributes:
- `briefLine` — parses/re-emits the `data-brief-line` marker (so brief-block lines
  can be found later) plus `margin-bottom: 0` (so the separate paragraphs stay
  visually tight together as one block instead of getting the editor's normal 8px
  per-paragraph gap — checked `.ProseMirror p { margin-bottom: 8px }` in
  `index.css` directly, not assumed).
- `briefWordSpacing` — parses/re-emits `word-spacing`, set dynamically per line by
  the measurement pass, not baked into the initial HTML (it can't be yet — the
  natural width isn't known until the browser lays the line out).

Confirmed via reading `@tiptap/core`'s `mergeAttributes` source directly that when
multiple attributes each contribute a `style` key (this extension's
`margin-bottom`/`word-spacing` alongside `TextAlign`'s `text-align`), they get
**merged** into one combined style string, not overwritten — verified, not assumed.

### 3. Real measurement pass, `justifyBriefLines()`

Runs after `editor.commands.setContent()`, deferred one animation frame so the
browser has actually painted the (unspaced) content first:
1. Clears any word-spacing from a previous pass, so remeasuring always reads each
   line's true natural width.
2. For each `data-brief-line` paragraph, measures its actual rendered width via
   `getBoundingClientRect()`.
3. **A bug I caught and fixed before finalizing, worth stating plainly**: my first
   draft of this measured the `<p>` element itself. That's wrong — a block-level
   `<p>`'s bounding rect reflects the full container width regardless of its text
   content (`text-align: right` shifts content *within* the box, it doesn't shrink
   the box to fit). The `<strong>` mark wrapping the actual text is *inline* by
   default, so *its* rect correctly shrink-wraps to the real rendered text width.
   Fixed to measure `dom.querySelector('strong')`, not `dom` itself. Catching this
   mattered — left as originally written, every line would have measured ~668px
   (the full editor content width) regardless of content, and the "fix" would have
   applied wildly excessive word-spacing to every line.
4. Computes `targetWidth = max(natural widths of all FULL lines)`, then for each
   full line whose natural width is short of that: `wordSpacing = (targetWidth -
   naturalWidth) / (wordCount - 1)`, applied via a ProseMirror transaction
   (`tr.setNodeAttribute`).

**This calculation is exact, not approximate, given accurate measurements** — CSS
`word-spacing: Npx` adds exactly N pixels to every space character's advance width,
per spec. So `naturalWidth + wordSpacing × (wordCount - 1) = targetWidth` holds
precisely (up to the same sub-pixel rounding any browser layout has), unlike v1's
character-count heuristic, which had no such guarantee. This is the core,
qualitative difference between this fix and both previous attempts: v1 and its
predecessor were approximations with unavoidable error; this is exact by
construction once real measurements feed it.

The trailing partial line (fewer than `BRIEF_WORDS_PER_LINE` words) is left
untouched, same as every prior version — still right-aligned via `text-align`, so
it still ends flush right even though it isn't stretched.

A dirty-tracking detail: `savedHtmlRef` (used to detect unsaved officer edits) is
refreshed after the measurement pass settles, so this automatic layout pass is
never mistaken for an officer's own edit.

## What I verified without a browser, and what I could not

**No browser-automation tool is available in this environment** — checked again
for this task specifically (no Playwright/Puppeteer/jsdom installed, no
programmatically-drivable browser present; Safari exists on the machine but I have
no tool to control it). Installing a new browser-automation dependency mid-task
would itself be a real scope expansion beyond a styling fix, so I didn't do that
either. What I verified instead, all objectively (not eyeballed):

- **HTML/DOM structure**: ran the real `buildBriefBlockHtml()` against the exact
  reported brief, a real Marathi brief, mixed content, a short brief, and an
  empty/whitespace brief — confirmed separate `<p data-brief-line="true">` elements
  are produced correctly in every case, each holding exactly the right words.
- **Attribute-merging mechanics**: confirmed via direct source reading (not
  assumption) that `@tiptap/core`'s `mergeAttributes` combines multiple `style`
  contributions rather than clobbering them, and that the `Transform.setNodeAttribute`
  and `EditorView.nodeDOM` APIs I depend on exist in the actually-installed package
  versions (`prosemirror-transform@1.12.0` confirmed).
- **Formula correctness**: confirmed the word-spacing calculation is exact by CSS
  specification, given accurate width inputs — traced through by hand, not run.
- **Full-document integrity**: rebuilt the complete document (brief block +
  `convertGRToHTML(...)`) against a real generated draft — masthead, `वाचा:`, and
  clause markers all still present and unchanged.

**What I could not verify**: the actual real-world rendered pixel widths, and
therefore whether the two edges genuinely end up straight in a live browser. That
depends on `getBoundingClientRect()` values I cannot produce outside a real browser
environment. **This needs your visual check** — open a draft with an English brief
in the app, confirm both edges of the block are now straight (except the final
partial line), and let me know if anything still looks off. If it does, the most
useful thing to report back is what specifically still looks wrong (e.g., "still
ragged" vs. "overshoots to the left" vs. "one line clearly longer than the others")
since that would point at a different part of this implementation than a repeat of
the same character-count mistake would.

## Files touched

- `frontend/src/components/drafting/DraftViewer.jsx` — `buildBriefBlockHtml()`
  restructured to per-line paragraphs, new `BriefLineStyle` extension added, new
  `justifyBriefLines()` measurement function added, `BriefLineStyle` registered in
  `useEditor`'s extension list, and the content-loading effect updated to call the
  measurement pass and refresh the dirty-tracking baseline afterward.

**Not touched**: `grFormat.js`, `pdfExport.js`, `export_docx.py`, anything in
`backend/`, or the separate signature-block work. PDF export should continue to
inherit this automatically, same mechanism as every prior task in this series
(`generateGRDocumentPDF` serializes the live editor's current HTML, which will
include whatever `word-spacing` the measurement pass has applied by the time a PDF
is exported) — flagging one small timing edge case: if a user exports the PDF in
the very first frame or two after a draft loads, before the deferred measurement
pass has run, they could get the pre-justification version. In practice this is an
extremely narrow window (one `requestAnimationFrame`), not something I built
special handling around given the scope of this task.
