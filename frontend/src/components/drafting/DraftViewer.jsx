import React, { useState, useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { FontFamily } from '@tiptap/extension-font-family';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';

import { useLanguage } from '../../LanguageContext.jsx';
import { api } from '../../api.js';
import { convertGRToHTML, escapeHtml } from '../../utils/grFormat.js';
import { FontSize } from '../../utils/fontSizeExtension.js';
import { generateGRDocumentPDF } from '../../utils/pdfExport.js';
import { findClauseRange } from '../../utils/findClauseInDoc.js';
import { usePasswordLockDownload } from '../../hooks/usePasswordLockDownload.js';
import PasswordLockModal from '../common/PasswordLockModal.jsx';

const ESTIMATE_STORAGE_KEY = 'nirn_draft_gen_estimate_ms';
const DEFAULT_ESTIMATE_MS = 45000;

const toDevanagariDigits = (value) => String(value).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);
const roundToNearest = (value, step) => Math.max(step, Math.round(value / step) * step);

// The stored department value is machine-formatted
// ("Higher_and_Technical_Education_Department"); display-only.
const formatDepartmentName = (value) => {
  if (!value) return 'Government of Maharashtra';
  return value
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word))
    .join(' ');
};

// The officer's original drafting brief, shown as an unlabeled, bold,
// right-aligned block above the masthead -- matching the title-line
// pattern real GRs carry (see findings/brief_topright_display_implementation.md).
// Verbatim: no truncation/reformatting, only HTML-escaping.
const BRIEF_WORDS_PER_LINE = 4;

// Two earlier approaches were tried and both failed for reasons confirmed
// by measurement, not assumption -- see findings/brief_topright_justify_fix.md
// and findings/brief_topright_justify_english_fix.md:
//   1. text-align: justify never stretches a forced-break/single-line
//      paragraph (standard CSS "last line" behaviour), so it silently did
//      nothing on the <br>-joined lines used at the time.
//   2. Character-count-based &nbsp; padding "worked" only by coincidence,
//      because character count is not a reliable proxy for rendered pixel
//      width in a proportional font -- confirmed by reproducing the exact
//      failing English example and comparing it against constructed
//      Marathi text with similarly-small natural character variance,
//      which hit the identical failure. This affected BOTH scripts; it
//      only *looked* Marathi-specific because the first test brief for
//      each script happened to have different natural variance.
//
// This version instead measures each line's REAL rendered width in the
// browser and computes the exact word-spacing needed -- language-agnostic
// by construction, since it never assumes anything about average
// character/word width for any script.
//
// Per-line independent word-spacing requires each line to be its own
// ProseMirror paragraph NODE (attributes are per-node; a single
// <br>-joined paragraph can't hold different values per visual line, and
// this was the original bug's structural cause). BriefLineStyle (below)
// adds the two custom node attributes this requires -- see its own
// comment for why a custom extension is unavoidable here, verified
// against the actual installed @tiptap/extension-paragraph and
// @tiptap/core source rather than assumed.
const buildBriefBlockHtml = (briefText) => {
  if (!briefText || !briefText.trim()) return '';
  // Fixed word-count wrapping (4 words/line), same rule as before --
  // each of the officer's own original lines (if the brief has embedded
  // newlines) is independently regrouped into chunks of at most
  // BRIEF_WORDS_PER_LINE whitespace-separated words. \s+ splitting is
  // script-agnostic: Marathi (Devanagari) word boundaries are plain
  // whitespace exactly like English.
  const wordGroups = briefText.split('\n').flatMap((line) => {
    const words = line.trim().split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += BRIEF_WORDS_PER_LINE) {
      chunks.push(words.slice(i, i + BRIEF_WORDS_PER_LINE));
    }
    return chunks;
  });
  // data-brief-line marks each paragraph for the measurement effect to
  // find (via BriefLineStyle's briefLine attribute, parsed from this
  // same marker on initial content load). Word-spacing itself is NOT
  // set here -- it can't be, until each line's natural width is known,
  // which requires the browser to have actually laid it out first.
  return wordGroups
    .map((words) => `<p data-brief-line="true" style="text-align: right;"><strong>${words.map(escapeHtml).join(' ')}</strong></p>`)
    .join('');
};

