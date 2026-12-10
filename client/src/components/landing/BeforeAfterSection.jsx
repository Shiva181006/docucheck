import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, XCircle } from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

export default function BeforeAfterSection({ copy }) {
  const [ref, visible] = useInViewReveal();
  const [position, setPosition] = useState(50);

  return (
    <section
      ref={ref}
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
          {copy.eyebrow}
        </p>
        <h2 className="mt-2 font-display heading-section font-bold text-[var(--ink-primary)]">
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{copy.subtitle}</p>
      </div>

      <div className="relative rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
        <div className="relative min-h-[290px] sm:min-h-[260px]">
          {/* Right / Bottom Layer: Caught Before Submission */}
          <div className="p-6 sm:p-10 bg-[var(--brand-teal-soft)]/50 h-full flex flex-col justify-center">
            <div className="max-w-md ml-auto space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-teal)] px-3 py-1 text-xs font-semibold text-white dark:text-slate-950">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.afterBadge}
              </span>
              <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                {copy.afterTitle}
              </h3>
              <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-4 text-sm sm:text-xs space-y-1.5 shadow-xs">
                <p className="font-bold text-[var(--brand-teal)]">
                  NAME_PARTIAL + DOC_EXPIRED flagged early
                </p>
                <p className="text-[var(--ink-secondary)]">
                  Fix steps in English &amp; Hindi, draft name-variation affidavit, and resized 42 KB
                  JPG photo ready before portal submission.
                </p>
              </div>
            </div>
          </div>

          {/* Left / Clipped Layer: Rejected After Submission */}
          <div
            className="absolute inset-0 p-6 sm:p-10 bg-[var(--stamp-red-soft)] flex flex-col justify-center pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <div className="max-w-md space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--stamp-red)] px-3 py-1 text-xs font-semibold text-white">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.beforeBadge}
              </span>
              <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                {copy.beforeTitle}
              </h3>
              <div className="rounded-2xl border border-red-300 dark:border-red-800 bg-[var(--bg-card)] p-4 text-sm sm:text-xs space-y-1.5 shadow-xs">
                <p className="font-mono font-bold text-[var(--stamp-red)]">
                  STATUS: REJECTED (Code E-402)
                </p>
                <p className="text-[var(--ink-secondary)]">
                  &ldquo;Document verification failed. Application cannot be processed.&rdquo; — Zero
                  clue which field mismatched after the deadline closed.
                </p>
              </div>
            </div>
          </div>

          {/* Vertical Divider + Handle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--ink-primary)] z-10"
            style={{ left: `${position}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 rounded-full border-2 border-[var(--ink-primary)] bg-[var(--bg-card)] text-[var(--ink-primary)] shadow-md flex items-center justify-center">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>

          {/* Accessible Range Input Overlay for drag + keyboard ArrowLeft/ArrowRight */}
          <input
            type="range"
            min="8"
            max="92"
            value={position}
            aria-label="Comparison slider between rejected after submission and caught before submission"
            onChange={(e) => setPosition(Number(e.target.value))}
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
          />
        </div>

        <div className="px-4 py-3 border-t border-[var(--border-paper)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-sm sm:text-xs text-[var(--ink-secondary)]">
          <span>Drag slider or use Left/Right arrow keys ({position}%)</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPosition(85)}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              Show Rejected
            </button>
            <button
              type="button"
              onClick={() => setPosition(15)}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              Show Caught Early
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
