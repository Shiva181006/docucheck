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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Review Extracted Details — {label}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify or correct each field below before running cross-document checks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {confidencePercent !== null && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                  isLowConfidence
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {confidencePercent}% confidence
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
            Fields highlighted in <strong>yellow</strong> are empty (not found on the scan) or from
            a low-confidence read. Leave a field blank if it does not appear on this document.
          </div>

          {document.docType === 'aadhaar' && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-800">
              Privacy protection: Aadhaar numbers are masked to the last 4 digits (e.g.{' '}
              <code>XXXX XXXX 1234</code>) before saving.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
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
                      className="block text-xs font-semibold text-slate-700"
                    >
                      {field.label}
                    </label>
                    {highlightYellow && (
                      <span className="text-[11px] font-medium text-amber-700">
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
                      className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        highlightYellow
                          ? 'border-amber-400 bg-amber-50 focus:border-amber-500 focus:ring-amber-500/20'
                          : 'border-slate-300 bg-white focus:border-indigo-500 focus:ring-indigo-500/20'
                      }`}
                    />
                  ) : (
                    <input
                      id={`field-${field.key}`}
                      type="text"
                      value={value}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        highlightYellow
                          ? 'border-amber-400 bg-amber-50 focus:border-amber-500 focus:ring-amber-500/20'
                          : 'border-slate-300 bg-white focus:border-indigo-500 focus:ring-indigo-500/20'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Confirming...' : 'Confirm & Mark Verified'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