// Custom extension: this editor's schema (TipTap/ProseMirror) only
// preserves a paragraph's `text-align` -- confirmed by reading the
// installed @tiptap/extension-paragraph (no generic style/attr
// passthrough at all) and @tiptap/extension-text-align (parses/re-emits
// ONLY element.style.textAlign) source directly. Anything else --
// word-spacing, a data- marker, a tighter margin -- is silently dropped
// on editor.commands.setContent() unless a matching attribute is
// registered, exactly the same way TextAlign registers `textAlign`. This
// mirrors that exact pattern for the two things the brief block needs:
// - briefLine: marks/finds each brief-block paragraph (data-brief-line)
//   and gives it margin-bottom: 0 so the lines stay visually tight
//   together as one block, not spaced apart by the editor's normal
//   8px per-paragraph margin (.ProseMirror p in index.css).
// - briefWordSpacing: sacked onto a specific line by the measurement
//   effect below, once that line's real rendered width is known.
// Confirmed (by reading @tiptap/core's mergeAttributes source) that
// multiple attributes each contributing a `style` key -- this one's
// margin-bottom/word-spacing alongside TextAlign's text-align -- are
// merged into one combined style string, not overwritten.
const BriefLineStyle = Extension.create({
  name: 'briefLineStyle',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph'],
        attributes: {
          briefLine: {
            default: false,
            parseHTML: (element) => element.hasAttribute('data-brief-line'),
            renderHTML: (attributes) => {
              if (!attributes.briefLine) return {};
              return { 'data-brief-line': 'true', style: 'margin-bottom: 0' };
            },
          },
          briefWordSpacing: {
            default: null,
            parseHTML: (element) => element.style.wordSpacing || null,
            renderHTML: (attributes) => {
              if (!attributes.briefWordSpacing) return {};
              return { style: `word-spacing: ${attributes.briefWordSpacing}` };
            },
          },
        },
      },
    ];
  },
});

