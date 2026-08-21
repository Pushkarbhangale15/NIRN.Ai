/**
 * pdfExport.js — builds and downloads Conflict Detection Report PDFs.
 *
 * Renders a hidden, formally-styled HTML document and rasterizes it with
 * html2pdf.js (html2canvas + jsPDF under the hood). Going through the DOM
 * instead of jsPDF's text API means Devanagari (Marathi) text renders
 * correctly with zero font embedding — the browser's own font stack
 * handles the glyphs.
 */

import html2pdf from "html2pdf.js";

const RELATION_LABELS = {
  conflict: "Conflict",
  overlap: "Overlap",
  supersedes: "Supersedes",
  unrelated: "Unrelated",
  redundant: "Possible Duplicate",
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function relationLabel(relation) {
  if (!relation) return "Conflict";
  const key = String(relation).toLowerCase();
  return RELATION_LABELS[key] || relation;
}

function formatDateTime(date) {
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function filenameTimestamp(date) {
  return date.toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

const REPORT_STYLES = `
  * { box-sizing: border-box; }
  .nirn-pdf-report {
    font-family: Georgia, 'Times New Roman', 'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', serif;
    color: #1a1a1a;
    width: 720px;
    padding: 8px 4px;
    line-height: 1.55;
    font-size: 13px;
  }
  .nirn-pdf-report h1.nirn-title {
    font-size: 21px;
    text-align: center;
    margin: 0 0 4px 0;
    border-bottom: 3px double #1a1a1a;
    padding-bottom: 14px;
  }
  .nirn-pdf-report .nirn-meta-line {
    text-align: center;
    font-size: 12px;
    color: #444;
    margin-bottom: 18px;
  }
  .nirn-pdf-report .nirn-meta-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 18px;
    font-size: 12.5px;
  }
  .nirn-pdf-report .nirn-meta-table td {
    border: 1px solid #cbd5e1;
    padding: 6px 10px;
  }
  .nirn-pdf-report .nirn-meta-table td.nirn-meta-label {
    font-weight: bold;
    background: #f3f4f6;
    width: 160px;
  }
  .nirn-pdf-report h2.nirn-section {
    font-size: 15px;
    background: #1a1a1a;
    color: #fff;
    padding: 7px 12px;
    margin: 22px 0 10px 0;
    border-radius: 3px;
  }
  .nirn-pdf-report .nirn-body-text {
    /* white-space: pre-wrap preserves the raw draft's embedded line
       breaks verbatim. Combined with text-align: justify, browsers
       justify EACH of those forced-break lines independently — a
       five-word line gets stretched with huge gaps to fill the full
       width. Left-aligned is what pre-wrap text needs here. */
    white-space: pre-wrap;
    background: #fafafa;
    border: 1px solid #d1d5db;
    border-radius: 4px;
    padding: 14px 16px;
    font-size: 13px;
    text-align: left;
  }
  .nirn-pdf-report .nirn-summary-row {
    display: flex;
    gap: 14px;
    margin-bottom: 6px;
  }
  .nirn-pdf-report .nirn-summary-box {
    flex: 1;
    border: 1px solid #cbd5e1;
    border-radius: 4px;
    padding: 10px 12px;
    text-align: center;
  }
  .nirn-pdf-report .nirn-summary-box .nirn-num {
    font-size: 20px;
    font-weight: bold;
  }
  .nirn-pdf-report .nirn-summary-box .nirn-label {
    font-size: 11px;
    color: #555;
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .nirn-pdf-report .nirn-conflict-block {
    border: 1px solid #9ca3af;
    border-left: 5px solid #e6391e;
    border-radius: 4px;
    padding: 12px 14px;
    margin-bottom: 14px;
    page-break-inside: avoid;
  }
  .nirn-pdf-report .nirn-conflict-block .nirn-conflict-heading {
    font-weight: bold;
    font-size: 13.5px;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
  }
  .nirn-pdf-report .nirn-field-label {
    font-weight: bold;
    font-size: 11.5px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    color: #444;
    margin-top: 8px;
  }
  .nirn-pdf-report .nirn-clause-box {
    padding: 6px 9px;
    border-radius: 3px;
    font-style: italic;
    font-size: 12.5px;
    margin-top: 2px;
  }
  .nirn-pdf-report .nirn-clause-box.nirn-draft-clause {
    background: #fffbe6;
    border-left: 3px solid #f2b01d;
  }
  .nirn-pdf-report .nirn-clause-box.nirn-existing-clause {
    background: #fff1f0;
    border-left: 3px solid #e6391e;
  }
  .nirn-pdf-report .nirn-clause-box.nirn-existing-clause.nirn-redundant-clause {
    background: #fff7ed;
    border-left: 3px solid #f2b01d;
  }
  .nirn-pdf-report .nirn-tag-row {
    display: flex;
    gap: 8px;
    margin-top: 6px;
    flex-wrap: wrap;
  }
  .nirn-pdf-report .nirn-tag {
    font-size: 11px;
    font-weight: bold;
    padding: 3px 9px;
    border-radius: 10px;
    border: 1px solid #1a1a1a;
  }
  .nirn-pdf-report .nirn-tag.nirn-tag-redundant {
    background: #fff7ed;
    color: #92400e;
    border-color: #f2b01d;
  }
  .nirn-pdf-report .nirn-conflict-block.nirn-redundant {
    border-left: 5px solid #f2b01d;
  }
  .nirn-pdf-report .nirn-recommendation-box {
    padding: 6px 9px;
    border-radius: 3px;
    font-size: 12.5px;
    margin-top: 2px;
    background: #fff7ed;
    border: 1px solid #f2b01d;
    color: #92400e;
  }
  .nirn-pdf-report table.nirn-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 10px;
  }
  .nirn-pdf-report table.nirn-table th,
  .nirn-pdf-report table.nirn-table td {
    border: 1px solid #d1d5db;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  .nirn-pdf-report table.nirn-table th {
    background: #f3f4f6;
  }
  .nirn-pdf-report .nirn-pass { color: #166534; font-weight: bold; }
  .nirn-pdf-report .nirn-fail { color: #b91c1c; font-weight: bold; }
  .nirn-pdf-report .nirn-warn { color: #92400e; font-weight: bold; }
  .nirn-pdf-report .nirn-footer {
    margin-top: 24px;
    padding-top: 10px;
    border-top: 1px solid #9ca3af;
    text-align: center;
    font-size: 11px;
    color: #666;
  }
  .nirn-pdf-report .nirn-reference-block {
    border: 1px solid #9ca3af;
    border-left: 5px solid #2563eb;
    border-radius: 4px;
    padding: 12px 14px;
    margin-bottom: 14px;
    page-break-inside: avoid;
  }
  .nirn-pdf-report .nirn-reference-block .nirn-reference-heading {
    font-weight: bold;
    font-size: 13.5px;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
  }
  .nirn-pdf-report .nirn-clause-box.nirn-reference-clause {
    background: #eff6ff;
    border-left: 3px solid #2563eb;
  }
`;

function conflictBlockHtml(conflict, index, headingPrefix) {
  const isRedundant = String(conflict.relation || "").toLowerCase() === "redundant";
  const heading = headingPrefix || relationLabel(conflict.relation);
  return `
    <div class="nirn-conflict-block${isRedundant ? " nirn-redundant" : ""}">
      <div class="nirn-conflict-heading">
        <span>${escapeHtml(heading)} ${index != null ? `#${index + 1}` : ""}</span>
        <span>GR ${escapeHtml(conflict.existing_gr_id)}</span>
      </div>

      <div class="nirn-field-label">Draft Clause${isRedundant ? "" : " (source of conflict)"}</div>
      <div class="nirn-clause-box nirn-draft-clause">${escapeHtml(conflict.draft_clause)}</div>

      <div class="nirn-field-label">Existing GR</div>
      <div>${escapeHtml(conflict.existing_gr_title)} — ${escapeHtml((conflict.existing_department || "").replace(/_/g, " "))} (GR #${escapeHtml(conflict.existing_gr_id)})</div>

      <div class="nirn-field-label">Existing Clause${isRedundant ? " (matched policy)" : " (conflicting text)"}</div>
      <div class="nirn-clause-box nirn-existing-clause${isRedundant ? " nirn-redundant-clause" : ""}">${escapeHtml(conflict.existing_clause)}</div>

      <div class="nirn-tag-row">
        <span class="nirn-tag${isRedundant ? " nirn-tag-redundant" : ""}">Relation: ${escapeHtml(relationLabel(conflict.relation))}</span>
        ${conflict.severity ? `<span class="nirn-tag">Severity: ${escapeHtml(conflict.severity)}</span>` : ""}
      </div>

      <div class="nirn-field-label">${isRedundant ? "Reason" : "Justification"}</div>
      <div>${escapeHtml(conflict.justification)}</div>

      ${isRedundant && conflict.recommendation ? `
      <div class="nirn-field-label">Suggestion</div>
      <div class="nirn-recommendation-box">${escapeHtml(conflict.recommendation)}</div>
      ` : ""}
    </div>
  `;
}

function templateComplianceTableHtml(templateIssues = []) {
  if (!templateIssues.length) {
    return `<p style="font-size:12.5px;">All Manual of Office Procedure rules passed — no template issues found.</p>`;
  }
  const rows = templateIssues.map((issue) => `
    <tr>
      <td>${escapeHtml(issue.rule_id)}</td>
      <td class="${issue.severity === "error" ? "nirn-fail" : "nirn-warn"}">
        ${issue.severity === "error" ? "FAIL" : "WARN"}
      </td>
      <td>${escapeHtml(issue.message)}</td>
      <td>${escapeHtml(issue.suggestion || "—")}</td>
    </tr>
  `).join("");
  return `
    <table class="nirn-table">
      <thead>
        <tr><th>Rule</th><th>Status</th><th>Description</th><th>Suggestion</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function referencesTableHtml(references = []) {
  if (!references.length) {
    return `<p style="font-size:12.5px;">No GR citations were found in this draft.</p>`;
  }
  const rows = references.map((ref) => `
    <tr>
      <td>${escapeHtml(ref.raw_text)}</td>
      <td class="${ref.found_in_corpus ? "nirn-pass" : "nirn-fail"}">
        ${ref.found_in_corpus ? "Resolved" : "Unresolved"}
      </td>
      <td>${escapeHtml(ref.corpus_gr_id || ref.gr_number || "—")}</td>
      <td>${escapeHtml(ref.corpus_title || "—")}</td>
    </tr>
  `).join("");
  return `
    <table class="nirn-table">
      <thead>
        <tr><th>Citation</th><th>Status</th><th>Matched GR ID</th><th>Matched Title</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildIndividualReportHtml(draftText, conflict, metadata, now) {
  return `
    <div class="nirn-pdf-report">
      <style>${REPORT_STYLES}</style>
      <h1 class="nirn-title">NIRN.Ai — Conflict Detection Report</h1>
      <div class="nirn-meta-line">Analysis performed on ${formatDateTime(now)}</div>

      <table class="nirn-meta-table">
        <tr><td class="nirn-meta-label">Draft Title</td><td>${escapeHtml(metadata.title || "Untitled Draft")}</td></tr>
        <tr><td class="nirn-meta-label">Department</td><td>${escapeHtml((metadata.department || "").replace(/_/g, " "))}</td></tr>
        <tr><td class="nirn-meta-label">Language</td><td>${escapeHtml(metadata.language || "English")}</td></tr>
        ${metadata.grId ? `<tr><td class="nirn-meta-label">Draft ID</td><td>${escapeHtml(metadata.grId)}</td></tr>` : ""}
      </table>

      <h2 class="nirn-section">Section 1 — Draft Government Resolution</h2>
      <div class="nirn-body-text">${escapeHtml(draftText || "No draft text available.")}</div>

      <h2 class="nirn-section">Section 2 — Conflict Detected</h2>
      ${conflictBlockHtml(conflict, null, "Conflict")}

      <div class="nirn-footer">Generated by NIRN.Ai | VJTI Mumbai | ${formatDateTime(now)}</div>
    </div>
  `;
}

function buildFullReportHtml(draftText, conflicts, metadata, now) {
  const realConflicts = conflicts.filter(c => String(c.relation || "").toLowerCase() !== "redundant");
  const duplicates = conflicts.filter(c => String(c.relation || "").toLowerCase() === "redundant");
  return `
    <div class="nirn-pdf-report">
      <style>${REPORT_STYLES}</style>
      <h1 class="nirn-title">NIRN.Ai — Government Resolution Conflict Analysis Report</h1>
      <div class="nirn-meta-line">Report generated on ${formatDateTime(now)}</div>

      <table class="nirn-meta-table">
        <tr><td class="nirn-meta-label">Draft Title</td><td>${escapeHtml(metadata.title || "Untitled Draft")}</td></tr>
        <tr><td class="nirn-meta-label">Department</td><td>${escapeHtml((metadata.department || "").replace(/_/g, " "))}</td></tr>
        <tr><td class="nirn-meta-label">Language</td><td>${escapeHtml(metadata.language || "English")}</td></tr>
        <tr><td class="nirn-meta-label">Date Generated</td><td>${formatDateTime(now)}</td></tr>
        ${metadata.grId ? `<tr><td class="nirn-meta-label">Draft ID</td><td>${escapeHtml(metadata.grId)}</td></tr>` : ""}
      </table>

      <h2 class="nirn-section">Complete Draft Government Resolution</h2>
      <div class="nirn-body-text">${escapeHtml(draftText || "No draft text available.")}</div>

      <h2 class="nirn-section">Summary</h2>
      <div class="nirn-summary-row">
        <div class="nirn-summary-box">
          <div class="nirn-num">${realConflicts.length}</div>
          <div class="nirn-label">Total Conflicts Found</div>
        </div>
        <div class="nirn-summary-box">
          <div class="nirn-num">${duplicates.length}</div>
          <div class="nirn-label">Possible Duplicates Found</div>
        </div>
      </div>

      <h2 class="nirn-section">All Detected Conflicts</h2>
      ${realConflicts.length
        ? realConflicts.map((c, i) => conflictBlockHtml(c, i)).join("")
        : `<p style="font-size:12.5px;">No conflicts were detected against the existing GR corpus.</p>`}

      <h2 class="nirn-section">Possible Duplicates — Similar Policy Already Exists</h2>
      ${duplicates.length
        ? duplicates.map((c, i) => conflictBlockHtml(c, i, "Possible Duplicate")).join("")
        : `<p style="font-size:12.5px;">No possible duplicates were flagged for this draft.</p>`}

      <h2 class="nirn-section">MOP Template Compliance Summary</h2>
      ${templateComplianceTableHtml(metadata.templateIssues)}

      <h2 class="nirn-section">References Found &amp; Resolution Status</h2>
      ${referencesTableHtml(metadata.references)}
    </div>
  `;
}

// Returns { blob, filename } instead of triggering the browser download
// itself — callers pass this to utils/downloadFile.js.
async function renderHtmlToPdf(html, filename, repeatingFooter) {
  // Deliberately left detached from document.body. html2pdf.js clones
  // whatever node is passed to .from() into its own hidden capture
  // wrapper (position: absolute, height: auto, opacity: 0 ancestor) and
  // renders that clone — it never needs the source node to be attached,
  // and structural cloning + the embedded <style> tag still work once
  // the clone itself lands in the live document. Building it in memory
  // means nothing ever flashes on screen, and — critically — this
  // element carries no position/offset styling of its own, so nothing
  // conflicts with html2pdf's internal layout when it's cloned in.
  const container = document.createElement("div");
  container.style.background = "#fff";
  container.innerHTML = html;

  let chain = html2pdf()
    .set({
      margin: [12, 10, 16, 10],
      filename,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff" },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ".nirn-conflict-block" },
    })
    .from(container);

  if (repeatingFooter) {
    chain = chain.toPdf().get("pdf").then((pdf) => {
      const pageCount = pdf.internal.getNumberOfPages();
      const { width, height } = pdf.internal.pageSize;
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(9);
        pdf.setTextColor(120, 120, 120);
        pdf.text(repeatingFooter, width / 2, height - 6, { align: "center" });
      }
    });
  }

  const blob = await chain.output("blob");
  return { blob, filename };
}

/**
 * Generates and downloads a Conflict Detection Report PDF.
 *
 * @param {string} draftText - the full generated draft GR body text.
 * @param {object|object[]} conflicts - a single ConflictHit for an
 *   individual report, or the full array of ConflictHit for a full report.
 * @param {object} metadata
 * @param {"individual"|"full"} [metadata.reportType="individual"]
 * @param {string} [metadata.title] - draft title.
 * @param {string} [metadata.department] - issuing department.
 * @param {string} [metadata.language] - "English" | "Marathi".
 * @param {string} [metadata.grId] - draft/GR id.
 * @param {object[]} [metadata.templateIssues] - MOP issues (full report only).
 * @param {object[]} [metadata.references] - reference hits (full report only).
 * @param {object} [metadata.summary] - AnalysisSummary (full report only).
 * @returns {Promise<{blob: Blob, filename: string}>}
 */
export async function generateConflictPDF(draftText, conflicts, metadata = {}) {
  const now = new Date();
  const isFull = metadata.reportType === "full";

  const html = isFull
    ? buildFullReportHtml(draftText, Array.isArray(conflicts) ? conflicts : [conflicts].filter(Boolean), metadata, now)
    : buildIndividualReportHtml(draftText, Array.isArray(conflicts) ? conflicts[0] : conflicts, metadata, now);

  const filename = isFull
    ? `NIRN-Full-Conflict-Report-${filenameTimestamp(now)}.pdf`
    : `NIRN-Conflict-${(Array.isArray(conflicts) ? conflicts[0] : conflicts)?.existing_gr_id || "GR"}-${filenameTimestamp(now)}.pdf`;

  return renderHtmlToPdf(html, filename, isFull ? "NIRN.Ai | Confidential Draft Analysis" : null);
}

// =====================================================================
// References Used report — Card 3's own standalone PDF export. This is
// mechanism #2 data (RAG retrieval hits shown on the References card),
// entirely separate from the Conflict Report's "References Found &
// Resolution Status" section above (mechanism #1, citation extraction
// via references.py) — that section, and everything else about the
// Conflict Report, is untouched by this. Reuses the shared REPORT_STYLES/
// renderHtmlToPdf/escapeHtml/formatDateTime/filenameTimestamp
// infrastructure above for visual consistency (same header block, same
// per-item card shape) rather than duplicating it, but is its own
// document/function — buildFullReportHtml and conflictBlockHtml are
// untouched.
// =====================================================================

function referenceBlockHtml(ref, index) {
  return `
    <div class="nirn-reference-block">
      <div class="nirn-reference-heading">
        <span>Reference #${index + 1}</span>
        <span>GR ${escapeHtml(ref.gr_id)}</span>
      </div>

      <div class="nirn-field-label">Department</div>
      <div>${escapeHtml((ref.department || "").replace(/_/g, " ") || "—")}${ref.issued_on ? ` — ${escapeHtml(ref.issued_on)}` : ""}</div>

      <div class="nirn-field-label">Title</div>
      <div>${escapeHtml(ref.title || "—")}</div>

      <div class="nirn-field-label">Relevant Clause</div>
      <div class="nirn-clause-box nirn-reference-clause">${escapeHtml(ref.snippet || "Clause details retrieved from corpus.")}</div>

      <div class="nirn-field-label">Reason Referenced</div>
      <div>${escapeHtml(ref.reason || "Utilized for standard preamble and statutory authority alignment.")}</div>
    </div>
  `;
}

function buildReferencesReportHtml(references, metadata, now) {
  return `
    <div class="nirn-pdf-report">
      <style>${REPORT_STYLES}</style>
      <h1 class="nirn-title">NIRN.Ai — References Used Report</h1>
      <div class="nirn-meta-line">Report generated on ${formatDateTime(now)}</div>

      <table class="nirn-meta-table">
        <tr><td class="nirn-meta-label">Draft Title</td><td>${escapeHtml(metadata.title || "Untitled Draft")}</td></tr>
        <tr><td class="nirn-meta-label">Department</td><td>${escapeHtml((metadata.department || "").replace(/_/g, " "))}</td></tr>
        <tr><td class="nirn-meta-label">Language</td><td>${escapeHtml(metadata.language || "English")}</td></tr>
        ${metadata.grId ? `<tr><td class="nirn-meta-label">Draft ID</td><td>${escapeHtml(metadata.grId)}</td></tr>` : ""}
      </table>

      <h2 class="nirn-section">Summary</h2>
      <div class="nirn-summary-row">
        <div class="nirn-summary-box">
          <div class="nirn-num">${references.length}</div>
          <div class="nirn-label">Influential GRs</div>
        </div>
      </div>

      <h2 class="nirn-section">References Used</h2>
      ${references.length
        ? references.map((r, i) => referenceBlockHtml(r, i)).join("")
        : `<p style="font-size:12.5px;">No references were used for this draft.</p>`}

      <div class="nirn-footer">Generated by NIRN.Ai | VJTI Mumbai | ${formatDateTime(now)}</div>
    </div>
  `;
}

/**
 * Builds a standalone References Used Report PDF — every GR currently
 * shown on Card 3, regardless of which one (if any) is expanded.
 *
 * @param {object[]} references - the exact list currently rendered on
 *   Card 3 (CorpusHit-shaped: gr_id, department, issued_on, title,
 *   snippet, score) — including demo-fallback data if that's what's
 *   showing, since the report must match what the card displays.
 * @param {object} metadata
 * @param {string} [metadata.title] - draft title.
 * @param {string} [metadata.department] - issuing department.
 * @param {string} [metadata.language] - "English" | "Marathi".
 * @param {string} [metadata.grId] - draft/GR id.
 * @returns {Promise<{blob: Blob, filename: string}>}
 */
export async function generateReferencesReportPDF(references, metadata = {}) {
  const now = new Date();
  const html = buildReferencesReportHtml(references, metadata, now);
  const filename = `NIRN-References-Report-${filenameTimestamp(now)}.pdf`;
  return renderHtmlToPdf(html, filename, "NIRN.Ai | References Used Report");
}

// =====================================================================
// GR document export (Task 5b) — the draft itself, not the conflict
// report. Deliberately mirrors backend/export_docx.py's layout (same
// header block, margins, signature block) so the PDF and DOCX exports
// of the same draft look like the same document.
// =====================================================================

// Mirrors index.css's .lang-marathi/.lang-english .ProseMirror rules exactly (same
// font-family/size/line-height/color, same heading/paragraph/list/strong/underline rules) --
// bodyHtml below is literally the same HTML the Tiptap editor holds (see convertGRToHTML /
// editor.getHTML()), which already contains the FULL document: header, references, body, and
// signature. It must render with identical typography here, not a second reimplementation.
const GR_DOC_STYLES = `
  * { box-sizing: border-box; }
  .nirn-gr-doc {
    width: 720px;
    padding: 4px;
    color: #111827;
  }
  .nirn-gr-doc.nirn-english {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 15px;
    line-height: 1.7;
  }
  .nirn-gr-doc.nirn-marathi {
    font-family: 'Tiro Devanagari Marathi', 'Noto Sans Devanagari', serif;
    font-size: 17px;
    line-height: 1.8;
  }
  .nirn-gr-doc h1, .nirn-gr-doc h2, .nirn-gr-doc h3 {
    font-weight: bold;
    margin-top: 12px;
    margin-bottom: 10px;
  }
  .nirn-gr-doc p { margin-bottom: 8px; }
  .nirn-gr-doc ol, .nirn-gr-doc ul { padding-left: 28px; margin-bottom: 12px; }
  .nirn-gr-doc strong, .nirn-gr-doc b { font-weight: 700; }
  .nirn-gr-doc u { text-decoration: underline; }
`;

function buildGrDocumentHtml({ isMarathi, bodyHtml }) {
  return `
    <div class="nirn-gr-doc ${isMarathi ? "nirn-marathi" : "nirn-english"}">
      <style>${GR_DOC_STYLES}</style>
      ${bodyHtml}
    </div>
  `;
}

/**
 * Exports the CURRENT editor content as a PDF. bodyHtml already IS the complete document
 * (header, references, body, signature -- see convertGRToHTML/editor.getHTML()), so this
 * renders it as-is with matching Tiptap typography rather than wrapping it in a second,
 * separately-built header/signature -- doing the latter previously produced a duplicated
 * header and a stray/empty references block in the PDF (bodyHtml's own header rendered
 * right after this function's own header). Margins mirror backend/export_docx.py: top 1",
 * bottom 1", left 1.25", right 1".
 *
 * @param {object} draft - { title, gr_number, draft_id, language }
 * @param {string} bodyHtml - editor.getHTML() — the user's current edits.
 * @returns {Promise<{blob: Blob, filename: string}>}
 */
export async function generateGRDocumentPDF(draft, bodyHtml) {
  const isMarathi = (draft.language || "").toLowerCase().startsWith("mr") || (draft.language || "").toLowerCase() === "marathi";

  const html = buildGrDocumentHtml({ isMarathi, bodyHtml });

  const container = document.createElement("div");
  container.style.background = "#fff";
  container.innerHTML = html;

  const safeTitle = (draft.title || "GR_Draft").replace(/[^\w\- ]+/g, "").slice(0, 60).trim() || "GR_Draft";
  const filename = `${safeTitle}_${draft.gr_number || draft.draft_id || "NIRN"}.pdf`;

  const blob = await html2pdf()
    .set({
      margin: [25.4, 31.75, 25.4, 25.4], // [top, left, bottom, right] mm — matches export_docx.py
      filename,
      image: { type: "jpeg", quality: 0.98 },
      // windowWidth/width: without these, html2canvas falls back to sizing
      // its internal capture window from the browser's own current
      // viewport rather than this container's actual 720px design width
      // (GR_DOC_STYLES). Confirmed by direct testing (render + measure,
      // not assumed): with the fallback, ANY element whose right edge
      // sits flush against the container's true right boundary --
      // text-align:right, margin-left:auto, or flex justify-content:
      // flex-end all reproduced it identically -- gets silently clipped
      // partway through, while the exact same element with text-align:
      // left or center renders completely. Left/center-aligned content
      // (the masthead, body clauses) has natural slack on the right that
      // absorbs the mismatch invisibly, which is why this was never
      // noticed before the right-aligned subject-line box was added.
      // Fixed here at the html2canvas capture-window level rather than
      // by padding the subject-line box away from the true right edge,
      // which would waste box width and no longer sit flush with
      // export_docx.py's genuinely flush-right rendering of the same box.
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", windowWidth: 800, width: 720 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"] },
    })
    .from(container)
    .output("blob");

  return { blob, filename };
}

// =====================================================================
// GR Summary / GR Comparison reports -- own, additive PDF builders for
// the new demo-scoped features (api.getGrSummary / api.getGrComparison).
// Reuse the shared REPORT_STYLES/renderHtmlToPdf/escapeHtml/
// formatDateTime/filenameTimestamp infrastructure above purely for
// visual consistency (same header/section/field-label conventions) --
// no interaction with the Conflict/References report builders' own
// functions or data shapes.
// =====================================================================

function buildGrSummaryHtml(result, now) {
  const items = result.items || [];
  return `
    <div class="nirn-pdf-report">
      <style>${REPORT_STYLES}</style>
      <h1 class="nirn-title">NIRN.Ai — GR Summary Report</h1>
      <div class="nirn-meta-line">Report generated on ${formatDateTime(now)} · Language: ${escapeHtml(result.language || "english")}</div>

      ${items.map((item, i) => `
        <h2 class="nirn-section">GR ${i + 1} — ${escapeHtml(item.gr_id)}</h2>
        <table class="nirn-meta-table">
          <tr><td class="nirn-meta-label">Title</td><td>${escapeHtml(item.title || "—")}</td></tr>
          <tr><td class="nirn-meta-label">Department</td><td>${escapeHtml((item.department || "").replace(/_/g, " ") || "—")}</td></tr>
          ${item.gr_number ? `<tr><td class="nirn-meta-label">GR Number</td><td>${escapeHtml(item.gr_number)}</td></tr>` : ""}
          ${item.issued_on ? `<tr><td class="nirn-meta-label">Issued On</td><td>${escapeHtml(item.issued_on)}</td></tr>` : ""}
        </table>
        ${item.overall_summary ? `
        <div class="nirn-field-label">Overall Summary</div>
        <div class="nirn-clause-box">${escapeHtml(item.overall_summary)}</div>
        ` : ""}
        <div class="nirn-field-label">Eligibility</div>
        <div class="nirn-clause-box">${escapeHtml(item.eligibility)}</div>
        <div class="nirn-field-label">Provisions</div>
        <div class="nirn-clause-box">${escapeHtml(item.provisions)}</div>
        <div class="nirn-field-label">Effective Date</div>
        <div>${escapeHtml(item.effective_date)}</div>
      `).join("")}

      <div class="nirn-footer">Generated by NIRN.Ai | VJTI Mumbai | ${formatDateTime(now)}</div>
    </div>
  `;
}

/**
 * Builds a GR Summary Report PDF -- structured per-GR breakdown
 * (eligibility, provisions, department, GR number, effective date) for
 * up to 4 GRs, exactly as returned by api.getGrSummary(). Own function,
 * own document -- no shared code path with the Conflict/References
 * report builders above beyond the shared rendering infrastructure.
 *
 * @param {object} result - the GrSummaryResponse shape: { language, items: [...] }.
 * @returns {Promise<{blob: Blob, filename: string}>}
 */
export async function generateGrSummaryPDF(result) {
  const now = new Date();
  const html = buildGrSummaryHtml(result, now);
  return renderHtmlToPdf(html, `NIRN-GR-Summary-${filenameTimestamp(now)}.pdf`, "NIRN.Ai | GR Summary");
}

function buildGrComparisonHtml(result, now) {
  const grIdsLine = (result.gr_ids || []).map(escapeHtml).join(", ");
  return `
    <div class="nirn-pdf-report">
      <style>${REPORT_STYLES}</style>
      <h1 class="nirn-title">NIRN.Ai — GR Comparison Report</h1>
      <div class="nirn-meta-line">Report generated on ${formatDateTime(now)} · Language: ${escapeHtml(result.language || "english")}</div>

      <table class="nirn-meta-table">
        <tr><td class="nirn-meta-label">GRs Compared</td><td>${grIdsLine}</td></tr>
      </table>

      <h2 class="nirn-section">Comparison</h2>
      <div class="nirn-body-text">${escapeHtml(result.comparison_text)}</div>

      <div class="nirn-footer">Generated by NIRN.Ai | VJTI Mumbai | ${formatDateTime(now)} — Descriptive comparison only, not a conflict or precedence determination.</div>
    </div>
  `;
}

/**
 * Builds a GR Comparison Report PDF -- purely descriptive comparison text
 * across 2-4 GRs, exactly as returned by api.getGrComparison(). Own
 * function, own document -- no shared code path with the Conflict/
 * References report builders above beyond the shared rendering
 * infrastructure, and renders no conflict/verdict language since the
 * underlying comparison_text never contains any.
 *
 * @param {object} result - the GrComparisonResponse shape: { language, gr_ids, comparison_text }.
 * @returns {Promise<{blob: Blob, filename: string}>}
 */
export async function generateGrComparisonPDF(result) {
  const now = new Date();
  const html = buildGrComparisonHtml(result, now);
  return renderHtmlToPdf(html, `NIRN-GR-Comparison-${filenameTimestamp(now)}.pdf`, "NIRN.Ai | GR Comparison");
}

export default generateConflictPDF;
