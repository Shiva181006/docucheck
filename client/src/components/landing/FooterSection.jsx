import { Link } from 'react-router-dom';
import { ArrowRight, Stamp } from 'lucide-react';
import { PROJECT_CONFIG } from '../../config/projectConfig';

export default function FooterSection({ cta, footer }) {
  return (
    <>
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="rounded-3xl bg-[var(--brand-teal)] text-white dark:text-slate-950 p-8 sm:p-12 text-center shadow-md">
          <h2 className="font-display heading-section font-bold">{cta.title}</h2>
          <p className="mt-2 text-sm sm:text-base opacity-90 max-w-xl mx-auto">{cta.subtitle}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="btn-shine min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 px-5 py-2.5 text-sm font-bold hover:bg-slate-100 transition-colors"
            >
              {cta.primary}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/login"
              className="min-h-[44px] inline-flex items-center rounded-xl border border-white/40 dark:border-slate-950/30 px-5 py-2.5 text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              {cta.secondary}
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border-paper)] bg-[var(--bg-card)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm sm:text-xs text-[var(--ink-secondary)]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Stamp className="h-4 w-4 text-[var(--brand-teal)]" aria-hidden="true" />
            <span className="font-display font-bold text-[var(--ink-primary)]">DocuCheck</span>
            <span>&middot; Built by {PROJECT_CONFIG.authorName}</span>
            <span>&middot; {footer.portfolio}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <Link to="/privacy" className="min-h-[44px] min-w-[44px] inline-flex items-center px-2 hover:text-[var(--brand-teal)]">
              {footer.privacy}
            </Link>
            <a
              href={PROJECT_CONFIG.links.github}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center px-2 hover:text-[var(--brand-teal)]"
            >
              {footer.github}
            </a>
            <a
              href={PROJECT_CONFIG.links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center px-2 hover:text-[var(--brand-teal)]"
            >
              LinkedIn
            </a>
            <a
              href={PROJECT_CONFIG.links.portfolio}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] min-w-[44px] inline-flex items-center px-2 hover:text-[var(--brand-teal)]"
            >
              Portfolio
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
