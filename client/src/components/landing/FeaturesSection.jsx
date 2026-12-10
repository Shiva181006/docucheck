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
  ScanText,
  FileCheck2,
  Languages,
  FileText,
  ImageDown,
  CheckSquare,
];

export default function FeaturesSection({ copy }) {
  const [ref, visible] = useInViewReveal();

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
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            {copy.title}
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {copy.items.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx] || FileCheck2;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 shadow-xs"
              >
                <div className="h-10 w-10 rounded-xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[var(--ink-primary)]">{feat.title}</h3>
                <p className="mt-2 text-sm text-[var(--ink-secondary)] leading-relaxed">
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
