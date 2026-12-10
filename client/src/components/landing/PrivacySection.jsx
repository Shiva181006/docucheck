import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useInViewReveal } from './useInViewReveal';

export default function PrivacySection({ copy }) {
  const [ref, visible] = useInViewReveal();

  return (
    <section
      id="privacy"
      ref={ref}
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 sm:p-10 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-paper)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
              {copy.eyebrow}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
              {copy.title}
            </h2>
          </div>

          <Link
            to="/privacy"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors shrink-0"
          >
            Read full privacy policy
          </Link>
        </div>

        <div
          role="note"
          className="mt-6 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200"
        >
          {copy.notice}
        </div>

        <ul className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {copy.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4 text-sm text-[var(--ink-secondary)]"
            >
              <ShieldCheck
                className="h-5 w-5 shrink-0 text-[var(--brand-teal)] mt-0.5"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
