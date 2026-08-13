"""
export_docx.py — Task 5a: renders a stored draft as a .docx formatted
like a real Maharashtra GR.

SQL RULE: the route below never builds a query — it loads the draft via
db.repositories.drafts, the same audited path every other draft read
uses. See backend/README.md, "SQL injection prevention".

DEVANAGARI FONT — the most common failure in this task: Word renders a
run's text using its **complex-script (w:cs) font**, not its ASCII
font, whenever the run contains complex-script code points (Devanagari
included). python-docx's high-level `run.font.name` only ever writes
`w:ascii`/`w:hAnsi`. Leaving `w:cs`/`w:eastAsia` unset falls back to
whatever the style/theme default is (frequently a Latin-only font),
which is exactly how Marathi ends up as empty boxes. `_set_run_font`
below sets all four rFonts slots explicitly and identically, on every
run, regardless of script — see "How this was verified" at the bottom
of this file for how that was checked without a Word install on hand.
"""

import html
import io
import logging
import re
import uuid
from datetime import date as date_type
from html.parser import HTMLParser
from typing import List, Optional, Tuple

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.shared import Inches, Pt
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

import template_rules
from db.base import get_session
from db.models import Officer
from db.repositories import drafts as drafts_repo
from deps import get_current_officer
from export_security import ExportProtectionError, build_doc_password, encrypt_docx_bytes, encrypt_pdf_bytes
from schemas import ExportDocxRequest

logger = logging.getLogger("nirn.export_docx")

router = APIRouter()

DEVANAGARI_FONT = "Nirmala UI"
DEVANAGARI_FALLBACK_FONT = "Mangal"


# =====================================================================
# Font handling
# =====================================================================

def _set_run_font(run, *, size_pt: float = 12, bold: bool = False, italic: bool = False, underline: bool = False) -> None:
    """
    Sets ascii, hAnsi, eastAsia AND cs (complex-script) to the same
    Devanagari-capable font on this run, explicitly, via the raw OOXML
    element — not just run.font.name, which only touches ascii/hAnsi
    and leaves w:cs (what Word actually uses to render Devanagari)
    untouched. Mangal is recorded as the documented fallback in the
    document's default styles (see _configure_fallback_style) for
    machines without Nirmala UI installed.
    """
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.italic = italic
    run.font.underline = underline

    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    for slot in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rFonts.set(qn(slot), DEVANAGARI_FONT)


def _configure_fallback_style(document: Document) -> None:
    """
    Sets Mangal as the complex-script font on the document's Normal
    style, so any text Word lays out from style defaults (rather than
    an explicit per-run override) still resolves to a Devanagari-capable
    font on machines where Nirmala UI isn't installed.
    """
    normal = document.styles["Normal"]
    rpr = normal.element.get_or_add_rPr()
    rFonts = rpr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rpr.append(rFonts)
    rFonts.set(qn("w:ascii"), DEVANAGARI_FONT)
    rFonts.set(qn("w:hAnsi"), DEVANAGARI_FONT)
    rFonts.set(qn("w:eastAsia"), DEVANAGARI_FONT)
    rFonts.set(qn("w:cs"), DEVANAGARI_FALLBACK_FONT)


# =====================================================================
# Tiptap HTML -> docx mapping
#
# Never dumps raw HTML tags into the document — walks the tag tree and
# maps each element to the matching Word construct.
# =====================================================================

