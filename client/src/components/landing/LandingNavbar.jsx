import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Moon, Stamp, Sun, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export default function LandingNavbar({ lang, onToggleLang, copy }) {
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: '#how-it-works', label: copy.howItWorks },
    { href: '#features', label: copy.features },
    { href: '#privacy', label: copy.privacy },
    { href: '#faq', label: copy.faq },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-paper)] bg-[var(--bg-paper)]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 min-h-[44px]">
          <span className="h-9 w-9 rounded-full border-2 border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center">
            <Stamp className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            DocuCheck
          </span>
        </Link>

        <nav aria-label="Landing navigation" className="hidden lg:flex items-center gap-6">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--brand-teal)] transition-colors py-2"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/* English / Hindi toggle */}
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Toggle landing page language"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="hidden sm:flex items-center gap-2">
            {isAuthenticated ? (
              <Link
                to="/applications"
                className="min-h-[44px] inline-flex items-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] transition-colors"
              >
                {copy.openDashboard}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="min-h-[44px] inline-flex items-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors"
                >
                  {copy.login}
                </Link>
                <Link
                  to="/register"
                  className="min-h-[44px] inline-flex items-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] transition-colors"
                >
                  {copy.getStarted}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--ink-primary)] cursor-pointer"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-[var(--border-paper)] bg-[var(--bg-card)] px-4 py-4 space-y-2">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] flex items-center rounded-lg px-3 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="pt-2 border-t border-[var(--border-paper)] flex flex-col sm:hidden gap-2">
            {isAuthenticated ? (
              <Link
                to="/applications"
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] flex items-center justify-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm font-semibold text-white dark:text-slate-950"
              >
                {copy.openDashboard}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] flex items-center justify-center rounded-xl border border-[var(--border-paper)] px-4 text-sm font-semibold text-[var(--ink-primary)]"
                >
                  {copy.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="min-h-[44px] flex items-center justify-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm font-semibold text-white dark:text-slate-950"
                >
                  {copy.getStarted}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
