import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APPLICATION_TYPE_OPTIONS, createApplication } from '../api/applications';
import Navbar from '../components/Navbar';
import { getApiErrorMessage } from '../context/AuthContext';

export default function CreateApplication() {
  const navigate = useNavigate();
  const [type, setType] = useState('scholarship');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 2) {
      setError('Please enter an application title (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createApplication({
        type,
        title: title.trim(),
      });
      navigate(`/applications/${created.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <Link
            to="/applications"
            className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-teal)] hover:underline"
          >
            &larr; Back to Applications
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold">Create Application Workspace</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Choose the target application category and give your workspace a descriptive name.
          </p>
        </div>

        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] shadow-xs p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-4 py-3 text-sm text-[var(--stamp-red)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <label className="block text-sm font-semibold text-[var(--ink-secondary)] mb-2">
                Application Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {APPLICATION_TYPE_OPTIONS.map((option) => {
                  const selected = type === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setType(option.value)}
                      className={`min-h-[44px] text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] ring-1 ring-[var(--brand-teal)]'
                          : 'border-[var(--border-paper)] bg-[var(--bg-paper)] hover:border-[var(--brand-teal)]'
                      }`}
                    >
                      <div className="text-base sm:text-sm font-bold text-[var(--ink-primary)]">{option.label}</div>
                      <div className="mt-1 text-sm sm:text-xs text-[var(--ink-secondary)]">
                        {option.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="title"
                className="block text-sm font-semibold text-[var(--ink-secondary)] mb-1.5"
              >
                Application Title
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. State Post-Matric Scholarship 2026"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Link
                to="/applications"
                className="min-h-[44px] inline-flex items-center rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--brand-teal)]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] rounded-xl bg-[var(--brand-teal)] px-5 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Creating...' : 'Create Workspace'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
