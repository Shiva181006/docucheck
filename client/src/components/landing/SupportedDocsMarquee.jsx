import { useState } from 'react';
import { FileText, GraduationCap, Image as ImageIcon, Pause, Play, ShieldCheck } from 'lucide-react';

const DOC_CHIPS = [
  { label: 'Aadhaar (masked last 4)', kind: 'doc', icon: 'shield' },
  { label: '10th Marksheet', kind: 'doc', icon: 'file' },
  { label: '12th Marksheet', kind: 'doc', icon: 'file' },
  { label: 'Income Certificate', kind: 'doc', icon: 'file' },
  { label: 'Caste Certificate', kind: 'doc', icon: 'file' },
  { label: 'Photo (example specs)', kind: 'doc', icon: 'image' },
  { label: 'Signature (example specs)', kind: 'doc', icon: 'image' },
];

const APP_CHIPS = [
  { label: 'Scholarship (rules built-in)', icon: 'cap' },
  { label: 'Exam (example rules)', icon: 'cap' },
  { label: 'Passport (example rules)', icon: 'cap' },
  { label: 'KYC (example rules)', icon: 'cap' },
];

function ChipIcon({ icon }) {
  if (icon === 'shield') return <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-teal)]" aria-hidden="true" />;
  if (icon === 'image') return <ImageIcon className="h-3.5 w-3.5 text-[var(--brand-teal)]" aria-hidden="true" />;
  if (icon === 'cap') return <GraduationCap className="h-3.5 w-3.5 text-[var(--stamp-red)]" aria-hidden="true" />;
  return <FileText className="h-3.5 w-3.5 text-[var(--brand-teal)]" aria-hidden="true" />;
}

export default function SupportedDocsMarquee({ copy }) {
  const [paused, setPaused] = useState(false);

  const allChips = [...DOC_CHIPS, ...APP_CHIPS];

  return (
    <section
      aria-labelledby="supported-docs-heading"
      className="border-y border-[var(--border-paper)] bg-[var(--bg-subtle)]/45 py-10"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand-teal)]">
              {copy.eyebrow}
            </p>
            <h2
              id="supported-docs-heading"
              className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)] sm:text-xl"
            >
              {copy.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-[var(--border-paper)] bg-[var(--bg-card)] px-4 py-1.5 text-sm sm:text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            {paused ? copy.resumeLabel : copy.pauseLabel}
          </button>
        </div>

        <div
          tabIndex={0}
          aria-label="Supported documents and application categories strip"
          className="relative overflow-hidden rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] py-3.5"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setPaused(false);
            }
          }}
        >
          <div className={`marquee-track flex w-max items-center gap-3 px-4 ${paused ? 'is-paused' : ''}`}>
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1}
                className={`marquee-group flex shrink-0 items-center gap-3 ${dupIndex === 1 ? 'marquee-dup' : ''}`}
              >
                {allChips.map((chip) => (
                  <span
                    key={`${dupIndex}-${chip.label}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2 text-sm sm:text-xs font-medium text-[var(--ink-primary)]"
                  >
                    <ChipIcon icon={chip.icon} />
                    <span>{chip.label}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <p className="mt-3 text-sm sm:text-xs text-[var(--ink-secondary)]">
          {copy.note}
        </p>
      </div>
    </section>
  );
}
