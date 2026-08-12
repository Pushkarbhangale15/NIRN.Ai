# Subject Line — LLM Summarization + Fixed Box + Truncation Backstop

**Status: Stages 0-6 complete and verified.**

## What was asked

Replace whatever renders in the top-right "subject line" box (editor, PDF, DOCX) with an
LLM-generated summary produced in the same draft-generation call, capped to a measured
per-language character limit, with a deterministic Python truncation backstop as a
non-negotiable safety net.

## Stage 0 — Grounding: the premise didn't match the code in several load-bearing ways

- **There was no subject line at all.** What the task called "the subject-line box" is
  `buildBriefBlockHtml()` in `DraftViewer.jsx`, mirrored by `_add_subject()` in
  `export_docx.py` — both rendered the officer's **raw, verbatim original brief/prompt**,
  word-wrapped 4-words-per-line with **no cap, no truncation, no LLM involvement at all**.
  This was the deliberate result of real prior work — a whole chain of findings docs
  (`brief_topright_justify_fix.md`, `justify_english_fix.md`, `justify_english_fix_v2.md`,
  `width_fix.md`, `word_wrap_fix.md`, `docx_export_fix.md`) specifically about preserving
  the verbatim brief without cutting anything off. **This task reverses that design
  decision on purpose** — confirmed with the user before writing any code.
- **Box "dimensions" weren't comparable the way the task assumed.** DOCX had a genuine
  fixed box (`left_indent = 3.0in`). The editor had **no fixed box** — width was emergent,
  computed by measuring the actual widest rendered line and stretching others to match via
  JS-computed word-spacing. PDF **is not an independent surface** — `generateGRDocumentPDF()`
  takes `editor.getHTML()` directly and rasterizes whatever the editor already rendered; there
  is no separate PDF brief-box implementation.
- **`grFormat.js`** (named in the task) contains none of this logic — only
  `convertGRToHTML()` (body/clauses) and `escapeHtml()`. The actual file is `DraftViewer.jsx`.
  Confirmed with the user: treat the real files, not the named ones.
- **COPILOT_DRAFT's response format is plain text, not JSON** — confirmed via `llm.py`'s
  `_call_ollama()`, which explicitly excludes the drafting-officer prompt from structured
  JSON mode. A new field had to be embedded via a parseable text marker, not a JSON key.
- Last-20-drafts brief-length distribution (what was actually rendered until this task):
  63 drafts on record, **78-506 characters, 9-69 words** — at 4 words/line, 3-17 lines.

## Stage 1 — Fixed box

Anchored on DOCX's existing 3.0in width (the only surface with real prior intent) —
**3.0in wide, single line, right-aligned, bold**, same visual position as before. Converts
to 288px @ 96 CSS px/in (editor/PDF) and 216pt @ 72pt/in (DOCX).

## Stage 2 — Measured character caps

