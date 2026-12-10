import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

export default function HeroSection({ copy }) {
  const [fixed, setFixed] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [allowTilt, setAllowTilt] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const wideScreen = window.matchMedia?.('(min-width: 768px)').matches;
    setAllowTilt(!reduced && Boolean(finePointer) && Boolean(wideScreen));

    if (reduced) return undefined;

    const timer = setInterval(() => {
      setFixed((prev) => !prev);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const handleMouseMove = (e) => {
    if (!allowTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((-py * 8).toFixed(2)),
      y: Number((px * 10).toFixed(2)),
    });
  };

  const resetTilt = () => {
    if (allowTilt) setTilt({ x: 0, y: 0 });
  };

  const riskPercent = fixed ? 10 : 86;

  return (
    <section className="relative overflow-hidden bg-paper-grid border-b border-[var(--border-paper)]">
      {/* Subtle pure-CSS aurora mesh */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hero-aurora" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-paper)] bg-[var(--bg-card)]/90 px-3.5 py-1.5 text-sm sm:text-xs font-semibold text-[var(--brand-teal)] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {copy.badge}
          </span>

          <h1 className="font-display heading-hero font-bold tracking-tight text-[var(--ink-primary)] break-words">
            {copy.titleLead}{' '}
            <span className="relative inline-block text-[var(--brand-teal)]">
              {copy.titleHighlight}
              <span
                aria-hidden="true"
                className="hero-marker-line absolute left-0 right-0 -bottom-1 h-2 rounded-full bg-[var(--brand-teal)]/25"
              />
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-xl">
            {copy.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/register"
              className="btn-shine min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--brand-teal)] px-5 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] transition-colors"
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

          <p className="text-sm sm:text-xs font-semibold text-[var(--ink-secondary)] tracking-wide">
            {copy.trustRow}
          </p>
        </div>

        {/* 3D-tilting stack of 3 fake document cards */}
        <div
          className="lg:col-span-6"
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
        >
          <div
            className="relative rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)]/95 p-5 sm:p-6 shadow-lg overflow-hidden transition-transform duration-200 ease-out"
            style={{
              transform: allowTilt
                ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
                : undefined,
            }}
          >
            {/* Scanning line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-4 h-0.5 bg-gradient-to-r from-transparent via-[var(--brand-teal)] to-transparent animate-scan-sweep z-20"
            />

            {/* Rejection Risk Meter */}
            <div className="mb-4 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm sm:text-xs font-semibold mb-2">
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

            {/* 3-Card Stacked Deck */}
            <div className="relative space-y-3 animate-gentle-float lg:animate-none">
              {/* Card 1: Aadhaar Sample */}
              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-3.5 shadow-xs">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    1. Aadhaar (Sample)
                  </span>
                  <span className="font-mono text-[var(--ink-secondary)]">XXXX XXXX 1234</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[11px] text-[var(--ink-secondary)] block">Name</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      Rajesh{' '}
                      <span
                        className={
                          fixed ? 'text-[var(--brand-teal)]' : 'squiggly-mismatch font-bold'
                        }
                      >
                        {fixed ? 'Sharma' : 'Sarma'}
                      </span>
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--ink-secondary)] block">DOB</span>
                    <span className="font-mono font-semibold text-[var(--ink-primary)]">
                      <span
                        className={
                          fixed ? 'text-[var(--brand-teal)]' : 'squiggly-mismatch font-bold'
                        }
                      >
                        {fixed ? '05/03' : '03/05'}
                      </span>
                      /2001
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: 10th Marksheet */}
              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-3.5 shadow-xs md:translate-x-2">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    2. 10th Marksheet (Sample)
                  </span>
                  <span className="font-mono text-[var(--ink-secondary)]">Board Record</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[11px] text-[var(--ink-secondary)] block">Name</span>
                    <span className="font-semibold text-[var(--ink-primary)]">Rajesh Sharma</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[var(--ink-secondary)] block">DOB</span>
                    <span className="font-mono font-semibold text-[var(--ink-primary)]">
                      05/03/2001
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Income Certificate */}
              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-3.5 shadow-xs md:translate-x-4 relative">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    3. Income Certificate (Sample)
                  </span>
                  <span className="font-mono text-[var(--ink-secondary)]">12-mo rule</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span>
                    Issued:{' '}
                    <strong
                      className={
                        fixed
                          ? 'text-[var(--brand-teal)]'
                          : 'text-[var(--stamp-red)] squiggly-mismatch'
                      }
                    >
                      {fixed ? '2026-06-01 (Valid)' : '2024-01-15 (Expired)'}
                    </strong>
                  </span>
                  {fixed && (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--brand-teal)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Circular Verified Stamp */}
                {fixed && (
                  <div
                    aria-label={copy.stampVerified}
                    className="animate-stamp-in absolute -top-4 -right-2 h-16 w-16 rounded-full border-2 border-dashed border-[var(--brand-teal)] bg-[var(--brand-teal-soft)]/95 text-[var(--brand-teal)] flex flex-col items-center justify-center shadow-sm pointer-events-none"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="text-[11px] font-extrabold tracking-widest uppercase">
                      {copy.stampVerified}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm sm:text-xs font-semibold ${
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
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-3.5 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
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
