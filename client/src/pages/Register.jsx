import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import { getApiErrorMessage, useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/applications" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/applications', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Start checking dummy application documents in minutes
        </p>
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
            htmlFor="name"
            className="block text-sm font-semibold text-[var(--ink-secondary)] mb-1.5"
          >
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Aarav Sharma"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-paper)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)]/60"
          />
        </div>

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
              autoComplete="new-password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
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
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">Minimum 8 characters.</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] w-full rounded-xl bg-[var(--brand-teal)] px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 shadow-sm hover:bg-[var(--brand-teal-hover)] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--ink-secondary)]">
        Already have an account?{' '}
        <Link to="/login" className="touch-target-inline font-semibold text-[var(--brand-teal)] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
