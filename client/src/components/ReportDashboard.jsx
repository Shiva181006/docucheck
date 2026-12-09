import { useEffect, useMemo, useState } from 'react';
import {
  downloadAffidavitDraft,
  downloadChecklistPdf,
  explainReport,
  extractBlobApiError,
  triggerBlobDownload,
} from '../api/applications';
import { getApiErrorMessage } from '../context/AuthContext';

const FIELD_LABELS = {
  documents: 'Required Documents',
  fullName: 'Full Name',
  dob: 'Date of Birth',
  fatherName: "Father's Name",
  motherName: "Mother's Name",
  issueDate: 'Certificate Validity / Issue Date',
  verification: 'Document Verification Status',
};

const SEVERITY_STYLES = {
  critical: {
    badge: 'bg-red-100 text-red-800 border-red-200',
    card: 'border-red-200 bg-red-50/40',
    label: 'Critical',
  },
  warning: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    card: 'border-amber-200 bg-amber-50/40',
    label: 'Warning',
  },
  ok: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    card: 'border-emerald-200 bg-emerald-50/40',
    label: 'OK',
  },
};

function getScoreColors(score) {
  if (score >= 80) {
    return { stroke: '#10b981', text: 'text-emerald-700', label: 'Strong Readiness' };
  }
  if (score >= 50) {
    return { stroke: '#f59e0b', text: 'text-amber-700', label: 'Needs Attention' };
  }
  return { stroke: '#ef4444', text: 'text-red-700', label: 'High Rejection Risk' };
}

