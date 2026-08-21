/**
 * GrComparison.jsx — "GR Comparison" tab.
 *
 * Officer searches/selects 2-4 GRs (GrMultiSelectSearch, reusing the
 * existing corpus search + CorpusHit shape), then requests a purely
 * descriptive, fixed-attribute comparison (department, summary,
 * amount, effective date) via POST /api/gr/compare. No conflict/
 * redundancy verdict of any kind -- this page and its backend route do
 * not call or reference conflict_detection logic. No persistence -- the
 * result is only ever held in GrToolsContext, which lives above the
 * router (see App.jsx) so generation keeps running and the result is
 * still there if the officer switches tabs and comes back -- this page
 * itself is just a view over that shared state, not the owner of it.
 * Independent of copilot_compare/COPILOT_COMPARE -- no shared code path.
 *
 * Display layout: parseComparisonText() below turns the backend's plain-
 * text comparison_text (see routes.py's _format_comparison_text -- one
 * block per attribute: a label line, then "GR <id>: <value>" lines, then
 * an optional note line, blank-line-separated) into a per-attribute grid
 * (label full width, one column per GR). This is a pure frontend display
 * transform of the exact same data already returned by the API -- no
 * backend call, field, or data shape changes; the parser just knows the
 * fixed text layout that route already produces.
 */
import { useLanguage } from "../LanguageContext.jsx";
import { useGrTools } from "../GrToolsContext.jsx";
import GrMultiSelectSearch from "../components/GrMultiSelectSearch.jsx";
import { generateGrComparisonPDF } from "../utils/pdfExport.js";
import { downloadFile } from "../utils/downloadFile.js";

// Exact placeholder strings routes.py's _format_comparison_text uses for a
// missing value -- matched here (not guessed) so those values can be shown
// visually de-emphasized instead of with the same weight as a real finding.
const NOT_SPECIFIED_MARKERS = [
  "Not specified in the source text.",
  "स्त्रोत मजकुरात नमूद नाही.",
];
const isNotSpecified = (value) => NOT_SPECIFIED_MARKERS.some((m) => (value || "").trim() === m);

function parseComparisonText(text) {
  if (!text) return [];
  return text
    .split(/\n\n+/)
    .map((block) => {
      const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) return null;
      const label = lines[0];
      const rows = [];
      let note = "";
      for (let i = 1; i < lines.length; i++) {
        const m = lines[i].match(/^GR\s+(\S+):\s*(.*)$/);
        if (m) {
          rows.push({ grId: m[1], value: m[2] });
        } else {
          note = lines[i];
        }
      }
      return { label, rows, note };
    })
    .filter(Boolean);
}

export default function GrComparison() {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === "mr";
  const { comparison, generateComparison } = useGrTools();
  const { selected, setSelected, language, setLanguage, loading, error, result } = comparison;

  const canCompare = selected.length >= 2;

  const exportPdf = async () => {
    if (!result) return;
    const { blob, filename } = await generateGrComparisonPDF(result);
    downloadFile(blob, filename);
  };

  const blocks = result ? parseComparisonText(result.comparison_text) : [];

  return (
    <main className="container" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <header className="page-head">
        <div className="eyebrow">GR Tools</div>
        <h1 className="page-title">{t("nav_gr_comparison")}</h1>
        <p className="page-sub">
          {isMr
            ? "किमान २, जास्तीत जास्त ४ जीआर निवडा — विभाग, सारांश, रक्कम आणि अंमलबजावणी तारखेनुसार वर्णनात्मक तुलना मिळवा. हा निर्णायक किंवा संघर्ष अहवाल नाही."
            : "Select 2 to 4 GRs for a purely descriptive comparison across department, summary, amount, and effective date. This is descriptive only — not a conflict or precedence determination."}
        </p>
      </header>

      <div style={{ marginTop: 24 }}>
        <GrMultiSelectSearch selected={selected} onChange={setSelected} isMr={isMr}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <div className="segmented-control">
              <button
                type="button"
                className={language === "English" ? "active" : ""}
                onClick={() => setLanguage("English")}
              >
                English
              </button>
              <button
                type="button"
                className={language === "Marathi" ? "active" : ""}
                onClick={() => setLanguage("Marathi")}
              >
                मराठी
              </button>
            </div>

            <button
              type="button"
              className="nav-cta-primary"
              disabled={!canCompare || loading}
              onClick={generateComparison}
              style={{ opacity: !canCompare || loading ? 0.6 : 1 }}
            >
              {loading ? (isMr ? "तुलना होत आहे…" : "Comparing…") : (isMr ? "निवडलेल्यांची तुलना करा" : "Compare Selected")}
            </button>

            {result && (
              <button type="button" className="nav-lang-toggle" onClick={exportPdf}>
                {isMr ? "PDF डाउनलोड करा" : "Download PDF"}
              </button>
            )}
          </div>
        </GrMultiSelectSearch>
      </div>

      {!canCompare && selected.length === 1 && (
        <div className="ri-sub" style={{ marginTop: 12 }}>
          {isMr ? "तुलनेसाठी किमान २ जीआर निवडा." : "Select at least 2 GRs to compare."}
        </div>
      )}

      {loading && (
        <div className="empty-state" style={{ marginTop: 20 }}>
          <div className="big"><span className="spinner" /></div>
          <p>
            {isMr
              ? "तुलना तयार होत आहे — तुम्ही इतर टॅबवर जाऊ शकता, हे पार्श्वभूमीवर सुरू राहील."
              : "Comparing GRs — feel free to switch tabs, it'll keep running in the background."}
          </p>
        </div>
      )}

      {error && <div className="error-box" style={{ marginTop: 20 }}>{error}</div>}

      {result && (
        <div
          style={{
            marginTop: 30,
            border: "2px solid var(--ink)",
            borderRadius: 12,
            background: "var(--paper)",
            boxShadow: "0 4px 0 var(--ink)",
            overflow: "hidden",
          }}
        >
          {blocks.map((block, i) => {
            const realValues = block.rows.filter((r) => !isNotSpecified(r.value));
            const distinctValues = new Set(realValues.map((r) => r.value.trim().toLowerCase()));
            // Neutral "these differ" accent -- ONLY when every GR has an
            // actual (non-placeholder) value and those values aren't all
            // the same. var(--blue) deliberately, not --red/--yellow --
            // this page is descriptive-only, never a verdict.
            const differs = realValues.length === block.rows.length && distinctValues.size > 1;

            return (
              <div
                key={block.label + i}
                style={{
                  padding: "16px 20px",
                  borderTop: i > 0 ? "1px solid var(--line)" : "none",
                  borderLeft: differs ? "3px solid var(--blue)" : "3px solid transparent",
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 13, letterSpacing: 0.4, textTransform: "uppercase", color: "var(--ink-soft)", marginBottom: 10 }}>
                  {block.label}
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${Math.max(block.rows.length, 1)}, minmax(180px, 1fr))`,
                    gap: 16,
                  }}
                >
                  {block.rows.map((row) => (
                    <div key={row.grId} style={{ fontSize: 14, lineHeight: 1.55 }}>
                      <div className="mono" style={{ fontSize: 12, color: "var(--ink-soft)", marginBottom: 4 }}>
                        GR {row.grId}
                      </div>
                      <div style={isNotSpecified(row.value) ? { color: "var(--ink-soft)", fontStyle: "italic" } : undefined}>
                        {row.value}
                      </div>
                    </div>
                  ))}
                </div>
                {block.note && (
                  <div style={{ marginTop: 10, fontSize: 13, color: "var(--ink-soft)" }}>{block.note}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
