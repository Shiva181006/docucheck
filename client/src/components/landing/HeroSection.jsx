import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

export default function HeroSection({ copy }) {
  const [fixed, setFixed] = useState(false);

  // Gently cycle the hero visual unless the user prefers reduced motion
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = setInterval(() => {
      setFixed((prev) => !prev);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const riskPercent = fixed ? 12 : 84;

  return (
    <section className="relative overflow-hidden bg-paper-grid border-b border-[var(--border-paper)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-paper)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-teal)] shadow-xs">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.badge}
          </span>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[var(--ink-primary)]">
            {copy.title}
          </h1>

          <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-xl">
            {copy.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/register"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--brand-teal)] px-5 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] transition-colors"
            >
              {copy.primaryCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <a
              href="#how-it-works"
              className="min-h-[44px] inline-flex items-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-5 py-3 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors"
            >
              {copy.secondaryCta}
            </a>
          </div>
        </div>

        {/* Animated Fake Document Comparison Visual (pure CSS/SVG, zero external images) */}
        <div className="lg:col-span-6">
          <div className="relative rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-md overflow-hidden">
            {/* Scanning line sweeping across */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-4 h-0.5 bg-gradient-to-r from-transparent via-[var(--brand-teal)] to-transparent animate-scan-sweep z-10"
            />

            {/* Rejection Risk Meter */}
            <div className="mb-5 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold mb-2">
                <span className="text-[var(--ink-secondary)]">{copy.riskLabel}</span>
                <span
                  className={
                    fixed
                      ? 'text-[var(--brand-teal)] inline-flex items-center gap-1'
                      : 'text-[var(--stamp-red)] inline-flex items-center gap-1'
                  }
                >
                  {fixed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.riskLow}
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.riskHigh}
                    </>
                  )}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[var(--border-paper)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    fixed ? 'bg-emerald-500' : 'bg-[var(--stamp-red)]'
                  }`}
                  style={{ width: `${riskPercent}%` }}
                />
              </div>
            </div>

            {/* Two Fake Document Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    Aadhaar (Sample)
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ink-secondary)]">
                    XXXX 1234
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">Full Name</p>
                <p
                  className={`text-sm font-semibold transition-colors ${
                    fixed
                      ? 'text-[var(--ink-primary)]'
                      : 'text-[var(--stamp-red)] bg-[var(--stamp-red-soft)] px-1.5 py-0.5 rounded'
                  }`}
                >
                  {fixed ? 'Rajesh Kumar Sharma' : 'Rajesh K. Sharma'}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-secondary)]">Date of Birth</p>
                <p
                  className={`text-sm font-mono font-semibold transition-colors ${
                    fixed
                      ? 'text-[var(--ink-primary)]'
                      : 'text-[var(--stamp-red)] bg-[var(--stamp-red-soft)] px-1.5 py-0.5 rounded'
                  }`}
                >
                  {fixed ? '05/03/2001' : '03/05/2001'}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4 relative">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    10th Marksheet
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ink-secondary)]">
                    Board
                  </span>
                </div>
                <p className="text-[11px] text-[var(--ink-secondary)]">Candidate Name</p>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Rajesh Kumar Sharma
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-secondary)]">Date of Birth</p>
                <p className="text-sm font-mono font-semibold text-[var(--ink-primary)]">
                  05/03/2001
                </p>

                {/* Circular rubber stamp overlay when fixed */}
                {fixed && (
                  <div
                    aria-label={copy.stampVerified}
                    className="animate-stamp-in absolute -bottom-2 -right-2 h-16 w-16 rounded-full border-2 border-dashed border-[var(--brand-teal)] bg-[var(--brand-teal-soft)]/95 text-[var(--brand-teal)] flex flex-col items-center justify-center shadow-sm pointer-events-none"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="text-[9px] font-extrabold tracking-widest uppercase">
                      {copy.stampVerified}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  fixed
                    ? 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]'
                    : 'bg-[var(--stamp-red-soft)] text-[var(--stamp-red)]'
                }`}
              >
                {fixed ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.stampVerified}
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.riskHigh}
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={() => setFixed((prev) => !prev)}
                className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
              >
                {fixed ? copy.showMismatch : copy.simulateFix}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
