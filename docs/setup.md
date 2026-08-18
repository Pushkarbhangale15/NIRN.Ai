# Setup Guide

Follow this top to bottom on a new machine — most setup failures are a step done out of order (e.g.
seeding before Postgres is running).

## 0. Before you start — the one thing that makes or breaks this

This project has a vector search index that is **~6.4 GB and not tracked in git**
(`backend/data/index.faiss` + `backend/data/chunks.pkl`). Without it, search, draft generation, and
conflict detection will not work. It is not quickly rebuildable from source (the full-corpus embed is
a multi-hour job over ~98,929 GRs) — you need a copy of the actual files. Get them from whoever has
them (another team member's machine, a shared drive, wherever your team keeps the current export) and
place them under `backend/data/`. There is no automated downloader script in this repo.

`backend/data/glossary/` (~95 KB, several small JSON files) is also **required** —
`backend/knowledge/loader.py` refuses to start without `government_knowledge_base.json` specifically.
It's small enough to always travel with the rest of the repo.

`backend/data/index.faiss.flat.bak` (~9 GB, the uncompressed predecessor of `index.faiss`) and
`backend/data/metadata.txt` (~115 MB) are **not** read by the running app — don't worry about
transferring them.

## 1. Prerequisites

Install these first, in this order:

| Tool | Version used in this deployment | Get it |
|---|---|---|
| Python | 3.14.x (3.11+ should also work) | https://www.python.org/downloads/ |
| Node.js | v26.x | https://nodejs.org |
| PostgreSQL | 18.x | macOS: `brew install postgresql@18` · Windows/Linux: https://www.postgresql.org/download/ |
| Ollama | latest | https://ollama.com/download |
| Tesseract OCR | any recent version | macOS: `brew install tesseract` · needed for scanned-GR ingestion |
| Poppler (`pdftoppm`) | any recent version | macOS: `brew install poppler` · needed to rasterize scanned PDFs |
| git | any recent version | usually already installed |

Tesseract and Poppler are system binaries, not installable via `pip` — `requirements.txt` covers
`pytesseract`/`pdf2image`, which are just Python wrappers around them.

After installing Ollama, pull the model this deployment uses:
```bash
ollama pull gemma4:26b
```
(The project's own default, if you'd rather use a smaller model, is `gemma3:4b` — set `OLLAMA_MODEL`
accordingly in `.env`, see Step 6.)

## 2. Get the code and check what data you have

```bash
git clone <repository-url>
cd "NIRN PRASAD"
ls -la backend/data/
```

- If you already see `index.faiss` and `chunks.pkl` (each several GB), you have a full copy already —
  skip to Step 3.
- If `backend/data/` is missing or only has the small `glossary/` subfolder — expected for a fresh
  `git clone` (gitignored). Continue to Step 3; come back to Step 0's instructions to get the index
  onto this machine before you try to run the backend.

## 3. Backend: Python environment

```bash
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
```

## 4. Frontend dependencies

```bash
cd frontend
npm install
cd ..
```

If you hit an error like `Cannot find module @rollup/rollup-<platform>` or a `dlopen`/code-signature
failure when you later run `npm run dev` — this is a known npm optional-dependencies bug, not a
project problem:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
cd ..
```

## 5. PostgreSQL

Provision the database and a restricted application role with the provided script (idempotent, safe
to re-run):
```bash
export NIRN_APP_PASSWORD='choose-a-password'
./backend/scripts/setup_local_db.sh
```
This creates the `nirn_ai` database, enables the `pgcrypto` extension (for `gen_random_uuid()`), and
creates a login-only `nirn_app` role your app will connect as (Alembic connects as your Postgres
superuser instead — DDL only, never used by the running app).

## 6. Environment variables

```bash
cp .env.example .env
```
Edit `.env`:
- `DATABASE_URL` — `postgresql+asyncpg://nirn_app:<NIRN_APP_PASSWORD>:localhost:5432/nirn_ai`
- `ALEMBIC_DATABASE_URL` — `postgresql://postgres:<your-superuser-password>@localhost:5432/nirn_ai`
- `JWT_SECRET` — generate one: `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`
- `LLM_PROVIDER=ollama` (default in `.env.example`, fully offline) with `OLLAMA_MODEL`/`OLLAMA_BASE_URL`
  — or `LLM_PROVIDER=gemini` with `LLM_API_KEY` if you'd rather call Google's hosted API instead of
  running a local model. See [architecture.md §5](architecture.md#5-llm-layer-backendllmpy-backendpromptspy).

## 7. Migrate and seed

```bash
cd backend
alembic upgrade head
python3 seed.py
cd ..
```
`seed.py` creates one admin and two sample officers if they don't already exist, and prints their
credentials. Default seeded admin: `admin` / `NirnAdmin#2026` — **change this before any non-local
use.**

## 8. Run it

In three terminals:
```bash
ollama serve
cd backend && uvicorn app:app --reload
cd frontend && npm run dev
```
Open **http://localhost:3000** and log in.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `KnowledgeBaseLoadError` on backend startup | `backend/data/glossary/government_knowledge_base.json` missing — see Step 0 |
| Search/draft generation returns nothing / errors | `index.faiss` or `chunks.pkl` missing from `backend/data/` — see Step 0 |
| 401 on every request after login | `JWT_SECRET` changed since the token was issued — log in again |
| Alembic can't connect | `ALEMBIC_DATABASE_URL` must point at a superuser role, not `nirn_app` |
| OCR upload stuck in `processing` | check `tesseract`/`pdftoppm` are on `PATH` (`which tesseract pdftoppm`) |
| LLM calls fail or return mock/placeholder text | Ollama not running (`ollama serve`), wrong `OLLAMA_MODEL` name, or (Gemini path) invalid/missing `LLM_API_KEY` |
