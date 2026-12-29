import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { SPRING_GLASS_CARD } from '@/utils/animations';
import { api } from '@/services/apiClient';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { AuthShell } from '@/components/layout/AuthShell';

function getStrength(pw) {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['', 'Basic', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] || 'Basic' };
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useTransitionNavigate();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

  const selector = searchParams.get('selector') || '';
  const validator = searchParams.get('validator') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => getStrength(newPassword), [newPassword]);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const barColors = ['', 'bg-danger', 'bg-warn', 'bg-brand', 'bg-ok'];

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
    <AuthShell
      eyebrow="Security update"
      headline="Set a fresh password for your account."
    >
      <Link
        to="/login"
        className="btn-press inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to sign in</span>
      </Link>

      <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink">
        <Lock className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">
        Set a new password
      </h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        Choose a strong password with at least 8 characters.
      </p>

      {(!selector || !validator) && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-2xl bg-warn-soft px-4 py-3 text-[13px] font-medium text-warn"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Missing or invalid reset token.{' '}
            <Link to="/forgot-password" className="font-semibold underline">
              Request a new link
            </Link>
          </span>
        </div>
      )}

      <AnimatePresence>
        {error && (
          <motion.div
            key="rp-error"
            role="alert"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={SPRING_GLASS_CARD}
            className="mt-5 flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-[13px] font-medium text-danger"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="rp-new" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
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
              placeholder="Minimum 8 characters"
              className="h-12 w-full rounded-2xl border border-black/10 bg-canvas pl-4 pr-12 text-[14.5px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="btn-press absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-black/[0.05] hover:text-ink"
            >
              {showPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>
          {newPassword && (
            <div className="mt-2.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((seg) => (
                  <div key={seg} className="h-1.5 overflow-hidden rounded-full bg-surface-sunk">
                    <div
                      className={`h-full w-full origin-left transition-transform duration-200 ${
                        seg <= strength.score ? `${barColors[strength.score]} scale-x-100` : 'scale-x-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-[12px] text-ink-muted">
                Strength: <span className="font-semibold text-ink">{strength.label}</span>
              </p>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="rp-confirm" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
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
            placeholder="Re-enter password"
            className={`h-12 w-full rounded-2xl border bg-canvas px-4 text-[14.5px] text-ink placeholder:text-ink-subtle transition-colors focus:bg-surface focus:outline-none ${
              mismatch ? 'border-danger focus:border-danger' : 'border-black/10 focus:border-brand'
            }`}
          />
          {mismatch && (
            <p className="mt-1.5 text-[12px] font-medium text-danger">Passwords do not match.</p>
          )}
        </div>

        <motion.button
          type="submit"
          disabled={submitting || !selector || !validator}
          whileTap={reduceMotion ? undefined : { scale: 0.965 }}
          className="btn-press group flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          <span>{submitting ? 'Updating...' : 'Reset password'}</span>
          {!submitting && (
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          )}
        </motion.button>
      </form>
    </AuthShell>
  );
}
