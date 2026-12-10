import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  APPLICATION_TYPE_OPTIONS,
  deleteApplication,
  fetchApplications,
} from '../api/applications';
import Navbar from '../components/Navbar';
import { getApiErrorMessage, useAuth } from '../context/AuthContext';

const TYPE_LABEL_MAP = Object.fromEntries(
  APPLICATION_TYPE_OPTIONS.map((opt) => [opt.value, opt.label])
);

export default function ApplicationsList() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const list = await fetchApplications();
        if (active) setApplications(list);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load your applications.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (applicationId, title) => {
    const confirmed = window.confirm(
      `Delete "${title}" and all its encrypted documents? This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    setDeletingId(applicationId);
    try {
      await deleteApplication(applicationId);
      setApplications((prev) => prev.filter((item) => item.id !== applicationId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the application.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold">Your Applications</h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Welcome, {user?.name}. Create a workspace for each form submission and upload dummy
              documents securely.
            </p>
          </div>

          <Link
            to="/applications/new"
            className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[var(--brand-teal)] px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] transition-colors shrink-0"
          >
            + New Application
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-4 py-3 text-sm text-[var(--stamp-red)]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] p-12 text-center">
            <div className="h-8 w-8 mx-auto animate-spin rounded-full border-4 border-[var(--brand-teal)] border-t-transparent" />
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">Loading your applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] p-10 text-center shadow-xs">
            <h2 className="font-display text-lg font-bold">No applications yet</h2>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
              Start by creating an application workspace (scholarship, exam, passport, or KYC) and
              uploading dummy documents.
            </p>
            <Link
              to="/applications/new"
              className="mt-6 min-h-[44px] inline-flex items-center rounded-xl bg-[var(--brand-teal)] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] transition-colors"
            >
              Create your first application
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {applications.map((app) => (
              <div
                key={app.id}
                className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] shadow-xs p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-[var(--brand-teal-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-teal)]">
                      {TYPE_LABEL_MAP[app.type] || app.type}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        app.status === 'checked'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-base font-bold line-clamp-2">{app.title}</h2>

                  <p className="mt-2 text-sm sm:text-xs text-[var(--ink-secondary)]">
                    {app.documentCount || 0} of 7 documents uploaded &middot; Created{' '}
                    {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-paper)] flex items-center justify-between gap-2">
                  <Link
                    to={`/applications/${app.id}`}
                    className="min-h-[44px] inline-flex items-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm sm:text-xs font-semibold text-white dark:text-slate-950 hover:bg-[var(--brand-teal-hover)] transition-colors"
                  >
                    Open Workspace
                  </Link>

                  <button
                    type="button"
                    disabled={deletingId === app.id}
                    onClick={() => handleDelete(app.id, app.title)}
                    className="min-h-[44px] rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-3.5 text-sm sm:text-xs font-semibold text-[var(--stamp-red)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {deletingId === app.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
