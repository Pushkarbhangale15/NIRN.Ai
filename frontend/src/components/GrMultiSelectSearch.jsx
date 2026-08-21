/**
 * GrMultiSelectSearch.jsx — shared search + checkbox multi-select (max 4)
 * used by the GR Summary and GR Comparison pages.
 *
 * Reuses the same search mechanism and CorpusHit shape as Search.jsx
 * (api.searchCorpus, gr_id/title/department/issued_on/snippet/score) --
 * Search.jsx itself is left untouched and unrouted; this is a fresh
 * component built for these two new features specifically, since
 * Search.jsx is a full page (own OCR side-panel state, no multi-select)
 * rather than something designed to be embedded.
 */
import { useState } from "react";
import { api } from "../api.js";

const MAX_SELECT = 4;

export default function GrMultiSelectSearch({ selected, onChange, isMr }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runSearch = async (e) => {
    if (e) e.preventDefault();
    const text = query.trim();
    if (text.length < 3) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.searchCorpus(text, 10);
      setHits(res.hits);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isSelected = (h) => selected.some((s) => s.gr_id === h.gr_id);

  const toggle = (h) => {
    if (isSelected(h)) {
      onChange(selected.filter((s) => s.gr_id !== h.gr_id));
    } else {
      if (selected.length >= MAX_SELECT) return;
      onChange([...selected, h]);
    }
  };

  return (
    <div>
      <form className="searchbar" onSubmit={runSearch}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isMr ? "जीआर आयडी किंवा कीवर्डने शोधा…" : "Search by GR ID or keyword…"}
        />
        <button className="go" type="submit" aria-label="Search">→</button>
      </form>

      {error && <div className="error-box" style={{ marginTop: 12 }}>{error}</div>}

      <div style={{ marginTop: 16, marginBottom: 10, fontSize: 14, fontWeight: 700 }}>
        {selected.length} / {MAX_SELECT} {isMr ? "निवडले" : "selected"}
      </div>

      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          {selected.map((h) => (
            <span
              key={h.gr_id}
              style={{
                border: "2px solid var(--ink)",
                borderRadius: 8,
                padding: "4px 6px 4px 12px",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                background: "#fff",
              }}
            >
              {h.gr_id}
              <button
                type="button"
                onClick={() => toggle(h)}
                aria-label={`Remove ${h.gr_id}`}
                style={{ border: "none", background: "none", cursor: "pointer", fontWeight: 700, fontSize: 15, lineHeight: 1, padding: "0 4px" }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {loading && (
        <div className="empty-state">
          <div className="big"><span className="spinner" /></div>
        </div>
      )}

      {!loading && hits !== null && hits.map((h, idx) => {
        const checked = isSelected(h);
        const disabled = !checked && selected.length >= MAX_SELECT;
        return (
          <label
            key={`${h.gr_id}_${idx}`}
            className="result-item"
            style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => toggle(h)}
              style={{ marginTop: 5, width: 16, height: 16, flexShrink: 0 }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
                <div className="hit-title">{h.title}</div>
                {typeof h.score === "number" && <div className="hit-score">{h.score.toFixed(2)}</div>}
              </div>
              <div className="hit-meta">
                {h.department} · <span className="mono">{h.gr_id}</span>
                {h.issued_on ? ` · ${h.issued_on}` : ""}
              </div>
              <div className="ri-sub" style={{ marginTop: 8 }}>{h.snippet}</div>
            </div>
          </label>
        );
      })}

      {!loading && hits !== null && hits.length === 0 && (
        <div className="empty-state">
          <p>{isMr ? "कोणतेही परिणाम आढळले नाहीत." : "No results found."}</p>
        </div>
      )}
    </div>
  );
}
