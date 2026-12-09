import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (path) =>
    `text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'text-indigo-600 font-semibold'
        : 'text-slate-600 hover:text-indigo-600'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/applications" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
              DC
            </div>
            <span className="text-lg font-bold text-slate-900">DocuCheck</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-5">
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

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-600 hidden md:inline">
            Signed in as <strong className="text-slate-900">{user?.name}</strong>
          </span>
          <button
            type="button"
            onClick={logout}
            className="hidden sm:inline-flex rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Sign out
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="sm:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2.5">
          <div className="text-xs text-slate-500">
            Signed in as <strong className="text-slate-900">{user?.name}</strong>
          </div>
          <nav className="flex flex-col gap-2">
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
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      )}
    </header>
  );
}