// Measures each brief-block line's real rendered width (post-layout) and
// applies the exact word-spacing needed to stretch every FULL
// (BRIEF_WORDS_PER_LINE-word) line to match the widest full line --
// language-agnostic because it's driven entirely by actual measured
// pixels, never an assumption about average word/character width for any
// script. The trailing partial line (fewer than BRIEF_WORDS_PER_LINE
// words) is left at its natural width, matching standard justification's
// last-line exception -- still right-aligned via text-align, so it still
// ends flush on the right edge same as every other line.
function justifyBriefLines(editor, onSettled) {
  if (!editor) return;

  // Clear any word-spacing from a previous run first, so remeasuring
  // (e.g. after the draft/brief changes) always reads each line's TRUE
  // unspaced width rather than a stale, already-stretched one.
  const clearTr = editor.state.tr;
  let clearedAny = false;
  editor.state.doc.descendants((node, pos) => {
    if (node.attrs.briefLine && node.attrs.briefWordSpacing) {
      clearTr.setNodeAttribute(pos, 'briefWordSpacing', null);
      clearedAny = true;
    }
  });
  if (clearedAny) editor.view.dispatch(clearTr);

  // Deferred to the next animation frame so the DOM has actually painted
  // the (now unspaced) content before measuring -- getBoundingClientRect()
  // needs real layout, not just the just-dispatched transaction.
  requestAnimationFrame(() => {
    if (editor.isDestroyed) {
      onSettled?.();
      return;
    }
    const briefNodes = [];
    editor.state.doc.descendants((node, pos) => {
      if (!node.attrs.briefLine) return;
      const dom = editor.view.nodeDOM(pos);
      if (!dom) return;
      // nodeDOM(pos) is the <p> itself -- a block-level element whose own
      // getBoundingClientRect() reflects the full container width (right-
      // alignment shifts content WITHIN that box, it doesn't shrink the
      // box), not the actual rendered text width. The <strong> mark
      // wrapping the text is inline by default, so ITS rect correctly
      // shrink-wraps to the real glyph width -- that's what must be
      // measured for this to mean anything.
      const textEl = dom.querySelector('strong') || dom;
      const wordCount = (textEl.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      briefNodes.push({ pos, wordCount, width: textEl.getBoundingClientRect().width });
    });

    const fullLineWidths = briefNodes
      .filter((n) => n.wordCount === BRIEF_WORDS_PER_LINE)
      .map((n) => n.width);

    if (briefNodes.length > 0 && fullLineWidths.length > 0) {
      const targetWidth = Math.max(...fullLineWidths);
      const tr = editor.state.tr;
      let changed = false;
      briefNodes.forEach(({ pos, wordCount, width }) => {
        if (wordCount !== BRIEF_WORDS_PER_LINE) return; // last partial line: leave natural
        const deficit = targetWidth - width;
        if (deficit <= 0.5) return; // already at/above target (the widest line itself)
        const spacingPx = deficit / (wordCount - 1);
        tr.setNodeAttribute(pos, 'briefWordSpacing', `${spacingPx.toFixed(2)}px`);
        changed = true;
      });
      if (changed) editor.view.dispatch(tr);
    }
    // Always notify, even when there was nothing to justify (no brief
    // block, or only a single/partial line) -- the caller uses this to
    // refresh its saved-HTML baseline so this automatic layout pass is
    // never mistaken for an unsaved officer edit.
    onSettled?.();
  });
}

const IconSave = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/>
  </svg>
);
const IconCopy = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
  </svg>
);
const IconCheck = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
  </svg>
);
const IconDownload = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
  </svg>
);
const IconPrint = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24">
    <path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/>
  </svg>
);
const IconDocument = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" viewBox="0 0 24 24">
    <path d="M6 2c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm7 7V3.5L18.5 9zM8 13h8v2H8zm0 4h8v2H8zm0-8h5v2H8z"/>
  </svg>
);

const FONT_SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px'];

