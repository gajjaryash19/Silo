import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTransitionNavigate } from '../../context/RouteTransitionContext';
import { useToast } from '../../context/ToastContext';
import { AuthShell } from '../../components/layout/AuthShell';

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

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const pwRef = useRef(null);
  const confirmRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => getStrength(password), [password]);
  const mismatch = confirmTouched && confirmPassword && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) {
      setError('Enter your full name.');
      nameRef.current?.focus();
      return;
    }
    if (!email.trim()) {
      setError('Enter your email address.');
      emailRef.current?.focus();
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      pwRef.current?.focus();
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      confirmRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      await register(fullName, email, password, phone.trim());
      showToast('Account created — verify your email or phone via OTP in your profile.', 'success');
      navigate('/profile?verify=email', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const barColors = ['', 'bg-danger', 'bg-warn', 'bg-brand', 'bg-ok'];

  return (
    <AuthShell headline="One account for every order and invoice.">
      <h1 className="text-[28px] font-semibold tracking-tight text-ink">Create account</h1>
      <p className="mt-1.5 text-[14px] text-ink-muted">
        Faster checkout, saved wishlist, and easy return tracking.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-control bg-danger-soft px-3.5 py-3 text-[13px] font-medium text-danger"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-[13px] font-medium text-ink">
            Full name
          </label>
          <input
            ref={nameRef}
            id="reg-name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ananya Sharma"
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-[13px] font-medium text-ink">
            Email address
          </label>
          <input
            ref={emailRef}
            id="reg-email"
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
          <label htmlFor="reg-phone" className="mb-1.5 block text-[13px] font-medium text-ink">
            Phone number <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id="reg-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1.5 block text-[13px] font-medium text-ink">
            Password
          </label>
          <div className="relative">
            <input
              ref={pwRef}
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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
          {password && (
            <div className="mt-2">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((seg) => (
                  <div key={seg} className="h-1 overflow-hidden rounded-full bg-surface-sunk">
                    <div
                      className={`h-full w-full origin-left transition-transform duration-200 ${
                        seg <= strength.score ? `${barColors[strength.score]} scale-x-100` : 'scale-x-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <p className="mt-1 text-[12px] text-ink-muted">Strength: {strength.label}</p>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="mb-1.5 block text-[13px] font-medium text-ink">
            Confirm password
          </label>
          <input
            ref={confirmRef}
            id="reg-confirm"
            type="password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => setConfirmTouched(true)}
            placeholder="Re-enter password"
            className={`h-11 w-full rounded-[4px] border bg-surface px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:outline-none ${
              mismatch ? 'border-danger focus:border-danger' : 'border-line-strong focus:border-brand'
            }`}
          />
          {mismatch && (
            <p className="mt-1 text-[12px] font-medium text-danger">Passwords do not match.</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-press flex min-h-12 w-full items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-[14px] text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
