"""
export_security.py — password-protection for already-generated PDF/DOCX
export bytes.

Deliberately decoupled from drafting: both functions below take
finished file bytes and a password string, and return protected bytes.
Nothing here imports prompts.py, llm.py, retrieval.py, or anything
under conflict_detection/ — this module knows nothing about how a
draft was generated, only how to lock a file that already exists.

Password scheme: "<officer_login_id>-<gr_number>" (see
build_doc_password below and backend/README.md, "Password-protected
exports").
"""

import io

import pikepdf
from msoffcrypto.format.ooxml import OOXMLFile


class ExportProtectionError(Exception):
    """Raised when a PDF/DOCX could not be password-protected."""


def build_doc_password(login_id: str, gr_number: str) -> str:
    return f"{login_id}-{gr_number}"


def encrypt_pdf_bytes(pdf_bytes: bytes, password: str) -> bytes:
    """Re-saves the given PDF bytes with a user/owner password (AES-256, R6)."""
    try:
        with pikepdf.Pdf.open(io.BytesIO(pdf_bytes)) as pdf:
            out = io.BytesIO()
            pdf.save(out, encryption=pikepdf.Encryption(user=password, owner=password, R=6))
            return out.getvalue()
    except Exception as exc:
        raise ExportProtectionError(f"Could not password-protect the PDF: {exc}") from exc


def encrypt_docx_bytes(docx_bytes: bytes, password: str) -> bytes:
    """Re-saves the given DOCX bytes with ECMA-376 Agile encryption (Word's own 'Encrypt with Password')."""
    try:
        office_file = OOXMLFile(io.BytesIO(docx_bytes))
        out = io.BytesIO()
        office_file.encrypt(password, out)
        return out.getvalue()
    except Exception as exc:
        raise ExportProtectionError(f"Could not password-protect the DOCX: {exc}") from exc