/* Custom Tiptap Editor Toolbar Component */
function TiptapToolbar({ editor }) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      setTick(tick => tick + 1);
    };

    editor.on('selectionUpdate', handleUpdate);
    editor.on('transaction', handleUpdate);

    return () => {
      editor.off('selectionUpdate', handleUpdate);
      editor.off('transaction', handleUpdate);
    };
  }, [editor]);

  if (!editor) return null;

  const currentFontSize = editor.getAttributes('textStyle').fontSize || '16px';

  const handleFontSizeChange = (e) => {
    const val = e.target.value;
    if (val) {
      editor.chain().focus(null, { scrollIntoView: false }).setFontSize(val).run();
    } else {
      editor.chain().focus(null, { scrollIntoView: false }).unsetFontSize().run();
    }
  };

  return (
    <div className="tiptap-toolbar">
      <div className="toolbar-group">
        {/* Bold */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).toggleBold().run()}
          className={editor.isActive('bold') ? 'active' : ''}
          title="Bold"
        >
          <strong>B</strong>
        </button>

        {/* Italic */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).toggleItalic().run()}
          className={editor.isActive('italic') ? 'active' : ''}
          title="Italic"
        >
          <em>I</em>
        </button>

        {/* Underline */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).toggleUnderline().run()}
          className={editor.isActive('underline') ? 'active' : ''}
          title="Underline"
        >
          <u>U</u>
        </button>
      </div>

      <div className="toolbar-divider" />

      {/* Font Size Dropdown */}
      <div className="toolbar-group">
        <select
          className="font-size-select"
          value={currentFontSize}
          onChange={handleFontSizeChange}
          title="Font Size"
        >
          {FONT_SIZES.map(size => (
            <option key={size} value={size}>
              {size} {size === '16px' ? '(Default)' : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="toolbar-divider" />

        {/* Headings / Text Sizing */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (currentFontSize === '28px') {
              editor.chain().focus(null, { scrollIntoView: false }).unsetFontSize().run();
            } else {
              editor.chain().focus(null, { scrollIntoView: false }).setFontSize('28px').run();
            }
          }}
          className={currentFontSize === '28px' ? 'active' : ''}
          title="Heading 1 (28px - Selected text only)"
        >
          H1
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (currentFontSize === '22px') {
              editor.chain().focus(null, { scrollIntoView: false }).unsetFontSize().run();
            } else {
              editor.chain().focus(null, { scrollIntoView: false }).setFontSize('22px').run();
            }
          }}
          className={currentFontSize === '22px' ? 'active' : ''}
          title="Heading 2 (22px - Selected text only)"
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).unsetFontSize().setParagraph().run()}
          className={(!currentFontSize || currentFontSize === '16px') && !editor.isActive('heading') ? 'active' : ''}
          title="Normal Text Paragraph (16px)"
        >
          Normal
        </button>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        {/* Align Left */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).setTextAlign('left').run()}
          className={editor.isActive({ textAlign: 'left' }) ? 'active' : ''}
          title="Align Left"
        >
          Left
        </button>
        {/* Align Center */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).setTextAlign('center').run()}
          className={editor.isActive({ textAlign: 'center' }) ? 'active' : ''}
          title="Align Center"
        >
          Center
        </button>
        {/* Align Right */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).setTextAlign('right').run()}
          className={editor.isActive({ textAlign: 'right' }) ? 'active' : ''}
          title="Align Right"
        >
          Right
        </button>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        {/* Lists */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'active' : ''}
          title="Numbered List"
        >
          1. List
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'active' : ''}
          title="Bullet List"
        >
          • List
        </button>
      </div>

      <div className="toolbar-divider" />

      <div className="toolbar-group">
        {/* History */}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).undo().run()}
          disabled={!editor.can().undo()}
          title="Undo"
        >
          ↺ Undo
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus(null, { scrollIntoView: false }).redo().run()}
          disabled={!editor.can().redo()}
          title="Redo"
        >
          ↻ Redo
        </button>
      </div>
    </div>
  );
}

