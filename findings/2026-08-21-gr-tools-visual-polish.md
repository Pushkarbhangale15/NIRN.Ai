# GR Summary / GR Comparison — Visual Polish Pass

Date: 2026-08-21. Frontend styling only, per the task brief. No backend file touched, no logic
change to what's fetched/how it's fetched/field structure, no PDF export function-call changes
(only their button styling). `ConflictCard.jsx` and `ReferencesCard.jsx` not touched.

## Files touched (exactly these 4, nothing else)

| File | What changed |
|---|---|
| `frontend/src/index.css` | New shared CSS block appended: `.segmented-control` (+ `button`/`button.active`), `.gr-id-badge`, `.dept-tag`, `.gr-chip-remove`, `.gr-summary-two-col` (+ its `@media` collapse). Nothing existing edited. |
| `frontend/src/components/GrMultiSelectSearch.jsx` | Selected-GR chip's remove button switched from inline styles to the new `.gr-chip-remove` class. No prop/behavior change. |
| `frontend/src/pages/GrSummary.jsx` | Restructured into `.gr-summary-two-col` (search/selection/actions on the left, generated output on the right — added mid-task per your follow-up instruction, not in the original brief). Segmented-control language toggle, GR-ID badge, department tag, card `boxShadow` added, PDF button restyled to `.nav-lang-toggle` (secondary/outline). No data/fetch logic changed. |
| `frontend/src/pages/GrComparison.jsx` | Added `parseComparisonText()` — a pure frontend parser that turns the already-fetched `comparison_text` string into `{label, rows, note}` blocks for the field-grid layout; does not call anything new or change what's fetched (same API response, same field). Per-field grid (label full width, one column per GR), neutral blue left-border accent when values genuinely differ, muted/italic "Not specified" styling, section dividers between blocks, same segmented-control/PDF-button changes as Summary. |

## Step 1 grounding — summary (full detail was reported in-conversation before implementation)

- Color coding confirmed from `ConflictCard.jsx`: `--red` = real conflicts, `--yellow` = duplicate/
  redundant. Comparison's "values differ" accent uses **`--blue`** instead — the palette's existing
  neutral/informational color, confirmed nowhere near either verdict-bearing meaning.
- Card convention (`ComplianceCard.jsx`/`ConflictCard.jsx`): `border: 2px solid var(--ink)`,
  `border-radius: 12px`, `box-shadow: 0 4px 0 var(--ink)` (flat offset shadow). Applied to both
  pages' cards, which previously had the border/radius but not the shadow.
- Badge/chip: a `.badge` system already existed; no GR-ID or department-tag variant did. New
  `.gr-id-badge` and `.dept-tag` classes reuse existing color recipes (`.dept-tag` is the exact
  `.badge-status-reviewed` recipe — `#dbeafe` bg, `var(--blue)` text/border — under a new name since
  the semantic meaning differs).
- Primary/secondary button hierarchy: confirmed directly from an existing code comment in
  `index.css` ("the auth button is primary (filled red), language toggle is secondary (outline)").
  Generate/Compare already used `.nav-cta-primary` (correct); Download PDF switched from an ad-hoc
  inline style to the existing `.nav-lang-toggle` (secondary/outline) class.
- Remove (×) icon: no existing "remove one item from a list" pattern anywhere in the app. Reused
  the one real precedent for "× removes/closes something" — `.ocr-sidepanel-close`'s hover-to-red
  interaction — sized down for the chip context, under a new `.gr-chip-remove` class.
- Two-column page layout (GR Summary): reused `.draft-workspace-two-col`'s exact proportions
  (55fr/45fr), gap, and `@media` breakpoints under a new class name (`.gr-summary-two-col`), rather
  than inventing new grid values — this is the app's one existing "two content columns of different
  width" pattern (Draft.jsx's editor/review-panel split).

## Flagged: one genuinely new pattern (no existing precedent)

**`.segmented-control`** (the English/मराठी toggle → single pill, active side highlighted). Checked
every toggle/tab in the app before building this: Admin.jsx's Officers/Drafts switcher is an
underline-tab style (`border-bottom: 3px solid var(--red)` on the active tab), and the existing
language toggle everywhere else (DraftInputCard, and both GR pages before this pass) was two
independent bordered buttons. **Neither is a true single-pill segmented control** — this is a new
shared visual pattern, built to match the app's existing hard-edged bordered-button language
(1.5px ink border, no soft pill styling) rather than inventing an unrelated look, but the "one pill,
sliding active highlight" mechanic itself has no precedent here. Worth considering for adoption
elsewhere (Admin's tab switcher, DraftInputCard's own toggle) if you like it, but that's out of
scope for this task and not done here.

## Verification

- Every touched file requested through the live Vite dev server and confirmed `200`, with only
  clean HMR update log lines afterward (no transform/syntax errors).
- `parseComparisonText()` tested against real, freshly-generated backend output (not synthetic
  data) via an isolated Node script: 4/4 attribute blocks parsed correctly, GR-id/value rows split
  correctly, notes extracted correctly, "differs" detection correct (true only when every GR has a
  real, non-placeholder value and they're not all identical), and the not-specified placeholder
  match confirmed against both the English and Marathi exact strings `routes.py`'s
  `_format_comparison_text` actually emits.
