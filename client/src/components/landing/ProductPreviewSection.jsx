import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Lock, Pause, Play, ShieldAlert } from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

const TABS = [
  { id: 'upload', label: 'Upload' },
  { id: 'review', label: 'Review' },
  { id: 'report', label: 'Report' },
  { id: 'affidavit', label: 'Affidavit' },
];

export default function ProductPreviewSection({ copy }) {
  const [ref, visible] = useInViewReveal();
  const [activeTab, setActiveTab] = useState(0);
  const [paused, setPaused] = useState(false);
  const [gaugeValue, setGaugeValue] = useState(35);

  // Auto-advance tabs slowly unless paused, hovered/focused, or reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (paused) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const timer = setInterval(() => {
      setActiveTab((prev) => (prev + 1) % TABS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  // Animate readiness gauge from 35 -> 90 when Report tab is active
  useEffect(() => {
    if (activeTab !== 2) {
      setGaugeValue(35);
      return undefined;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setGaugeValue(90);
      return undefined;
    }
    setGaugeValue(35);
    const id = setTimeout(() => setGaugeValue(90), 180);
    return () => clearTimeout(id);
  }, [activeTab]);

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab((idx + 1) % TABS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab((idx - 1 + TABS.length) % TABS.length);
    }
  };

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (gaugeValue / 100) * circumference;

  return (
    <section
      ref={ref}
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-display heading-section font-bold text-[var(--ink-primary)]">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume preview auto-advance' : 'Pause preview auto-advance'}
          className="min-h-[44px] min-w-[44px] self-start inline-flex items-center gap-2 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3.5 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] cursor-pointer"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {paused ? 'Resume tour' : 'Pause tour'}
        </button>
      </div>

      {/* Browser-Frame Mockup */}
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        className="rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] shadow-md overflow-hidden"
      >
        {/* Browser Chrome */}
        <div className="px-4 py-3 border-b border-[var(--border-paper)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[var(--stamp-red)]/80" />
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
            <span className="ml-2 rounded-lg border border-[var(--border-paper)] bg-[var(--bg-card)] px-3 py-1 text-[11px] font-mono text-[var(--ink-secondary)] hidden sm:inline">
              docucheck.app/applications/demo-scholarship
            </span>
          </div>

          {/* Tabs */}
          <div role="tablist" aria-label="Product preview tabs" className="flex flex-wrap gap-1.5">
            {TABS.map((tab, idx) => {
              const selected = activeTab === idx;
              return (
                <button
                  key={tab.id}
                  id={`preview-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  aria-controls={`preview-panel-${tab.id}`}
                  onClick={() => setActiveTab(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`min-h-[44px] min-w-[44px] rounded-xl px-3.5 text-sm sm:text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[var(--brand-teal)] text-white dark:text-slate-950 shadow-xs'
                      : 'bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-paper)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Panels (using only seeded fake demo data) */}
        <div className="p-5 sm:p-8 bg-[var(--bg-paper)] min-h-[290px]">
          {activeTab === 0 && (
            <div
              id="preview-panel-upload"
              role="tabpanel"
              aria-labelledby="preview-tab-upload"
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {[
                { name: 'Aadhaar Card (Fake)', size: '18.4 KB PNG', status: 'Verified' },
                { name: '10th Marksheet (Fake)', size: '21.0 KB PNG', status: 'Verified' },
                { name: 'Passport Photo (Fake)', size: '400x460 PNG', status: 'Needs Resize' },
              ].map((doc) => (
                <div
                  key={doc.name}
                  className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-xs font-bold text-[var(--ink-primary)]">{doc.name}</span>
                    <span className="rounded-full bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] px-2 py-0.5 text-[11px] font-semibold">
                      {doc.status}
                    </span>
                  </div>
                  <div className="rounded-xl border border-dashed border-[var(--border-paper)] bg-[var(--bg-paper)] p-3 text-center text-sm sm:text-xs text-[var(--ink-secondary)]">
                    <Lock className="h-4 w-4 mx-auto text-[var(--brand-teal)] mb-1" />
                    {doc.size} &middot; AES-256-GCM encrypted
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 1 && (
            <div
              id="preview-panel-review"
              role="tabpanel"
              aria-labelledby="preview-tab-review"
              className="max-w-2xl mx-auto rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold">
                  Review Extracted Details — Aadhaar (Fake Demo)
                </span>
                <span className="rounded-full bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] px-2.5 py-0.5 text-xs font-semibold">
                  96% AI conf.
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-xs">
                <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-2.5">
                  <span className="text-[11px] text-[var(--ink-secondary)] block">Full Name</span>
                  <strong>Aarav Sharma</strong>
                </div>
                <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-2.5">
                  <span className="text-[11px] text-[var(--ink-secondary)] block">
                    Masked Aadhaar
                  </span>
                  <strong className="font-mono">XXXX XXXX 1234</strong>
                </div>
                <div className="rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-2.5">
                  <span className="text-[11px] text-amber-800 dark:text-amber-300 block">
                    Mother&apos;s Name (Highlighted: null)
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 italic">
                    Missing on scan — verify manually
                  </span>
                </div>
                <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-2.5">
                  <span className="text-[11px] text-[var(--ink-secondary)] block">
                    Date of Birth
                  </span>
                  <strong className="font-mono">2001-03-05</strong>
                </div>
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div
              id="preview-panel-report"
              role="tabpanel"
              aria-labelledby="preview-tab-report"
              className="max-w-3xl mx-auto rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 flex flex-col sm:flex-row items-center gap-6"
            >
              <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84">
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    stroke="var(--border-paper)"
                    strokeWidth="7"
                    fill="none"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    stroke={gaugeValue >= 80 ? '#10b981' : '#f59e0b'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    {gaugeValue}
                  </span>
                  <span className="text-[11px] text-[var(--ink-secondary)]">/100</span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 text-sm sm:text-xs">
                <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 p-3 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>NAME_PARTIAL (Warning):</strong> &ldquo;Aarav Sharma&rdquo; (Aadhaar) vs
                    &ldquo;Aarav K Sharma&rdquo; (10th Marksheet) — initial/middle-name difference.
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-[var(--brand-teal-soft)] p-3 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand-teal)] shrink-0 mt-0.5" />
                  <div>
                    <strong>EXACT_MATCH (OK):</strong> Date of Birth matches across Aadhaar
                    (2001-03-05) and 10th Marksheet (5 March 2001).
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div
              id="preview-panel-affidavit"
              role="tabpanel"
              aria-labelledby="preview-tab-affidavit"
              className="max-w-xl mx-auto rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 relative overflow-hidden"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 w-[78%] max-w-[320px] text-center text-[clamp(0.7rem,2.4vw,0.95rem)] font-bold tracking-wider leading-snug uppercase text-[var(--stamp-red)]/25"
              >
                DRAFT - verify with a notary or lawyer before use
              </span>
              <div className="relative space-y-2 text-sm sm:text-xs text-[var(--ink-secondary)]">
                <div className="flex items-center gap-2 text-[var(--ink-primary)] font-bold">
                  <FileText className="h-4 w-4 text-[var(--brand-teal)]" />
                  AFFIDAVIT FOR NAME VARIATION (DRAFT)
                </div>
                <p>
                  I, <strong className="text-[var(--ink-primary)]">Aarav Sharma</strong>, son of{' '}
                  <strong className="text-[var(--ink-primary)]">Rajesh Sharma</strong>, declare that
                  my name appears as &ldquo;Aarav Sharma&rdquo; (Aadhaar ending{' '}
                  <code className="font-mono">XXXX XXXX 1234</code>) and &ldquo;Aarav K
                  Sharma&rdquo; (10th Marksheet), and both refer to one and the same person.
                </p>
                <p className="text-sm sm:text-xs text-amber-800 dark:text-amber-300 font-medium">
                  Format and stamp paper rules vary by state and authority. Confirm before use.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
