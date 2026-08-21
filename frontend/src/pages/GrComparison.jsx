/**
 * GrComparison.jsx — "GR Comparison" tab.
 *
 * Officer searches/selects 2-4 GRs (GrMultiSelectSearch, reusing the
 * existing corpus search + CorpusHit shape), then requests a purely
 * descriptive, fixed-attribute comparison (department, eligibility,
 * amount, effective date) via POST /api/gr/compare. No conflict/
 * redundancy verdict of any kind -- this page and its backend route do
 * not call or reference conflict_detection logic. No persistence -- the
 * result is only ever held in this page's own state, exportable as a
 * PDF live. Independent of copilot_compare/COPILOT_COMPARE -- no shared
 * code path.
 */
import { useState } from "react";
import { api } from "../api.js";
import { useLanguage } from "../LanguageContext.jsx";
import GrMultiSelectSearch from "../components/GrMultiSelectSearch.jsx";
import { generateGrComparisonPDF } from "../utils/pdfExport.js";
import { downloadFile } from "../utils/downloadFile.js";

const langToggleStyle = (active) => ({
  padding: "8px 16px",
  borderRadius: 8,
  border: "2px solid var(--ink)",
  background: active ? "var(--blue)" : "#fff",
  color: active ? "#fff" : "var(--ink)",
  fontWeight: 600,
  cursor: "pointer",
});

export default function GrComparison() {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === "mr";

  const [selected, setSelected] = useState([]);
  const [language, setLanguage] = useState("English");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const canCompare = selected.length >= 2;

  const generate = async () => {
    if (!canCompare) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await api.getGrComparison(selected.map((s) => s.gr_id), language.toLowerCase());
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const exportPdf = async () => {
    if (!result) return;
    const { blob, filename } = await generateGrComparisonPDF(result);
    downloadFile(blob, filename);
  };

  return (
    <main className="container" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <header className="page-head">
        <div className="eyebrow">GR Tools</div>
        <h1 className="page-title">{t("nav_gr_comparison")}</h1>
        <p className="page-sub">
          {isMr
            ? "किमान २, जास्तीत जास्त ४ जीआर निवडा — विभाग, पात्रता, रक्कम आणि अंमलबजावणी तारखेनुसार वर्णनात्मक तुलना मिळवा. हा निर्णायक किंवा संघर्ष अहवाल नाही."
            : "Select 2 to 4 GRs for a purely descriptive comparison across department, eligibility, amount, and effective date. This is descriptive only — not a conflict or precedence determination."}
        </p>
      </header>

      <div style={{ marginTop: 24 }}>
        <GrMultiSelectSearch selected={selected} onChange={setSelected} isMr={isMr} />
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 22, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => setLanguage("English")} style={langToggleStyle(language === "English")}>
            English
          </button>
          <button type="button" onClick={() => setLanguage("Marathi")} style={langToggleStyle(language === "Marathi")}>
            मराठी
          </button>
        </div>

        <button
          type="button"
          className="nav-cta-primary"
          disabled={!canCompare || loading}
          onClick={generate}
          style={{ opacity: !canCompare || loading ? 0.6 : 1 }}
        >
          {loading ? (isMr ? "तुलना होत आहे…" : "Comparing…") : (isMr ? "निवडलेल्यांची तुलना करा" : "Compare Selected")}
        </button>

        {result && (
          <button type="button" onClick={exportPdf} style={langToggleStyle(false)}>
            {isMr ? "PDF डाउनलोड करा" : "Download PDF"}
          </button>
        )}
      </div>

      {!canCompare && selected.length === 1 && (
        <div className="ri-sub" style={{ marginTop: 12 }}>
          {isMr ? "तुलनेसाठी किमान २ जीआर निवडा." : "Select at least 2 GRs to compare."}
        </div>
      )}

      {error && <div className="error-box" style={{ marginTop: 20 }}>{error}</div>}

      {result && (
        <div
          style={{
            marginTop: 30,
            border: "2px solid var(--ink)",
            borderRadius: 12,
            padding: 24,
            background: "var(--paper)",
            whiteSpace: "pre-wrap",
            lineHeight: 1.7,
            fontSize: 14.5,
          }}
        >
          {result.comparison_text}
        </div>
      )}
    </main>
  );
}
