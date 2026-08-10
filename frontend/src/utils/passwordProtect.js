/**
 * passwordProtect.js — shared password-lock step for every download in
 * the app (GR draft, conflict report, references report — whichever
 * format each is actually generated in). One implementation, reused by
 * every trigger point, so no role or download type can end up with a
 * lighter/different version of this feature.
 *
 * The already-generated file (PDF from html2pdf.js, or DOCX from
 * python-docx) is sent to POST /api/export/encrypt (api.encryptExport,
 * backend/export_encrypt.py), which encrypts it NATIVELY in its own
 * format — a real password-protected PDF (pikepdf) or a real
 * password-protected DOCX (msoffcrypto-tool's ECMA-376 Agile Encryption,
 * the same format Word itself uses) — and streams it back under its
 * original filename. No ZIP wrapper: the file the browser downloads IS
 * the PDF/DOCX, just password-locked, openable directly in a PDF reader
 * or Word. See export_encrypt.py's module docstring for the full
 * reasoning.
 */

import { api } from "../api.js";

export const MIN_PASSWORD_LENGTH = 8;

export function validatePassword(password) {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

/**
 * Encrypts { blob, filename } via the backend and triggers the browser
 * download of the resulting password-protected PDF/DOCX.
 *
 * @param {Blob} blob - the generated PDF/DOCX file content.
 * @param {string} filename - original filename, e.g. "GR_123.pdf".
 * @param {string} password
 */
export async function encryptAndDownload(blob, filename, password) {
  const { blob: encryptedBlob, filename: encryptedFilename } = await api.encryptExport(blob, filename, password);
  const url = URL.createObjectURL(encryptedBlob);
  const a = document.createElement("a");
  a.href = url;
  a.download = encryptedFilename;
  a.click();
  URL.revokeObjectURL(url);
}
