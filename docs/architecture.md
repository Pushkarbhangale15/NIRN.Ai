# Architecture

NIRN.Ai is a FastAPI backend (async, Postgres-backed) plus a React/Vite frontend, built around a
retrieval-augmented pipeline over a Maharashtra Government Resolution (GR) corpus. This document
traces how a draft moves through the system, module by module, as implemented in code today.

---

## 1. High-level data flow

```
Officer prompt
    │
    ▼
POST /api/copilot/draft ─────► retrieval.search() ──► FAISS top-3 GR excerpts
    │                                                        │
    ▼                                                        ▼
prompts.COPILOT_DRAFT + retrieved context + Knowledge Base phrases + officer identity
    │
    ▼
llm.call_model()  (Ollama or Gemini, see §5)
    │
    ▼
template_rules validation (placeholder-leak retry) ──► GeneratedDraft persisted (status=draft)
    │
    ▼
POST /api/analysis/{draft_id}/conflicts ──► conflict_detection pipeline (see §3)
    │
    ▼
Officer resolves flagged clauses (POST /resolve → /resolve/accept)
    │
    ▼
Three-tier workflow: submit-for-review → forward-to-approval → approve  (see §4)
    │
    ▼
Export: .docx (export_docx.py) or client-side PDF (frontend/src/utils/pdfExport.js)
```

---

## 2. Data model (`backend/db/`)

SQLAlchemy 2.0 (`Mapped[...]` style), async engine via `asyncpg`. `get_session()` is a FastAPI
dependency that commits once per request and rolls back on any exception.

| Table | Purpose | Notable columns |
|---|---|---|
| `officers` | Auth + identity | `officer_id` (UUID), `login_id` (unique), `password_hash`, `role` (`officer`/`reviewer`/`admin`), `is_active`, `must_change_password` |
| `generated_drafts` | One row per draft GR | `content`/`content_plain`, `gr_number` (provisional, `NIRN/<DEPTCODE>/<YEAR>/<seq>`), `status` (`draft`→`submitted`→`reviewed`→`approved`, plus `returned`/`archived`), `version`, `retrieval_trace` (JSONB observability) |
| `draft_conflicts` | Many per draft | `conflict_ref` (unique, `CFL-<year>-<seq>`), `severity`, `relation` (`conflict`/`overlap`/`redundant`/`distinct` — a plain string, not a Postgres enum, since the taxonomy is still evolving), `detected_by` (`rule_engine`/`llm_verifier`), `resolution_status`, `source_ocr_low_confidence` |
| `draft_references` | Extracted citations | `extracted_gr_number`, `script` (latin/devanagari), `resolved` |
| `draft_versions` | Audit snapshot before every content overwrite | `content_sha256` (server-computed tamper-evidence hash), `edited_by`, `change_note` |
| `draft_workflow_events` | Append-only approval-chain audit trail | `from_status`/`to_status`, `actor_role` (snapshot at the time), `decision` |
| `gr_uploads` | OCR job lifecycle | `file_hash` (unique, dedupes re-uploads), `status` (`pending`→`processing`→`needs_review`/`complete`/`failed`), `block_confidences` (JSONB) |
| `number_counters` | Atomic sequence generator | Race-free `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`, backs GR numbers and conflict refs |

Repositories (`backend/db/repositories/*.py`) are the only code allowed to build SQL — every query
goes through SQLAlchemy `select()`/`insert()`/`update()`, never raw SQL string interpolation.

**Two separate database URLs** by design:
- `DATABASE_URL` — asyncpg, used by the running app, connects as a low-privilege `nirn_app` role (DML only).
- `ALEMBIC_DATABASE_URL` — sync psycopg2-style, superuser, used exclusively by Alembic for DDL/migrations.

**SQLite** appears in exactly one place: `backend/store.py` — a standalone `official_url_cache`
table (`backend/data/nirn_store.db`) caching resolved official-portal PDF URLs per GR number. It's
intentionally kept out of Postgres/Alembic since it needs no officer attribution, audit trail, or
relational integrity.

---

## 3. Conflict detection pipeline (`backend/conflict_detection/`)

Entry point: `detect_cross_department_conflicts(body_text, draft_language, trace=None)`, triggered by
`POST /api/analysis/{draft_id}/conflicts` and automatically after the OCR ingestion pipeline creates
a draft from a scanned GR.

