# Download Password-Lock — Implementation + Role Consistency

**Outcome: the base feature did not previously exist anywhere in this codebase
(the task's premise was false — see Grounding below); it was implemented from
scratch this task, as one shared component/util/endpoint reused by every
download trigger, so role-consistency holds by construction rather than by
separately wiring each role.**

## Grounding — the assumed prior implementation does not exist

The task description referenced `findings/download_password_lock_implementation.md`
and assumed six already-protected trigger points. Neither is real:

- No `findings/download_password_lock_implementation.md` exists in the repo.
- `frontend/src/utils/pdfExport.js` (before this task) explicitly documented,
  in its own docstring, that PDFs are **"NOT PASSWORD-PROTECTED... no
  password/encryption logic exists anywhere in this codebase for any
  generated PDF."**
- A full grep of `frontend/src` and `backend/` for password/encryption logic
  tied to downloads found nothing — only unrelated officer-account password
  features (login, admin password reset) in `Admin.jsx`/`Login.jsx`.
- The "six trigger points (GR draft / conflict report / references report ×
  PDF/DOCX)" premise is also only half right: **conflict reports and
  references reports only ever had PDF export** — there is no DOCX export
  route for either anywhere in `backend/` (only `backend/export_docx.py`,
  which is GR-draft-only). So there are really **4 distinct download types**
  (GR PDF, GR DOCX, Conflict PDF, References PDF), surfaced across **7 UI
  call sites** (some duplicated across pages — see below).

Flagged to the user directly; per their explicit direction, implemented the
feature from scratch rather than stopping.

## Why a real PDF/DOCX password can't be set directly by the generators

Investigated both toolchains before choosing an approach:
- PDFs are built client-side via `html2pdf.js` (html2canvas + jsPDF). jsPDF
  has no built-in password/encryption support.
- DOCX is built server-side via `python-docx`, which also has no
  password/encryption support.

**First approach tried, then reverted per explicit user direction**: wrap
the already-generated file in a password-protected ZIP (via `pyzipper`).
This genuinely worked (AES-256, real password enforcement, verified), but
the user asked for a locked PDF/DOCX directly, not a ZIP — so it was
replaced with native, format-specific encryption instead:

- **PDF**: encrypted in place with `pikepdf` (a maintained Python binding
  for `qpdf`), using the standard PDF security handler at revision 6
  (AES-256). This is the same encryption mechanism Adobe Acrobat's own
  "Protect Using Password" feature produces — any PDF reader prompts for
  the password on open, no ZIP step involved.
- **DOCX**: encrypted in place with `msoffcrypto-tool`'s
  `OOXMLFile.encrypt()` (its encryption side is explicitly marked
  "experimental" upstream, but was verified working end-to-end below),
  using ECMA-376 Agile Encryption — the actual format Microsoft Word uses
  internally for its own "Protect with Password" feature. Word prompts for
  the password on open, indistinguishable from a document locked from
  inside Word itself.

Both are real, maintained, open-source libraries — no paid/proprietary
dependency (e.g. Aspose) was needed once `msoffcrypto-tool`'s newer
(v6.0.0) encryption support was found; earlier research had assumed DOCX
encryption required a paid library, which turned out to be outdated.

## What was built

