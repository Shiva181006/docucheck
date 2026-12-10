import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Code2,
  Cpu,
  ExternalLink,
  FlaskConical,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { PROJECT_CONFIG } from '../../config/projectConfig';

const PIPELINE_STEPS = [
  {
    id: 'upload',
    label: 'Upload',
    short: 'Validate MIME + magic bytes',
    detail: 'Multer memory storage verifies JPEG/PNG/PDF magic bytes and enforces a 5 MB limit before touching storage.',
  },
  {
    id: 'encrypt',
    label: 'AES-256-GCM',
    short: 'Unique 12-byte IV per file',
    detail: 'Every file buffer is encrypted in memory with a random 12-byte IV and GCM authTag before writing a random filename.',
  },
  {
    id: 'extract',
    label: 'AI Reads Fields',
    short: 'Gemini extracts JSON + masks Aadhaar',
    detail: 'Gemini Vision reads text fields into strict Zod-validated JSON; Aadhaar numbers are masked to last 4 digits before save.',
  },
  {
    id: 'review',
    label: 'User Confirms',
    short: 'Edit low-confidence fields',
    detail: 'Users inspect highlighted null/low-confidence values and confirm accuracy before any cross-check runs.',
  },
  {
    id: 'compare',
    label: 'Rule Engine',
    short: 'Pure JS fuzzy + date rules',
    detail: 'Zero-LLM deterministic code compares normalized names (Levenshtein + initials), strict dayjs dates, and expiry rules.',
  },
  {
    id: 'report',
    label: 'Report & Fixes',
    short: 'Score + EN/HI guidance + PDFs',
    detail: 'Saves readiness score, fetches issue-code-only EN/HI explanations with static fallbacks, and builds affidavit/checklist PDFs.',
  },
];

const TECH_BADGES = [
  { name: 'React 19', role: 'UI & Router' },
  { name: 'Vite', role: 'Bundler' },
  { name: 'Tailwind CSS', role: 'Styling' },
  { name: 'Node.js', role: 'Runtime' },
  { name: 'Express', role: 'REST API' },
  { name: 'MongoDB', role: 'Mongoose ODM' },
  { name: 'Gemini API', role: 'Vision OCR' },
  { name: 'sharp', role: 'In-memory resize' },
  { name: 'pdf-lib', role: 'PDF drafts' },
  { name: 'Zod', role: 'Schema validation' },
];