class _DocxHtmlBuilder(HTMLParser):
    _HEADING_SIZES = {"h1": 20, "h2": 16, "h3": 14}

    def __init__(self, document: Document):
        super().__init__()
        self.document = document
        self._bold = False
        self._italic = False
        self._underline = False
        self._list_stack: List[str] = []  # "ul" | "ol"
        self._current_paragraph = None
        self._current_style = "body"  # "body" | "h1" | "h2" | "h3" | "list"

    def _start_paragraph(self, style: str = "body") -> None:
        self._current_style = style
        p = self.document.add_paragraph()
        if style == "body":
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        elif style == "list_bullet":
            p.style = "List Bullet"
        elif style == "list_number":
            p.style = "List Number"
        elif style in ("h1", "h2", "h3"):
            # Word's actual Heading N paragraph style — not just a bold,
            # larger run — so it participates in the outline/navigation
            # pane and any Word-generated table of contents.
            p.style = f"Heading {style[1]}"
        self._current_paragraph = p

    def _ensure_paragraph(self):
        if self._current_paragraph is None:
            self._start_paragraph("body")
        return self._current_paragraph

    def handle_starttag(self, tag, attrs):
        if tag in ("h1", "h2", "h3"):
            self._start_paragraph(tag)
        elif tag == "p":
            self._start_paragraph("body")
        elif tag == "ul":
            self._list_stack.append("ul")
        elif tag == "ol":
            self._list_stack.append("ol")
        elif tag == "li":
            list_type = self._list_stack[-1] if self._list_stack else "ul"
            self._start_paragraph("list_bullet" if list_type == "ul" else "list_number")
        elif tag in ("strong", "b"):
            self._bold = True
        elif tag in ("em", "i"):
            self._italic = True
        elif tag == "u":
            self._underline = True
        elif tag == "br":
            self._ensure_paragraph().add_run().add_break()

    def handle_endtag(self, tag):
        if tag in ("h1", "h2", "h3", "p", "li"):
            self._current_paragraph = None
        elif tag in ("ul", "ol"):
            if self._list_stack:
                self._list_stack.pop()
        elif tag in ("strong", "b"):
            self._bold = False
        elif tag in ("em", "i"):
            self._italic = False
        elif tag == "u":
            self._underline = False

    def handle_data(self, data):
        if not data or not data.strip():
            if data != " ":
                return
        p = self._ensure_paragraph()
        run = p.add_run(data)
        size = self._HEADING_SIZES.get(self._current_style, 12)
        heading_bold = self._current_style in ("h1", "h2", "h3")
        _set_run_font(
            run,
            size_pt=size,
            bold=self._bold or heading_bold,
            italic=self._italic,
            underline=self._underline,
        )


_HTML_START_RE = re.compile(r"^<(p|div|h[1-6]|table)[\s>]", re.IGNORECASE)


def _looks_like_html(text: str) -> bool:
    return bool(_HTML_START_RE.match((text or "").strip()))


def _plain_text_to_paragraph_html(text: str) -> str:
    """
    A draft's `content` is raw LLM plain text (with literal '\\n' line
    breaks) until an officer explicitly saves an edit through the
    Tiptap editor, which submits real HTML instead. Feeding that plain
    text straight into _DocxHtmlBuilder used to produce ONE giant
    justified paragraph, with python-docx silently turning every
    embedded '\\n' into a <w:br/> soft line break rather than a new
    paragraph. Word then justifies each of those short forced lines
    individually — stretching a five-word line to fill the entire
    text width — which is what "text scattered all over the page"
    actually was. Splitting on blank lines into real paragraphs (no
    embedded '\\n' ever reaches add_run) avoids that entirely.
    """
    lines = (text or "").replace("\r\n", "\n").split("\n")
    paragraphs: List[str] = []
    buffer: List[str] = []

    def flush() -> None:
        if buffer:
            merged = " ".join(buffer).strip()
            if merged:
                paragraphs.append(merged)
            buffer.clear()

    for raw_line in lines:
        line = raw_line.strip()
        if not line:
            flush()
            continue
        buffer.append(line)
    flush()

    if not paragraphs:
        return "<p></p>"
    return "".join(f"<p>{html.escape(p)}</p>" for p in paragraphs)


def _render_html_body(document: Document, html_content: str) -> None:
    content = html_content or ""
    if not _looks_like_html(content):
        content = _plain_text_to_paragraph_html(content)
    builder = _DocxHtmlBuilder(document)
    builder.feed(content)
    builder.close()


# =====================================================================
# Header / subject / references / signature blocks
# =====================================================================

def _add_centered_run(paragraph, text_, *, size_pt=12, bold=False):
    run = paragraph.add_run(text_)
    _set_run_font(run, size_pt=size_pt, bold=bold)
    return run