1. **Clause extraction** — isolates the operative body (between the `"Government Resolution:"` /
   `"शासन परिपत्रक:"` marker and the Governor's sign-off) and splits on numbered clause boundaries,
   so citation lists (`"Read:"`/`"वाचा:"`) and copy-to lists aren't mistaken for directives.
2. **Boilerplate filtering** — regex-matches generic fund-disbursement/committee-evaluation phrasing
   and drops such clauses before retrieval, avoiding false "Critical" hits from shared procedural language.
3. **Priority ranking** — scores clauses 0–6 by keyword overlap; only used to decide which clauses get
   dropped if a draft exceeds the `MAX_CLAUSES_FOR_LLM` safety ceiling (12).
4. **Retrieval per clause** — `retrieval.search()` (top-15 candidates) **plus a guaranteed jurisdiction
   pass**: hardcoded department keyword lists (Revenue & Forest, GAD, Finance) force-include a
   department's candidates via `search_within_department()` even if they didn't rank in the unscoped
   top-K — a fix for confirmed cases where a relevant department's GRs didn't surface in top-30 despite
   hundreds of thousands of relevant chunks existing.
5. **Reranking** — a lazily-loaded cross-encoder (`BAAI/bge-reranker-v2-m3`, multilingual EN/Marathi,
   CPU-sized) narrows the widened candidate pool down to the final `CANDIDATES_PER_CLAUSE` (3) — this
   is what actually bounds LLM call volume.
6. **Stage 1 — deterministic rule engine** (`rule_engine.py`) — keyword-gated categories from
   `rules_config.json`, literal phrase-pair matching plus a numeric fallback (day-counts,
   member-counts, funding ratios) for Timeline/Committee/Funding categories. Runs on every candidate,
   free, no LLM call — if it fires, that candidate never reaches the LLM.
7. **Stage 2 — LLM verification** (`llm_verifier.py`) — only for candidates that survived reranking and
   weren't already resolved by the rule engine. Asks the model for structured JSON
   (`beneficiary_match`, `scope_match`, `relation`, `category`, `severity`, `confidence`, `evidence`,
   `reason`, `recommendation`). A deterministic post-process downgrades `relation` to `"overlap"` when
   the model's own structured facts show no real beneficiary/scope overlap — a lexical-false-positive
   guard that doesn't need a second model call.
8. **Observability** — when a trace object is passed, every clause/candidate gets a retrieval trace
   entry (reached-LLM?, rule-engine result, reranker score), persisted to
   `generated_drafts.retrieval_trace` so a "0 conflicts" result is distinguishable from "nothing was
   retrieved at all."

**Resolution flow**: officer picks a conflict + strategy (`reword`/`add_citation`/`add_carve_out`/
`defer_to_existing`) → `POST /resolve` asks the LLM to rewrite the clause, then re-verifies just that
one clause → `POST /resolve/accept` patches the draft's stored content, snapshots the prior text into
`draft_versions`, and marks the conflict resolved. `POST /resolve/mark-resolved` marks it resolved
without touching draft content, for the "I edited it myself in the editor" path.

**Redundant vs. conflicting**: items where `relation == "redundant"` (an existing GR already covers
the same ground, not an actual clash) are surfaced separately by the frontend as "Possible
Duplicates" — informational, not blocking, and not counted toward "Conflicts Detected" (see §6).

---

## 4. Retrieval / semantic search (`backend/retrieval.py`)

- **Embedding model**: `intfloat/multilingual-e5-base` (SentenceTransformers), lazy-loaded singleton.
  Queries are prefixed `"query: "`; the offline corpus embeddings were generated with a `"passage: "`
  prefix (E5 convention).
- **FAISS index**: an IVF-SQ8 (scalar-quantized) index — `backend/data/index.faiss` (~2.3 GB) — with
  `backend/data/index.faiss.flat.bak` (~9 GB) kept on disk as the original exact `IndexFlatIP`
  predecessor, not read by the running app. `nprobe` is explicitly set (512, ~99% recall@10 vs. exact
  search, ~120ms/query) rather than trusting whatever was serialized into the index.
- **Chunk store**: `backend/data/chunks.pkl` (~4.1 GB) — a pickled list of chunk metadata dicts
  (`gr_id`, `department`, `language`, `title`, `issued_on`, `text`, `gr_number`, `cited_references`),
  parallel-indexed to the FAISS vectors.
- **Query flow**: embed → L2-normalize → fetch `min(top_k*3, 50)` candidates from FAISS → apply a
  small same-language boost when the query/draft is Marathi (Devanagari-char-count heuristic) →
  re-sort → trim to `top_k`.
- `search_within_department()` fetches a wide net (500) and filters to one department in Python (no
  native per-department FAISS filtering) — used by the conflict-detection jurisdiction pass.
- `lookup_by_gr_number()` / `get_full_ocr()` stitch a full GR's text back together from its chunks,
  with a disk fallback reading raw `.txt` files under `mahGRs-main/GRs/*/`.

---

## 5. LLM layer (`backend/llm.py`, `backend/prompts.py`)

**Dual-provider**, switched via `LLM_PROVIDER`:

| Provider | When | Model | Notes |
|---|---|---|---|
| `ollama` | Local, fully offline | `OLLAMA_MODEL` (this deployment: `gemma4:26b`; project default: `gemma3:4b`) at `OLLAMA_BASE_URL` (default `http://localhost:11434`) | No rate limit; up to 2 connection retries with 1.5s backoff |
| `gemini` | Cloud, requires `LLM_API_KEY` | `LLM_MODEL` (default `gemini-2.0-flash`) via Google AI Studio's REST API (plain `httpx`/`requests` calls, no SDK dependency) | Token-bucket rate-limited (`LLM_RPM`, default 10/min), exponential backoff on 429/5xx |

`gemini` is the code's built-in fallback default if `LLM_PROVIDER` is unset, but **`.env.example`
configures `ollama`** — this project is meant to run fully offline against a local Ollama model; the
Gemini path exists as an alternative for machines without the GPU/RAM to run a local model well.

Everything funnels through `call_model(system_prompt, user_message, response_schema=None)` →
provider dispatch → `sanitize_llm_text()` (strips CJK/Cyrillic noise and stray markdown). A small
in-memory LRU cache (128 entries, SHA-256 keyed on provider + prompts) avoids repeat calls; a mock
responder kicks in if the LLM is unreachable or unconfigured, so downstream JSON parsers never see a
missing key.

**Prompt construction is RAG-style**: `COPILOT_DRAFT` embeds the exact official Marathi/English GR
format (headers, `वाचा:`/`Read:`, numbered clauses, sign-off) plus a mandatory subject-line preamble
with character ceilings. The route injects retrieved GR excerpts, the officer's resolved
name/designation, the server-computed generation date, and the top Knowledge Base phrases. If the
model leaks unrendered template placeholders, it retries once with a correction message before
failing with a 502.

---

## 6. Knowledge base (`backend/knowledge/`)

`loader.py` reads six JSON files from `backend/data/glossary/` at startup —
`government_knowledge_base.json` is required (the app refuses to start without it); the rest degrade
to empty if missing. `cache.py` builds thread-safe in-memory indexes (terms, departments,
designations, phrases, budget heads) so lookups do zero file I/O per request. `service.py` exposes a
single `KnowledgeService` singleton that every other module (LLM terminology mapping, draft
generation, OCR metadata extraction) calls through.

---

## 7. OCR ingestion (`backend/ocr_ingest/`)

Triggered by `POST /api/gr/upload` (scanned image/PDF), runs as a FastAPI `BackgroundTasks` job on
its own DB session:

1. Raw bytes are stored on disk under `backend/data/gr_uploads/<hash>.<ext>` — large binary blobs
   don't belong in a relational row, same reasoning as keeping the FAISS index out of Postgres.
2. `pdf2image` rasterizes PDFs at 300 DPI; OpenCV preprocesses each page (grayscale → denoise →
   Otsu-threshold deskew → binarize); `pytesseract` OCRs English+Marathi in one combined pass (GRs mix
   Marathi body with English headers). Low-confidence lines (below `OCR_CONFIDENCE_THRESHOLD`, 78) get
   a targeted single-language re-OCR retry.
3. Text is reflowed into paragraph/clause structure matching what the conflict-detection clause
   extractor expects, tracking low-confidence spans.
4. Metadata (GR number/date/department/subject) is extracted regex-first, then a single LLM call fills
   only the still-missing fields — it's never allowed to fabricate a value, `null` is an accepted output.
5. A normal `GeneratedDraft` is created and run through the **same, unmodified**
   `detect_cross_department_conflicts()` that typed drafts use. Conflicts whose flagged clause overlaps
   a low-confidence OCR span are marked `source_ocr_low_confidence=True`.
6. The upload is marked `needs_review` (if low-confidence spans or conflicts exist) or `complete`, and
   linked to the resulting draft — from there, all further action goes through ordinary draft endpoints.

---

## 8. Three-tier approval workflow

Roles: **Drafting Officer** → **Reviewing Officer** → **Approving Authority** (reusing the
`officer`/`reviewer`/`admin` role enum). Each transition is an atomic status+content change plus one
`draft_workflow_events` audit row:

`submit-for-review` → `review-queue` → `forward-to-approval` (optionally with edits) →
`approval-queue` → `approve` (accept reviewer's version, or keep the original) — or `return` at any
review/approval point, sending the draft back to the drafting officer with a required reason.

Once a draft is `approved`, further content edits are refused (`DraftImmutableError`). Every version
carries a `content_sha256` hash; `HashBadge` in the frontend recomputes it server-side on demand to
prove the stored content hasn't been tampered with since that version was saved — this hash check is
the project's integrity/tamper-evidence mechanism (there is no certificate-based digital signature
anywhere in the codebase).

---

## 9. Export

- **DOCX** (`backend/export_docx.py`) — renders the draft's stored content server-side with explicit
  Devanagari-safe font handling (`Nirmala UI`/`Mangal`) so Marathi text doesn't render as empty boxes
  in Word.
- **PDF** (`frontend/src/utils/pdfExport.js`) — client-side: renders styled HTML into a detached
  `<div>` and rasterizes it via `html2pdf.js` (`html2canvas` + `jsPDF`), chosen specifically so
  Devanagari glyphs render correctly through the browser's own font stack with zero font embedding.
  Three report types: full GR document, conflict-detection report (real conflicts and "possible
  duplicates" in separate sections), and a references-used report.

---

## 10. Frontend architecture

React 18 + Vite 6, no CSS framework, no state-management library — global state lives in three plain
React Contexts:

- **`DraftContext`** — the entire `/draft` workspace: prompt/department/language, generation stage
  (0–5), draft result, analysis report. `handleGenerate` creates an `AbortController` and stores it in
  a ref; `handleCancelGenerate` (wired to the drafting form's Stop button) aborts the in-flight
  request. An abort is treated as a deliberate user action, not an error — nothing is rolled back
  server-side, whatever was already persisted stays.
- **`LanguageContext`** — site-wide `en`/`mr` toggle, a flat translation dictionary, and font-family
  switching (`Tiro Devanagari Marathi`/`Noto Sans Devanagari` for Marathi content). The backend
  generates Marathi GR text directly (not client-side translation) when the officer selects Marathi
  as the output language.
- **`AuthContext`** — JWT stored in `sessionStorage`, pushed into the API layer's module-level auth
  token.

`frontend/src/api.js` uses relative paths and Vite's dev-server proxy (`/api`, `/health` →
`http://localhost:8000`) rather than a hardcoded base URL, so there's nothing to configure per
environment in development.

Key pages: `Draft` (AI drafting workspace), `CheckConflicts` (paste/upload an existing GR to check
against the corpus, no drafting), `Approval` (three-tier workflow UI), `History` (draft list +
version/workflow audit trail), `Admin` (officer + org-wide draft management), `Search`/`Home`
(semantic search over the corpus).

The Policy Conflicts panel (`components/drafting/ConflictCard.jsx`) splits results into three
buckets — active conflicts, "possible duplicates" (`relation === "redundant"`, shown as a distinct,
non-blocking, amber-highlighted section), and dismissed/ignored — with a shared checkbox-driven
selection toolbar for batch resolve/edit/ignore across both active conflicts and duplicates.

---

## 11. Settings (`backend/config.py`)

Pydantic `BaseSettings`, loaded from a root `.env`. Key groups: CORS origins; LLM provider settings
(§5); retrieval tuning (`TOP_K=8`, `FAISS_NPROBE=512`); conflict-detection tuning
(`MAX_CLAUSES_FOR_LLM=12`, `CANDIDATES_PER_CLAUSE=3`, `RULE_ENGINE_CANDIDATES_PER_CLAUSE=15`,
`CONFLICT_CONFIDENCE_FLOOR=0.45`); OCR (`MAX_UPLOAD_SIZE_MB=10`, `OCR_CONFIDENCE_THRESHOLD=78`);
chunking (`CHUNK_CHARS=500`, `CHUNK_OVERLAP=100`); the two DB URLs (§2); JWT (`HS256`, 12h expiry);
pagination defaults; and a `DEPARTMENT_CODES` map used to compose GR numbers.

Postgres schema migrations live under `backend/alembic/`, applied via `ALEMBIC_DATABASE_URL`
(superuser, DDL only) — entirely separate from the app's own low-privilege runtime connection.
