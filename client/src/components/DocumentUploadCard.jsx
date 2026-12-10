import { useRef, useState } from 'react';
import {
  APPLICATION_TYPE_OPTIONS,
  deleteDocument,
  downloadResizedDocument,
  extractBlobApiError,
  extractDocumentDetails,
  fetchDocumentBlob,
  triggerBlobDownload,
  uploadDocumentFile,
  validateDocumentSpec,
} from '../api/applications';
import { getApiErrorMessage } from '../context/AuthContext';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|pdf)$/i;
const NON_EXTRACTABLE_TYPES = new Set(['photo', 'signature']);

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getMimeBadge(mime) {
  if (mime === 'image/jpeg') return 'JPG';
  if (mime === 'image/png') return 'PNG';
  if (mime === 'application/pdf') return 'PDF';
  return 'FILE';
}

export default function DocumentUploadCard({
  applicationId,
  applicationType = 'scholarship',
  meta,
  document,
  onUploaded,
  onDeleted,
  onPreview,
  onExtracted,
  onReview,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [specProfile, setSpecProfile] = useState(applicationType);
  const [validatingSpec, setValidatingSpec] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [specResult, setSpecResult] = useState(null);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const isNonExtractable = NON_EXTRACTABLE_TYPES.has(meta.docType);
  const hasExtractedData =
    document &&
    document.extractedFields &&
    Object.keys(document.extractedFields).length > 0;

  const handleFileSelected = async (file) => {
    if (!file) return;
    setError('');
    setInfoMessage('');

    const hasValidType = ALLOWED_TYPES.has(file.type) || ALLOWED_EXTENSIONS.test(file.name);
    if (!hasValidType) {
      setError('Unsupported file type. Please select a JPG, PNG, or PDF file.');
      return;
    }

    if (file.size === 0) {
      setError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError(
        `File is too large (${formatBytes(file.size)}). Maximum allowed size is 5 MB.`
      );
      return;
    }

    setUploading(true);
    setSpecResult(null);
    try {
      const savedDoc = await uploadDocumentFile(applicationId, meta.docType, file);
      onUploaded(savedDoc);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to upload file. Please try again.'));
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (uploading || deleting || extracting) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleFileSelected(droppedFile);
    }
  };

  const handleExtractClick = async () => {
    if (!document) return;
    setError('');
    setInfoMessage('');
    setExtracting(true);
    try {
      const result = await extractDocumentDetails(document.id);
      if (!result.applicable) {
        setInfoMessage(
          result.message || 'AI extraction is not applicable for photo or signature files.'
        );
        return;
      }
      onExtracted(result.document, meta.label);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Could not extract details from this document. Please try again.')
      );
    } finally {
      setExtracting(false);
    }
  };

  const handlePreviewClick = async () => {
    if (!document) return;
    setError('');
    setLoadingFile(true);
    try {
      const { blob, mimeType } = await fetchDocumentBlob(document.id);
      onPreview({
        label: meta.label,
        blob,
        mimeType: mimeType || document.originalMime,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load document preview.'));
    } finally {
      setLoadingFile(false);
    }
  };

  const handleDownloadClick = async () => {
    if (!document) return;
    setError('');
    setLoadingFile(true);
    try {
      const { blob, mimeType } = await fetchDocumentBlob(document.id);
      const ext = getMimeBadge(mimeType || document.originalMime).toLowerCase();
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = `${meta.docType}.${ext}`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not download document.'));
    } finally {
      setLoadingFile(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!document) return;
    setError('');
    setInfoMessage('');
    setDeleting(true);
    try {
      await deleteDocument(document.id);
      setSpecResult(null);
      onDeleted(document.id, meta.docType);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete document.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleValidateSpecClick = async () => {
    if (!document) return;
    setError('');
    setValidatingSpec(true);
    try {
      const result = await validateDocumentSpec(document.id, specProfile);
      setSpecResult(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not validate image against portal spec.'));
    } finally {
      setValidatingSpec(false);
    }
  };

  const handleResizeDownloadClick = async () => {
    if (!document) return;
    setError('');
    setResizing(true);
    try {
      const blob = await downloadResizedDocument(document.id, specProfile);
      triggerBlobDownload(blob, `${meta.docType}-${specProfile}.jpg`);
    } catch (err) {
      const message = await extractBlobApiError(err, 'Could not resize image to fit spec.');
      setError(message);
    } finally {
      setResizing(false);
    }
  };

  const busy = uploading || deleting || extracting || loadingFile || validatingSpec || resizing;

  return (
    <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base sm:text-sm font-bold text-[var(--ink-primary)]">
              {meta.label}
            </h3>
            <p className="text-sm sm:text-xs text-[var(--ink-secondary)] mt-0.5">{meta.hint}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {document?.userVerified && (
              <span className="inline-flex items-center rounded-full bg-[var(--brand-teal)] px-2.5 py-0.5 text-xs font-semibold text-white dark:text-slate-950">
                Verified
              </span>
            )}
            {document ? (
              <span className="inline-flex items-center rounded-full bg-[var(--brand-teal-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-teal)]">
                Uploaded
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                Pending
              </span>
            )}
          </div>
        </div>

        {/* Drag-and-drop / click upload zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!busy) setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragging(false);
          }}
          onDrop={handleDrop}
          onClick={() => !busy && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !busy) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`mt-4 rounded-xl border-2 border-dashed p-4 text-center transition-colors cursor-pointer ${
            dragging
              ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)]'
              : 'border-[var(--border-paper)] hover:border-[var(--brand-teal)] hover:bg-[var(--bg-subtle)]/50'
          } ${uploading ? 'opacity-60 cursor-wait' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            className="hidden"
            onChange={(e) => handleFileSelected(e.target.files?.[0])}
          />

          {uploading ? (
            <div className="flex items-center justify-center gap-2 py-1 text-sm sm:text-xs font-semibold text-[var(--brand-teal)]">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand-teal)] border-t-transparent" />
              Encrypting &amp; uploading...
            </div>
          ) : document ? (
            <div className="text-sm sm:text-xs text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">
                Drop a new file or click to replace
              </p>
              <p className="mt-1">
                {getMimeBadge(document.originalMime)} &middot; {formatBytes(document.sizeBytes)}{' '}
                &middot; Encrypted at rest
              </p>
            </div>
          ) : (
            <div className="text-sm sm:text-xs text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--brand-teal)]">
                Click to upload or drag &amp; drop
              </p>
              <p className="mt-1">JPG, PNG, or PDF up to 5 MB</p>
            </div>
          )}
        </div>

        {/* Summary preview of extracted/verified fields */}
        {hasExtractedData && (
          <div className="mt-3 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 py-2 text-sm sm:text-xs text-[var(--ink-secondary)] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--ink-primary)]">
                {document.extractedFields.fullName || 'Name not extracted'}
              </span>
              {typeof document.confidence === 'number' && (
                <span className="text-xs sm:text-[11px]">
                  {Math.round(document.confidence * 100)}% AI conf.
                </span>
              )}
            </div>
            {document.extractedFields.dob && (
              <p className="text-sm sm:text-[11px]">DOB: {document.extractedFields.dob}</p>
            )}
            {document.extractedFields.documentNumber && (
              <p className="text-sm sm:text-[11px]">No: {document.extractedFields.documentNumber}</p>
            )}
          </div>
        )}

        {infoMessage && (
          <div className="mt-3 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-3 py-2 text-sm sm:text-xs text-[var(--ink-secondary)]">
            {infoMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-3 py-2 text-sm sm:text-xs text-[var(--stamp-red)]"
          >
            {error}
          </div>
        )}
      </div>

      {document && (
        <div className="mt-4 pt-3 border-t border-[var(--border-paper)] space-y-2.5">
          {isNonExtractable ? (
            <div className="space-y-2 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`spec-profile-${meta.docType}`}
                  className="text-sm sm:text-xs font-semibold text-[var(--ink-secondary)]"
                >
                  Portal spec (Example)
                </label>
                <select
                  id={`spec-profile-${meta.docType}`}
                  value={specProfile}
                  disabled={busy}
                  onChange={(e) => {
                    setSpecProfile(e.target.value);
                    setSpecResult(null);
                  }}
                  className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-2.5 py-1.5 text-sm sm:text-xs text-[var(--ink-primary)]"
                >
                  {APPLICATION_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleValidateSpecClick}
                  className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-2.5 text-sm sm:text-xs font-semibold text-[var(--brand-teal)] hover:border-[var(--brand-teal)] disabled:opacity-50 cursor-pointer"
                >
                  {validatingSpec ? 'Checking...' : 'Check spec'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResizeDownloadClick}
                  className="min-h-[44px] flex-1 rounded-xl bg-[var(--brand-teal)] px-2.5 text-sm sm:text-xs font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] disabled:opacity-50 cursor-pointer"
                >
                  {resizing ? 'Resizing...' : 'Resize to fit'}
                </button>
              </div>

              {specResult && (
                <div className="space-y-1.5 pt-1 text-sm sm:text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {specResult.valid ? 'Fits example spec' : 'Does not fit spec'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        specResult.valid
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-[var(--stamp-red-soft)] text-[var(--stamp-red)]'
                      }`}
                    >
                      {specResult.valid ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                  {specResult.checks.map((chk) => (
                    <div key={chk.key} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-secondary)]">
                        {chk.label}:{' '}
                        <strong className="text-[var(--ink-primary)]">{chk.actual}</strong> (need{' '}
                        {chk.expected})
                      </span>
                      <span
                        className={`font-semibold ${
                          chk.passed ? 'text-[var(--brand-teal)]' : 'text-[var(--stamp-red)]'
                        }`}
                      >
                        {chk.passed ? 'OK' : 'FAIL'}
                      </span>
                    </div>
                  ))}
                  <p className="text-xs sm:text-[11px] text-[var(--ink-secondary)] leading-snug">
                    {specResult.note}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                title="Extract structured fields with AI"
                onClick={handleExtractClick}
                className="min-h-[44px] flex-1 rounded-xl bg-[var(--brand-teal)] px-3 text-sm sm:text-xs font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {extracting
                  ? 'Extracting...'
                  : hasExtractedData
                    ? 'Re-extract details'
                    : 'Extract details'}
              </button>

              {hasExtractedData && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onReview(document, meta.label)}
                  className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--brand-teal-soft)] px-3 text-sm sm:text-xs font-semibold text-[var(--brand-teal)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {document.userVerified ? 'Edit fields' : 'Review & Confirm'}
                </button>
              )}
            </div>
          )}

          {/* File preview / download / delete actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handlePreviewClick}
                className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 text-sm sm:text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-teal)] disabled:opacity-50 cursor-pointer"
              >
                {loadingFile ? 'Loading...' : 'Preview'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDownloadClick}
                className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 text-sm sm:text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-teal)] disabled:opacity-50 cursor-pointer"
              >
                Download
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteClick}
              className="min-h-[44px] rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-3 text-sm sm:text-xs font-semibold text-[var(--stamp-red)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
