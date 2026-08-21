/**
 * GrSummary.jsx — "GR Summary" tab.
 *
 * Officer searches/selects up to 4 GRs (GrMultiSelectSearch, reusing the
 * existing corpus search + CorpusHit shape), then requests a structured
 * per-GR breakdown (overall summary, eligibility, provisions, department,
 * GR number, effective date) via POST /api/gr/summary. No persistence --
 * the result is only ever held in GrToolsContext, which lives above the
 * router (see App.jsx) so generation keeps running and the result is
 * still there if the officer switches tabs and comes back -- this page
 * itself is just a view over that shared state, not the owner of it.
 * Independent of the Draft/CheckConflicts pages and of
 * copilot_compare/COPILOT_COMPARE -- no shared code path.
 *
 * Layout: two columns via .gr-summary-two-col (reuses
 * .draft-workspace-two-col's proportions/responsive-collapse) -- search +
 * selection + action buttons on the left, generated summary output on the
 * right, so results stay visible next to the controls that produced them
 * instead of scrolling below a long results list.
 *
 * "View source" (OCR in either language + jump to the official PDF)
 * reuses the same api.getCorpusOcr/api.getOfficialGr calls and dropdown/
 * side-panel pattern already used on Search.jsx/Home.jsx -- Search.jsx
 * itself stays untouched, this is its own copy of that pattern for this
 * page's result cards (which are per-selected-GR summary cards, not raw
 * search hits).
 */
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../LanguageContext.jsx";
import { useGrTools } from "../GrToolsContext.jsx";
import { api } from "../api.js";
import GrMultiSelectSearch from "../components/GrMultiSelectSearch.jsx";
import { generateGrSummaryPDF } from "../utils/pdfExport.js";
import { downloadFile } from "../utils/downloadFile.js";

