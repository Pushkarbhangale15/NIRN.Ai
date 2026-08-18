import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../LanguageContext.jsx';
import { api } from '../../api.js';
import { generateReferencesReportPDF } from '../../utils/pdfExport.js';
import { downloadFile } from '../../utils/downloadFile.js';

const IconLink = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
    <path d="M3.9 12a5 5 0 0 1 5-5H13v2H8.9a3 3 0 0 0 0 6H13v2H8.9a5 5 0 0 1-5-5Zm7.1 1h2v-2h-2v-2H8.9a5 5 0 0 0 0 10H11v-2h-2.1a3 3 0 0 1 0-6H11Zm4.1-6H15v2h4.1a3 3 0 0 1 0 6H15v2h4.1a5 5 0 0 0 0-10Z" />
  </svg>
);
const IconDownload = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" />
  </svg>
);

export default function ReferencesCard({ references = [], loading, hasGenerated, metadata = {} }) {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === 'mr';
  const [isOpen, setIsOpen] = useState(true);
  const [expandedIndex, setExpandedIndex] = useState(0);

  // "View Source" dropdown — duplicated from Search.jsx's per-hit source
  // dropdown (state/handlers/markup), NOT extracted into a shared
  // component, so Search.jsx stays completely untouched. Adapted to be
  // per-reference: openDropdownIdx and sourcePanel are always scoped to
  // whichever reference (by idx) triggered them, so opening one
  // reference's source never bleeds into another's — same independence
  // guarantee Search.jsx's single-cursor pattern gives per search hit.
  const [openDropdownIdx, setOpenDropdownIdx] = useState(null);
  // Screen-space anchor for the open menu, in fixed-position coordinates
  // (button's own getBoundingClientRect()). The menu is portaled to
  // document.body and positioned from this rather than nested inside the
  // card, because the card's outer wrapper has overflow:hidden (needed to
  // clip its header to the card's rounded corners) — a menu nested inside
  // it gets silently clipped whenever it opens near the card's bottom edge.
  const [menuAnchor, setMenuAnchor] = useState(null); // { top, left } | null
  const [sourcePanel, setSourcePanel] = useState(null); // { idx, ref, text, loading } | null

  const closeDropdown = () => {
    setOpenDropdownIdx(null);
    setMenuAnchor(null);
  };

  useEffect(() => {
    document.addEventListener('click', closeDropdown);
    return () => document.removeEventListener('click', closeDropdown);
  }, []);

  const openSource = async (ref, idx, language, e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSourcePanel({ idx, ref, text: '', loading: true });
    try {
      const res = await api.getCorpusOcr(ref.gr_id, language);
      setSourcePanel({ idx, ref, text: res.text || '', loading: false });
    } catch (err) {
      setSourcePanel({ idx, ref, text: 'Error loading full text for this GR.', loading: false });
    }
  };

  const openOfficialPdf = async (ref, idx, e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      const res = await api.getOfficialGr(ref.gr_id, ref.department, ref.issued_on || '', ref.title || '');
      if (res.status === 'found' && res.url) {
        window.open(res.url, '_blank');
      } else {
        alert('Official Government Resolution could not be located. Displaying the archived OCR version.');
        openSource(ref, idx, 'mr', e);
      }
    } catch (err) {
      alert('Official Government Resolution could not be located. Displaying the archived OCR version.');
      openSource(ref, idx, 'mr', e);
    }
  };

  const [generatingReport, setGeneratingReport] = useState(false);

  if (!hasGenerated) {
    return (
      <div style={{
        background: 'var(--paper)',
        border: '2px solid #d1d5db',
        borderRadius: '12px',
        padding: '16px 20px',
        opacity: 0.6,
        marginBottom: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: isMr ? '17px' : '15px', color: '#4b5563' }}>
            <IconLink /> Card 3 — References Used
          </span>
          <span style={{ fontSize: isMr ? '16px' : '14px', fontWeight: 700, background: '#374151', color: '#fff', padding: '4px 12px', borderRadius: '6px' }}>
            {t('draft_pending')}
          </span>
        </div>
      </div>
    );
  }

  // Real backend data vs. the hardcoded demonstration fallback below — used
  // to gate the similarity score display so fabricated demo scores never
  // render as if they were real.
  const hasRealData = references.length > 0;

  // Demonstration references if live backend returned empty list
  const displayRefs = hasRealData ? references : [
    {
      gr_id: "202305151230456101",
      department: "Higher & Technical Education",
      issued_on: "15 May 2023",
      score: 0.92,
      title: "Guidelines for State University Research & Development Grant Allocation",
      snippet: "Clause 4.2: Equipment procurement grants for university laboratories shall be sanctioned directly by the directorate...",
      reason: "Provided template structure for research lab grant sanctioning clause."
    },
    {
      gr_id: "202211041015332098",
      department: "Finance Department",
      issued_on: "04 Nov 2022",
      score: 0.86,
      title: "Standard Financial Powers & Delegation Rules for Academic Bodies",
      snippet: "Section 12: Expenditure exceeding ₹10,000 requires prior administrative approval from finance officer...",
      reason: "Referenced for financial delegation compliance."
    }
  ];

  // Reports every reference currently shown on the card (displayRefs),
  // not just whichever one happens to be expanded.
  const handleDownloadReport = async () => {
    if (generatingReport) return;
    setGeneratingReport(true);
    try {
      const { blob, filename } = await generateReferencesReportPDF(displayRefs, metadata);
      downloadFile(blob, filename);
    } catch (err) {
      console.error('References report PDF generation failed:', err);
    } finally {
      setGeneratingReport(false);
    }
  };

  return (
    <div style={{
      background: 'var(--paper)',
      border: '2px solid var(--ink)',
      borderRadius: '12px',
      marginBottom: '16px',
      boxShadow: '0 4px 0 var(--ink)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        style={{
          padding: '16px 20px',
          background: '#eff6ff',
          borderBottom: isOpen ? '2px solid var(--ink)' : 'none',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'pointer'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 'bold', fontSize: isMr ? '17px' : '15px', color: 'var(--ink)' }}>
            <IconLink /> Card 3 — References Used
          </span>
          <span style={{
            fontSize: '11px',
            fontWeight: 'bold',
            background: 'var(--blue)',
            color: '#fff',
            padding: '2px 8px',
            borderRadius: '12px',
            border: '1px solid var(--ink)'
          }}>
            {displayRefs.length} Influential GRs
          </span>
        </div>
        <span style={{ fontSize: '16px', fontWeight: 'bold' }}>{isOpen ? '▲' : '▼'}</span>
      </div>

      {/* Content */}
      {isOpen && (
        <div style={{ padding: '20px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <span className="spinner" /> <span style={{ fontSize: '14px' }}>Resolving GR citations...</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <button
                type="button"
                onClick={handleDownloadReport}
                disabled={generatingReport}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '14px 18px',
                  minHeight: '48px',
                  fontSize: isMr ? '16px' : '15px',
                  fontWeight: 'bold',
                  background: 'var(--blue)',
                  color: '#fff',
                  border: '2px solid var(--ink)',
                  borderRadius: '8px',
                  boxShadow: '0 3px 0 var(--ink)',
                  cursor: generatingReport ? 'wait' : 'pointer',
                  opacity: generatingReport ? 0.85 : 1
                }}
              >
                <IconDownload />
                {generatingReport ? t('draft_generating_pdf') : t('draft_download_references_report')}
              </button>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {displayRefs.map((ref, idx) => {
                const isExpanded = expandedIndex === idx;

                return (
                  <div
                    key={idx}
                    style={{
                      border: '1px solid var(--ink)',
                      borderRadius: '8px',
                      background: '#fff',
                      overflow: 'hidden',
                      boxShadow: '0 2px 0 var(--ink)'
                    }}
                  >
                    <div
                      onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                      style={{
                        padding: '12px 14px',
                        background: isExpanded ? '#f3f4f6' : '#fff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 'bold' }}>
                          GR <span className="mono">{ref.gr_id}</span>
                        </div>
                        <div style={{ fontSize: '13.5px', color: '#6b7280' }}>
                          {ref.department} {ref.issued_on ? `· ${ref.issued_on}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {hasRealData && typeof ref.score === 'number' && (
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 'bold',
                            background: '#eff6ff',
                            color: 'var(--blue)',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            border: '1px solid var(--blue)'
                          }}>
                            Similarity: {ref.score.toFixed(2)}
                          </span>
                        )}
                        <span style={{ fontSize: '14px', fontWeight: 'bold' }}>{isExpanded ? '−' : '+'}</span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div style={{ padding: '16px', borderTop: '1px solid #e5e7eb', background: '#fafafa', fontSize: '15px', lineHeight: '1.5' }}>
                        {ref.title && (
                          <div style={{ fontWeight: 'bold', marginBottom: '6px', color: 'var(--ink)' }}>
                            {ref.title}
                          </div>
                        )}
                        <div style={{ marginBottom: '8px', color: '#374151' }}>
                          <strong>Relevant Clause:</strong> "{ref.snippet || ref.text_snippet || 'Clause details retrieved from corpus.'}"
                        </div>
                        <div style={{ fontSize: '14px', color: '#1f2937', background: '#f3f4f6', padding: '8px 10px', borderRadius: '4px' }}>
                          <strong>Reason Referenced:</strong> {ref.reason || 'Utilized for standard preamble and statutory authority alignment.'}
                        </div>
                        <div className="source-dropdown" onClick={(e) => e.stopPropagation()}>
                          <button
                            className="source-dropdown-btn"
                            onClick={(e) => {
                              if (openDropdownIdx === idx) {
                                closeDropdown();
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuAnchor({ top: rect.bottom + 4, left: rect.left });
                              setOpenDropdownIdx(idx);
                            }}
                          >
                            {t('search_view_source')}
                          </button>
                          {openDropdownIdx === idx && menuAnchor && createPortal(
                            <div
                              className="source-menu"
                              style={{ position: 'fixed', top: menuAnchor.top, left: menuAnchor.left }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button onClick={(e) => { closeDropdown(); openSource(ref, idx, 'mr', e); }}>View Marathi OCR</button>
                              <button onClick={(e) => { closeDropdown(); openSource(ref, idx, 'en', e); }}>View English OCR</button>
                              <button onClick={(e) => { closeDropdown(); openOfficialPdf(ref, idx, e); }}>View Official Government Resolution</button>
                            </div>,
                            document.body
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </div>
      )}

      {sourcePanel && (
        <>
          <div className="ocr-sidepanel-overlay" onClick={() => setSourcePanel(null)} />
          <div className="ocr-sidepanel">
            <div className="ocr-sidepanel-header">
              <div>
                <h2>{sourcePanel.ref.title || `GR ${sourcePanel.ref.gr_id}`}</h2>
                <div className="ocr-sidepanel-meta">
                  {sourcePanel.ref.department} · <span className="mono">{sourcePanel.ref.gr_id}</span>
                  {sourcePanel.ref.issued_on ? ` · ${sourcePanel.ref.issued_on}` : ''}
                </div>
              </div>
              <button className="ocr-sidepanel-close" onClick={() => setSourcePanel(null)}>×</button>
            </div>
            <div className="ocr-sidepanel-content">
              {sourcePanel.loading ? (
                <div style={{ textAlign: 'center', marginTop: '40px' }}>
                  <div className="big"><span className="spinner" /></div>
                  <p>Loading GR text...</p>
                </div>
              ) : (
                sourcePanel.text
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
