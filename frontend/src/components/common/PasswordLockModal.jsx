import { useState } from "react";
import { validatePassword } from "../../utils/passwordProtect.js";

/**
 * Shared password-lock prompt shown before every download in the app
 * (GR draft, conflict report, references report). One component, reused
 * by every trigger point across all roles — see utils/passwordProtect.js
 * for the encryption side.
 *
 * @param {boolean} open
 * @param {(password: string) => Promise<void>} onConfirm - performs the
 *   actual generate-then-encrypt-then-download flow; the modal awaits it
 *   and only closes on success.
 * @param {() => void} onCancel
 * @param {string} [label] - what's being downloaded, e.g. "GR Draft (PDF)".
 */
export default function PasswordLockModal({ open, onConfirm, onCancel, label }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const reset = () => {
    setPassword("");
    setError("");
    setBusy(false);
  };

  const handleCancel = () => {
    reset();
    onCancel?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validatePassword(password);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onConfirm(password);
      reset();
    } catch (err) {
      setError(err.message || "Could not prepare the download. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={busy ? undefined : handleCancel}>
      <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <h2>Set a Download Password</h2>
        <p style={{ fontSize: 13, marginBottom: 20 }}>
          {label ? `${label} will be password-protected.` : "This file will be password-protected."}
          {" "}Anyone opening it will need this password.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="modal-field">
            <label htmlFor="dl-password">Password</label>
            <input
              id="dl-password"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              placeholder="At least 8 characters"
            />
          </div>
          {error && <div style={{ color: "var(--red)", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>{error}</div>}
          <div className="btn-row">
            <button type="button" className="btn" onClick={handleCancel} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-red" disabled={busy}>
              {busy ? "Encrypting…" : "Download"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
