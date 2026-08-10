import { useCallback, useState } from "react";
import { encryptAndDownload } from "../utils/passwordProtect.js";

/**
 * Shared "open password modal, then generate + encrypt + download" flow.
 * One hook, used by every download trigger (DraftViewer, History,
 * ConflictCard, ReferencesCard) so the sequence — and the password step
 * itself — is identical everywhere rather than reimplemented per file.
 *
 * Usage:
 *   const { modalState, requestDownload } = usePasswordLockDownload();
 *   <button onClick={() => requestDownload("GR Draft (PDF)", async () => {
 *     return generateGRDocumentPDF(draft, editor.getHTML()); // { blob, filename }
 *   })}>Export PDF</button>
 *   <PasswordLockModal {...modalState} />
 */
export function usePasswordLockDownload() {
  const [pending, setPending] = useState(null); // { label, generate }
  const [open, setOpen] = useState(false);

  const requestDownload = useCallback((label, generate) => {
    setPending({ label, generate });
    setOpen(true);
  }, []);

  const handleConfirm = useCallback(async (password) => {
    if (!pending) return;
    const { blob, filename } = await pending.generate();
    await encryptAndDownload(blob, filename, password);
    setOpen(false);
    setPending(null);
  }, [pending]);

  const handleCancel = useCallback(() => {
    setOpen(false);
    setPending(null);
  }, []);

  return {
    requestDownload,
    modalState: {
      open,
      label: pending?.label,
      onConfirm: handleConfirm,
      onCancel: handleCancel,
    },
  };
}
