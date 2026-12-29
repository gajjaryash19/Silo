import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';
import { AuthShell } from '../../components/layout/AuthShell';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [debugLink, setDebugLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDebugLink('');
    setSubmitting(true);
    try {
      const res = await api.post('/api/auth/forgot-password.php', { email });
      setMessage(res.message);
      if (res.debug_link) setDebugLink(res.debug_link);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell headline="Recover access quickly and safely.">
      <Link
        to="/login"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>

      <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.025em] text-ink">
        Forgot password?
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        Enter your account email and we will send a reset link.
      </p>

      {error && (
        <div role="alert" className="mt-5 rounded-[10px] bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger">
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="mt-5 rounded-[10px] bg-ok-soft px-3.5 py-3 text-[13px] font-medium text-ok">
          <p>{message}</p>
          {debugLink && (
            <p className="mt-2 break-all text-[12px] text-ink">
              Local development only:{' '}
              <a href={debugLink} className="font-semibold text-brand underline">
                Open reset link
              </a>
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="fp-email" className="mb-1.5 block text-[13px] font-medium text-ink">
            Email address
          </label>
          <input
            id="fp-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-press flex min-h-[48px] w-full items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting ? 'Sending link...' : 'Send reset link'}
        </button>
      </form>
    </AuthShell>
  );
}
