/**
 * downloadFile.js — triggers a browser download for an already-generated
 * { blob, filename } (PDF from html2pdf.js, or DOCX from python-docx).
 */
export function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
