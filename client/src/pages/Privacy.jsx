import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Stamp, Sun } from 'lucide-react';
import { deleteAllMyData } from '../api/applications';
import Navbar from '../components/Navbar';
import { getApiErrorMessage, useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

export default function Privacy() {
  const { isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [deleteAccount, setDeleteAccount] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleDeleteAllData = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!password) {
      setError('Please enter your account password to confirm.');
      return;
    }

    const confirmed = window.confirm(
      deleteAccount
        ? 'Permanently delete ALL your applications, documents, reports, encrypted files, AND your account? This cannot be undone.'
        : 'Permanently delete ALL your applications, documents, reports, and encrypted files? This cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await deleteAllMyData({ password, deleteAccount });
      setPassword('');
      showSuccess(res.message);
      setSuccessMsg(res.message);

      if (res.deleted?.accountDeleted) {
        logout();
        navigate('/login', { replace: true });
      }
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to delete your data.');
      setError(msg);
      showError(msg);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)] text-[var(--ink-primary)]">
      {isAuthenticated ? (
        <Navbar />
      ) : (
        <header className="sticky top-0 z-20 border-b border-[var(--border-paper)] bg-[var(--bg-card)]/95 backdrop-blur-md">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2.5 min-h-[44px]">
              <span className="h-8 w-8 rounded-full border-2 border-[var(--brand-teal)] bg-[var(--brand-teal-soft)] text-[var(--brand-teal)] flex items-center justify-center">
                <Stamp className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-bold">DocuCheck</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] flex items-center justify-center cursor-pointer"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <Link
                to="/login"
                className="min-h-[44px] inline-flex items-center rounded-xl bg-[var(--brand-teal)] px-4 text-sm font-semibold text-white dark:text-slate-950"
              >
                Sign in
              </Link>
            </div>
          </div>
        </header>
      )}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {!isAuthenticated && (
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-teal)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        )}

        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] shadow-xs p-5 sm:p-8">
          <p className="text-sm sm:text-xs font-bold uppercase tracking-wider text-[var(--brand-teal)]">
            Privacy &amp; Data Handling
          </p>
          <h1 className="mt-1 font-display heading-section font-bold">
            How DocuCheck Protects Your Documents
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            DocuCheck is designed with strict data minimization, encryption at rest, and short
            automatic retention. Please use <strong>dummy/sample documents only</strong> when testing
            this demo application.
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4">
              <h2 className="text-base sm:text-sm font-bold">1. What Is Stored</h2>
              <ul className="mt-2 space-y-1.5 text-sm sm:text-xs text-[var(--ink-secondary)] list-disc list-inside">
                <li>
                  Uploaded files are encrypted at rest with <strong>AES-256-GCM</strong> (random
                  12-byte IV per file) under random UUID filenames—original filenames are never
                  saved.
                </li>
                <li>
                  Aadhaar numbers are masked to the last 4 digits (<code>XXXX XXXX 1234</code>)
                  before saving or caching.
                </li>
                <li>Only the latest 5 verification reports are retained per application.</li>
                <li>
                  Resized photos, affidavit drafts, and checklist PDFs are processed strictly in
                  memory and streamed without saving to disk.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4">
              <h2 className="text-base sm:text-sm font-bold">2. Retention Period</h2>
              <ul className="mt-2 space-y-1.5 text-sm sm:text-xs text-[var(--ink-secondary)] list-disc list-inside">
                <li>
                  An automated hourly cleanup job permanently deletes encrypted files, document
                  records, and verification reports older than the configured retention period
                  (default <strong>24 hours</strong>).
                </li>
                <li>
                  Encrypted files on disk are deleted before their database records so no orphaned
                  files remain.
                </li>
                <li>
                  You can also erase all of your stored data immediately at any time using the
                  controls below.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] p-4">
              <h2 className="text-base sm:text-sm font-bold">3. What Is Sent to Google Gemini</h2>
              <ul className="mt-2 space-y-1.5 text-sm sm:text-xs text-[var(--ink-secondary)] list-disc list-inside">
                <li>
                  <strong>Extraction:</strong> When you click <em>Extract details</em>, the
                  decrypted image or PDF is sent inline to Gemini solely to extract structured JSON
                  fields. Photo and signature uploads are never sent to Gemini.
                </li>
                <li>
                  <strong>Explanations:</strong> When generating English/Hindi fix guidance,{' '}
                  <strong>only</strong> non-personal issue metadata (issue code, field name,
                  severity, and document types) is sent—never names, dates of birth, or numbers.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 p-4">
              <h2 className="text-base sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                4. Free-Tier AI Data-Use Caveat
              </h2>
              <p className="mt-2 text-sm sm:text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                When running on a <strong>Google Gemini API free-tier key</strong>, Google&apos;s
                free-tier API terms may allow submitted prompts and images to be logged or used for
                product improvement/human review. For that reason,{' '}
                <strong>never upload real government IDs or personal documents</strong> on a
                free-tier key—use generated dummy documents only.
              </p>
            </div>
          </div>
        </div>

        {isAuthenticated ? (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-red-300 dark:border-red-900 shadow-xs p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-[var(--stamp-red)]">
              Delete All My Data
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Immediately erase all of your applications, documents, reports, and encrypted files
              from DocuCheck. Password confirmation is required.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-4 py-3 text-xs text-[var(--stamp-red)]"
              >
                {error}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200"
              >
                {successMsg}
              </div>
            )}

            <form onSubmit={handleDeleteAllData} className="mt-5 space-y-4 max-w-md" noValidate>
              <div>
                <label
                  htmlFor="delete-password"
                  className="block text-sm font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  Confirm your password
                </label>
                <input
                  id="delete-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)] cursor-pointer min-h-[44px] py-1">
                <input
                  type="checkbox"
                  checked={deleteAccount}
                  onChange={(e) => setDeleteAccount(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[var(--border-paper)]"
                />
                <span>
                  Also permanently delete my user account (you will be signed out immediately).
                </span>
              </label>

              <button
                type="submit"
                disabled={deleting}
                className="min-h-[44px] rounded-xl bg-[var(--stamp-red)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Deleting all data...' : 'Delete All My Data'}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-paper)] p-6 text-sm text-[var(--ink-secondary)]">
            <Link to="/login" className="touch-target-inline font-semibold text-[var(--brand-teal)] hover:underline">
              Sign in
            </Link>{' '}
            to manage your applications or immediately delete all your stored data.
          </div>
        )}
      </main>
    </div>
  );
}
