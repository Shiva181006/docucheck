import {
  CheckSquare,
  FileCheck2,
  FileText,
  ImageDown,
  Languages,
  ScanText,
} from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

const FEATURE_ICONS = [
  FileCheck2,
  ScanText,
  Languages,
  FileText,
  ImageDown,
  CheckSquare,
];

function handleSpotlightMove(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
}

export default function FeaturesSection({ copy }) {
  const [ref, visible] = useInViewReveal();

  // Order mapped to asymmetric Bento grid:
  // [0] Large (row-span-2), [1..2] Medium, [3..5] Small
  const items = copy.items;

  return (
    <section
      id="features"
      ref={ref}
      className={`border-t border-[var(--border-paper)] bg-[var(--bg-subtle)]/50 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-display heading-section font-bold text-[var(--ink-primary)]">
            {copy.title}
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
          {/* 1 Large Card */}
          {items[0] && (
            <div
              onPointerMove={handleSpotlightMove}
              className="spotlight-card group md:col-span-2 lg:col-span-6 lg:row-span-2 rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div>
                <div className="h-11 w-11 rounded-2xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center mb-4 transition-transform duration-200 group-hover:scale-110">
                  <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                  {items[0].title}
                </h3>
                <p className="mt-2 text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {items[0].desc}
                </p>
              </div>

              {/* Embedded mini readiness gauge replica */}
              <div className="mt-6 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--ink-secondary)]">Deterministic Score</span>
                  <span className="text-[var(--brand-teal)]">90 / 100</span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--border-paper)] overflow-hidden">
                  <div className="h-full w-[90%] rounded-full bg-[var(--brand-teal)] transition-all duration-500 group-hover:w-full" />
                </div>
                <div className="flex gap-2 text-[11px] font-semibold">
                  <span className="rounded-full bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] px-2 py-0.5">
                    0 Critical
                  </span>
                  <span className="rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5">
                    1 Warning
                  </span>
                  <span className="rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5">
                    2 OK
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 2 Medium Cards */}
          {[items[1], items[2]].map((feat, idx) => {
            if (!feat) return null;
            const Icon = FEATURE_ICONS[idx + 1] || ScanText;
            return (
              <div
                key={feat.title}
                onPointerMove={handleSpotlightMove}
                className="spotlight-card group md:col-span-1 lg:col-span-3 rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="h-10 w-10 rounded-xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center mb-3.5 transition-transform duration-300 group-hover:rotate-6">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}

          {/* 3 Small Cards */}
          {[items[3], items[4], items[5]].map((feat, idx) => {
            if (!feat) return null;
            const Icon = FEATURE_ICONS[idx + 3] || FileText;
            return (
              <div
                key={feat.title}
                onPointerMove={handleSpotlightMove}
                className={`spotlight-card group ${
                  idx === 2 ? 'md:col-span-2' : 'md:col-span-1'
                } lg:col-span-2 rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-xs transition-transform duration-200 hover:-translate-y-0.5`}
              >
                <div className="h-9 w-9 rounded-xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center mb-3 transition-transform duration-200 group-hover:translate-x-1">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base sm:text-sm font-bold text-[var(--ink-primary)]">
                  {feat.title}
                </h3>
                <p className="mt-1 text-sm sm:text-xs text-[var(--ink-secondary)] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
