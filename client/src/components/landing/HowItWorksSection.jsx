import { useInViewReveal } from './useInViewReveal';

export default function HowItWorksSection({ copy }) {
  const [ref, visible] = useInViewReveal(0.2);

  return (
    <section
      id="how-it-works"
      ref={ref}
      className={`border-y border-[var(--border-paper)] bg-[var(--bg-subtle)]/60 reveal-section ${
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

        <div className="relative mt-10">
          {/* Animated connecting line on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-6 left-8 right-8 h-0.5 bg-[var(--border-paper)] overflow-hidden"
          >
            <div
              className="h-full bg-[var(--brand-teal)] origin-left transition-transform duration-1000 ease-out"
              style={{ transform: visible ? 'scaleX(1)' : 'scaleX(0)' }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
            {copy.steps.map((step, idx) => (
              <div
                key={step.title}
                className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-xs"
              >
                <div className="h-11 w-11 rounded-full bg-[var(--brand-teal)] text-white dark:text-slate-950 font-display font-bold text-sm flex items-center justify-center mb-4">
                  0{idx + 1}
                </div>
                <h3 className="text-base font-bold text-[var(--ink-primary)]">{step.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
