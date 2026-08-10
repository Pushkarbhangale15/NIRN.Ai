# Consistent Brief Block + TipTap Workflow for Reviewing Officers

**Outcome: implemented. `Approval.jsx`'s Reviewing Officer view now reuses the
exact same `DraftViewer` component the Drafting Officer's own view uses —
same editor, same toolbar, same brief-block rendering/justification — instead
of a second, independently-maintained, simpler editor. Verified end-to-end
against the real running API with a real reviewer-role account; could not
visually confirm in a browser (none available in this environment, consistent
with every prior task in this series).**

## What was found (from the prior investigation)

Two different views live under the Approval page, gated by role
(`App.jsx`/`Approval.jsx`'s own routing — `isAdmin` sees one, `isReviewer` sees
the other, never both):

- **`ReviewingOfficerView`** (Reviewing Officer role) — this one has an actual
  editable Tiptap session, but it was a **second, independent `useEditor`
  instance** (`extensions: [StarterKit, Underline]` only), loading raw
  `detail.content` directly with no brief block, no `TextAlign`, no
  `BriefLineStyle`, no toolbar. This is the one "same tiptap editing workflow"
  applies to, and the one this task fixes.
- **`ApprovingAuthorityView`** (Admin / Approving Authority role) — this one
  has **no Tiptap editor at all**. It shows a structured diff
  (`DraftDiffView`, additions/deletions/unchanged segments between the
  submitted and reviewed versions) plus workflow history and hash badges. This
  is a deliberately different, diff-first UI for the final approval step, not
  a document-editing session — "same tiptap workflow" doesn't structurally
  apply here since there's no Tiptap editor to make consistent. **Left
  untouched.** Flagging this explicitly rather than silently leaving it
  unaddressed, or silently forcing an unrelated redesign (replacing the diff
  view with a live editor) that wasn't asked for and would remove a feature
  that looks intentional.

## Approach: reuse `DraftViewer`, don't reimplement it a second time

Duplicating the brief-block logic (or any future formatting change) into a
second editor would just recreate the same consistency problem the next time
either one changes. Instead, `ReviewingOfficerView` now renders the actual
`DraftViewer` component — the identical code path `Draft.jsx` uses — so any
future change to the editor, toolbar, or brief-block logic applies to both
pages automatically, by construction, not by remembering to update two places.

### Changes to `DraftViewer.jsx` (small, additive, backward-compatible)

