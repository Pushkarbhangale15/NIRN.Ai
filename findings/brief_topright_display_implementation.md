# Officer's Brief — Top-Right Display in the TipTap Editor

**Outcome: implemented, frontend-only, zero backend/DB changes needed or made.**

## Grounding

### 1. Where the brief text is captured and how it flows

The officer types the brief into a textarea in `DraftInputCard.jsx`, bound to a
`prompt` state variable owned by `DraftContext.jsx` (persisted to `localStorage`,
never cleared by `handleGenerate`). So immediately after generation, in the same
session, the text is still sitting in `prompt` — but `DraftGenerateResponse` (the
`/api/copilot/draft` response shape) does **not** include it, so `draftResult` itself
didn't carry it before this change.

For an **existing** draft (opened later, e.g. from History, or after a reload),
the exact same text is already durably stored: `generated_drafts.brief` (DB column,
populated as `brief=payload.prompt` at generation time — confirmed in `routes.py`,
untouched by this task) is already exposed by the existing `GET /api/drafts/{id}`
endpoint via `GeneratedDraftDetail.brief` (already in `schemas.py`, already returned
— nothing new needed here). `History.jsx`'s `handleOpen` already calls this endpoint
but was discarding `.brief` when building the object passed into `draftResult` — a
one-line fix.

**No new backend field, query, column, or generation-time change was needed.**
Grounding confirmed the data was already available client-side through two existing
paths; I just had to carry it through consistently. Per the task's own stop
condition, this meant proceeding rather than halting.

### 2. The TipTap editor's content structure

`frontend/src/components/drafting/DraftViewer.jsx`: the editor already has the
`TextAlign` extension configured for `['heading', 'paragraph']`
(`TextAlign.configure({ types: ['heading', 'paragraph'] })`), and already renders
several existing blocks with inline `text-align: right`/`center` styles (the
masthead and closing-signature blocks, built by `frontend/src/utils/grFormat.js`'s
`convertGRToHTML()`) — so right-aligned bold paragraphs are an already-proven,
already-working pattern in this exact editor, not something new to validate.

Content is set via `editor.commands.setContent(formattedHtml)` where
`formattedHtml = convertGRToHTML(draft.body_text, draft.language)`, inside a
`useEffect` keyed on a `currentDraftKey` (draft id + revision) so it only reloads
when the actual draft changes. This is the one and only place the editor's initial
document gets built — the natural, minimal insertion point.

## Implementation

Four files, all frontend, all additive:

1. **`frontend/src/utils/grFormat.js`** — exported the existing, already-correct
   `escapeHtml()` (was module-private) so it could be reused rather than duplicated.
   One-word change (`function` → `export function`); no behavior change to any
   existing caller.

2. **`frontend/src/DraftContext.jsx`** — in `handleGenerate`, changed
   `setDraftResult(res)` to `setDraftResult({ ...res, brief: prompt })`. This is the
   one moment `prompt` is unambiguously the exact text that produced that specific
   draft, so attaching it here (rather than reading `prompt` separately elsewhere,
   where it could go stale if the officer starts typing a new brief before
   navigating away) avoids a real edge case: showing a mismatched brief if session
   state and the currently-displayed draft ever diverge.

3. **`frontend/src/pages/History.jsx`** — added `brief: detail.brief` to the object
   `handleOpen` builds before calling `setDraftResult(...)`. `detail.brief` comes
   from the already-existing `GET /api/drafts/{id}` response.

4. **`frontend/src/components/drafting/DraftViewer.jsx`** — the actual rendering
   change:
   ```jsx
   const buildBriefBlockHtml = (briefText) => {
     if (!briefText || !briefText.trim()) return '';
     const lines = briefText.split('\n').map(escapeHtml);
     return `<p style="text-align: right;"><strong>${lines.join('<br>')}</strong></p>`;
   };
   ```
   called as `buildBriefBlockHtml(draft.brief) + convertGRToHTML(draft.body_text, draft.language)`,
   prepended before the existing content, in the same `editor.commands.setContent(...)`
   call that already existed. Embedded newlines in the officer's original text are
   preserved via `<br>` rather than collapsed — the spec asked for verbatim, not
   reformatted, so line breaks the officer actually typed are kept as line breaks
   rather than joined into a single run-on line.

Nothing in `backend/` was touched. `git diff --stat` for this task shows exactly
these four frontend files.

## Works for existing drafts too — not just new ones

