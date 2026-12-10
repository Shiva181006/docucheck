import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Moon, Stamp, Sun, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (path) =>
    `min-h-[44px] inline-flex items-center text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'text-[var(--brand-teal)] font-semibold'
        : 'text-[var(--ink-secondary)] hover:text-[var(--brand-teal)]'
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border-paper)] bg-[var(--bg-card)]/95 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 min-h-[44px]">
            <span className="h-9 w-9 rounded-full border-2 border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center">
              <Stamp className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
              DocuCheck
            </span>
          </Link>

          <nav aria-label="Workspace navigation" className="hidden sm:flex items-center gap-5">
            <Link to="/applications" className={navLinkClass('/applications')}>
              Applications
            </Link>
            <Link to="/applications/new" className={navLinkClass('/applications/new')}>
              New Application
            </Link>
            <Link to="/privacy" className={navLinkClass('/privacy')}>
              Privacy &amp; Data
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[var(--ink-secondary)] hidden md:inline">
            Signed in as <strong className="text-[var(--ink-primary)]">{user?.name}</strong>
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] flex items-center justify-center text-[var(--ink-primary)] hover:border-[var(--brand-teal)] cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={logout}
            className="hidden sm:inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--brand-teal)] transition-colors cursor-pointer"
          >
            Sign out
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="sm:hidden min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] flex items-center justify-center text-[var(--ink-primary)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="sm:hidden border-t border-[var(--border-paper)] bg-[var(--bg-card)] px-4 py-3 space-y-2">
          <div className="text-xs text-[var(--ink-secondary)]">
            Signed in as <strong className="text-[var(--ink-primary)]">{user?.name}</strong>
          </div>
          <nav aria-label="Mobile workspace navigation" className="flex flex-col gap-1">
            <Link
              to="/applications"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/applications')}
            >
              Applications
            </Link>
            <Link
              to="/applications/new"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/applications/new')}
            >
              New Application
            </Link>
            <Link
              to="/privacy"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass('/privacy')}
            >
              Privacy &amp; Data
            </Link>
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              logout();
            }}
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
          >
            Sign out
          </button>
        </div>
      )}
    </header>
  );
}
