import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  KeyRound,
  Send,
} from 'lucide-react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { api } from '@/services/apiClient';
import { AuthShell } from '@/components/layout/AuthShell';

export function ForgotPasswordPage() {
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sendPhase, setSendPhase] = useState('idle'); // 'idle' | 'flying' | 'sent'
  const [message, setMessage] = useState('');
  const [debugLink, setDebugLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setMessage('');
    setDebugLink('');
    setSubmitting(true);
    setSendPhase('flying');
    try {
      const flightWait = reduceMotion
        ? Promise.resolve()
        : new Promise((resolve) => window.setTimeout(resolve, 480));
      const [res] = await Promise.all([
        api.post('/api/auth/forgot-password.php', { email }),
        flightWait,
      ]);
      setSendPhase('sent');
      setMessage(res.message);
      if (res.debug_link) setDebugLink(res.debug_link);
      window.setTimeout(() => setSendPhase('idle'), 1400);
    } catch (err) {
      setSendPhase('idle');
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      headline="Recover access quickly and safely."
    >
      <Link
        to="/login"
        className="btn-press inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to sign in</span>
      </Link>

      <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink">
        <KeyRound className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </div>

      <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink">
        Forgot password?
      </h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">
        Enter your account email and we will send a secure link to reset your password.
      </p>

      <AnimatePresence>
        {error && (
          <motion.div
            key="fp-error"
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

        {message && (
          <motion.div
            key="fp-status"
            role="status"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={SPRING_GLASS_CARD}
            className="mt-5 rounded-2xl bg-ok-soft px-4 py-3.5 text-[13px] font-medium text-ok"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{message}</p>
            </div>
            {debugLink && (
              <p className="mt-2.5 break-all text-[12px] text-ink">
                Local development only:{' '}
                <a href={debugLink} className="font-semibold text-brand underline">
                  Open reset link
                </a>
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="fp-email" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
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
            className="h-12 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14.5px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
          />
        </div>

        <motion.button
          type="submit"
          disabled={submitting}
          whileTap={reduceMotion ? undefined : { scale: 0.965 }}
          className={`btn-press relative flex min-h-12 w-full items-center justify-center overflow-hidden rounded-full text-[15px] font-semibold text-white transition-colors duration-300 disabled:opacity-70 ${
            sendPhase === 'sent' ? 'bg-ok' : 'bg-brand hover:bg-brand-hover'
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            {sendPhase === 'sent' ? (
              <motion.span
                key="fp-sent"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING_GLASS_BOUNCE}
                className="inline-flex items-center gap-2"
              >
                <Check className="h-4.5 w-4.5" strokeWidth={2.4} aria-hidden="true" />
                <span>Sent</span>
              </motion.span>
            ) : (
              <motion.span
                key="fp-send"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                className="inline-flex items-center gap-2"
              >
                <motion.span
                  animate={
                    sendPhase === 'flying' && !reduceMotion
                      ? {
                          x: [0, -3, 36],
                          y: [0, 2, -26],
                          rotate: [0, -10, 14],
                          scale: [1, 0.94, 0.72],
                          opacity: [1, 1, 0],
                        }
                      : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                  }
                  transition={
                    sendPhase === 'flying'
                      ? { duration: 0.52, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 0.2 }
                  }
                  className="inline-flex"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </motion.span>
                <span>{sendPhase === 'flying' ? 'Sending...' : 'Send reset link'}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </form>
    </AuthShell>
  );
}
