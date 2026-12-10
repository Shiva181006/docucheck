import { CalendarX2, ClockAlert, FileWarning, ImageOff } from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

const PROBLEM_ICONS = [FileWarning, CalendarX2, ClockAlert, ImageOff];

export default function ProblemSection({ copy }) {
  const [ref, visible] = useInViewReveal();

  return (
    <section
      ref={ref}
      className={`max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
          {copy.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
          {copy.title}
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {copy.items.map((item, idx) => {
          const Icon = PROBLEM_ICONS[idx] || FileWarning;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-xs"
            >
              <div className="h-10 w-10 rounded-xl bg-[var(--stamp-red-soft)] text-[var(--stamp-red)] flex items-center justify-center mb-4">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--ink-primary)]">{item.title}</h3>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
