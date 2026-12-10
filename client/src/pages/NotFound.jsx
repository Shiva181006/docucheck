import { Link } from 'react-router-dom';
import { ArrowLeft, Stamp } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] p-8 text-center shadow-sm">
        <div className="mx-auto h-14 w-14 rounded-full border-2 border-dashed border-[var(--stamp-red)] bg-[var(--stamp-red-soft)] text-[var(--stamp-red)] flex items-center justify-center">
          <Stamp className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[var(--stamp-red)]">
          404 — Page not found
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold">This page doesn&apos;t exist</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          The link may have moved or expired. Return to the DocuCheck home page to continue.
        </p>
        <Link
          to="/"
          className="mt-6 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--brand-teal)] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
      </div>
    </div>
  );
}