Three new optional props, none of which affect `Draft.jsx`'s existing usage
(it doesn't pass them, so behavior there is unchanged):

- **`onEditorReady(editor)`** — fired once the internal Tiptap editor instance
  exists, via a `useEffect([editor])`. Lets a parent page reach `.getHTML()`/
  `.getText()` for its own workflow actions without this component needing to
  know what those actions are.
- **`onDirtyChange(isDirty)`** — fired whenever the internal dirty-tracking
  state changes, via a `useEffect([isDirty])`. Lets a parent enable/disable
  its own buttons based on whether the officer has actually edited anything.
- **`extraActions`** — an optional React node rendered inside the same button
  group as Print/Copy/Export PDF/Export DOCX, for a page's own workflow
  buttons (here: "Forward Unchanged"/"Forward with Edits").

One existing-button fix that reuse required: the **Save** button used to
render unconditionally, even when no `onSaveDraft` was passed — clicking it
would silently do nothing server-side while still showing a "Document saved
successfully!" toast, which would have been actively misleading for a
reviewer (there's no reviewer-specific save-without-forwarding endpoint, and
using the drafting officer's own save endpoint here wasn't verified as
correct for this role/workflow, so it wasn't wired up). Now gated on
`{onSaveDraft && (...)}`, matching the pattern the Submit-for-Review button
already used. `Draft.jsx` always passes `onSaveDraft`, so this is a no-op
there.

### Changes to `Approval.jsx`'s `ReviewingOfficerView`

- Removed the second `useEditor`/`EditorContent`/`StarterKit`/`Underline`
  setup entirely.
- `handleOpen()` now maps the fetched draft into the same shape
  `History.jsx`'s own `handleOpen` already builds for `DraftViewer`
  (`draft_id`, `title`, `department`, `body_text`, `language`, `gr_number`,
  `references`, `status`, `returned_reason`, **`brief`**) — this is the one
  line that actually closes the original gap: `brief` was always returned by
  `GET /api/drafts/{id}` (confirmed in the original investigation), just never
  read here.
- A real, incidental bug this uncovered and fixed along the way:
  `body_text` is fed through `convertGRToHTML()` inside `DraftViewer` (which
  has its own "already looks like HTML" guard), whereas the old code called
  `editor.commands.setContent(detail.content)` directly with no such handling
  — meaning a submitted draft that had *never* been manually saved through an
  editor (still raw LLM plain text, literal `\n` characters) could have
  rendered oddly in the old reviewer editor. Reusing `DraftViewer` fixes this
  as a side effect, not just the brief-block gap.
- `editorRef` (populated via the new `onEditorReady`) and local `isDirty`
  (via `onDirtyChange`) replace the old direct `editor`/`originalHtmlRef`
  usage; `runForward(withEdits)` now reads `editorRef.current.getHTML()`/
  `.getText()`.
- The "Forward Unchanged"/"Forward with Edits" buttons moved into
  `DraftViewer`'s `extraActions`, so they render in the same action bar as
  Print/Copy/Export — same visual location a Drafting Officer's own
  Save/Submit buttons occupy, for a consistent workflow feel.
- **Caught while double-checking, not initially**: `isOpen={openDraft?.generated_draft_id
  === item.generated_draft_id}` (the queue-card "currently open" highlight)
  still referenced the old field name after the mapping rename — would have
  silently never matched, since the mapped object uses `draft_id`, not
  `generated_draft_id`. Found by grepping every remaining reference to the
  old field names after the rename, not by chance. Fixed to
  `openDraft?.draft_id`.
- Kept `loading={false}` on `DraftViewer` and left `ReviewingOfficerView`'s
  own pre-existing `openLoading` spinner in place, gating `DraftViewer` from
  mounting at all until the fetch completes — deliberately, so the officer
  never sees `DraftViewer`'s own "Generating your draft..." loading screen
  (worded for active AI generation) while what's actually happening is a
  simple fetch of an already-generated draft.

## Verification

**Build**: clean, no errors, after each stage of the change.

**Structural review**: re-grepped the whole file after the rename for every
remaining reference to the old field names (`generated_draft_id`, `.content`)
to make sure none were missed outside the one legitimate reference inside the
mapping itself — this is how the `isOpen` bug above was caught.

**Real end-to-end API verification** (since no browser is available to
visually confirm, the same limitation as every prior task in this series —
this is the strongest verification available without one): created a
temporary, clearly-labeled test account (`test.reviewer.temp`, role
`reviewer`) via the Admin API rather than touching the real, existing
`prasad.aher` reviewer account or resetting its password. Then, through the
real running pipeline:
1. Generated a real draft as a drafting officer (`rahul.deshmukh`) and
   submitted it for review (`POST /api/drafts/{id}/submit-for-review`).
2. Logged in as the test reviewer and called `GET /api/review-queue` —
   confirmed the submitted draft appears correctly.
3. Called `GET /api/drafts/{id}` (the exact endpoint `handleOpen` calls) as
   that reviewer — confirmed the response includes `brief` (the real text,
   verbatim), `drafted_by_name`, and `content`, exactly the fields the updated
   mapping reads. This is the same data `DraftViewer`'s `buildBriefBlockHtml`
   and `justifyBriefLines` will receive, so the brief-block rendering path is
   now provably fed the same real data for a reviewer as it is for the
   drafting officer.

**What I could not verify**: actual on-screen rendering — whether the toolbar,
brief block, and Forward buttons visually lay out correctly together in a
browser. No browser-automation tool is available in this environment. This
would benefit from a quick manual check: log in as a reviewer (the real
`prasad.aher` account, or the temporary `test.reviewer.temp` / `TempReview#2026`
created for this task), open the submitted test draft
(`09a854b4-df56-44cc-88e7-b6914e2c0d31`, "Approve additional staff quota for
rural primary health centers"), and confirm the page looks and behaves like
`Draft.jsx`'s own editor with the Forward buttons in place of Save/Submit.

**Note**: the temporary `test.reviewer.temp` account and its test draft were
left in the local dev database (not production) — clearly labeled, harmless,
consistent with other test data already accumulated in this session. Remove
via the Admin page if you'd rather not keep it around.

## Scope confirmation

- `ApprovingAuthorityView` (diff-based admin view) — untouched, per the
  reasoning above.
- Draft generation, prompts, parsing, conflict detection, backend workflow
  logic (`workflow_routes.py`), and the signature-block work — none touched.
- Files touched: `frontend/src/components/drafting/DraftViewer.jsx` (new
  optional props only) and `frontend/src/pages/Approval.jsx`
  (`ReviewingOfficerView` only — `ApprovingAuthorityView` and the shared
  helpers above it are unchanged).
