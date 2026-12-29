import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { AuthShell } from '../../components/layout/AuthShell';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const selector = searchParams.get('selector') || '';
  const validator = searchParams.get('validator') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/api/auth/reset-password.php', {
        selector,
        validator,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast('Password updated', 'success');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell headline="Set a fresh password for your account.">
      <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-ink">Set a new password</h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">Choose at least 8 characters.</p>

      {(!selector || !validator) && (
        <div role="alert" className="mt-5 rounded-[10px] bg-warn-soft px-3.5 py-3 text-[13px] font-medium text-warn">
          Missing or invalid reset token.{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            Request a new link
          </Link>
        </div>
      )}

      {error && (
        <div role="alert" className="mt-5 rounded-[10px] bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="rp-new" className="mb-1.5 block text-[13px] font-medium text-ink">
            New password
          </label>
          <div className="relative">
            <input
              id="rp-new"
              type={showPw ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-3.5 pr-12 text-[14px] text-ink focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-[4px] text-ink-muted hover:text-ink"
            >
              {showPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="rp-confirm" className="mb-1.5 block text-[13px] font-medium text-ink">
            Confirm new password
          </label>
          <input
            id="rp-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !selector || !validator}
          className="btn-press flex min-h-[48px] w-full items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting ? 'Updating...' : 'Reset password'}
        </button>
      </form>
    </AuthShell>
  );
}