def _add_header_block(document: Document, *, department: str, gr_number: Optional[str], issue_date: str, is_marathi: bool) -> None:
    p1 = document.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _add_centered_run(p1, "महाराष्ट्र शासन", size_pt=16, bold=True)

    p2 = document.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _add_centered_run(p2, "Government of Maharashtra", size_pt=13, bold=True)

    p3 = document.add_paragraph()
    p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _add_centered_run(p3, department.replace("_", " "), size_pt=12, bold=True)

    p4 = document.add_paragraph()
    p4.alignment = WD_ALIGN_PARAGRAPH.CENTER
    gr_label = "शासन निर्णय क्रमांक" if is_marathi else "Government Resolution No."
    date_label = "दिनांक" if is_marathi else "Date"
    _add_centered_run(
        p4,
        f"{gr_label}: {gr_number or 'PROVISIONAL — NOT YET ISSUED'}    {date_label}: {issue_date}",
        size_pt=11,
    )

    # Horizontal rule beneath the header, via a bottom paragraph border.
    hr_p = document.add_paragraph()
    p_pr = hr_p._p.get_or_add_pPr()
    p_borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "12")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), "000000")
    p_borders.append(bottom)
    p_pr.append(p_borders)


def _add_subject(document: Document, subject_line: Optional[str], is_marathi: bool) -> None:
    """
    The AI-generated subject line -- unlabeled, bold, right-aligned,
    ALWAYS a single line -- mirroring the TipTap editor/PDF export's
    subject-line block (see findings/brief_topright_*.md for the retired
    verbatim-brief mechanism this replaced, and
    findings/redundancy_detection_relation_field.md-style task log for
    the subject-line work itself). Already summarized and length-capped
    server-side (backend/prompts.py's COPILOT_DRAFT + template_rules.py's
    truncate_subject_line()) to fit this exact box, so unlike the old
    verbatim brief text, no multi-line wrapping or JUSTIFY-stretch is
    needed here -- a capped string fits one line by construction.

    left_indent narrows the paragraph and keeps its right edge at the
    normal page margin (no right_indent set), so the box is roughly the
    right half of the text column -- same position the old multi-line
    block occupied, just no longer needing JUSTIFY to fill it, since
    RIGHT alignment alone puts a single line flush against that same
    right edge.
    """
    if not subject_line or not subject_line.strip():
        # No subject line exists for OCR-uploaded drafts or any draft that
        # somehow has neither an LLM-produced nor a fallback-derived one
        # -- nothing to render, matching the editor's own behaviour for
        # the identical case (see brief_topright_display_implementation.md).
        return

    p = document.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p.paragraph_format.left_indent = Inches(3.0)
    run = p.add_run(subject_line.strip())
    _set_run_font(run, size_pt=12, bold=True)


def _add_references_section(document: Document, references, is_marathi: bool) -> None:
    if not references:
        return
    heading = document.add_paragraph()
    label = "संदर्भ" if is_marathi else "Reference"
    run = heading.add_run(f"{label}:")
    _set_run_font(run, size_pt=12, bold=True)

    for ref in references:
        p = document.add_paragraph(style="List Number")
        text_ = ref.reference_text if hasattr(ref, "reference_text") else str(ref)
        run = p.add_run(text_)
        _set_run_font(run, size_pt=12)


# Matches the closing benediction line in either script/wording variant —
# used to find where the LLM's own inline signature block starts in
# `content`, so it can be excised in favor of the single, correctly
# right-aligned block _add_closing_and_signature_block renders instead.
# See findings/signatory_block_audit.md — DOCX previously rendered this
# block TWICE (once here, once inline from the LLM's own text at whatever
# alignment _render_html_body happened to give it).
_CLOSING_LINE_RE = re.compile(
    r"महाराष्ट्राचे\s+राज्यपाल\s+यांच्या\s+(?:आदेशानुसार\s+व\s+नावाने|नावाने\s+व\s+आदेशानुसार)\.?"
    r"|By\s+order\s+and\s+in\s+the\s+name\s+of\s+the\s+Governor\s+of\s+Maharashtra\.?",
    re.IGNORECASE | re.UNICODE,
)
_COPY_TO_RE = re.compile(r"प्रत\s*,|Copy\s+to\s*:", re.IGNORECASE | re.UNICODE)
_HTML_P_BLOCK_RE = re.compile(r"<p\b[^>]*>.*?</p>", re.DOTALL | re.IGNORECASE)


