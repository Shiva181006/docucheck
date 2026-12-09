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
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Your Applications</h1>
            <p className="mt-1 text-sm text-slate-600">
              Welcome, {user?.name}. Create a workspace for each form submission and upload your
              documents securely.
            </p>
          </div>

          <Link
            to="/applications/new"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            + New Application
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <div className="h-8 w-8 mx-auto animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-600">Loading your applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">No applications yet</h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
              Start by creating an application workspace (such as a state scholarship, exam,
              passport, or KYC) and uploading your documents.
            </p>
            <Link
              to="/applications/new"
              className="mt-6 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Create your first application
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {applications.map((app) => (
              <div
                key={app.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {TYPE_LABEL_MAP[app.type] || app.type}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        app.status === 'checked'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <h2 className="mt-3 text-base font-semibold text-slate-900 line-clamp-2">
                    {app.title}
                  </h2>

                  <p className="mt-2 text-xs text-slate-500">
                    {app.documentCount || 0} of 7 documents uploaded &middot; Created{' '}
                    {new Date(app.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    to={`/applications/${app.id}`}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                  >
                    Open Workspace
                  </Link>

                  <button
                    type="button"
                    disabled={deletingId === app.id}
                    onClick={() => handleDelete(app.id, app.title)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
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
