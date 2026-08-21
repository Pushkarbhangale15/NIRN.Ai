/**
 * GrSummary.jsx — "GR Summary" tab.
 *
 * Officer searches/selects up to 4 GRs (GrMultiSelectSearch, reusing the
 * existing corpus search + CorpusHit shape), then requests a structured
 * per-GR breakdown (eligibility, provisions, department, GR number,
 * effective date) via POST /api/gr/summary. No persistence -- the result
 * is only ever held in this page's own state, and can be exported as a
 * PDF live. Independent of the Draft/CheckConflicts pages and of
 * copilot_compare/COPILOT_COMPARE -- no shared code path.
 */
import { useState } from "react";
import { api } from "../api.js";
import { useLanguage } from "../LanguageContext.jsx";
import GrMultiSelectSearch from "../components/GrMultiSelectSearch.jsx";
import { generateGrSummaryPDF } from "../utils/pdfExport.js";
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

export default function GrSummary() {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === "mr";

  const [selected, setSelected] = useState([]);
  const [language, setLanguage] = useState("English");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const generate = async () => {
    if (selected.length === 0) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await api.getGrSummary(selected.map((s) => s.gr_id), language.toLowerCase());
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const exportPdf = async () => {
    if (!result) return;
    const { blob, filename } = await generateGrSummaryPDF(result);
    downloadFile(blob, filename);
  };

  return (
    <main className="container" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <header className="page-head">
        <div className="eyebrow">GR Tools</div>
        <h1 className="page-title">{t("nav_gr_summary")}</h1>
        <p className="page-sub">
          {isMr
            ? "जास्तीत जास्त ४ जीआर निवडा — प्रत्येकाची पात्रता, तरतुदी, विभाग आणि अंमलबजावणी तारखेचा संरचित सारांश मिळवा."
            : "Select up to 4 GRs and get a structured breakdown of eligibility, provisions, department, and effective date for each."}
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
          disabled={selected.length === 0 || loading}
          onClick={generate}
          style={{ opacity: selected.length === 0 || loading ? 0.6 : 1 }}
        >
          {loading ? (isMr ? "तयार होत आहे…" : "Generating…") : (isMr ? "सारांश तयार करा" : "Generate Summary")}
        </button>

        {result && (
          <button type="button" onClick={exportPdf} style={langToggleStyle(false)}>
            {isMr ? "PDF डाउनलोड करा" : "Download PDF"}
          </button>
        )}
      </div>

      {error && <div className="error-box" style={{ marginTop: 20 }}>{error}</div>}

      {result && (
        <div style={{ marginTop: 30, display: "grid", gap: 20 }}>
          {result.items.map((item) => (
            <div
              key={item.gr_id}
              style={{ border: "2px solid var(--ink)", borderRadius: 12, padding: 20, background: "var(--paper)" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <h3 style={{ margin: 0 }}>{item.title}</h3>
                <span className="mono" style={{ fontSize: 13 }}>{item.gr_id}</span>
              </div>
              <div className="hit-meta" style={{ marginBottom: 14 }}>
                {item.department}
                {item.gr_number ? ` · ${item.gr_number}` : ""}
                {item.issued_on ? ` · ${item.issued_on}` : ""}
              </div>
              <div style={{ display: "grid", gap: 10, fontSize: 14, lineHeight: 1.6 }}>
                <div><strong>{isMr ? "पात्रता" : "Eligibility"}:</strong> {item.eligibility}</div>
                <div><strong>{isMr ? "तरतुदी" : "Provisions"}:</strong> {item.provisions}</div>
                <div><strong>{isMr ? "अंमलबजावणी तारीख" : "Effective Date"}:</strong> {item.effective_date}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