**Backend** — `backend/export_encrypt.py` (new file, ~105 lines):
- `POST /api/export/encrypt` — accepts a multipart file + filename +
  password, validates the password server-side (≥8 chars, defense in depth
  behind the frontend's own check). Determines file type from BOTH the
  filename extension AND the actual file signature (`%PDF-` magic bytes for
  PDF, `PK` zip signature for DOCX) — an extension alone isn't trusted, so a
  mismatched/renamed upload can't silently take the wrong code path or
  error confusingly. Encrypts via `_encrypt_pdf()` (`pikepdf.Encryption(user=
  password, owner=password, R=6)`) or `_encrypt_docx()`
  (`OOXMLFile(...).encrypt(password, ...)`), and streams the result back
  under the SAME original filename and correct media type — no `.zip`
  extension, no wrapper.
- Auth: `Depends(get_current_officer)` — the same dependency every other
  authenticated endpoint in this codebase uses (`export_docx.py`,
  `routes.py`, `workflow_routes.py`), **not role-restricted**. This is the
  structural reason role-consistency holds: the endpoint doesn't know or
  care whether the caller is a drafting officer, reviewer, or admin — it
  only requires *some* valid authenticated officer, exactly matching who was
  already permitted to trigger the underlying download. No permissions logic
  was touched or added.
- Registered in `backend/app.py` alongside the other routers.
- `requirements.txt`: added `pikepdf`, `msoffcrypto-tool`, and their real
  transitive dependencies (`cryptography`, `cffi`, `pycparser`, `olefile`) —
  regenerated via `pip freeze` inside the project's `venv` and diffed
  against the file to confirm an exact match. The earlier `pyzipper`/
  `pycryptodomex` entries (from the reverted ZIP approach) were removed —
  `pip uninstall`'d from the venv, not just deleted from the file.

**Frontend** — one shared modal, one shared hook, reused everywhere:
- `frontend/src/components/common/PasswordLockModal.jsx` (new) — password +
  confirm fields, client-side validation, reuses the existing
  `.modal-overlay`/`.modal-card`/`.modal-field`/`.btn-row` CSS classes
  already established by `Admin.jsx`'s own modals, so it looks native to the
  app rather than introducing new styling.
- `frontend/src/utils/passwordProtect.js` (new) — `validatePassword()`
  (≥8 chars, confirm-match) and `encryptAndDownload()` (calls the new
  `api.encryptExport()`, triggers the browser download of the resulting
  password-locked PDF/DOCX under its original filename).
- `frontend/src/hooks/usePasswordLockDownload.js` (new) — the shared
  "open modal → on confirm, generate the file → encrypt → download" sequence
  as one hook, so every trigger point calls the same `requestDownload(label,
  generateFn)` rather than reimplementing the flow.
- `frontend/src/api.js` — added `encryptExport(blob, filename, password)`,
  following the exact pattern `exportDocx()` already uses for auth headers
  and error handling.
- `frontend/src/utils/pdfExport.js` — `generateConflictPDF`,
  `generateReferencesReportPDF`, and `generateGRDocumentPDF` no longer call
  `.save()` (which triggered an immediate, unprotected browser download).
  They now return `{ blob, filename }` via jsPDF's `.output("blob")`, so the
  caller can route the blob through the password-lock flow first. Removed
  the now-outdated "NOT PASSWORD-PROTECTED" docstring note on the references
  report function.

## Every download trigger point — wired identically

| # | File | Trigger | Reachable by (per `App.jsx` routing) |
|---|------|---------|----------------------------------------|
| 1 | `DraftViewer.jsx` | GR Draft PDF | Drafting officer (`Draft.jsx`) **and** reviewer (`Approval.jsx`'s `ReviewingOfficerView`, which reuses `DraftViewer` per the prior consistency task) |
| 2 | `DraftViewer.jsx` | GR Draft DOCX | same as above |
| 3 | `History.jsx` | GR Draft PDF | any authenticated role — `/history` is `RequireAuth` only, not role-gated |
| 4 | `History.jsx` | GR Draft DOCX | same as above |
| 5 | `ConflictCard.jsx` | Full Conflict Report PDF | any authenticated role — used from `Draft.jsx`/`CheckConflicts.jsx`, both `RequireAuth` only |
| 6 | `ConflictCard.jsx` | Individual Conflict Report PDF | same as above |
| 7 | `ReferencesCard.jsx` | References Report PDF | same as above |

`Admin.jsx` (the officer-management page) and `ApprovingAuthorityView`
(Admin's diff-based approval screen inside `Approval.jsx`) have **no
download triggers of their own** — confirmed by grep — so there was nothing
to wire there. All 7 real trigger points across all 4 files now go through
the identical `usePasswordLockDownload` → `PasswordLockModal` →
`api.encryptExport` path.

## Verification

**Build**: `npm run build` — clean, no errors, after all four files edited.
`python3 -c "import app"` (from `backend/`, inside the project venv) —
imports cleanly, confirming `export_encrypt.py` and its `app.py`
registration are syntactically and structurally sound.

**Real end-to-end API + file-format testing**, live backend (`uvicorn`, port
8000), after switching to native encryption:

*DOCX*:
1. Logged in as `admin`, called the real `POST /api/export/docx` for an
   actual seeded draft (`09a854b4-df56-44cc-88e7-b6914e2c0d31`) to get a
   real, unencrypted GR DOCX — not a synthetic file.
2. Sent that real DOCX through `POST /api/export/encrypt` → `200`. `file`
   identifies the result as `CDFV2 Encrypted` (the genuine OLE/CFB
   encrypted-container signature Word itself produces — not a ZIP
   signature).
3. Opened it with `msoffcrypto`: a wrong password raises `InvalidKeyError`
   (correctly rejected); the correct password decrypts it, and re-parsing
   the decrypted bytes with `python-docx` recovers the exact original
   content, e.g. "Approve additional staff quota for rural primary health
   centers" — confirming the round-trip is byte-faithful, not just
   "some file came back."

*PDF*:
4. Generated a real minimal PDF with `pikepdf` (representative of what
   `html2pdf.js` would hand the endpoint — the endpoint doesn't care how the
   plain PDF was produced), sent it through `POST /api/export/encrypt` →
   `200`, `file` confirms `PDF document, version 1.7`.
5. Verified with `pikepdf` directly: opening WITHOUT a password raises
   `PasswordError` (i.e. it is genuinely encrypted, not just relabeled);
   the WRONG password also raises `PasswordError`; the CORRECT password
   opens it and `p.encryption` reports `V=5, R=6,
   stream_method=EncryptionMethod.aesv3, bits=256` — real AES-256 PDF
   encryption, not a placeholder.

*Cross-cutting*:
6. Confirmed server-side password validation independent of the frontend:
   a 7-character password → `400` / "Password must be at least 8
   characters."
7. Confirmed the endpoint requires auth: no `Authorization` header → `401`.
8. `requirements.txt` diffed against a fresh `pip freeze` of the project
   venv after all install/uninstall changes — exact match, confirming
   nothing is missing or stale.
9. `npm run build` — clean, no errors. Backend `uvicorn app:app` restart —
   clean startup, no import errors, `/health` → `200`.

**Role consistency**: unchanged from the ZIP-based version's verification —
the endpoint's auth dependency (`get_current_officer`) and all logic above
it are entirely role-agnostic; nothing in `_encrypt_pdf`/`_encrypt_docx` or
the route handler branches on `officer.role`. The only role-specific check
in the whole file is "is there a valid officer at all," which was already
re-confirmed by re-testing login + `/health` after this rewrite.

**What I could not verify**: on-screen rendering of the modal itself, or
opening one of these locked files in an actual copy of Microsoft
Word/Adobe Acrobat — no browser-automation tool and no Office/Acrobat
install are available in this environment, the same limitation disclosed in
every prior task's findings doc in this series. The structural/library-level
verification above (real encryption libraries reporting real AES parameters,
genuine wrong-password rejection, byte-faithful round-trip) is the strongest
verification available without those tools, but a quick manual check —
download a locked PDF and DOCX through the actual UI and open each in a real
PDF reader / Word — would close this last gap.

## Confirmed out of scope, untouched

- No role/permissions logic changed — `get_current_officer` was already the
  standard dependency for every export endpoint; nothing about who can
  download what was modified.
- Draft generation, prompts, parsing, conflict detection, retrieval — no
  file in any of those areas touched.
- `Admin.jsx`'s own existing password features (login, officer password
  reset) — unrelated, untouched.

## Files touched

- New: `backend/export_encrypt.py`,
  `frontend/src/components/common/PasswordLockModal.jsx`,
  `frontend/src/utils/passwordProtect.js`,
  `frontend/src/hooks/usePasswordLockDownload.js`.
- Modified: `backend/app.py` (router registration), `requirements.txt`
  (`pikepdf`, `msoffcrypto-tool`, `cryptography`, `cffi`, `pycparser`,
  `olefile`), `frontend/src/api.js` (`encryptExport`),
  `frontend/src/utils/pdfExport.js` (blob-returning generators),
  `frontend/src/components/drafting/DraftViewer.jsx`,
  `frontend/src/components/drafting/ConflictCard.jsx`,
  `frontend/src/components/drafting/ReferencesCard.jsx`,
  `frontend/src/pages/History.jsx`.
