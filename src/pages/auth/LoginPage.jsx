import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTransitionNavigate } from '../../context/RouteTransitionContext';
import { useToast } from '../../context/ToastContext';
import { AuthShell } from '../../components/layout/AuthShell';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your email address.');
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setError('Enter your password.');
      passwordRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password, rememberMe);
      showToast('Signed in', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell headline="Welcome back to the showroom.">
      <h1 className="text-[28px] font-semibold tracking-tight text-ink">Sign in</h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        Manage orders, returns, and checkout details.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-control bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger transition-opacity duration-150"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-medium text-ink">
            Email address
          </label>
          <input
            ref={emailRef}
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-[13px] font-medium text-ink">
              Password
            </label>
            <Link to="/forgot-password" className="inline-flex min-h-11 items-center -my-3 text-[13px] font-medium text-brand hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              ref={passwordRef}
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-3.5 pr-12 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-[4px] text-ink-muted hover:text-ink"
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px] text-ink-muted">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded-[4px] border-line-strong accent-brand"
          />
          Keep me signed in for 30 days
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="btn-press flex min-h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-[14px] text-ink-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
