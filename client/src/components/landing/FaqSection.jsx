import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useInViewReveal } from './useInViewReveal';

export default function FaqSection({ copy }) {
  const [ref, visible] = useInViewReveal();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      ref={ref}
      className={`border-t border-[var(--border-paper)] bg-[var(--bg-subtle)]/50 reveal-section ${
        visible ? 'is-visible' : ''
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="text-center max-w-xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
            {copy.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            {copy.title}
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {copy.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const btnId = `faq-btn-${idx}`;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] overflow-hidden"
              >
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    className="min-h-[52px] w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]/50 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className="px-5 pb-4 text-sm text-[var(--ink-secondary)] leading-relaxed border-t border-[var(--border-paper)] pt-3"
                  >
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
