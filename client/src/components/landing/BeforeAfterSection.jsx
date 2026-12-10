import { useRef, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, XCircle } from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

const MOBILE_TABS = ['before', 'after'];

function RejectedCard({ copy }) {
  return (
    <div className="space-y-3 min-w-0">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--stamp-red)] px-3 py-1 text-xs font-semibold text-white">
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{copy.beforeBadge}</span>
      </span>
      <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] break-words">
        {copy.beforeTitle}
      </h3>
      <div className="rounded-2xl border border-red-300 dark:border-red-800 bg-[var(--bg-card)] p-4 text-sm space-y-1.5 shadow-xs">
        <p className="font-mono font-bold text-[var(--stamp-red)] break-words">
          {copy.beforeCode}
        </p>
        <p className="text-[var(--ink-secondary)] leading-relaxed break-words">
          {copy.beforeDesc}
        </p>
      </div>
    </div>
  );
}

function CaughtEarlyCard({ copy }) {
  return (
    <div className="space-y-3 min-w-0">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-teal)] px-3 py-1 text-xs font-semibold text-white dark:text-slate-950">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{copy.afterBadge}</span>
      </span>
      <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] break-words">
        {copy.afterTitle}
      </h3>
      <div className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-4 text-sm space-y-1.5 shadow-xs">
        <p className="font-bold text-[var(--brand-teal)] break-words">
          {copy.afterCode}
        </p>
        <p className="text-[var(--ink-secondary)] leading-relaxed break-words">
          {copy.afterDesc}
        </p>
      </div>
    </div>
  );
}

export default function BeforeAfterSection({ copy }) {
  const [ref, visible] = useInViewReveal();
  const [position, setPosition] = useState(50);
  const [activeTab, setActiveTab] = useState('before');
  const touchStartX = useRef(null);
  const beforeTabRef = useRef(null);
  const afterTabRef = useRef(null);

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextIdx = (idx + 1) % MOBILE_TABS.length;
      const nextTab = MOBILE_TABS[nextIdx];
      setActiveTab(nextTab);
      if (nextTab === 'before') beforeTabRef.current?.focus();
      else afterTabRef.current?.focus();
    }
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== 'number') return;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta < -40) setActiveTab('after');
    else if (delta > 40) setActiveTab('before');
  };

  return (
    <section
      id="before-after"
      ref={ref}
      aria-labelledby="before-after-heading"
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="max-w-2xl mb-8">
        <p className="text-sm sm:text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
          {copy.eyebrow}
        </p>
        <h2
          id="before-after-heading"
          className="mt-2 font-display heading-section font-bold text-[var(--ink-primary)] break-words"
        >
          {copy.title}
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{copy.subtitle}</p>
      </div>

      {/* Mobile (< 768px): Segmented toggle with full-width single panel and natural height */}
      <div className="md:hidden rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] shadow-sm overflow-hidden">
        <div
          role="tablist"
          aria-label="Before and after comparison view"
          className="p-2.5 border-b border-[var(--border-paper)] bg-[var(--bg-subtle)] grid grid-cols-1 gap-2"
        >
          <button
            ref={beforeTabRef}
            id="before-after-tab-before"
            type="button"
            role="tab"
            aria-selected={activeTab === 'before'}
            aria-controls="before-after-panel-before"
            onClick={() => setActiveTab('before')}
            onKeyDown={(e) => handleTabKeyDown(e, 0)}
            className={`min-h-[44px] w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-left flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'before'
                ? 'bg-[var(--stamp-red)] text-white shadow-xs'
                : 'bg-[var(--bg-card)] text-[var(--ink-primary)] border border-[var(--border-paper)]'
            }`}
          >
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="break-words">{copy.beforeBadge}</span>
          </button>

          <button
            ref={afterTabRef}
            id="before-after-tab-after"
            type="button"
            role="tab"
            aria-selected={activeTab === 'after'}
            aria-controls="before-after-panel-after"
            onClick={() => setActiveTab('after')}
            onKeyDown={(e) => handleTabKeyDown(e, 1)}
            className={`min-h-[44px] w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-left flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'after'
                ? 'bg-[var(--brand-teal)] text-white dark:text-slate-950 shadow-xs'
                : 'bg-[var(--bg-card)] text-[var(--ink-primary)] border border-[var(--border-paper)]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="break-words">{copy.afterBadge}</span>
          </button>
        </div>

        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={
            activeTab === 'before'
              ? 'p-5 bg-[var(--stamp-red-soft)]'
              : 'p-5 bg-[var(--brand-teal-soft)]/50'
          }
        >
          {activeTab === 'before' ? (
            <div
              key="panel-before"
              id="before-after-panel-before"
              role="tabpanel"
              aria-labelledby="before-after-tab-before"
              className="animate-tab-enter"
            >
              <RejectedCard copy={copy} />
            </div>
          ) : (
            <div
              key="panel-after"
              id="before-after-panel-after"
              role="tabpanel"
              aria-labelledby="before-after-tab-after"
              className="animate-tab-enter"
            >
              <CaughtEarlyCard copy={copy} />
            </div>
          )}
        </div>
      </div>

      {/* Tablet & Desktop (>= 768px): Draggable comparison slider with grid-driven height */}
      <div className="hidden md:block relative rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] overflow-hidden shadow-sm">
        <div className="relative grid min-h-[260px]">
          {/* Right / Bottom Layer: Caught Before Submission (anchored right with padding) */}
          <div className="col-start-1 row-start-1 p-8 lg:p-10 bg-[var(--brand-teal-soft)]/50 flex items-center justify-end">
            <div className="w-[46%] min-w-[260px] max-w-md pl-4">
              <CaughtEarlyCard copy={copy} />
            </div>
          </div>

          {/* Left / Top Layer: Rejected After Submission (anchored left with padding) */}
          <div
            className="col-start-1 row-start-1 p-8 lg:p-10 bg-[var(--stamp-red-soft)] flex items-center justify-start pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <div className="w-[46%] min-w-[260px] max-w-md pr-4">
              <RejectedCard copy={copy} />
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

        <div className="px-4 py-3 border-t border-[var(--border-paper)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
          <span>
            {copy.sliderHint} ({position}%)
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPosition(85)}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] cursor-pointer"
            >
              {copy.showRejected}
            </button>
            <button
              type="button"
              onClick={() => setPosition(15)}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] cursor-pointer"
            >
              {copy.showCaught}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
