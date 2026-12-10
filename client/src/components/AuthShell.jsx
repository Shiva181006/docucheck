import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Moon, ShieldCheck, Stamp, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const BENEFITS = [
  'Catch name spelling, initial, and DOB day/month swaps before portal rejection.',
  'Files encrypted at rest with AES-256-GCM and auto-deleted after 24 hours.',
  'Download watermarked affidavit drafts, checklists, and resized photos/signatures.',
];

export default function AuthShell({ children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)] grid grid-cols-1 lg:grid-cols-12">
      {/* Desktop Left Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[var(--brand-teal)] text-white dark:text-slate-950 p-10 relative overflow-hidden">
        <div>
          <Link to="/" className="min-h-[44px] inline-flex items-center gap-2.5">
            <span className="h-10 w-10 rounded-full border-2 border-white/60 dark:border-slate-950/40 bg-white/15 flex items-center justify-center">
              <Stamp className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold">DocuCheck</span>
          </Link>

          <h2 className="mt-10 font-display text-3xl font-bold leading-tight">
            Pre-submission checks for Indian government applications.
          </h2>

          <ul className="mt-8 space-y-4 text-sm opacity-95">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Circular Stamp Visual */}
        <div className="mt-10 flex items-center justify-between gap-4 border-t border-white/25 dark:border-slate-950/20 pt-6">
          <div className="flex items-center gap-2 text-xs opacity-90">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dummy documents only for demo use</span>
          </div>

          <div
            aria-hidden="true"
            className="h-20 w-20 rounded-full border-2 border-dashed border-white/70 dark:border-slate-950/50 flex flex-col items-center justify-center -rotate-12 shrink-0"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-[11px] font-extrabold tracking-widest uppercase mt-0.5">
              READY
            </span>
          </div>
        </div>
      </aside>

      {/* Form Panel */}
      <main className="lg:col-span-7 flex flex-col justify-between px-4 sm:px-8 py-6">
        <div className="flex items-center justify-between gap-3 max-w-md w-full mx-auto">
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--brand-teal)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--ink-primary)] cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto my-8">
          {/* Small logo shown on mobile only */}
          <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
            <span className="h-9 w-9 rounded-full border-2 border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center">
              <Stamp className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
              DocuCheck
            </span>
          </div>

          <div className="rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-sm">
            {children}
          </div>
        </div>

        <div className="text-center text-sm text-[var(--ink-secondary)]">
          <Link
            to="/privacy"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 underline hover:text-[var(--brand-teal)]"
          >
            Privacy &amp; Data Policy
          </Link>
        </div>
      </main>
    </div>
  );
}