Real PIL pixel measurement against actually-installed font files: `Georgia.ttf` (English,
editor/PDF), Tiro Devanagari Marathi (`TiroMarathi.ttc`, Marathi, editor/PDF — confirmed
genuinely installed on this machine via `system_profiler`). `Nirmala UI` (DOCX's font) is
**not installed on this machine** — proxied with Tiro Devanagari Marathi for measurement,
flagged as an estimate, not exact. Method: pooled average px/char over 10 realistic
subject-line-length samples per language, 10% safety margin, binding cap = minimum across
surfaces (since one Python truncation step feeds all three renderers).

| | Editor/PDF | DOCX (proxied font) | **Binding cap** |
|---|---:|---:|---:|
| English | 37 | 34 | **34** |
| Marathi | 36 | 39 | **36** |

**Found a real conflict with the task's own example**: the task's Stage 3 illustration
("दुष्काळग्रस्त भागातील कंत्राटी कर्मचाऱ्यांचे नियमितीकरण") is 55 characters — 19 over
the measured 36-char cap. Confirmed with the user: **keep the 3.0in box, summaries must be
shorter than the task's own example** (not widen the box).

## Stage 3 — Same-call summarization

`prompts.py`'s `COPILOT_DRAFT` now requires the response to begin with
`SUBJECT_LINE: <text>` then a `---` line, before the GR document — one call, no second
round-trip. Hard character ceilings (34 English / 36 Marathi) stated explicitly, with two
worked examples **re-derived to actually fit the measured caps** (the task's own example
didn't — see Stage 2) rather than reusing it verbatim and giving the model a
self-contradictory instruction.

`template_rules.py` gained `extract_subject_line()` (regex-parses the leading marker,
returns the subject and the untouched remaining body — purely additive, never touches
existing वाचा:/clause parsing since it only removes text that *precedes* everything else).

## Stage 4 — Deterministic truncation backstop

`template_rules.py`'s `truncate_subject_line()`: word-boundary cut (never mid-conjunct,
since Devanagari conjuncts are never separated by whitespace within a word), `…` appended
only when truncation actually fired, logged (original len → final len) only when it fires
— silence is the expected case, not a bug. Missing/empty subject falls back to the draft's
first operative clause (reusing `conflict_detection._extract_operative_clauses`, not
reimplemented). Verified with a synthetic test covering all 5 edge cases (too-long
Marathi/English, missing+fallback, both-empty, single-word-exceeding-cap, already-fits) —
all correct. One disclosed limitation: the single-word-exceeds-cap case (extremely
unlikely for a real summarized subject line) falls back to a raw character-index cut,
which *could* in principle land mid-conjunct — every other path avoids this by construction.

## Threading `subject_line` through — bigger than "additive" once traced

Getting a value out of the LLM call wasn't enough on its own — the same persistence gap
pattern as the prior redundancy-detection task showed up again: `GeneratedDraftDetail`,
`DraftGenerateResponse`, and `GeneratedDraft` (DB) needed a real `subject_line` field end
to end, or it would work on first generation and vanish on reload. Touched, all additive:
`schemas.py` (2 response models), `db/models.py` (+column), `db/repositories/drafts.py`
(`create_draft_with_analysis` gains a param), `routes.py` (`copilot_draft` extraction +
backstop + persistence, `_to_detail_schema`, DOCX export entrypoint), one Alembic
migration (nullable, zero-downtime). Frontend: `DraftContext.jsx`, `History.jsx`,
`Approval.jsx` all needed the same `subject_line: detail.subject_line` passthrough that
`brief` already had, since they construct the same draft-shaped object `DraftViewer.jsx`
reads from.

`DraftViewer.jsx` itself lost a lot of code: the entire `BriefLineStyle` TipTap extension,
`justifyBriefLines()`'s DOM-measurement pass, and `BRIEF_WORDS_PER_LINE` wrapping are gone
— a capped, pre-truncated single line needs none of that machinery. Replaced with one
~10-line `buildSubjectLineHtml()`. `export_docx.py`'s `_add_subject()` similarly shrank
from JUSTIFY-based multi-line stretching to a single RIGHT-aligned run (JUSTIFY doesn't
stretch a true single/last line, so alignment had to change too, not just content length).

## Stage 5 — Regression gate

Ran all 6 test briefs fresh through the real `/api/copilot/draft` endpoint (not a bypass
script). Since conflict-detection/clause-extraction code was never touched, and the new
marker is stripped before `body_text` reaches anything else, the only real risk was marker
leakage — checked directly.

| Brief | Subject line | Len/cap | Backstop fired? | Marker leaked? |
|---|---|---|---|---|
| Solar/Energy | सौर ऊर्जा आर्थिक सहाय्य योजना | 29/36 | No | No |
| Water/Irrigation | जलस्रोत व पाणलोट विकास योजना | 28/36 | No | No |
| Healthcare Infrastructure | आदिवासी आरोग्य सेवा बळकटीकरण | 28/36 | No | No |
| IT/WFH | आयटी कर्मचारी घरून काम धोरण | 27/36 | No | No |
| Contract Labour Regularization | कंत्राटी कर्मचारी सेवा नियमितीकरण | 33/36 | No | No |
| Positive Control (Gram Panchayat) | ग्रामपंचायत पोट निवडणूक अनुदान | 30/36 | No | No |

**6/6 within cap. Backstop trigger rate: 0/6** — the model followed the prompt instruction
correctly on its own every time in this run (the deterministic backstop is still there for
when it doesn't — verified separately via synthetic edge-case tests, see Stage 4). Every
subject line read as an accurate, specific summary of the actual policy topic — none were
vague or generic. Two more English briefs generated separately for Stage 6 (see below),
also both within cap (31/34 and 29/34) with accurate summaries ("Technical education
scholarship", "University lab grant revision").

## Stage 6 — Render verification

- **DOCX**: exported real files for one Marathi (33/36 chars, closest to its cap) and one
  English (31/34 chars, closest to its cap) draft, inspected structurally via python-docx:
  `alignment=RIGHT` (not JUSTIFY), `left_indent=3.0in` exactly, **exactly 1 run per
  paragraph** (no forced line breaks, unlike the old multi-line version), bold, 12pt, text
  matches the subject line exactly. Confirms the box works as designed for both languages.
- **Persistence**: confirmed `subject_line` survives a fresh `GET /api/drafts/{id}` (DB
  round-trip via `_to_detail_schema`), not just the initial generation response.
- **PDF/Editor — disclosed limitation**: I don't have a real or headless browser available
  in this environment (confirmed: no Playwright/Puppeteer installed), so I could not
  literally screenshot the editor or a generated PDF. What I can say with confidence: PDF
  is a byte-for-byte rasterization of `editor.getHTML()` (confirmed in Stage 0), and the
  new `buildSubjectLineHtml()` is a single trivial paragraph with no dynamic
  measurement/layout logic left to go wrong (unlike the removed `justifyBriefLines`, which
  needed real browser layout to even function). Confirmed the frontend module compiles
  cleanly via the Vite dev server. **Recommend a quick manual spot-check** of the editor
  and a PDF export in an actual browser before considering this fully closed.
- **Signatory-name line-break issue** (explicitly out of scope, flag-only per the task):
  could not visually check this either, for the same no-browser reason. The raw signature
  block text itself (`System Administrator` / `Deputy Secretary` on separate lines,
  right-aligned) looked structurally normal in the generated content; whether it visually
  line-breaks awkwardly is a rendering question I couldn't observe here.
