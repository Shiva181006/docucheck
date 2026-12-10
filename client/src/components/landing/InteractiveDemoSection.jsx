import { useMemo, useState } from 'react';
import { evaluateDemoComparison } from '../../utils/demoCompare';
import { useInViewReveal } from './useInViewReveal';

const PRESETS = [
  {
    label: 'Rajesh Kumar Sharma vs Rajesh K Sharma',
    nameA: 'Rajesh Kumar Sharma',
    nameB: 'Rajesh K Sharma',
    dobA: '05/03/2001',
    dobB: '05/03/2001',
  },
  {
    label: '05/03/2001 vs 03/05/2001',
    nameA: 'Aarav Sharma',
    nameB: 'Aarav Sharma',
    dobA: '05/03/2001',
    dobB: '03/05/2001',
  },
  {
    label: 'Mohan Lal vs Mohanlal',
    nameA: 'Mohan Lal',
    nameB: 'Mohanlal',
    dobA: '14/08/2000',
    dobB: '2000-08-14',
  },
  {
    label: 'Clean Match',
    nameA: 'Priya Patel',
    nameB: 'Ms. Priya Patel',
    dobA: '12/11/2002',
    dobB: '2002-11-12',
  },
];

function statusBadgeStyle(status) {
  if (status === 'exact') {
    return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
  }
  if (status === 'partial') {
    return 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border-amber-300 dark:border-amber-800';
  }
  if (status === 'incomplete') {
    return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700';
  }
  return 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-300 border-red-300 dark:border-red-800';
}

export default function InteractiveDemoSection({ copy }) {
  const [ref, visible] = useInViewReveal();
  const [nameA, setNameA] = useState(PRESETS[0].nameA);
  const [nameB, setNameB] = useState(PRESETS[0].nameB);
  const [dobA, setDobA] = useState(PRESETS[0].dobA);
  const [dobB, setDobB] = useState(PRESETS[0].dobB);

  const result = useMemo(
    () => evaluateDemoComparison({ nameA, nameB, dobA, dobB }),
    [nameA, nameB, dobA, dobB]
  );

  const scoreColor =
    result.readinessScore >= 85
      ? 'bg-emerald-500'
      : result.readinessScore >= 60
        ? 'bg-amber-500'
        : 'bg-[var(--stamp-red)]';

  return (
    <section
      ref={ref}
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-paper)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1 font-display heading-section font-bold text-[var(--ink-primary)]">
              {copy.title}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">{copy.subtitle}</p>
          </div>
          <p className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm sm:text-xs font-semibold text-[var(--ink-primary)]">
            {copy.note}
          </p>
        </div>

        {/* Presets */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-sm sm:text-xs font-semibold text-[var(--ink-secondary)]">
            {copy.presetsLabel}
          </span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setNameA(preset.nameA);
                setNameB(preset.nameB);
                setDobA(preset.dobA);
                setDobB(preset.dobB);
              }}
              className="min-h-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 py-1.5 text-sm sm:text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Inputs + Live Results */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="demo-name-a"
                className="block text-sm sm:text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
              >
                {copy.nameALabel}
              </label>
              <input
                id="demo-name-a"
                type="text"
                value={nameA}
                onChange={(e) => setNameA(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="demo-name-b"
                className="block text-sm sm:text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
              >
                {copy.nameBLabel}
              </label>
              <input
                id="demo-name-b"
                type="text"
                value={nameB}
                onChange={(e) => setNameB(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="demo-dob-a"
                className="block text-sm sm:text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
              >
                {copy.dobALabel}
              </label>
              <input
                id="demo-dob-a"
                type="text"
                value={dobA}
                onChange={(e) => setDobA(e.target.value)}
                placeholder="DD/MM/YYYY"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm font-mono text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="demo-dob-b"
                className="block text-sm sm:text-xs font-semibold text-[var(--ink-secondary)] mb-1.5"
              >
                {copy.dobBLabel}
              </label>
              <input
                id="demo-dob-b"
                type="text"
                value={dobB}
                onChange={(e) => setDobB(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm font-mono text-[var(--ink-primary)]"
              />
            </div>
          </div>

          {/* Live Output Panel */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm sm:text-xs font-bold mb-1.5">
                <span className="text-[var(--ink-secondary)]">{copy.readinessLabel}</span>
                <span className="font-display text-base text-[var(--ink-primary)]">
                  {result.readinessScore}/100
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[var(--border-paper)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${scoreColor}`}
                  style={{ width: `${result.readinessScore}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm sm:text-xs font-semibold text-[var(--ink-secondary)]">Name Check</span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyle(
                    result.nameResult.status
                  )}`}
                >
                  {result.nameResult.label}
                </span>
              </div>
              <p className="mt-1.5 text-sm sm:text-xs text-[var(--ink-secondary)]">
                {result.nameResult.reason}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm sm:text-xs font-semibold text-[var(--ink-secondary)]">DOB Check</span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyle(
                    result.dateResult.status
                  )}`}
                >
                  {result.dateResult.label}
                </span>
              </div>
              <p className="mt-1.5 text-sm sm:text-xs text-[var(--ink-secondary)]">
                {result.dateResult.reason}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
