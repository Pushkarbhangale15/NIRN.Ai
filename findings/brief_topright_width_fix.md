# Brief Block — Width/Wrapping Fix

**Outcome: fixed. One file touched, one inline style value changed.** No backend,
sourcing, or structural change — exactly as scoped.

## What was changed

**File**: `frontend/src/components/drafting/DraftViewer.jsx`, the `buildBriefBlockHtml`
function added in the previous task (the only place this block's styling lives —
confirmed `grFormat.js`, `pdfExport.js`, and `export_docx.py` were not touched by
that task, so per this task's own instruction, none of them were touched by this fix
either).

**Before:**
```js
return `<p style="text-align: right;"><strong>${lines.join('<br>')}</strong></p>`;
```

**After:**
```js
return `<p style="text-align: right; max-width: 50%; margin-left: auto;"><strong>${lines.join('<br>')}</strong></p>`;
```

Three properties, all needed together (confirmed by reasoning through each one's
role — dropping any one breaks the layout):
- `max-width: 50%` — constrains the **box** to a narrower column, as a percentage of
  the editor's content width (not a fixed px value, per the instruction — holds up
  across zoom levels / PDF export sizes). 50% sits at the midpoint of the requested
  45-55% range.
- `margin-left: auto` — without this, a block-level `<p>` with `max-width: 50%`
  still sits flush against the **left** edge of its container by default; this is
  what actually moves the narrowed box over to the right side of the page.
  `text-align: right` alone only affects text *within* a box, not the box's own
  position — this was the missing piece causing the original full-width sweep.
- `text-align: right` — unchanged from before; keeps each wrapped line flush-right
  *within* the now-narrower box.

## Why the PDF export path needed no separate change

`generateGRDocumentPDF` (`pdfExport.js`) exports whatever `editor.getHTML()`
currently holds — it doesn't reconstruct the brief block independently. Since the
previous task never wired this block into `pdfExport.js` or `export_docx.py`
directly, the live editor's actual HTML (including this inline style) is what flows
through to PDF export automatically. Checked `pdfExport.js`'s
`.nirn-gr-doc p` CSS rule (the only rule that could conceivably conflict): it only
sets `margin-bottom: 8px`, no `width`/`max-width`/`text-align` override — and inline
styles win over class rules regardless. No PDF-specific change was needed or made.
DOCX export (`export_docx.py`) was never wired to this block at all (confirmed in
the previous task's findings — that file is untouched by either task), so nothing to
fix there either, per this task's explicit "don't add it now" instruction.

## Verification

No browser-automation tool is available in this environment (same limitation as the
previous task). I estimated wrapping using the editor's actual, real CSS values —
`.ProseMirror` is `max-width: 780px` with `padding: 48px 56px` (668px usable content
width → 334px for the 50%-wide brief box), `font-size: 15px` Georgia for English /
`17px` Tiro Devanagari Marathi for Marathi — rather than guessing, and ran the real
`buildBriefBlockHtml` (exact copy) against three real brief texts:

| Case | Chars | Est. chars/line | Est. lines | Est. block height | vs. spec |
|---|---|---|---|---|---|
| **Typical** — real generated draft's brief ("Establish a helpline number for farmers to report crop damage due to unseasonal hailstorms") | 90 | ~40 | ~3 | ~77px | ✅ within "commonly 3-7 lines," well under half of 680px min-height (340px) |
| **Short** — "Sanction funds for repair of rural school buildings." | 52 | ~40 | ~2 | ~51px | ✅ compact, right-aligned, not "oddly narrow" — just naturally short. Not a bug. |
| **Long** — `DEFAULT_BRIEFS`' own Solar/Energy test brief (the project's established long-brief test case, from `test_harness/run_conflict_test_harness.py`) | 503 | ~35 (Marathi) | **~15** | **~459px** | ⚠️ see edge case below |

These are estimates from real CSS numbers, not a pixel-perfect render — flagging
that distinction explicitly rather than overstating confidence.

## Edge case found — reporting per instruction, not silently patching

The long Marathi brief (`DEFAULT_BRIEFS`' Solar/Energy text — a real brief already
used elsewhere in this project as the "long" test case) is estimated at **~15
lines / ~459px**, exceeding both "commonly 3-7 lines" and "well under half the page
height" (340px, i.e. half of `.ProseMirror`'s 680px `min-height`). This is exactly
the scenario the task's spec anticipated and told me not to address by shrinking
font size. I have not attempted a fix for this — reporting it as found, per
instruction. Two directions worth considering, neither implemented:
- Accept it: a genuinely long brief producing a taller header block may simply be
  correct/expected — real GRs presumably also have longer title blocks for more
  complex resolutions, and the spec's "roughly half the page height" language reads
  as a typical-case expectation, not a hard cap.
- If a hard cap is actually wanted, the mechanism would need to be something other
  than font-shrinking (e.g. truncation with an expand affordance, or narrowing the
  box further only past some length threshold) — a product decision, not a styling
  tweak, so flagging rather than picking one.

## Confirmed nothing else shifted

The diff is a single inline-style-value change on the one `<p>` element the previous
task added — no structural change, no other element touched. The masthead, `Read:`/
`वाचा:` section, and clause body are produced by the same untouched
`convertGRToHTML(...)` call, concatenated after the brief block exactly as before;
nothing about how they render was touched.

## Files touched

- `frontend/src/components/drafting/DraftViewer.jsx` (one inline style value)

**Not touched**: `grFormat.js`, `pdfExport.js`, `export_docx.py`, anything in
`backend/`, and no change to how/where the brief text is sourced or inserted
structurally — confirmed via `git diff`, only the style string itself changed.
