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
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{meta.label}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{meta.hint}</p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {document?.userVerified && (
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                Verified
              </span>
            )}
            {document ? (
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                Uploaded
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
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
          className={`mt-4 rounded-lg border-2 border-dashed p-4 text-center transition-colors cursor-pointer ${
            dragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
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
            <div className="flex items-center justify-center gap-2 py-1 text-xs font-medium text-indigo-700">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              Encrypting &amp; uploading...
            </div>
          ) : document ? (
            <div className="text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                Drop a new file or click to replace
              </p>
              <p className="mt-1 text-slate-500">
                {getMimeBadge(document.originalMime)} &middot; {formatBytes(document.sizeBytes)}{' '}
                &middot; Encrypted at rest
              </p>
            </div>
          ) : (
            <div className="text-xs text-slate-600">
              <p className="font-medium text-indigo-600">Click to upload or drag &amp; drop</p>
              <p className="mt-1 text-slate-500">JPG, PNG, or PDF up to 5 MB</p>
            </div>
          )}
        </div>

        {/* Summary preview of extracted/verified fields */}
        {hasExtractedData && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">
                {document.extractedFields.fullName || 'Name not extracted'}
              </span>
              {typeof document.confidence === 'number' && (
                <span className="text-[11px] text-slate-500">
                  {Math.round(document.confidence * 100)}% AI conf.
                </span>
              )}
            </div>
            {document.extractedFields.dob && (
              <p className="text-[11px] text-slate-600">DOB: {document.extractedFields.dob}</p>
            )}
            {document.extractedFields.documentNumber && (
              <p className="text-[11px] text-slate-600">
                No: {document.extractedFields.documentNumber}
              </p>
            )}
          </div>
        )}

        {infoMessage && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {infoMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {error}
          </div>
        )}
      </div>

      {document && (
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
          {/* AI Extraction & Review actions (for text documents) OR Photo/Signature Spec Tools */}
          {isNonExtractable ? (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`spec-profile-${meta.docType}`}
                  className="text-[11px] font-semibold text-slate-700"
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
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-800"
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
                  className="flex-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 cursor-pointer"
                >
                  {validatingSpec ? 'Checking...' : 'Check spec'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResizeDownloadClick}
                  className="flex-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {resizing ? 'Resizing...' : 'Resize to fit'}
                </button>
              </div>

              {specResult && (
                <div className="space-y-1.5 pt-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {specResult.valid ? 'Fits example spec' : 'Does not fit spec'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        specResult.valid
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {specResult.valid ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                  {specResult.checks.map((chk) => (
                    <div key={chk.key} className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">
                        {chk.label}: <strong>{chk.actual}</strong> (need {chk.expected})
                      </span>
                      <span
                        className={`font-semibold ${
                          chk.passed ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {chk.passed ? 'OK' : 'FAIL'}
                      </span>
                    </div>
                  ))}
                  <p className="text-[10px] text-slate-500 leading-snug">{specResult.note}</p>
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
                className="flex-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                >
                  {document.userVerified ? 'Edit fields' : 'Review & Confirm'}
                </button>
              )}
            </div>
          )}

          {/* File preview / download / delete actions */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handlePreviewClick}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {loadingFile ? 'Loading...' : 'Preview'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDownloadClick}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Download
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteClick}
              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