export default function GrSummary() {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === "mr";
  const { summary, generateSummary } = useGrTools();
  const { selected, setSelected, language, setLanguage, loading, error, result } = summary;

  // "View source" -- OCR side panel + official PDF, same pattern as Search.jsx.
  const [selectedGr, setSelectedGr] = useState(null);
  const [ocrText, setOcrText] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const handleClick = () => setOpenDropdown(null);
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const openSource = async (item, lang, e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSelectedGr(item);
    setOcrLoading(true);
    setOcrText("");
    try {
      const res = await api.getCorpusOcr(item.gr_id, lang);
      setOcrText(res.text || "");
    } catch (err) {
      setOcrText(isMr ? "या जीआरचा संपूर्ण मजकूर लोड करताना त्रुटी आली." : "Error loading full text for this GR.");
    } finally {
      setOcrLoading(false);
    }
  };

  const openOfficialPdf = async (item, e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      const res = await api.getOfficialGr(item.gr_id, item.department, item.issued_on || "", item.title || "");
      if (res.status === "found" && res.url) {
        window.open(res.url, "_blank");
      } else {
        alert(isMr ? "अधिकृत शासन निर्णय सापडला नाही. संग्रहित OCR आवृत्ती दाखवत आहे." : "Official Government Resolution could not be located. Displaying the archived OCR version.");
        openSource(item, "mr", e);
      }
    } catch (err) {
      alert(isMr ? "अधिकृत शासन निर्णय सापडला नाही. संग्रहित OCR आवृत्ती दाखवत आहे." : "Official Government Resolution could not be located. Displaying the archived OCR version.");
      openSource(item, "mr", e);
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

      <div className="gr-summary-two-col" style={{ marginTop: 24 }}>
        {/* Left column: search, selection, action buttons */}
        <div>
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
                disabled={selected.length === 0 || loading}
                onClick={generateSummary}
                style={{ opacity: selected.length === 0 || loading ? 0.6 : 1 }}
              >
                {loading ? (isMr ? "तयार होत आहे…" : "Generating…") : (isMr ? "सारांश तयार करा" : "Generate Summary")}
              </button>

              {result && (
                <button type="button" className="nav-lang-toggle" onClick={exportPdf}>
                  {isMr ? "PDF डाउनलोड करा" : "Download PDF"}
                </button>
              )}
            </div>
          </GrMultiSelectSearch>
        </div>

        {/* Right column: generated summary output */}
        <div>
          {loading && (
            <div className="empty-state">
              <div className="big"><span className="spinner" /></div>
              <p>
                {isMr
                  ? "सारांश तयार होत आहे — तुम्ही इतर टॅबवर जाऊ शकता, हे पार्श्वभूमीवर सुरू राहील."
                  : "Generating summary — feel free to switch tabs, it'll keep running in the background."}
              </p>
            </div>
          )}

          {error && <div className="error-box">{error}</div>}

          {!loading && !error && !result && (
            <div className="empty-state">
              <p>
                {isMr
                  ? "जीआर निवडा आणि सारांश तयार करण्यासाठी डावीकडील बटण दाबा."
                  : "Select GRs and generate a summary to see it here."}
              </p>
            </div>
          )}

          {result && (
            <div style={{ display: "grid", gap: 20 }}>
              {result.items.map((item) => (
                <div
                  key={item.gr_id}
                  style={{
                    border: "2px solid var(--ink)",
                    borderRadius: 12,
                    padding: 20,
                    background: "var(--paper)",
                    boxShadow: "0 4px 0 var(--ink)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <h3 style={{ margin: 0 }}>{item.title}</h3>
                    <span className="mono gr-id-badge">{item.gr_id}</span>
                  </div>
                  <div className="hit-meta" style={{ marginTop: 8, marginBottom: 14, display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <span className="dept-tag">{(item.department || "").replace(/_/g, " ")}</span>
                    {item.gr_number && <span>{item.gr_number}</span>}
                    {item.issued_on && <span>{item.issued_on}</span>}
                    <div className="source-dropdown" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="source-dropdown-btn"
                        onClick={() => setOpenDropdown(openDropdown === item.gr_id ? null : item.gr_id)}
                      >
                        {t("search_view_source")}
                      </button>
                      {openDropdown === item.gr_id && (
                        <div className="source-menu">
                          <button onClick={(e) => { setOpenDropdown(null); openSource(item, "mr", e); }}>View Marathi OCR</button>
                          <button onClick={(e) => { setOpenDropdown(null); openSource(item, "en", e); }}>View English OCR</button>
                          <button onClick={(e) => { setOpenDropdown(null); openOfficialPdf(item, e); }}>View Official Government Resolution</button>
                        </div>
                      )}
                    </div>
                  </div>
                  {item.overall_summary && (
                    <div
                      style={{
                        fontSize: 14,
                        lineHeight: 1.65,
                        marginBottom: 16,
                        paddingBottom: 16,
                        borderBottom: "1px solid var(--line)",
                      }}
                    >
                      {item.overall_summary}
                    </div>
                  )}
                  <div style={{ display: "grid", gap: 10, fontSize: 14, lineHeight: 1.6 }}>
                    <div><strong>{isMr ? "पात्रता" : "Eligibility"}:</strong> {item.eligibility}</div>
                    <div><strong>{isMr ? "तरतुदी" : "Provisions"}:</strong> {item.provisions}</div>
                    <div><strong>{isMr ? "अंमलबजावणी तारीख" : "Effective Date"}:</strong> {item.effective_date}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedGr && (
        <>
          <div className="ocr-sidepanel-overlay" onClick={() => setSelectedGr(null)} />
          <div className="ocr-sidepanel">
            <div className="ocr-sidepanel-header">
              <div>
                <h2>{selectedGr.title}</h2>
                <div className="ocr-sidepanel-meta">
                  {selectedGr.department} · <span className="mono">{selectedGr.gr_id}</span>
                  {selectedGr.issued_on ? ` · ${selectedGr.issued_on}` : ""}
                </div>
              </div>
              <button className="ocr-sidepanel-close" onClick={() => setSelectedGr(null)}>×</button>
            </div>
            <div className="ocr-sidepanel-content" ref={contentRef}>
              {ocrLoading ? (
                <div style={{ textAlign: "center", marginTop: "40px" }}>
                  <div className="big"><span className="spinner" /></div>
                  <p>{isMr ? "जीआर मजकूर लोड होत आहे..." : "Loading GR text..."}</p>
                </div>
              ) : (
                ocrText
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
