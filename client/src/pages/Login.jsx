import { useState } from 'react';
import { Eye, EyeOff, Info } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { getApiErrorMessage, useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/applications';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
          Sign in to DocuCheck
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Verify your application documents before submission
        </p>
      </div>

      {/* Seeded demo account hint (email only; password is never auto-filled) */}
      <div className="mb-5 rounded-2xl border border-[var(--border-paper)] bg-[var(--bg-subtle)] px-4 py-3 text-sm text-[var(--ink-secondary)] flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[var(--brand-teal)] shrink-0 mt-1" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-semibold text-[var(--ink-primary)]">Try the demo account</p>
          <p className="mt-0.5 break-words">
            Seeded demo email:{' '}
            <code className="font-mono text-[var(--brand-teal)] break-all">demo@docucheck.example</code>
          </p>
          <button
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, email: 'demo@docucheck.example' }))}
            className="mt-1 min-h-[44px] min-w-[44px] inline-flex items-center text-sm font-semibold text-[var(--brand-teal)] underline cursor-pointer"
          >
            Fill demo email
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-300 dark:border-red-800 bg-[var(--stamp-red-soft)] px-4 py-3 text-sm text-[var(--stamp-red)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-semibold text-[var(--ink-secondary)] mb-1.5"
          >
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-semibold text-[var(--ink-secondary)] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] pl-3.5 pr-12 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-xl bg-[var(--brand-teal)] px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="touch-target-inline font-semibold text-[var(--brand-teal)] hover:underline">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
