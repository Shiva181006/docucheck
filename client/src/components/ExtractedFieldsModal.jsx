import { useState } from 'react';
import { updateDocumentFields } from '../api/applications';
import { getApiErrorMessage } from '../context/AuthContext';

const FIELD_DEFINITIONS = [
  { key: 'fullName', label: 'Full Name', placeholder: 'As printed on document' },
  { key: 'dob', label: 'Date of Birth', placeholder: 'YYYY-MM-DD' },
  { key: 'fatherName', label: "Father's / Guardian's Name", placeholder: 'As printed' },
  { key: 'motherName', label: "Mother's Name", placeholder: 'As printed' },
  {
    key: 'documentNumber',
    label: 'Document / Certificate / Roll No.',
    placeholder: 'Certificate or ID number',
  },
  { key: 'issueDate', label: 'Issue Date', placeholder: 'YYYY-MM-DD' },
  { key: 'issuingAuthority', label: 'Issuing Authority / Board', placeholder: 'e.g. CBSE, UIDAI, Tehsildar' },
  { key: 'address', label: 'Residential Address', placeholder: 'Full printed address', multiline: true },
];

const LOW_CONFIDENCE_THRESHOLD = 0.75;

function buildInitialForm(extractedFields = {}) {
  const form = {};
  for (const field of FIELD_DEFINITIONS) {
    form[field.key] = extractedFields?.[field.key] ?? '';
  }
  return form;
}

export default function ExtractedFieldsModal({ document, label, onClose, onSaved }) {
  const [form, setForm] = useState(() => buildInitialForm(document?.extractedFields));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!document) return null;

  const confidence = typeof document.confidence === 'number' ? document.confidence : null;
  const isLowConfidence = confidence !== null && confidence < LOW_CONFIDENCE_THRESHOLD;
  const confidencePercent = confidence !== null ? Math.round(confidence * 100) : null;

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const payload = {};
      for (const field of FIELD_DEFINITIONS) {
        const trimmed = String(form[field.key] ?? '').trim();
        payload[field.key] = trimmed === '' ? null : trimmed;
      }

      const updatedDoc = await updateDocumentFields(document.id, payload);
      onSaved(updatedDoc);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save verified fields. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 modal-safe-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-card)] text-[var(--ink-primary)] rounded-2xl border border-[var(--border-paper)] shadow-xl overflow-hidden flex flex-col modal-safe-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-paper)] flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold break-words">
              Review Extracted Details — {label}
            </h2>
            <p className="text-sm sm:text-xs text-[var(--ink-secondary)] mt-0.5">
              Verify or correct each field below before running cross-document checks.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {confidencePercent !== null && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border ${
                  isLowConfidence
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                    : 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] border-[var(--border-paper)]'
                }`}
              >
                {confidencePercent}% confidence
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] px-3.5 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-3.5 py-2.5 text-sm sm:text-xs text-amber-900 dark:text-amber-200">
            Fields highlighted in <strong>yellow</strong> are empty (not found on the scan) or from
            a low-confidence read. Leave a field blank if it does not appear on this document.
          </div>

          {document.docType === 'aadhaar' && (
            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--brand-teal-soft)] px-3.5 py-2.5 text-sm sm:text-xs text-[var(--brand-teal)]">
              Privacy protection: Aadhaar numbers are masked to the last 4 digits (e.g.{' '}
              <code>XXXX XXXX 1234</code>) before saving.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-3.5 py-2.5 text-sm text-[var(--stamp-red)]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELD_DEFINITIONS.map((field) => {
              const value = form[field.key] ?? '';
              const isEmpty = value.trim() === '';
              const highlightYellow = isEmpty || isLowConfidence;

              return (
                <div
                  key={field.key}
                  className={field.multiline ? 'sm:col-span-2' : ''}
                >
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={`field-${field.key}`}
                      className="block text-sm sm:text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      {field.label}
                    </label>
                    {highlightYellow && (
                      <span className="text-xs sm:text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                        {isEmpty ? 'Missing / null' : 'Low confidence'}
                      </span>
                    )}
                  </div>

                  {field.multiline ? (
                    <textarea
                      id={`field-${field.key}`}
                      rows={2}
                      value={value}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className={`w-full rounded-xl border px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 ${
                        highlightYellow
                          ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40'
                          : 'border-[var(--border-paper)] bg-[var(--bg-paper)]'
                      }`}
                    />
                  ) : (
                    <input
                      id={`field-${field.key}`}
                      type="text"
                      value={value}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className={`min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60 ${
                        highlightYellow
                          ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40'
                          : 'border-[var(--border-paper)] bg-[var(--bg-paper)]'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[var(--border-paper)] flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-4 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[var(--brand-teal)] px-4 text-sm sm:text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Confirming...' : 'Confirm & Mark Verified'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
