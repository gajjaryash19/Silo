import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff } from 'lucide-react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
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

const STRENGTH_COLORS = ['', 'bg-danger', 'bg-warn', 'bg-brand', 'bg-ok'];

export function AuthPage({ initialMode }) {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const redirectTo = location.state?.from || '/';

  const resolvedInitial = initialMode || (location.pathname === '/register' ? 'register' : 'login');
  const [mode, setMode] = useState(resolvedInitial);
  const [direction, setDirection] = useState(resolvedInitial === 'register' ? 1 : -1);
  const [hasSwitched, setHasSwitched] = useState(false);

  // Sync mode if navigated directly from outside (e.g., header link / browser history)
  useEffect(() => {
    const next = location.pathname === '/register' ? 'register' : 'login';
    if (next !== mode && (location.pathname === '/login' || location.pathname === '/register')) {
      setDirection(next === 'register' ? 1 : -1);
      setHasSwitched(true);
      setMode(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Keep browser back/forward in sync with silent history.replaceState/pushState switches
  useEffect(() => {
    const onPopState = () => {
      const next = window.location.pathname === '/register' ? 'register' : 'login';
      if (window.location.pathname === '/login' || window.location.pathname === '/register') {
        setDirection(next === 'register' ? 1 : -1);
        setHasSwitched(true);
        setMode(next);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const switchMode = (next) => {
    if (next === mode) return;
    setDirection(next === 'register' ? 1 : -1);
    setHasSwitched(true);
    setMode(next);
    setLoginError('');
    setRegError('');
    const targetPath = next === 'register' ? '/register' : '/login';
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(window.history.state, '', targetPath);
    }
  };

  // Smooth measured height transition for the single morphing card
  const contentRef = useRef(null);
  const [measuredHeight, setMeasuredHeight] = useState('auto');

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return undefined;
    const update = () => {
      const nextH = el.scrollHeight;
      if (nextH > 0) setMeasuredHeight(nextH);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  // Login state
  const loginEmailRef = useRef(null);
  const loginPasswordRef = useRef(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Register state
  const nameRef = useRef(null);
  const regEmailRef = useRef(null);
  const regPwRef = useRef(null);
  const confirmRef = useRef(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [regBusy, setRegBusy] = useState(false);
  const [regError, setRegError] = useState('');

  const strength = useMemo(() => getStrength(regPassword), [regPassword]);
  const mismatch = confirmTouched && confirmPassword && regPassword !== confirmPassword;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim()) {
      setLoginError('Enter your email address.');
      loginEmailRef.current?.focus();
      return;
    }
    if (!loginPassword) {
      setLoginError('Enter your password.');
      loginPasswordRef.current?.focus();
      return;
    }
    setLoginBusy(true);
    try {
      await login(loginEmail, loginPassword, rememberMe);
      showToast('Signed in', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!fullName.trim()) {
      setRegError('Enter your full name.');
      nameRef.current?.focus();
      return;
    }
    if (!regEmail.trim()) {
      setRegError('Enter your email address.');
      regEmailRef.current?.focus();
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters long.');
      regPwRef.current?.focus();
      return;
    }
    if (regPassword !== confirmPassword) {
      setRegError('Passwords do not match.');
      confirmRef.current?.focus();
      return;
    }
    setRegBusy(true);
    try {
      await register(fullName, regEmail, regPassword, phone.trim());
      showToast('Account created — verify your email or phone via OTP in your profile.', 'success');
      navigate('/profile?verify=email', { replace: true });
    } catch (err) {
      setRegError(err.message);
    } finally {
      setRegBusy(false);
    }
  };

  const toggleSlot = (
    <div
      role="tablist"
      aria-label="Authentication mode"
      className="mb-5 grid grid-cols-2 rounded-full border border-black/[0.07] bg-canvas p-1"
    >
      {[
        { id: 'login', label: 'Sign in' },
        { id: 'register', label: 'Create account' },
      ].map((tab) => {
        const active = mode === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => switchMode(tab.id)}
            className={`relative flex min-h-9 cursor-pointer items-center justify-center rounded-full px-3 text-[13px] font-medium transition-colors ${
              active ? 'text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId="auth-mode-pill"
                transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-black shadow-sm"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );

  const slideVariants = {
    enter: (dir) =>
      reduceMotion ? { opacity: 0 } : { opacity: 0, x: dir * 24 },
    center: { opacity: 1, x: 0 },
    exit: (dir) =>
      reduceMotion ? { opacity: 0 } : { opacity: 0, x: -dir * 20 },
  };

  return (
    <AuthShell
      headerSlot={toggleSlot}
      eyebrow={mode === 'login' ? 'Welcome back' : 'New account'}
      headline={
        mode === 'login'
          ? 'Step right back into the showroom.'
          : 'One account for every order and invoice.'
      }
    >
      <motion.div
        animate={hasSwitched && !reduceMotion ? { height: measuredHeight } : undefined}
        transition={SPRING_GLASS_CARD}
        className="-mx-2 overflow-hidden px-2 py-0.5"
      >
        <div ref={contentRef}>
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            {mode === 'login' ? (
              <motion.div
                key="auth-panel-login"
                role="tabpanel"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  reduceMotion
                    ? { duration: 0.14 }
                    : { ...SPRING_GLASS_CARD, opacity: { duration: 0.18 } }
                }
              >
                <h1 className="font-display text-[25px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[26px]">
                  Sign in
                </h1>
                <p className="mt-1 text-[14px] text-ink-muted">
                  Manage orders, returns, GST invoices, and saved devices.
                </p>

                <AnimatePresence>
                  {loginError && (
                    <motion.div
                      key="login-error"
                      role="alert"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={SPRING_GLASS_CARD}
                      className="mt-4 flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-2.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{loginError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleLogin} noValidate className="mt-5 space-y-3.5">
                  <div>
                    <label htmlFor="login-email" className="mb-1 block text-[12px] font-medium text-ink-muted">
                      Email address
                    </label>
                    <input
                      ref={loginEmailRef}
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label htmlFor="login-password" className="text-[12px] font-medium text-ink-muted">
                        Password
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-[12px] font-medium text-brand hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        ref={loginPasswordRef}
                        id="login-password"
                        type={showLoginPw ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-11 w-full rounded-2xl border border-black/10 bg-canvas pl-4 pr-11 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPw((v) => !v)}
                        aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                        className="btn-press absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-black/[0.05] hover:text-ink"
                      >
                        {showLoginPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[13px] text-ink-muted select-none">
                    <span className="relative flex h-4.5 w-4.5 shrink-0 items-center justify-center">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="peer h-4.5 w-4.5 appearance-none rounded-[5px] border border-line-strong bg-surface transition-colors checked:border-brand checked:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      />
                      <Check
                        className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    </span>
                    Keep me signed in for 30 days
                  </label>

                  <motion.button
                    type="submit"
                    disabled={loginBusy}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    className="btn-primary btn-lg group w-full"
                  >
                    <span>{loginBusy ? 'Signing in...' : 'Sign in'}</span>
                    {!loginBusy && (
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </motion.button>
                </form>

                <p className="mt-4 text-center text-[13px] text-ink-muted">
                  New to Silo?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="cursor-pointer font-semibold text-brand hover:underline"
                  >
                    Create an account
                  </button>
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="auth-panel-register"
                role="tabpanel"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  reduceMotion
                    ? { duration: 0.14 }
                    : { ...SPRING_GLASS_CARD, opacity: { duration: 0.18 } }
                }
              >
                <h1 className="font-display text-[25px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[26px]">
                  Create account
                </h1>
                <p className="mt-1 text-[14px] text-ink-muted">
                  Faster checkout, saved wishlist, and return tracking.
                </p>

                <AnimatePresence>
                  {regError && (
                    <motion.div
                      key="reg-error"
                      role="alert"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      transition={SPRING_GLASS_CARD}
                      className="mt-3.5 flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-2.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{regError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleRegister} noValidate className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-name" className="mb-1 block text-[12px] font-medium text-ink-muted">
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
                        className="h-10.5 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none sm:h-11"
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-phone" className="mb-1 block text-[12px] font-medium text-ink-muted">
                        Phone <span className="font-normal text-ink-subtle">(optional)</span>
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="h-10.5 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none sm:h-11"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="mb-1 block text-[12px] font-medium text-ink-muted">
                      Email address
                    </label>
                    <input
                      ref={regEmailRef}
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-10.5 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none sm:h-11"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="reg-password" className="mb-1 block text-[12px] font-medium text-ink-muted">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          ref={regPwRef}
                          id="reg-password"
                          type={showRegPw ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 8 chars"
                          className="h-10.5 w-full rounded-2xl border border-black/10 bg-canvas pl-3.5 pr-10 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none sm:h-11"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPw((v) => !v)}
                          aria-label={showRegPw ? 'Hide password' : 'Show password'}
                          className="btn-press absolute right-0.5 top-0.5 flex h-9.5 w-9.5 items-center justify-center rounded-xl text-ink-muted hover:bg-black/[0.05] hover:text-ink sm:top-1 sm:h-9 sm:w-9"
                        >
                          {showRegPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="reg-confirm" className="mb-1 block text-[12px] font-medium text-ink-muted">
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
                        placeholder="Re-enter"
                        className={`h-10.5 w-full rounded-2xl border bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:bg-surface focus:outline-none sm:h-11 ${
                          mismatch ? 'border-danger focus:border-danger' : 'border-black/10 focus:border-brand'
                        }`}
                      />
                    </div>
                  </div>

                  {regPassword && (
                    <div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((seg) => (
                          <div key={seg} className="h-1.5 overflow-hidden rounded-full bg-surface-sunk">
                            <div
                              className={`h-full w-full origin-left transition-transform duration-200 ${
                                seg <= strength.score ? `${STRENGTH_COLORS[strength.score]} scale-x-100` : 'scale-x-0'
                              }`}
                            />
                          </div>
                        ))}
                      </div>
                      <p className="mt-1 text-[12px] text-ink-muted">
                        Strength: <span className="font-semibold text-ink">{strength.label}</span>
                      </p>
                    </div>
                  )}

                  {mismatch && (
                    <p className="text-[12px] font-medium text-danger">Passwords do not match.</p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={regBusy}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    className="btn-primary btn-lg group w-full"
                  >
                    <span>{regBusy ? 'Creating account...' : 'Create account'}</span>
                    {!regBusy && (
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </motion.button>
                </form>

                <p className="mt-4 text-center text-[13px] text-ink-muted">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="cursor-pointer font-semibold text-brand hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AuthShell>
  );
}