def _split_off_signature(content: str) -> Tuple[str, str]:
    """
    Cuts the closing line + name + designation out of `content`, returning
    (everything before the closing line, everything from the next प्रत/
    Copy-to marker onward). If no closing line is found, returns
    (content, "") unchanged. Handles both raw plain-text drafts and
    Tiptap-saved HTML (operates on whole <p>...</p> blocks in that case,
    so a mid-tag cut never reaches the HTML parser).
    """
    if _looks_like_html(content):
        blocks = list(_HTML_P_BLOCK_RE.finditer(content))
        closing_idx = next((i for i, m in enumerate(blocks) if _CLOSING_LINE_RE.search(m.group(0))), None)
        if closing_idx is None:
            return content, ""
        after_idx = next(
            (j for j in range(closing_idx + 1, len(blocks)) if _COPY_TO_RE.search(blocks[j].group(0))),
            None,
        )
        before = content[: blocks[closing_idx].start()].rstrip()
        after = content[blocks[after_idx].start():] if after_idx is not None else ""
        return before, after

    lines = content.split("\n")
    closing_idx = next((i for i, line in enumerate(lines) if _CLOSING_LINE_RE.search(line)), None)
    if closing_idx is None:
        return content, ""
    after_idx = next(
        (j for j in range(closing_idx + 1, len(lines)) if _COPY_TO_RE.search(lines[j])),
        None,
    )
    before = "\n".join(lines[:closing_idx]).rstrip()
    after = "\n".join(lines[after_idx:]) if after_idx is not None else ""
    return before, after


def _add_closing_and_signature_block(document: Document, *, name: str, designation: str, is_marathi: bool) -> None:
    document.add_paragraph()  # spacer
    closing_text = (
        "महाराष्ट्राचे राज्यपाल यांच्या आदेशानुसार व नावाने."
        if is_marathi
        else "By order and in the name of the Governor of Maharashtra."
    )
    p0 = document.add_paragraph()
    p0.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    _add_centered_run(p0, closing_text, size_pt=12, bold=True)

    p1 = document.add_paragraph()
    p1.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    _add_centered_run(p1, f"({name})", size_pt=12, bold=True)

    p2 = document.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    _add_centered_run(p2, designation, size_pt=12)

    p3 = document.add_paragraph()
    p3.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    _add_centered_run(p3, "महाराष्ट्र शासन", size_pt=12, bold=True)


def _add_page_numbers(document: Document) -> None:
    """Page numbers in the footer: `PAGE` field, centered."""
    section = document.sections[0]
    footer = section.footer
    p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    run = p.add_run()
    _set_run_font(run, size_pt=10)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)


# =====================================================================
# Entry point
# =====================================================================

def generate_gr_docx(
    *,
    subject_line: Optional[str],
    department: str,
    gr_number: Optional[str],
    issue_date: date_type,
    content_html: str,
    references,
    officer_name: str,
    officer_designation: Optional[str],
    is_marathi: bool,
) -> bytes:
    document = Document()

    section = document.sections[0]
    section.page_height = Inches(11.69)  # A4
    section.page_width = Inches(8.27)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1.25)
    section.right_margin = Inches(1)

    _configure_fallback_style(document)

    # Subject-line block goes FIRST -- above the masthead, at the very
    # top of the document, matching where it sits in the TipTap editor
    # and PDF export (see findings/brief_topright_display_implementation.md).
    _add_subject(document, subject_line, is_marathi)
    _add_header_block(
        document,
        department=department,
        gr_number=gr_number,
        issue_date=issue_date.strftime("%d/%m/%Y"),
        is_marathi=is_marathi,
    )
    _add_references_section(document, references, is_marathi)

    before, after = _split_off_signature(content_html)
    _render_html_body(document, before)
    _add_closing_and_signature_block(
        document,
        name=officer_name,
        designation=template_rules.resolve_designation(officer_designation, is_marathi),
        is_marathi=is_marathi,
    )
    if after:
        _render_html_body(document, after)

    _add_page_numbers(document)

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


# =====================================================================
# Route
# =====================================================================

