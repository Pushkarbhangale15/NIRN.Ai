# NIRN.Ai

> **NIRN.Ai** is an AI-powered Government Resolution (GR) drafting and alignment assistant, built around the Maharashtra Government Resolution corpus.

It helps government officers draft new Government Resolutions, retrieve relevant existing GRs, detect cross-departmental policy conflicts, and resolve them — using Retrieval-Augmented Generation (RAG) over a ~98,929-GR corpus and a locally-run LLM.

---

## Contributors

NIRN.Ai was developed collaboratively by:

- **Pushkar Harishchandra Bhangale** — [@Pushkarbhangale15](https://github.com/Pushkarbhangale15)
- **Prasad Aher** — [@prasadaherzip](https://github.com/prasadaherzip)
- **Kumar Tambe** — [@KumarTambe](https://github.com/KumarTambe)
- **Tanmay Shinde** — [@prime-com](https://github.com/prime-com)

The repository history contains contributions from all four team members across the frontend, backend, semantic-search/FAISS pipeline, database/integration work, conflict detection, OCR, drafting, and workflow features.

---

## ✨ Features

- 📄 AI-assisted Government Resolution drafting with **Rich Text Editing (Tiptap)**, with a **Stop** button to cancel an in-flight generation
- 🔍 Semantic search across the Maharashtra GR corpus (FAISS + multilingual embeddings, cross-encoder reranking)
- ⚠ Cross-departmental policy conflict detection (deterministic rule engine + LLM verification), with **possible-duplicate detection** surfaced separately from real conflicts
- 🩹 One-click conflict **resolution** — revise a flagged clause, re-verify it clears, and persist the fix; batch-select multiple conflicts and duplicates to resolve, manually edit, or ignore together
- 📎 Upload a GR as a text-based PDF/DOCX/TXT, or a **scanned image/PDF** (async OCR pipeline), to check it against the corpus
- 📚 Automatic reference (citation) resolution against the corpus
- ✅ MOP template-compliance checking and bilingual terminology mapping
- 🔁 Three-tier approval workflow (Drafting Officer → Reviewing Officer → Approving Authority) with a full versioned audit trail and SHA-256 content-integrity verification
- 🌐 Bilingual support (Marathi & English) with optimized font rendering, in both the editor and generated content
- 🔐 Officer/Admin/Reviewer authentication (JWT), draft history, and PDF/DOCX export
- ⚡ Runs fully offline by default: local Ollama LLM, local FAISS vector search, local PostgreSQL (a hosted Gemini API path is also supported as an alternative — see [docs/architecture.md](docs/architecture.md))

---

## 🏗 Tech Stack

| Layer | Technology |
|--------|------------|
| Frontend | React 18, Vite 6, Tiptap 3, Framer Motion, React Router |
| Backend | FastAPI, Uvicorn, SQLAlchemy 2.0 (async, `asyncpg`) |
| Database | PostgreSQL (officers/drafts/conflicts, via Alembic migrations), SQLite (a small standalone official-URL cache only) |
| Embeddings | SentenceTransformers (`intfloat/multilingual-e5-base`) |
| Vector Search | FAISS (IVF-SQ8 scalar-quantized index) |
| Reranking | Cross-encoder (`BAAI/bge-reranker-v2-m3`), multilingual EN/Marathi |
| Text chunking | LangChain text splitters |
| LLM | Ollama (local, offline — this deployment runs `gemma4:26b`) or Google Gemini (hosted, optional alternative) |
| OCR ingestion | Tesseract + Poppler + OpenCV, for scanned GR uploads |
| PDF export | `html2pdf.js` (client-side, browser-rendered for correct Devanagari glyphs) |
| DOCX export | `python-docx` (server-side, Devanagari-safe fonts) |
| Dataset | Maharashtra Government Resolution corpus (~98,929 GRs) |

`torch`/`transformers`/`scikit-learn`/`scipy` in `requirements.txt` are transitive dependencies of
`sentence-transformers` and the reranker — not imported directly by application code.

---

## 📂 Project Structure

```text
NIRN PRASAD/
├── backend/                  # FastAPI app
│   ├── conflict_detection/   # rule engine + reranker + LLM verifier
│   ├── db/                   # SQLAlchemy models + repositories (Postgres)
│   ├── alembic/               # DB migrations
│   ├── knowledge/            # government terminology/glossary loader
│   ├── ocr_ingest/           # scanned GR OCR pipeline (Tesseract/OpenCV)
│   ├── gr_assistant/         # corpus chunking / embedding tooling (dev-time, not imported by the app)
│   ├── scripts/              # local Postgres provisioning
│   ├── data/                  # FAISS index, chunks, glossary JSON (mostly gitignored)
│   └── README.md             # backend internals: SQL conventions, auth model, seeded credentials
├── frontend/                 # React + Vite app
├── docs/                     # architecture, API reference, setup guide
├── mahGRs-main/              # raw GR corpus (gitignored, not required at runtime)
├── requirements.txt
└── README.md

---

## 🚀 Quick Start

Full instructions, including PostgreSQL setup, environment variables, and troubleshooting, are in
**[docs/setup.md](docs/setup.md)** — read that first on a new machine. Short version:

```bash
git clone <repository-url>
cd "NIRN PRASAD"

# Backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Frontend
cd frontend && npm install && cd ..

# Postgres — see backend/scripts/ for the provisioning script
cp .env.example .env   # then edit DATABASE_URL / ALEMBIC_DATABASE_URL / JWT_SECRET
cd backend && alembic upgrade head && python3 seed.py && cd ..

# Ollama
ollama pull gemma3:4b   # or the model you set as OLLAMA_MODEL in .env
```

Then, in three terminals:
```bash
ollama serve
cd backend && uvicorn app:app --reload
cd frontend && npm run dev
```

Open **http://localhost:3000** and log in with the seeded admin account
(`admin` / `NirnAdmin#2026` — change before any non-local use).

---

## 🗃️ Search Index / Embeddings

The FAISS index (`backend/data/index.faiss`, ~2.3 GB) and chunk store (`backend/data/chunks.pkl`,
~4.1 GB) are **not tracked in git** — too large, and not quickly rebuildable from source. See
[docs/setup.md §0](docs/setup.md#0-before-you-start--the-one-thing-that-makes-or-breaks-this) for how
to get them onto a new machine. The dev-time chunking/embedding scripts under
`backend/gr_assistant/` and `backend/one_off_scripts/` are historical tooling, not a repeatable
pipeline wired into the running app.

---

## 📖 Documentation

| Document | Description |
|----------|-------------|
| [docs/setup.md](docs/setup.md) | Full setup guide — Postgres, `.env`, seeding, running, troubleshooting |
| [docs/architecture.md](docs/architecture.md) | System architecture: data model, conflict-detection pipeline, retrieval, LLM layer, OCR ingestion, approval workflow |
| [docs/api.md](docs/api.md) | Full API route map (auth, drafts, conflicts, analysis, corpus, copilot, upload, export, workflow) |
| [backend/README.md](backend/README.md) | Backend internals: SQL injection prevention conventions, auth model, seeded credentials |