export default function ReportDashboard({
  applicationId,
  report,
  previousReadinessScore,
  checking,
  onRecheck,
}) {
  const [language, setLanguage] = useState('en');
  const [explanationsByLang, setExplanationsByLang] = useState({});
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [explainError, setExplainError] = useState('');
  const [downloadingChecklist, setDownloadingChecklist] = useState(false);
  const [downloadingAffidavit, setDownloadingAffidavit] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [expandedIndices, setExpandedIndices] = useState(() => new Set());

  // Reset cached explanations & auto-expand critical/warning issues whenever a new report arrives
  useEffect(() => {
    setExplanationsByLang({});
    setExplainError('');
    if (!report?.issues) {
      setExpandedIndices(new Set());
      return;
    }
    const defaultExpanded = new Set();
    report.issues.forEach((issue, idx) => {
      if (issue.severity === 'critical' || issue.severity === 'warning') {
        defaultExpanded.add(idx);
      }
    });
    setExpandedIndices(defaultExpanded);
  }, [report?.id]);

  // Load explanations for the active language whenever report or language changes
  useEffect(() => {
    let active = true;

    async function loadExplanations() {
      if (!report?.id || !report.issues?.length) return;
      if (explanationsByLang[language]) return;

      setLoadingExplain(true);
      setExplainError('');
      try {
        const data = await explainReport(report.id, language);
        if (active) {
          setExplanationsByLang((prev) => ({
            ...prev,
            [language]: data,
          }));
        }
      } catch (err) {
        if (active) {
          setExplainError(
            getApiErrorMessage(err, 'Could not load plain-language fix guidance right now.')
          );
        }
      } finally {
        if (active) {
          setLoadingExplain(false);
        }
      }
    }

    loadExplanations();
    return () => {
      active = false;
    };
  }, [report?.id, language, explanationsByLang]);

  const activeExplainData = explanationsByLang[language] || null;

  const explanationByIndex = useMemo(() => {
    const map = new Map();
    if (activeExplainData?.explanations) {
      for (const item of activeExplainData.explanations) {
        map.set(item.issueIndex, item);
      }
    }
    return map;
  }, [activeExplainData]);

  // Group issues by field while preserving original indices for explanation lookup
  const groupedIssues = useMemo(() => {
    const groups = new Map();
    (report?.issues || []).forEach((issue, index) => {
      const key = issue.field || 'documents';
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push({ issue, index });
    });
    return Array.from(groups.entries());
  }, [report?.issues]);

  if (!report) return null;

  const score = report.readinessScore ?? 0;
  const scoreStyle = getScoreColors(score);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  const scoreDelta =
    typeof previousReadinessScore === 'number' ? score - previousReadinessScore : null;

  const hasNameIssue = useMemo(
    () =>
      (report?.issues || []).some(
        (i) => i.code === 'NAME_MISMATCH' || i.code === 'NAME_PARTIAL'
      ),
    [report?.issues]
  );

  const handleDownloadChecklist = async () => {
    setPdfError('');
    setDownloadingChecklist(true);
    try {
      const blob = await downloadChecklistPdf(applicationId);
      triggerBlobDownload(blob, 'docucheck-checklist.pdf');
    } catch (err) {
      const msg = await extractBlobApiError(err, 'Could not generate checklist PDF.');
      setPdfError(msg);
    } finally {
      setDownloadingChecklist(false);
    }
  };

  const handleDownloadAffidavit = async () => {
    setPdfError('');
    setDownloadingAffidavit(true);
    try {
      const blob = await downloadAffidavitDraft(applicationId);
      triggerBlobDownload(blob, 'name-discrepancy-affidavit-draft.pdf');
    } catch (err) {
      const msg = await extractBlobApiError(err, 'Could not generate affidavit draft PDF.');
      setPdfError(msg);
    } finally {
      setDownloadingAffidavit(false);
    }
  };

  const toggleExpand = (idx) => {
    setExpandedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <section
      aria-label="Verification Report Dashboard"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8"
    >
      {/* Top summary row: circular readiness gauge + counts + EN/HI toggle + Re-check */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="flex items-center gap-5">
          {/* Circular Readiness Score Gauge */}
          <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={radius}
                stroke="#e2e8f0"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                stroke={scoreStyle.stroke}
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-xl font-bold ${scoreStyle.text}`}>{score}</span>
              <span className="text-[10px] font-medium text-slate-500 uppercase">/ 100</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">Readiness Report</h2>
              <span className={`text-xs font-semibold ${scoreStyle.text}`}>
                {scoreStyle.label}
              </span>
              {scoreDelta !== null && (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    scoreDelta > 0
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : scoreDelta < 0
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {scoreDelta > 0
                    ? `+${scoreDelta} pts vs previous`
                    : scoreDelta < 0
                      ? `${scoreDelta} pts vs previous`
                      : 'No change vs previous'}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Generated {new Date(report.generatedAt).toLocaleString()} &middot; Latest 5 reports
              saved
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-red-100 text-red-800 px-2.5 py-1">
                {report.summary?.critical ?? 0} Critical
              </span>
              <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-1">
                {report.summary?.warning ?? 0} Warning
              </span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1">
                {report.summary?.ok ?? 0} OK
              </span>
              {(report.summary?.skippedUnverified ?? 0) > 0 && (
                <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-1">
                  {report.summary.skippedUnverified} Unverified Skipped
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Language Toggle & Re-check action */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          <div
            role="group"
            aria-label="Explanation language"
            className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('hi')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                language === 'hi'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>

          <button
            type="button"
            disabled={checking}
            onClick={onRecheck}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            {checking ? 'Re-checking...' : 'Re-check'}
          </button>

          <button
            type="button"
            disabled={downloadingChecklist || checking}
            onClick={handleDownloadChecklist}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            {downloadingChecklist ? 'Generating PDF...' : 'Download checklist'}
          </button>

          {hasNameIssue && (
            <button
              type="button"
              disabled={downloadingAffidavit || checking}
              onClick={handleDownloadAffidavit}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
            >
              {downloadingAffidavit ? 'Generating draft...' : 'Download affidavit draft'}
            </button>
          )}
        </div>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700"
        >
          {pdfError}
        </div>
      )}

      {/* Loading / Fallback / Error Banners */}
      {loadingExplain && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-800">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading {language === 'hi' ? 'Hindi' : 'English'} explanations and fix steps...
        </div>
      )}

      {activeExplainData?.usedFallback && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
        >
          <strong>Fallback Guidance Active:</strong> Live AI explanation was temporarily unavailable
          or rate-limited, so verified built-in guidance is shown below.
        </div>
      )}

      {explainError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 flex items-center justify-between gap-3"
        >
          <span>{explainError}</span>
          <button
            type="button"
            onClick={() =>
              setExplanationsByLang((prev) => {
                const copy = { ...prev };
                delete copy[language];
                return copy;
              })
            }
            className="rounded border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Issues grouped by field */}
      <div className="mt-6 space-y-6">
        {groupedIssues.map(([fieldKey, entries]) => (
          <div key={fieldKey}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              {FIELD_LABELS[fieldKey] || fieldKey}
            </h3>

            <div className="space-y-3">
              {entries.map(({ issue, index }) => {
                const style = SEVERITY_STYLES[issue.severity] || SEVERITY_STYLES.warning;
                const isExpanded = expandedIndices.has(index);
                const explainItem = explanationByIndex.get(index);

                return (
                  <div
                    key={`${issue.code}-${index}`}
                    className={`rounded-xl border transition-colors ${style.card}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(index)}
                      aria-expanded={isExpanded}
                      className="w-full text-left px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                          >
                            {style.label}
                          </span>
                          <span className="text-xs font-semibold text-slate-800">
                            {issue.code}
                          </span>
                          {issue.docsInvolved?.length > 0 && (
                            <span className="text-[11px] text-slate-500">
                              ({issue.docsInvolved.join(', ')})
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-800">{issue.details}</p>
                      </div>

                      <span className="shrink-0 text-xs font-semibold text-indigo-700 mt-1">
                        {isExpanded ? 'Hide guide ▲' : 'Fix guide ▼'}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-slate-200/70 bg-white/80 rounded-b-xl space-y-3 text-xs text-slate-700">
                        {loadingExplain && !explainItem ? (
                          <p className="text-slate-500">Fetching fix guidance...</p>
                        ) : explainItem ? (
                          <>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {language === 'hi' ? 'विवरण (Explanation)' : 'Explanation'}
                              </p>
                              <p className="mt-0.5 leading-relaxed">{explainItem.explanation}</p>
                            </div>

                            <div>
                              <p className="font-semibold text-slate-900">
                                {language === 'hi'
                                  ? 'आवेदन अस्वीकार क्यों हो सकता है'
                                  : 'Why it causes rejection'}
                              </p>
                              <p className="mt-0.5 leading-relaxed">
                                {explainItem.whyItCausesRejection}
                              </p>
                            </div>

                            <div>
                              <p className="font-semibold text-slate-900">
                                {language === 'hi' ? 'सुधार के कदम' : 'Suggested fix steps'}
                              </p>
                              <ul className="mt-1 list-disc list-inside space-y-1">
                                {explainItem.fixSteps.map((step, stepIdx) => (
                                  <li key={stepIdx} className="leading-relaxed">
                                    {step}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </>
                        ) : (
                          <p className="text-slate-500">
                            Guidance is not loaded yet. Click Retry or toggle language above.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