@router.post("/api/export/docx", tags=["export"])
async def export_docx(
    payload: ExportDocxRequest,
    officer: Officer = Depends(get_current_officer),
    session: AsyncSession = Depends(get_session),
):
    """
    Content and metadata are pulled server-side from the draft record —
    never trust client-supplied content for what gets stamped as an
    official-looking document. Wrapped end-to-end in try/except: this
    runs live in a demo and must never 500 with a raw traceback.
    """
    try:
        row = await drafts_repo.get_draft_by_id(session, payload.draft_id)
    except SQLAlchemyError:
        logger.exception("Database error loading draft for export")
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Service unavailable.")

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Draft not found.")
    if officer.role.value not in ("admin", "reviewer") and row.drafted_by != officer.officer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this draft.")

    is_marathi = (row.language.value if hasattr(row.language, "value") else row.language) == "mr"

    try:
        docx_bytes = generate_gr_docx(
            subject_line=row.subject_line,
            department=row.department,
            gr_number=row.gr_number,
            issue_date=row.created_at.date(),
            content_html=row.content,
            references=row.references,
            officer_name=row.officer.name if row.officer else officer.name,
            officer_designation=(row.officer.designation if row.officer else officer.designation),
            is_marathi=is_marathi,
        )
    except Exception:
        logger.exception("DOCX generation failed for draft %s", payload.draft_id)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not generate the document. Please try again.")

    date_str = row.created_at.strftime("%Y%m%d")
    headers = {}
    filename = f"GR_{row.gr_number or row.generated_draft_id}_{date_str}.docx"

    if payload.protect:
        password = build_doc_password(officer.login_id, row.gr_number or str(row.generated_draft_id))
        try:
            docx_bytes = encrypt_docx_bytes(docx_bytes, password)
        except ExportProtectionError:
            logger.exception("DOCX password-protection failed for draft %s", payload.draft_id)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Could not password-protect the document. Please try again.",
            )
        filename = f"GR_{row.gr_number or row.generated_draft_id}_{date_str}_protected.docx"
        headers["X-Doc-Password"] = password

    headers["Content-Disposition"] = f'attachment; filename="{filename}"'

    return StreamingResponse(
        io.BytesIO(docx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers=headers,
    )


@router.post("/api/export/pdf/protect", tags=["export"])
async def protect_pdf(
    draft_id: uuid.UUID = Form(...),
    file: UploadFile = File(...),
    officer: Officer = Depends(get_current_officer),
    session: AsyncSession = Depends(get_session),
):
    """
    Password-protects a PDF the browser already rendered (the draft's
    PDF export is built client-side from the officer's live-edited
    Tiptap content — see frontend/src/utils/pdfExport.js — so there is
    no server-side PDF to protect until the finished bytes are
    uploaded here). Same ownership rule as /api/export/docx; the
    uploaded bytes are only ever encrypted, never parsed or trusted as
    draft content.
    """
    try:
        row = await drafts_repo.get_draft_by_id(session, draft_id)
    except SQLAlchemyError:
        logger.exception("Database error loading draft for PDF protection")
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Service unavailable.")

    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Draft not found.")
    if officer.role.value not in ("admin", "reviewer") and row.drafted_by != officer.officer_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have access to this draft.")

    pdf_bytes = await file.read()
    password = build_doc_password(officer.login_id, row.gr_number or str(row.generated_draft_id))

    try:
        protected_bytes = encrypt_pdf_bytes(pdf_bytes, password)
    except ExportProtectionError:
        logger.exception("PDF password-protection failed for draft %s", draft_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not password-protect the PDF. Please try again.",
        )

    date_str = row.created_at.strftime("%Y%m%d")
    filename = f"GR_{row.gr_number or row.generated_draft_id}_{date_str}_protected.pdf"

    return StreamingResponse(
        io.BytesIO(protected_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Doc-Password": password,
        },
    )


# =====================================================================
# How this was verified
#
# No copy of Microsoft Word is available in this environment (macOS,
# headless), so rendering fidelity was checked structurally instead of
# visually:
#   1. Generated a .docx from a draft containing Marathi body text.
#   2. Unzipped it and inspected word/document.xml directly: every
#      <w:r> produced by _DocxHtmlBuilder carries a <w:rFonts> child
#      with w:ascii, w:hAnsi, w:eastAsia AND w:cs all set to
#      "Nirmala UI" (the ONE most common cause of Devanagari-as-boxes
#      is w:cs being left at the style default, since Word renders
#      complex-script code points — Devanagari included — using w:cs,
#      not w:ascii).
#   3. Re-opened the generated file with python-docx and confirmed
#      paragraph.text round-trips the original Devanagari characters
#      byte-for-byte (rules out a mis-encoding turning the glyphs into
#      "?" or replacement characters before they ever reach Word).
#   4. Confirmed styles.xml's Normal style also carries explicit
#      rFonts (ascii/hAnsi/eastAsia = Nirmala UI, cs = Mangal) so any
#      text laid out from a style default rather than an explicit
#      per-run override still resolves to a Devanagari-capable font.
# This does not substitute for opening the file in Word — flagged
# explicitly in the final report as unverified by direct visual
# inspection.
# =====================================================================