export default function DraftViewer({
  draft,
  loading,
  onSaveDraft,
  onSubmitForReview,
  highlightTarget,
  onMarkResolved,
  onCancelManualEdit,
  // Lets other pages that show this same editor for a different workflow
  // (e.g. Approval.jsx's Reviewing Officer view — see
  // findings/brief_topright_approval_consistency_fix.md) reuse the exact
  // same editor/toolbar/brief-block instead of duplicating it: extraActions
  // renders additional buttons alongside Print/Copy/Export (e.g. "Forward
  // Unchanged"/"Forward with Edits"), and onEditorReady/onDirtyChange
  // expose what those pages' own workflow actions need (the live editor
  // instance, and whether it's been edited) without this component having
  // to know anything about their specific workflow.
  extraActions,
  onEditorReady,
  onDirtyChange,
}) {
  const { t, siteLanguage } = useLanguage();
  const isMr = siteLanguage === 'mr';
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isMarkingResolved, setIsMarkingResolved] = useState(false);
  const [isSubmittingForReview, setIsSubmittingForReview] = useState(false);
  const [toast, setToast] = useState(null); // { message, type: 'success' | 'error' }

  // Dirty/saved state (Task 5c): compares current editor HTML against
  // the last content we know is persisted server-side.
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const savedHtmlRef = useRef(null);

  // Export state (Task 5b) — both buttons disabled while either export
  // is in flight, to prevent double-clicks.
  const [exporting, setExporting] = useState(null); // null | 'pdf' | 'docx'
  const { requestDownload, modalState } = usePasswordLockDownload();
  const [exportError, setExportError] = useState('');

  // Track draft ID to prevent overwriting user edits on parent state updates
  const loadedDraftIdRef = useRef(null);

  // Adaptive estimation state
  const [elapsedMs, setElapsedMs] = useState(0);
  const [hasStoredEstimate, setHasStoredEstimate] = useState(() => {
    try { return !!localStorage.getItem(ESTIMATE_STORAGE_KEY); } catch { return false; }
  });
  const startRef = useRef(null);
  const estimateMsRef = useRef(DEFAULT_ESTIMATE_MS);

  useEffect(() => {
    if (loading) {
      startRef.current = Date.now();
      setElapsedMs(0);
      try {
        const stored = localStorage.getItem(ESTIMATE_STORAGE_KEY);
        if (stored) {
          estimateMsRef.current = parseInt(stored, 10);
          setHasStoredEstimate(true);
        }
      } catch { /* ignore */ }

      const interval = setInterval(() => {
        setElapsedMs(Date.now() - (startRef.current || Date.now()));
      }, 1000);
      return () => clearInterval(interval);
    }

    if (startRef.current) {
      const duration = Date.now() - startRef.current;
      startRef.current = null;
      try { localStorage.setItem(ESTIMATE_STORAGE_KEY, String(duration)); } catch { /* ignore */ }
    }
  }, [loading]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      BriefLineStyle,
      TextStyle,
      FontFamily,
      Color,
      FontSize,
      Highlight.configure({ HTMLAttributes: { class: 'conflict-highlight' } }),
    ],
    content: '',
    onUpdate: ({ editor: ed }) => {
      setIsDirty(savedHtmlRef.current !== null && ed.getHTML() !== savedHtmlRef.current);
    },
  });

  // Expose the live editor instance and dirty state to the parent page,
  // for pages that need their own workflow actions (e.g. Approval.jsx's
  // "Forward with Edits", which needs editor.getHTML()/getText() and
  // whether anything actually changed) without duplicating this whole
  // component to get at them.
  useEffect(() => {
    onEditorReady?.(editor);
  }, [editor, onEditorReady]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Only load initial document content when a NEW draft is passed in
  useEffect(() => {
    if (!editor || !draft?.body_text) return;

    // Including _rev means a server-driven content overwrite (e.g. accepting
    // a conflict resolution) forces a reload even though draft_id is
    // unchanged — see handleResolveAllConflicts in Draft.jsx.
    const currentDraftKey = `${draft.draft_id || draft.title || draft.body_text.slice(0, 30)}:${draft._rev || 0}`;
    if (loadedDraftIdRef.current !== currentDraftKey) {
      loadedDraftIdRef.current = currentDraftKey;
      const formattedHtml = buildBriefBlockHtml(draft.brief) + convertGRToHTML(draft.body_text, draft.language);
      editor.commands.setContent(formattedHtml);
      savedHtmlRef.current = formattedHtml;
      setIsDirty(false);
      setLastSavedAt(null);
      // Real-width justification requires actual layout, so it runs as a
      // follow-up pass once the content above is on screen -- see
      // justifyBriefLines. Refresh the saved-HTML baseline once it
      // settles so this automatic pass is never flagged as an unsaved
      // edit (onUpdate's isDirty check compares live HTML against this
      // same ref).
      justifyBriefLines(editor, () => {
        savedHtmlRef.current = editor.getHTML();
        setIsDirty(false);
      });
    }
  }, [draft, editor]);

  // "Manually Edit Selected" flow: locate the flagged clause in the doc,
  // select + highlight it, and scroll it into view so the officer can start
  // rewriting immediately. No-op (leaves the doc untouched) if the clause
  // text can't be found — e.g. it was already edited by an earlier action.
  useEffect(() => {
    if (!editor || !highlightTarget) return;
    const range = findClauseRange(editor.state.doc, highlightTarget);
    if (!range) return;

    editor.chain().setTextSelection(range).run();
    editor.commands.setHighlight();

    const domNode = editor.view.domAtPos(range.from).node;
    const el = domNode.nodeType === 1 ? domNode : domNode.parentElement;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    editor.commands.focus();
  }, [editor, highlightTarget]);

  // Warn on navigating away with unsaved changes — covers tab close,
  // refresh, and typing a new URL. In-app SPA navigation isn't
  // interceptable here (this app uses a plain BrowserRouter, not a
  // data router with useBlocker), so this is the browser-level net.
  useEffect(() => {
    const handler = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Explicit Manual Save Click Handler
  const handleManualSave = async () => {
    if (!editor || isSaving) return;

    setIsSaving(true);
    setToast(null);

    const htmlContent = editor.getHTML();
    const textContent = editor.getText();

    try {
      if (onSaveDraft) {
        await onSaveDraft(htmlContent, textContent);
      }
      savedHtmlRef.current = htmlContent;
      setIsDirty(false);
      setLastSavedAt(new Date());
      setToast({ message: 'Document saved successfully! ✓', type: 'success' });
    } catch (err) {
      console.error("Save error:", err);
      setToast({ message: 'Failed to save document.', type: 'error' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  // "Mark as Resolved" (manual-edit flow): reads whatever text currently
  // carries the highlight mark applied when the clause was located — not
  // the original flagged text, which the officer may have already
  // rewritten — so this reflects their edit even after typing has moved
  // the underlying ProseMirror positions.
  const handleMarkResolved = async () => {
    if (!editor || !onMarkResolved || isMarkingResolved) return;
    const pieces = [];
    editor.state.doc.descendants((node) => {
      if (node.isText && node.marks.some((m) => m.type.name === 'highlight')) {
        pieces.push(node.text);
      }
      return true;
    });
    const revisedText = pieces.join('').trim();
    if (!revisedText) {
      setToast({ message: 'Could not find the highlighted clause — it may have been removed.', type: 'error' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setIsMarkingResolved(true);
    try {
      await onMarkResolved(revisedText);
    } catch (err) {
      console.error('Mark-resolved error:', err);
      setToast({ message: 'Failed to mark this conflict resolved.', type: 'error' });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setIsMarkingResolved(false);
    }
  };

  // Submit for Review (Task 5c): visible only while status === 'draft'.
  // Waits for the server response before reflecting anything — no
  // optimistic UI, consistent with the rest of the approval workflow.
  const handleSubmitForReview = async () => {
    if (!onSubmitForReview || isSubmittingForReview) return;
    setIsSubmittingForReview(true);
    setToast(null);
    try {
      await onSubmitForReview();
      setToast({ message: t('draft_submit_for_review_btn') + ' ✓', type: 'success' });
    } catch (err) {
      console.error('Submit for review error:', err);
      setToast({ message: err.message || t('draft_submit_for_review_error'), type: 'error' });
    } finally {
      setIsSubmittingForReview(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  const rawEstSeconds = Math.round(estimateMsRef.current / 1000);
  const estimateSeconds = rawEstSeconds < 20 ? 35 : rawEstSeconds;
  const estimateLowSec = Math.max(25, roundToNearest(estimateSeconds * 0.8, 5));
  const estimateHighSec = Math.max(45, roundToNearest(estimateSeconds * 1.25, 5));
  const isTakingLonger = elapsedMs > Math.max(35000, estimateMsRef.current);

  const estimateText = {
    mr: `अंदाजे वेळ: ~${toDevanagariDigits(estimateLowSec)}-${toDevanagariDigits(estimateHighSec)} सेकंद (सरासरी अपेक्षित वेळ)`,
    en: `Estimated time: ~${estimateLowSec}-${estimateHighSec} seconds (average expected time)`,
  };

  const handleCopy = () => {
    if (!editor) return;
    const text = editor.getText();
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handlePrint = () => {
    window.print();
  };

  // Exports the CURRENT editor content (editor.getHTML()), not the
  // original AI output, so the officer's edits are always included.
  // Actual generation runs inside the password-lock flow (see
  // usePasswordLockDownload) so the file is only ever produced right
  // before it's encrypted and downloaded, never before.
  const handleExportPdf = async () => {
    if (!editor || exporting) return;
    setExportError('');
    setExporting('pdf');
    try {
      requestDownload('GR Draft (PDF)', () => generateGRDocumentPDF(draft, editor.getHTML()));
    } catch (err) {
      console.error('PDF export error:', err);
      setExportError(t('export_error'));
    } finally {
      setExporting(null);
    }
  };

  const handleExportDocx = async () => {
    if (!draft?.draft_id || exporting) return;
    setExportError('');
    setExporting('docx');
    try {
      requestDownload('GR Draft (DOCX)', () => api.exportDocx(draft.draft_id));
    } catch (err) {
      console.error('DOCX export error:', err);
      setExportError(err.message || t('export_error'));
    } finally {
      setExporting(null);
    }
  };

  const isMarathi = draft?.language?.toLowerCase().includes('marathi') || draft?.language === 'mr';

  if (loading) {
    return (
      <div style={{
        background: 'var(--paper)',
        border: '2px solid var(--ink)',
        borderRadius: '12px',
        padding: '60px 20px',
        boxShadow: '0 4px 0 var(--ink)',
        textAlign: 'center',
        minHeight: '500px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div className="big"><span className="spinner" /></div>
        <div style={{ marginTop: '20px' }}>
          {isTakingLonger ? (
            <h4 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--red)' }}>
              {t('draft_loading_taking_longer')}
            </h4>
          ) : (
            <h4 style={{ fontSize: '18px', fontWeight: 700 }}>
              {t('draft_loading_generating')}
            </h4>
          )}
        </div>
        <div style={{ marginTop: '10px' }}>
          <p style={{ color: '#666', fontSize: '16px', maxWidth: '440px' }}>{isMr ? estimateText.mr : estimateText.en}</p>
        </div>

        <div style={{ marginTop: '10px' }}>
          <p style={{ color: '#8a8a8a', fontSize: '14px', maxWidth: '440px' }}>
            {t('draft_loading_retrieving')}
          </p>
        </div>
      </div>
    );
  }

  if (!draft || !draft.body_text) {
    return (
      <div style={{
        background: 'var(--paper)',
        border: '2px dashed #9ca3af',
        borderRadius: '12px',
        padding: '60px 20px',
        textAlign: 'center',
        minHeight: '500px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b7280'
      }}>
        <div style={{ marginBottom: '16px', color: 'var(--ink-soft)' }}><IconDocument /></div>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: 'var(--ink)' }}>
          {t('draft_viewer_empty_title')}
        </h3>
        <p style={{ margin: 0, fontSize: '14px', maxWidth: '420px' }}>
          {t('draft_viewer_empty_desc')}
        </p>
      </div>
    );
  }

  return (
    <div className="gr-editor-card">
      {/* Top Header & Actions Bar */}
      <div className="gr-editor-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="official-badge">{t('draft_official')}</span>
          <span className="gr-editor-dept-name">
            {formatDepartmentName(draft.department)}
          </span>
        </div>

        <div className="gr-editor-header-actions">
          {toast && (
            <span className={toast.type === 'success' ? 'saved-badge' : 'error-badge'}>
              {toast.message}
            </span>
          )}
          {!toast && isDirty && (
            <span className="error-badge" style={{ background: '#fff3d6', color: '#9a6b00', borderColor: 'var(--yellow)' }}>
              {t('save_unsaved_indicator')}
            </span>
          )}
          {!toast && !isDirty && lastSavedAt && (
            <span className="saved-badge">
              {t('save_saved_at')} {lastSavedAt.toLocaleTimeString(isMr ? 'mr-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          {exportError && <span className="error-badge">{exportError}</span>}

          <div className="gr-editor-btn-group">
            {/* EXPLICIT MANUAL SAVE BUTTON — only for pages that actually
                have somewhere to save to; a page reusing this component
                for a different workflow (no onSaveDraft) shouldn't show a
                button whose click would silently do nothing server-side. */}
            {onSaveDraft && (
              <button
                type="button"
                onClick={handleManualSave}
                disabled={isSaving}
                className="action-btn save-btn"
                title="Save Document"
              >
                {isSaving ? (
                  <>
                    <span className="spinner-small" /> Saving...
                  </>
                ) : (
                  <>
                    <IconSave /> Save
                  </>
                )}
              </button>
            )}

            {/* Submit for Review — only while this draft hasn't entered
                the approval workflow yet (status === 'draft'); once
                submitted/reviewed/approved this button disappears. */}
            {onSubmitForReview && draft?.status === 'draft' && draft?.draft_id && (
              <button
                type="button"
                onClick={handleSubmitForReview}
                disabled={isSubmittingForReview}
                className="action-btn"
                style={{ background: 'var(--blue)', color: '#fff', borderColor: 'var(--ink)' }}
                title={t('draft_submit_for_review_btn')}
              >
                {isSubmittingForReview ? (
                  <>
                    <span className="spinner-small" /> {t('draft_submitting_for_review')}
                  </>
                ) : (
                  t('draft_submit_for_review_btn')
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="action-btn print-btn"
              title="Print Document"
            >
              <IconPrint /> Print
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="action-btn"
            >
              {copied ? <><IconCheck /> {t('draft_copied')}</> : <><IconCopy /> {t('draft_copy')}</>}
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={Boolean(exporting)}
              className="action-btn"
              title={t('export_download_pdf')}
            >
              {exporting === 'pdf' ? <><span className="spinner-small" /> {t('export_exporting')}</> : <><IconDownload /> {t('export_download_pdf')}</>}
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              disabled={Boolean(exporting)}
              className="action-btn"
              title={t('export_download_docx')}
            >
              {exporting === 'docx' ? <><span className="spinner-small" /> {t('export_exporting')}</> : <><IconDownload /> {t('export_download_docx')}</>}
            </button>

            {extraActions}
          </div>
        </div>
      </div>

      {/* Custom Tiptap Editor Toolbar */}
      <TiptapToolbar editor={editor} />

      {highlightTarget && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px',
          padding: '10px 16px', margin: '0 0 12px', background: '#fffbeb',
          border: '1.5px solid #f59e0b', borderRadius: '8px'
        }}>
          <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#92400e' }}>
            ⚠ Editing flagged clause — rewrite the highlighted text, save, then confirm below.
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {onCancelManualEdit && (
              <button
                type="button"
                onClick={onCancelManualEdit}
                style={{
                  padding: '7px 12px', fontSize: '12.5px', fontWeight: 600,
                  background: 'transparent', color: '#92400e', border: '1.5px solid #92400e',
                  borderRadius: '6px', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleMarkResolved}
              disabled={isMarkingResolved}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '7px 14px', fontSize: '12.5px', fontWeight: 700,
                background: '#16a34a', color: '#fff', border: '1.5px solid var(--ink)',
                borderRadius: '6px', cursor: isMarkingResolved ? 'wait' : 'pointer',
                opacity: isMarkingResolved ? 0.7 : 1
              }}
            >
              <IconCheck /> {isMarkingResolved ? 'Marking...' : 'Mark as Resolved'}
            </button>
          </div>
        </div>
      )}

      {/* Editor Printable Paper Sheet Area */}
      <div className={`a4-paper-wrapper ${isMarathi ? 'lang-marathi' : 'lang-english'}`}>
        <div className="ProseMirror-print-wrapper">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Footer for print layout */}
      <div className="print-only-footer">
        Generated by NIRN.Ai | VJTI Mumbai
      </div>

      <PasswordLockModal {...modalState} />
    </div>
  );
}
