# API Reference

Traced directly from `backend/app.py` and the route modules it mounts (`routes.py`,
`auth_routes.py`, `admin_routes.py`, `workflow_routes.py`, `export_docx.py`). All routers are
included with no path prefix — every route's full path is written out in its own decorator.

## Conventions

- **Base URL**: `http://localhost:8000` in development (frontend talks to it via Vite's dev proxy).
- **Auth**: `Authorization: Bearer <jwt>`. Obtained from `POST /api/auth/login`, 12h expiry (`HS256`).
- **Pagination**: `page` (≥1) and `page_size` (≤100, default 20) query params, consistently on every
  `Paginated*` response shape.
- **Ownership rule** (applied to every per-draft route below marked "owner or reviewer/admin"):
  `reviewer`/`admin` roles can access any draft; an `officer` can only access drafts where
  `drafted_by == officer_id`.
- **Errors**: FastAPI/Pydantic validation errors (422) plus explicit `HTTPException`s with a `detail`
  string. Unhandled exceptions return a generic 500 (`"Internal error. Check server logs."`) — details
  are only logged server-side, never returned to the client.
- ⚠️ **Routes with no auth at all**: `POST /api/conflicts/detect`, `POST /api/copilot/compare`,
  `POST /api/copilot/explain-clause`, `POST /api/upload-gr/parse-file`, `GET /api/corpus/*`,
  `GET /api/knowledge/search`. Every other state-changing route requires at least `get_current_officer`.

---

## Health

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` | — | Service name/version/docs link |
| GET | `/health` | — | Vector DB connected? LLM configured? |
| GET | `/api/health/db` | — | Raw Postgres connectivity + round-trip latency |

## Auth (`auth_routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | — (rate-limited: 5/min/IP) | `{login_id, password}` → `{access_token, token_type, officer}` |
| GET | `/api/officers/me` | officer | Current officer profile |
| POST | `/api/officers/me/change-password` | officer | `{current_password, new_password}` → updated profile |

All login failures return the same generic 401 message (no user-enumeration signal).

## Admin — officers & org-wide drafts (`admin_routes.py`)

All routes require `admin` role (enforced at both router and per-route level).

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/officers` | Paginated/filterable officer list (`search`, `role`, `department`, `is_active`) |
| POST | `/api/officers` | Create officer (409 if `login_id` taken) |
| PATCH | `/api/officers/{officer_id}` | Update name/department/designation/role |
| PATCH | `/api/officers/{officer_id}/deactivate` | Deactivate (400 if self, or the last active admin) |
| PATCH | `/api/officers/{officer_id}/activate` | Reactivate |
| POST | `/api/officers/{officer_id}/reset-password` | Sets a strong random password, returned **once** |
| DELETE | `/api/officers/{officer_id}` | Hard delete (400 self/last-admin; 409 if officer has drafts — deactivate instead) |
| GET | `/api/officers/{officer_id}/drafts` | Paginated draft history for one officer |
| GET | `/api/admin/drafts` | All drafts (filters: `officer_id`, `status`, `department`, `search`) |
| GET | `/api/admin/summary` | `{total_drafts, total_unresolved_conflicts, active_officers, drafts_last_7_days}` |

## Drafts — CRUD & history (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/drafts` | officer | Create a draft manually (not AI-generated) |
| GET | `/api/drafts` | officer | List drafts — own only for `officer` role, all for `reviewer`/`admin`. Filters: `status`, `department`, `search`, `sort_by`, `sort_desc` |
| GET | `/api/drafts/{draft_id}` | owner or reviewer/admin | Full detail incl. conflicts + references |
| PATCH | `/api/drafts/{draft_id}` | owner or reviewer/admin | Save editor content; snapshots prior version; 409 if draft is `approved` (immutable) |
| DELETE | `/api/drafts/{draft_id}` | owner or reviewer/admin | Soft delete → status `archived` (204) |

## Conflicts (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/drafts/{draft_id}/conflicts` | owner or reviewer/admin | List persisted conflicts (`include_dismissed`, default true) |
| GET | `/api/drafts/{draft_id}/retrieval-trace` | owner or reviewer/admin | Per-clause retrieval observability from the most recent run |
| PATCH | `/api/conflicts/{conflict_id}/dismiss` | owner (via parent draft) | Mark a conflict dismissed, with optional reason |
| POST | `/api/conflicts/{conflict_id}/resolve` | owner | LLM-revises the flagged clause per a `strategy`, re-verifies it, returns a diff + `cleared` bool — **does not patch the draft** |
| POST | `/api/conflicts/{conflict_id}/resolve/accept` | owner | Commits a previously-generated revision: patches draft content, marks conflict resolved (idempotent; 409 if the flagged clause no longer matches current content) |
| POST | `/api/conflicts/{conflict_id}/resolve/mark-resolved` | owner | Marks resolved without patching draft content (manual-edit-in-editor path) |
| POST | `/api/conflicts/detect` | **none** | Stateless: accepts a raw draft payload, runs conflict detection, returns a report — no persistence |

`strategy` (for `/resolve`) is one of `reword` / `add_citation` / `add_carve_out` /
`defer_to_existing`. Conflicts where `relation == "redundant"` represent an existing GR covering the
same ground (not an actual clash) — the frontend surfaces these as non-blocking "possible duplicates."

## Analysis — the four review objectives (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/analysis/{draft_id}/template` | owner or reviewer/admin | MOP template-compliance check (instant, no AI); Marathi/English variant by `draft.language` |
| POST | `/api/analysis/{draft_id}/references` | owner or reviewer/admin | Extract + resolve GR citations against the corpus |
| POST | `/api/analysis/{draft_id}/conflicts` | owner or reviewer/admin | Cross-department conflict detection (LLM-backed, slowest route); persists retrieval trace + conflict rows |
| POST | `/api/analysis/{draft_id}/terminology` | owner or reviewer/admin | Bilingual (Marathi↔English) terminology mapping |
| POST | `/api/analysis/{draft_id}` | owner or reviewer/admin | Runs all four, computes `overall_status` (`clean`/`needs_review`/`blocked`) |

## Corpus / search (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/corpus/{gr_id}/ocr` | — | Full reconstructed OCR text for one GR (optional `language` filter) |
| GET | `/api/official-source/{gr_number}` | — | Resolve the official-portal PDF URL for a GR |
| GET | `/api/official-gr/{gr_number}` | — | Same as above (duplicate route, kept for compatibility) |
| GET | `/api/corpus/search` | optional | Semantic search over the GR corpus. Public — auth only attributes the query in logs, results are identical either way |
| GET | `/api/knowledge/search` | — | Instant terminology lookup (English/Marathi) against the Knowledge Base |

## Copilot / LLM-assisted drafting (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/copilot/draft` | officer | Generate a full draft GR from a prompt (retrieval-augmented; auto-retries once on placeholder-leak); persists the draft |
| POST | `/api/copilot/compare` | **none** | Side-by-side LLM comparison of two GRs by id |
| POST | `/api/copilot/explain-clause` | **none** | Plain-language LLM explanation of a clause |

## File upload / OCR ingestion (`routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/upload-gr/parse-file` | **none** | Synchronous text extraction from `.pdf`/`.docx`/`.txt` (20MB cap; no OCR fallback for scanned PDFs — use the route below) |
| POST | `/api/gr/upload` | officer | Async: accepts a scanned image/PDF, stores it, schedules the OCR pipeline as a background job, dedupes by content hash; returns `202` immediately |
| GET | `/api/gr/upload/{upload_id}` | uploader or reviewer/admin | Poll status of a background OCR job |

Allowed extensions for `/api/gr/upload`: `.pdf .png .jpg .jpeg .tiff .tif`. Upload size limit is
`MAX_UPLOAD_SIZE_MB` (10MB default).

## Export (`export_docx.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/export/docx` | owner or reviewer/admin | Renders the draft's stored content server-side to a Devanagari-safe `.docx`, streamed as an attachment |

## Workflow — three-tier approval (`workflow_routes.py`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/drafts/{draft_id}/submit-for-review` | owner | Drafting officer submits own draft into review |
| GET | `/api/review-queue` | reviewer/admin | Paginated queue awaiting review, filter by `department` |
| POST | `/api/drafts/{draft_id}/forward-to-approval` | officer (role-checked) | Reviewer forwards (optionally with edits) to the approving authority |
| GET | `/api/approval-queue` | admin | Paginated queue awaiting final approval |
| GET | `/api/drafts/{draft_id}/approval-view` | admin | Side-by-side submitted-vs-reviewed content + diff + history, for the approver |
| POST | `/api/drafts/{draft_id}/approve` | admin | `{decision: "accept_reviewer_version" \| "keep_original"}` |
| POST | `/api/drafts/{draft_id}/return` | reviewer or admin | Returns the draft to the drafting officer with a required reason (20–2000 chars) |
| GET | `/api/drafts/{draft_id}/workflow-history` | owner or reviewer/admin | Full audit-event history for a draft |
| GET | `/api/drafts/{draft_id}/versions/{version_number}/verify` | owner or reviewer/admin | SHA-256 integrity check of a stored version snapshot |
| GET | `/api/drafts/{draft_id}/diff` | owner or reviewer/admin | Computed diff between two versions (`from_version`, `to_version` query params) |

Status progression: `draft` → `submitted` → `reviewed` → `approved` (or `returned` at any
review/approval point, or `archived` on delete). A draft becomes immutable once `approved`.