**Yes, for every LLM-generated draft**, old or new, because `generated_drafts.brief`
has been populated since generation was first implemented (confirmed on this
session's own real test drafts, all with `brief` populated) — this task didn't add
persistence, it only started reading data that was always being saved. Opening any
past LLM-generated draft from History now shows its brief too, not only freshly
generated ones.

**Two real, correct exceptions** (not bugs — there genuinely is no "brief" for these):
- **OCR-uploaded/scanned GRs**: `routes.py`'s OCR ingestion path explicitly stores
  `brief=None` (confirmed in code) — there's no officer-typed generation prompt for
  a scanned document, so no top-right block renders for these, correctly.
- **Pasted/uploaded existing-GR-text sent to Check Conflicts**
  (`handleAnalyzeCustomGR` in `DraftContext.jsx`): this flow never had a "brief"
  concept either — it's existing text being conflict-checked, not something the
  officer asked an LLM to draft — so no block renders there either, correctly.

## Visual placement — verified against the exact spec

No browser-automation/screenshot tool is available in this environment (confirmed —
searched for one; only a text-oriented web-fetch tool exists, which cannot drive a
local SPA or render TipTap/ProseMirror output). **I did not visually confirm this
with a screenshot**, and want to be explicit about that rather than imply I did.
What I did instead, as the most rigorous verification available without one:

1. Generated one real test draft through the actual running app (real Ollama call,
   real auth) — brief: *"Establish a helpline number for farmers to report crop
   damage due to unseasonal hailstorms"*, department: General Administration.
2. Ran the **real, unmodified** `grFormat.js` and an exact copy of the new
   `buildBriefBlockHtml` function (under Node, importing the real file, not a
   reimplementation) against that real draft's real `body_text`, to see the exact
   HTML string that `editor.commands.setContent(...)` receives.

Result (first part of the actual string):
```html
<p style="text-align: right;"><strong>Establish a helpline number for farmers to report crop damage due to unseasonal hailstorms</strong></p><p style="text-align: center;"><strong>GOVERNMENT OF MAHARASHTRA</strong></p>...
```

Checked against the spec point by point:
- **Position — above everything, including the masthead**: confirmed. The brief
  `<p>` is literally the first element in the string, before the
  `GOVERNMENT OF MAHARASHTRA`/masthead paragraph.
- **Right-aligned as a block**: confirmed — `style="text-align: right;"` on the
  paragraph, the same mechanism (and same TipTap `TextAlign` extension) already used
  by this editor's existing signature block, so it's a proven-working pattern here,
  not a new untested one.
- **Bold**: confirmed — wrapped in `<strong>`.
- **No label**: confirmed programmatically — no `Subject:` or `विषय:` substring
  anywhere in the output.
- **Wrapping across multiple lines while staying right-aligned**: not something to
  runtime-test separately — this is standard CSS behavior guaranteed by
  `text-align: right` on a block-level element with no fixed width/`nowrap`; any
  long text wraps naturally within the paragraph, each wrapped line right-aligned by
  the browser's own layout engine. Confirmed the correct CSS property is present;
  the wrapping itself follows from that by spec, not from anything this code does
  procedurally.
- **Same body font, not decorative**: confirmed — no `font-family` set on the brief
  block's inline style, same as the masthead paragraphs alongside it (both inherit
  the editor's global CSS font).
- **Everything else still renders below it, untouched**: confirmed — the same
  output string still contains `Read:`, the operative-clause markers, etc.,
  unchanged from what `convertGRToHTML` alone would have produced.

If you want an actual pixel-level check, the fastest way is opening the app at
http://localhost:3000, generating (or re-opening) a draft, and looking at the Draft
tab — the HTML-level verification above gives me high confidence but is not a
substitute for that.

## Confirmed zero effect on clause-splitting / conflict detection

Checked the actual DB row for the test draft directly:
```sql
SELECT LEFT(content, 60) FROM generated_drafts WHERE generated_draft_id = '55d412ff-...';
→ GOVERNMENT OF MAHARASHTRA
  GENERAL ADMINISTRATION DEPARTMENT
```
The stored `content` — what `conflict_detection._extract_operative_clauses` and
everything downstream of it actually reads — starts with the masthead, **not** the
brief. The brief-prepending only happens inside `DraftViewer.jsx`'s
`editor.commands.setContent(...)` call, a purely client-side, in-memory,
render-time construction that never gets sent back to or read by the backend. No
backend file was touched this task (`git status` confirms), so there was nothing to
spot-check beyond confirming the stored data itself was never altered — which it
wasn't.

## Edge cases

- **Very long briefs**: displayed in full, verbatim, no truncation — per spec. A
  very long brief (the `DEFAULT_BRIEFS` test set used elsewhere in this project runs
  several sentences) will wrap across many right-aligned lines at the top of the
  document. This is visually correct per the spec ("commonly 3-7 lines... when the
  content is long") but is worth knowing: an unusually long brief will push the
  actual masthead further down the page than officers may be used to. Not treated as
  a bug — flagging as a known consequence of "display exactly as typed, no
  truncation."
- **Embedded newlines in the officer's original brief**: preserved as `<br>` within
  the single right-aligned block, rather than collapsed to one run-on line — keeps
  "exactly as the officer typed it" literally true.
- **Officer edits the document afterward**: the brief block is inserted as ordinary,
  fully editable TipTap content, like every other paragraph `convertGRToHTML`
  produces — nothing makes it read-only or locked. The task didn't ask for
  special-casing here, so none was added; an officer could edit or delete it like
  any other line, consistent with how the rest of the document already behaves.
- **OCR-uploaded and pasted/uploaded-for-conflict-check drafts**: no block renders
  (see "Works for existing drafts too" above) — correct, not a gap, since no brief
  exists for either.

## Files touched

- `frontend/src/utils/grFormat.js`
- `frontend/src/DraftContext.jsx`
- `frontend/src/pages/History.jsx`
- `frontend/src/components/drafting/DraftViewer.jsx`

**Not touched**: anything in `backend/` (confirmed via `git status` — zero backend
files modified this task), `db/models.py`, any Alembic migration,
`conflict_detection/`, `template_rules.py`, `retrieval.py`, `prompts.py`.
