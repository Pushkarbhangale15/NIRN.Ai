import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { api } from './api.js';

const DraftContext = createContext(null);

export function DraftProvider({ children }) {
  // The in-flight generate-then-analyze request, so a "Stop" click can abort
  // whichever of the two sequential fetches (copilotDraft / runFullAnalysis)
  // is currently pending. Not React state -- a ref because it's an imperative
  // handle, not something a re-render should ever be driven by.
  const generateAbortRef = useRef(null);
  const [prompt, setPrompt] = useState(() => localStorage.getItem("nirn_draft_prompt") || "");
  const [language, setLanguage] = useState(() => localStorage.getItem("nirn_draft_lang") || "Marathi");
  const [department, setDepartment] = useState(() => localStorage.getItem("nirn_draft_dept") || "");
  const [loading, setLoading] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [currentStage, setCurrentStage] = useState(() => parseInt(localStorage.getItem("nirn_draft_stage") || "0", 10));
  const [draftResult, setDraftResult] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nirn_draft_result") || "null"); } catch { return null; }
  });
  const [analysisReport, setAnalysisReport] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nirn_draft_analysis") || "null"); } catch { return null; }
  });
  const [error, setError] = useState("");
  const [activeReviewTab, setActiveReviewTab] = useState("compliance");

  useEffect(() => {
    localStorage.setItem("nirn_draft_prompt", prompt);
    localStorage.setItem("nirn_draft_lang", language);
    localStorage.setItem("nirn_draft_dept", department);
    localStorage.setItem("nirn_draft_stage", currentStage.toString());
    if (draftResult) localStorage.setItem("nirn_draft_result", JSON.stringify(draftResult));
    else localStorage.removeItem("nirn_draft_result");
    if (analysisReport) localStorage.setItem("nirn_draft_analysis", JSON.stringify(analysisReport));
    else localStorage.removeItem("nirn_draft_analysis");
  }, [prompt, language, department, draftResult, analysisReport, currentStage]);

  const handleGenerate = async () => {
    if (!prompt.trim() || !department) return;
    const controller = new AbortController();
    generateAbortRef.current = controller;
    setLoading(true);
    setError("");
    setDraftResult(null);
    setAnalysisReport(null);
    setCurrentStage(1);

    try {
      const res = await api.copilotDraft(prompt, language.toLowerCase(), department, controller.signal);
      // res already carries subject_line (what DraftViewer's top-right box
      // actually renders now) directly from DraftGenerateResponse. brief is
      // attached here too, at the one moment `prompt` is unambiguously the
      // text that produced THIS draft, for anything else that still reads it.
      setDraftResult({ ...res, brief: prompt });
      setCurrentStage(2);

      setAnalysisLoading(true);
      if (res && res.draft_id) {
        try {
          setCurrentStage(3);
          const report = await api.runFullAnalysis(res.draft_id, controller.signal);
          setCurrentStage(4);
          setAnalysisReport(report);
        } catch (err) {
          if (err.name !== "AbortError") console.warn("Analysis call warning:", err);
        }
      }
      setCurrentStage(5);
    } catch (err) {
      if (err.name === "AbortError") {
        // User-initiated Stop, not a failure -- silently unwind back to the
        // input form rather than surfacing an "error" for something the
        // officer asked for. Whatever draft row copilotDraft already
        // persisted server-side before the abort is simply left as-is;
        // nothing in this draft was ever shown, so there's nothing to undo.
        setCurrentStage(0);
      } else {
        setError(err.message || "Draft generation failed.");
        setCurrentStage(0);
      }
    } finally {
      setLoading(false);
      setAnalysisLoading(false);
      generateAbortRef.current = null;
    }
  };

  // "Stop" button: aborts whichever fetch (draft generation or the
  // follow-up analysis pass) is currently in flight. A no-op if nothing is
  // running -- generateAbortRef is only non-null while handleGenerate is
  // mid-flight.
  const handleCancelGenerate = () => {
    if (generateAbortRef.current) {
      generateAbortRef.current.abort();
    }
  };

  const handleReset = () => {
    setPrompt("");
    setDepartment("");
    setDraftResult(null);
    setAnalysisReport(null);
    setCurrentStage(0);
    setError("");
    localStorage.removeItem("nirn_draft_prompt");
    localStorage.removeItem("nirn_draft_dept");
    localStorage.removeItem("nirn_draft_result");
    localStorage.removeItem("nirn_draft_analysis");
    localStorage.setItem("nirn_draft_stage", "0");
  };

  const handleSaveDraft = async (htmlContent, textContent) => {
    if (!draftResult || !draftResult.draft_id) return;
    // Snapshots the previous content into draft_versions server-side
    // before overwriting (Task 5c) — wait for the response rather than
    // updating optimistically, so a rejected save never looks saved.
    await api.saveDraftContent(draftResult.draft_id, htmlContent, textContent);
    setDraftResult(prev => prev ? { ...prev, body_text: htmlContent } : prev);
    try {
      const updatedTemplateIssues = await api.runTemplateCheck(draftResult.draft_id);
      setAnalysisReport(prev => prev ? { ...prev, template_issues: updatedTemplateIssues } : prev);
    } catch (err) {
      console.warn("Post-save template re-check warning:", err);
    }
  };

  // Submit-for-review (Task 5c): the Drafting Officer's own view. Waits
  // for the server response before reflecting the new status — a
  // rejected submission (e.g. already submitted from another tab)
  // should never show as submitted locally.
  const handleSubmitForReview = async () => {
    if (!draftResult || !draftResult.draft_id) return;
    const res = await api.submitForReview(draftResult.draft_id);
    setDraftResult(prev => prev ? { ...prev, status: res.status, returned_reason: null } : prev);
    return res;
  };

  const handleAnalyzeCustomGR = async (bodyText, customDepartment = null, customTitle = null, customLang = null) => {
    if (!bodyText || !bodyText.trim()) return;
    setLoading(true);
    setAnalysisLoading(true);
    setError("");
    setDraftResult(null);
    setAnalysisReport(null);
    setCurrentStage(1);
    setActiveReviewTab("conflicts");

    const deptToUse = customDepartment || department || "Higher_and_Technical_Education_Department";
    const langToUse = customLang || language || "English";

    try {
      const firstLine = bodyText.trim().split("\n")[0] || "";
      const draftTitle = customTitle || (firstLine.length > 5 ? firstLine.slice(0, 60) : "Uploaded Government Resolution");

      // 1. Create draft via API
      const draft = await api.createDraft({
        title: draftTitle,
        department: deptToUse,
        body_text: bodyText,
        language: langToUse.toLowerCase() === "marathi" || langToUse.toLowerCase() === "mr" ? "mr" : "en",
      });

      const fullDraftObj = {
        draft_id: draft.id,
        title: draft.title,
        department: draft.department,
        body_text: draft.body_text,
        language: draft.language,
        created_at: draft.created_at,
        status: draft.status,
        returned_reason: draft.returned_reason,
      };

      setDraftResult(fullDraftObj);
      setCurrentStage(2);

      // 2. Run full policy analysis
      setCurrentStage(3);
      const report = await api.runFullAnalysis(draft.id);
      setCurrentStage(4);
      setAnalysisReport(report);
      setCurrentStage(5);
      return draft.id;
    } catch (err) {
      setError(err.message || "Policy conflict analysis failed.");
      setCurrentStage(0);
      throw err;
    } finally {
      setLoading(false);
      setAnalysisLoading(false);
    }
  };

  const value = {
    prompt, setPrompt,
    language, setLanguage,
    department, setDepartment,
    loading, setLoading,
    analysisLoading, setAnalysisLoading,
    currentStage, setCurrentStage,
    draftResult, setDraftResult,
    analysisReport, setAnalysisReport,
    error, setError,
    activeReviewTab, setActiveReviewTab,
    handleGenerate,
    handleCancelGenerate,
    handleReset,
    handleSaveDraft,
    handleSubmitForReview,
    handleAnalyzeCustomGR
  };

  return (
    <DraftContext.Provider value={value}>
      {children}
    </DraftContext.Provider>
  );
}

export function useDraft() {
  const context = useContext(DraftContext);
  if (!context) {
    throw new Error('useDraft must be used within a DraftProvider');
  }
  return context;
}
