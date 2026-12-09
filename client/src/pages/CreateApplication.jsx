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
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-6">
          <Link
            to="/applications"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            &larr; Back to Applications
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Create Application Workspace</h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose the target application category and give your workspace a descriptive name.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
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
                      className={`text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">{option.label}</div>
                      <div className="mt-1 text-xs text-slate-600">{option.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-1">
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
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                to="/applications"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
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