export default function UnderTheHoodSection({ copy }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
        }
      },
      { threshold: 0.2 },
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || typeof window === 'undefined') return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % PIPELINE_STEPS.length);
    }, 2400);

    return () => window.clearInterval(timer);
  }, [inView]);

  const currentStep = PIPELINE_STEPS[activeStep];
  const totalTests = PROJECT_CONFIG.tests.serverTests + PROJECT_CONFIG.tests.clientTests;

  const decisions = [
    {
      icon: Cpu,
      title: copy.decisions[0].title,
      body: copy.decisions[0].body,
    },
    {
      icon: Lock,
      title: copy.decisions[1].title,
      body: copy.decisions[1].body,
    },
    {
      icon: ShieldAlert,
      title: copy.decisions[2].title,
      body: copy.decisions[2].body,
    },
    {
      icon: FlaskConical,
      title: `${totalTests} ${copy.decisions[3].titleSuffix}`,
      body: `${PROJECT_CONFIG.tests.serverTests} ${copy.decisions[3].serverLabel} + ${PROJECT_CONFIG.tests.clientTests} ${copy.decisions[3].clientLabel}. ${copy.decisions[3].note}`,
    },
  ];

  return (
    <section
      ref={sectionRef}
      id="under-the-hood"
      aria-labelledby="under-the-hood-heading"
      className="border-t border-[var(--border-paper)] bg-[var(--bg-subtle)]/55 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-paper)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--brand-teal)]">
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              {copy.eyebrow}
            </span>
            <h2
              id="under-the-hood-heading"
              className="mt-3 font-display heading-section font-bold text-[var(--ink-primary)]"
            >
              {copy.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] sm:text-base">
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={PROJECT_CONFIG.links.github}
              target="_blank"
              rel="noreferrer"
              className="btn-shine inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--brand-teal)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-teal-hover)]"
            >
              <span>{copy.githubCta}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Link
              to="/login"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {copy.demoCta}
            </Link>
            <a
              href={PROJECT_CONFIG.links.architecture}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-4 py-2 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--brand-teal)]" aria-hidden="true" />
              <span>{copy.archCta}</span>
            </a>
          </div>
        </div>

        {/* Interactive SVG + Step Pipeline */}
        <div className="mt-8 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              {copy.pipelineTitle}
            </p>
            <span className="text-xs text-[var(--ink-secondary)]">
              {copy.pipelineHint}
            </span>
          </div>

          {/* Desktop SVG Connector Track */}
          <div className="mt-4 hidden lg:block" aria-hidden="true">
            <svg viewBox="0 0 960 28" className="h-7 w-full">
              <line x1="64" y1="14" x2="896" y2="14" stroke="var(--border-paper)" strokeWidth="3" strokeLinecap="round" />
              <line
                x1="64"
                y1="14"
                x2={64 + ((896 - 64) * activeStep) / (PIPELINE_STEPS.length - 1)}
                y2="14"
                stroke="var(--brand-teal)"
                strokeWidth="3"
                strokeLinecap="round"
                style={{ transition: 'x2 350ms ease' }}
              />
              {PIPELINE_STEPS.map((step, idx) => {
                const cx = 64 + ((896 - 64) * idx) / (PIPELINE_STEPS.length - 1);
                const isDone = idx <= activeStep;
                return (
                  <circle
                    key={step.id}
                    cx={cx}
                    cy="14"
                    r={idx === activeStep ? '8' : '6'}
                    fill={isDone ? 'var(--brand-teal)' : 'var(--bg-card)'}
                    stroke={isDone ? 'var(--brand-teal)' : 'var(--border-paper)'}
                    strokeWidth="2.5"
                  />
                );
              })}
            </svg>
          </div>

          <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            {PIPELINE_STEPS.map((step, idx) => {
              const isActive = idx === activeStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  onMouseEnter={() => setActiveStep(idx)}
                  onFocus={() => setActiveStep(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`min-h-[44px] rounded-xl border p-3 text-left transition ${
                    isActive
                      ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)]/50 shadow-sm'
                      : 'border-[var(--border-paper)] bg-[var(--bg-paper)] hover:border-[var(--brand-teal)]/50'
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-teal)]">
                    0{idx + 1}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)]">{step.label}</p>
                  <p className="mt-1 text-sm sm:text-xs leading-snug text-[var(--ink-secondary)]">{step.short}</p>
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="mt-4 rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-4 py-3 text-sm text-[var(--ink-primary)]"
          >
            <span className="font-bold text-[var(--brand-teal)]">{currentStep.label}: </span>
            <span className="text-[var(--ink-secondary)]">{currentStep.detail}</span>
          </div>
        </div>

        {/* Design Decisions Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {decisions.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-3.5 text-base sm:text-sm font-bold text-[var(--ink-primary)]">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-sm sm:text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {card.body}
                </p>
              </article>
            );
          })}
        </div>

        {/* Measured Extraction Accuracy Placeholder */}
        <div className="mt-5 rounded-xl border border-dashed border-[var(--border-paper)] bg-[var(--bg-card)]/70 px-4 py-3 text-sm sm:text-xs text-[var(--ink-secondary)]">
          <strong className="text-[var(--ink-primary)]">{copy.accuracyLabel}:</strong>{' '}
          {PROJECT_CONFIG.measuredMetrics.extractionAccuracy}
        </div>

        {/* Tech Stack Badges (SVG/text only) */}
        <div className="mt-6 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-5">
          <p className="text-sm sm:text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            {copy.stackTitle}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TECH_BADGES.map((badge) => (
              <span
                key={badge.name}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 py-1.5 text-sm sm:text-xs"
              >
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                  <circle cx="5" cy="5" r="4" fill="var(--brand-teal)" />
                </svg>
                <span className="font-semibold text-[var(--ink-primary)]">{badge.name}</span>
                <span className="text-[var(--ink-secondary)]">{badge.role}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
