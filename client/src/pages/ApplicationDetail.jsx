import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  APPLICATION_TYPE_OPTIONS,
  DOCUMENT_TYPE_META,
  deleteApplication,
  fetchApplicationDetail,
  fetchLatestReport,
  runApplicationCheck,
} from '../api/applications';
import DocumentUploadCard from '../components/DocumentUploadCard';
import ExtractedFieldsModal from '../components/ExtractedFieldsModal';
import Navbar from '../components/Navbar';
import ReportDashboard from '../components/ReportDashboard';
import { getApiErrorMessage } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TYPE_LABEL_MAP = Object.fromEntries(
  APPLICATION_TYPE_OPTIONS.map((opt) => [opt.value, opt.label])
);

function formatRetentionCountdown(anchorIso, retentionHours, nowMs) {
  if (!anchorIso) return `${retentionHours}h retention active`;
  const anchorMs = new Date(anchorIso).getTime();
  if (Number.isNaN(anchorMs)) return `${retentionHours}h retention active`;

  const expiresAtMs = anchorMs + retentionHours * 60 * 60 * 1000;
  const remainingMs = expiresAtMs - nowMs;
  if (remainingMs <= 0) {
    return 'Due for automated cleanup on next hourly sweep';
  }

  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m remaining before auto-delete (${retentionHours}h policy)`;
}

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();

  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [retentionHours, setRetentionHours] = useState(24);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingApp, setDeletingApp] = useState(false);

  // Preview state stores an ephemeral object URL created from the decrypted blob
  const [preview, setPreview] = useState(null);
  // Active document open in the field review/verification modal
  const [reviewTarget, setReviewTarget] = useState(null);
  // Persisted readiness report & score comparison state
  const [checking, setChecking] = useState(false);
  const [latestReport, setLatestReport] = useState(null);
  const [previousReadinessScore, setPreviousReadinessScore] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const [detailData, reportData] = await Promise.all([
          fetchApplicationDetail(id),
          fetchLatestReport(id).catch(() => ({ report: null, previousReadinessScore: null })),
        ]);
        if (active) {
          setApplication(detailData.application);
          setDocuments(detailData.documents || []);
          if (typeof detailData.retentionHours === 'number') {
            setRetentionHours(detailData.retentionHours);
          }
          setLatestReport(reportData?.report || null);
          setPreviousReadinessScore(reportData?.previousReadinessScore ?? null);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Could not load this application.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id]);

  // Tick retention countdown every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Revoke object URL whenever preview changes or unmounts to prevent memory leaks
  useEffect(() => {
    return () => {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  const docsByType = useMemo(() => {
    const map = {};
    for (const doc of documents) {
      map[doc.docType] = doc;
    }
    return map;
  }, [documents]);

  const handleDocumentUploaded = (savedDoc) => {
    setDocuments((prev) => {
      const filtered = prev.filter((item) => item.docType !== savedDoc.docType);
      return [...filtered, savedDoc];
    });
    showSuccess('Document encrypted and uploaded.');
  };

  const handleDocumentExtracted = (updatedDoc, label) => {
    setDocuments((prev) => {
      const filtered = prev.filter((item) => item.docType !== updatedDoc.docType);
      return [...filtered, updatedDoc];
    });
    setReviewTarget({ document: updatedDoc, label });
    showSuccess(`Extracted details for ${label}. Please verify them.`);
  };

  const handleReviewDocument = (doc, label) => {
    setReviewTarget({ document: doc, label });
  };

  const handleDocumentVerified = (updatedDoc) => {
    setDocuments((prev) => {
      const filtered = prev.filter((item) => item.docType !== updatedDoc.docType);
      return [...filtered, updatedDoc];
    });
    showSuccess('Document fields confirmed and marked verified.');
  };

  const handleDocumentDeleted = (documentId) => {
    setDocuments((prev) => prev.filter((item) => item.id !== documentId));
    showSuccess('Document and encrypted file deleted.');
  };

  const handleOpenPreview = ({ label, blob, mimeType }) => {
    const url = URL.createObjectURL(blob);
    setPreview({ label, url, mimeType });
  };

  const handleClosePreview = () => {
    setPreview(null);
  };

  const handleDeleteApplication = async () => {
    if (!application) return;
    const confirmed = window.confirm(
      `Delete "${application.title}" and all uploaded files?`
    );
    if (!confirmed) return;

    setDeletingApp(true);
    try {
      await deleteApplication(application.id);
      navigate('/applications', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete application.'));
      setDeletingApp(false);
    }
  };

  const handleRunCheck = async () => {
    if (!application) return;
    setError('');
    setChecking(true);
    try {
      const result = await runApplicationCheck(application.id);
      setLatestReport(result.report);
      setPreviousReadinessScore(result.previousReadinessScore ?? null);
      setApplication((prev) => (prev ? { ...prev, status: 'checked' } : prev));
      showSuccess(`Verification check complete: Readiness score ${result.report.readinessScore}/100.`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to run verification check.');
      setError(msg);
      showError(msg);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-4">
          <Link
            to="/applications"
            className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-teal)] hover:underline"
          >
            &larr; Back to Applications
          </Link>
        </div>

        {loading ? (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] p-12 text-center">
            <div className="h-8 w-8 mx-auto animate-spin rounded-full border-4 border-[var(--brand-teal)] border-t-transparent" />
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">Loading workspace...</p>
          </div>
        ) : error && !application ? (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] p-6 text-sm text-[var(--stamp-red)]"
          >
            {error}
          </div>
        ) : (
          <>
            <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] shadow-xs p-5 sm:p-6 mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full bg-[var(--brand-teal-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-teal)]">
                      {TYPE_LABEL_MAP[application.type] || application.type}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        application.status === 'checked'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {application.status}
                    </span>
                  </div>

                  <h1 className="mt-2 font-display heading-section font-bold break-words">{application.title}</h1>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    {documents.length} of {DOCUMENT_TYPE_META.length} document slots uploaded. All
                    files are encrypted at rest with AES-256-GCM.
                  </p>
                  <p className="mt-1.5 text-sm sm:text-xs font-semibold text-[var(--brand-teal)]">
                    Retention timer:{' '}
                    {formatRetentionCountdown(
                      documents[0]?.createdAt || application.createdAt,
                      retentionHours,
                      nowMs
                    )}{' '}
                    &middot;{' '}
                    <Link to="/privacy" className="touch-target-inline underline">
                      Privacy &amp; Delete Controls
                    </Link>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 self-start">
                  <button
                    type="button"
                    disabled={checking || deletingApp}
                    onClick={handleRunCheck}
                    className="min-h-[44px] rounded-xl bg-[var(--brand-teal)] px-4 py-2 text-sm sm:text-xs font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] disabled:opacity-60 cursor-pointer"
                  >
                    {checking ? 'Checking...' : 'Run check'}
                  </button>

                  <button
                    type="button"
                    disabled={deletingApp || checking}
                    onClick={handleDeleteApplication}
                    className="min-h-[44px] rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-3.5 py-2 text-sm sm:text-xs font-semibold text-[var(--stamp-red)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {deletingApp ? 'Deleting...' : 'Delete Application'}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-4 py-3 text-sm text-[var(--stamp-red)]"
                >
                  {error}
                </div>
              )}

              <div
                role="note"
                className="mt-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-4 py-2.5 text-sm sm:text-xs text-amber-900 dark:text-amber-200"
              >
                <strong>Use dummy documents only:</strong> Do not upload real Aadhaar cards or
                sensitive government IDs on demo or free-tier AI keys. Files auto-delete after{' '}
                {retentionHours} hours.
              </div>
            </div>

            {latestReport && (
              <ReportDashboard
                applicationId={application.id}
                report={latestReport}
                previousReadinessScore={previousReadinessScore}
                checking={checking}
                onRecheck={handleRunCheck}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {DOCUMENT_TYPE_META.map((meta) => (
                <DocumentUploadCard
                  key={meta.docType}
                  applicationId={application.id}
                  applicationType={application.type}
                  meta={meta}
                  document={docsByType[meta.docType] || null}
                  onUploaded={handleDocumentUploaded}
                  onDeleted={handleDocumentDeleted}
                  onPreview={handleOpenPreview}
                  onExtracted={handleDocumentExtracted}
                  onReview={handleReviewDocument}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {/* Decrypted Document Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 modal-safe-backdrop"
          onClick={handleClosePreview}
        >
          <div
            className="w-full max-w-3xl bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] shadow-xl overflow-hidden flex flex-col modal-safe-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[var(--border-paper)] flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-sm font-bold text-[var(--ink-primary)] truncate">
                {preview.label} Preview
              </h2>
              <button
                type="button"
                onClick={handleClosePreview}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] px-3.5 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>

            <div className="p-4 bg-slate-100 flex-1 overflow-auto flex items-center justify-center">
              {preview.mimeType === 'application/pdf' ? (
                <iframe
                  title={`${preview.label} PDF preview`}
                  src={preview.url}
                  className="w-full h-[65dvh] rounded border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={preview.url}
                  alt={preview.label}
                  className="max-h-[65dvh] max-w-full h-auto w-auto rounded border border-slate-200 bg-white object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
      {/* Extracted Fields Review & Verification Modal */}
      {reviewTarget && (
        <ExtractedFieldsModal
          document={reviewTarget.document}
          label={reviewTarget.label}
          onClose={() => setReviewTarget(null)}
          onSaved={handleDocumentVerified}
        />
      )}
    </div>
  );
}
