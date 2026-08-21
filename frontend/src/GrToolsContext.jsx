/**
 * GrToolsContext.jsx — keeps GR Summary and GR Comparison generation
 * running in the background across SPA navigation, the same way
 * DraftContext does for the drafting workflow.
 *
 * Previously each page held this state locally (useState in GrSummary.jsx /
 * GrComparison.jsx). Since fetch() itself isn't tied to a component's
 * lifecycle, the network call always kept running after navigating away --
 * but the *result* landed via setState calls on an unmounted component and
 * was silently discarded, and re-mounting the page (navigating back) reset
 * everything to its initial empty state. Moving the state up here, into a
 * provider mounted once above the router (see App.jsx, same level as
 * DraftProvider), means the component tree holding this state never
 * unmounts on navigation, so loading/result/error all survive switching
 * tabs and back.
 *
 * Two independent state slices (summary, comparison) in one provider --
 * they don't interact, this just avoids two near-identical provider files.
 * In-memory only (no localStorage): unlike DraftContext, this doesn't need
 * to survive a hard page reload, only in-app tab switching, and a
 * genuinely dead page reload kills any in-flight request anyway (no
 * amount of persisted state brings back a promise that no longer exists).
 */
import React, { createContext, useContext, useState } from 'react';
import { api } from './api.js';

const GrToolsContext = createContext(null);

function useToolState() {
  const [selected, setSelected] = useState([]);
  const [language, setLanguage] = useState('English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  return {
    selected, setSelected,
    language, setLanguage,
    loading, setLoading,
    error, setError,
    result, setResult,
  };
}

export function GrToolsProvider({ children }) {
  const summary = useToolState();
  const comparison = useToolState();

  const generateSummary = async () => {
    if (summary.selected.length === 0) return;
    summary.setLoading(true);
    summary.setError('');
    summary.setResult(null);
    try {
      const res = await api.getGrSummary(summary.selected.map((s) => s.gr_id), summary.language.toLowerCase());
      summary.setResult(res);
    } catch (err) {
      summary.setError(err.message);
    } finally {
      summary.setLoading(false);
    }
  };

  const generateComparison = async () => {
    if (comparison.selected.length < 2) return;
    comparison.setLoading(true);
    comparison.setError('');
    comparison.setResult(null);
    try {
      const res = await api.getGrComparison(comparison.selected.map((s) => s.gr_id), comparison.language.toLowerCase());
      comparison.setResult(res);
    } catch (err) {
      comparison.setError(err.message);
    } finally {
      comparison.setLoading(false);
    }
  };

  const value = { summary, comparison, generateSummary, generateComparison };

  return (
    <GrToolsContext.Provider value={value}>
      {children}
    </GrToolsContext.Provider>
  );
}

export function useGrTools() {
  const context = useContext(GrToolsContext);
  if (!context) {
    throw new Error('useGrTools must be used within a GrToolsProvider');
  }
  return context;
}
