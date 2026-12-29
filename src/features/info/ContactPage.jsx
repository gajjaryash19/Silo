import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Mail,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

const SUBJECT_PRESETS = [
  'Order update',
  'Bulk GST quote',
  'Warranty question',
  'EMI & billing',
];

const SELF_SERVE_LINKS = [
  {
    icon: Truck,
    title: 'Order & shipment help',
    body: 'Track live status milestones and courier ETA with your Order ID.',
    to: '/track-order',
    cta: 'Track order',
  },
  {
    icon: ShieldCheck,
    title: 'Warranty & IMEI checks',
    body: 'Validate 15-digit IMEIs, registry records, and official portals.',
    to: '/imei-checker',
    cta: 'IMEI checker',
  },
  {
    icon: Mail,
    title: 'Signed-in ticket support',
    body: 'Open GST or warranty tickets and track replies inside your account.',
    to: '/profile?tab=warranty',
    cta: 'Open tickets',
  },
];

export function ContactPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sendPhase, setSendPhase] = useState('idle'); // 'idle' | 'flying' | 'sent'
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || sendPhase === 'sent') return;
    setError('');
    setSubmitting(true);
    setSendPhase('flying');
    try {
      const flightWait = reduceMotion
        ? Promise.resolve()
        : new Promise((resolve) => window.setTimeout(resolve, 520));
      await Promise.all([api.post('/api/contact.php', form), flightWait]);
      setSendPhase('sent');
      showToast('Message sent to support', 'success');
      window.setTimeout(() => {
        setSent(true);
        setSendPhase('idle');
      }, reduceMotion ? 120 : 850);
    } catch (err) {
      setSendPhase('idle');
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-canvas py-6 sm:py-10 lg:py-12">
      <div className="wrap max-w-5xl space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="max-w-2xl">
          <p className="text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
            Support desk
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            Contact support
          </h1>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
            Questions about orders, GST business purchasing, EMI plans, or warranty verification? Reach our team directly below.
          </p>
        </header>

        {/* Balanced 2-Column Stage */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left — Obsidian Self-Serve Rail */}
          <aside className="relative overflow-hidden rounded-[28px] bg-obsidian p-6 text-white shadow-[0_28px_72px_-36px_rgba(0,0,0,0.45)] sm:p-7 lg:col-span-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,transparent_68%)]"
            />

            <div className="relative flex h-full flex-col">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-white/45">
                Instant answers
              </p>
              <h2 className="mt-1.5 font-display text-[21px] font-semibold tracking-[-0.025em] text-white">
                Self-serve tools
              </h2>

              <div className="mt-5 flex-1 divide-y divide-white/10">
                {SELF_SERVE_LINKS.map(({ icon: Icon, title, body, to, cta }) => (
                  <Link
                    key={title}
                    to={to}
                    className="group flex items-start gap-3.5 py-4 transition-opacity hover:opacity-100"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white/85 transition-colors group-hover:bg-white group-hover:text-ink">
                      <Icon className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[14.5px] font-semibold text-white">{title}</p>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 text-white/45 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-white/60">{body}</p>
                      <span className="mt-1.5 inline-block text-[12px] font-medium text-white/80 group-hover:text-white">
                        {cta}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mt-4 border-t border-white/10 pt-4 text-[12.5px] text-white/50">
                Looking for GST or checkout rules?{' '}
                <Link to="/faq" className="font-medium text-white/85 underline-offset-4 hover:underline">
                  Read the FAQ
                </Link>
              </div>
            </div>
          </aside>

          {/* Right — Sculpted White Message Form */}
          <section className="rounded-[28px] border border-black/[0.06] bg-surface p-6 shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)] sm:p-8 lg:col-span-7">
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div
                  key="contact-sent"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="flex min-h-80 flex-col items-center justify-center py-8 text-center"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-soft text-ok">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 font-display text-[24px] font-semibold tracking-[-0.025em] text-ink">
                    Message received
                  </h2>
                  <p className="mt-2 max-w-sm text-[14.5px] leading-relaxed text-ink-muted">
                    Your inquiry is saved for our support team. We&apos;ll reply at{' '}
                    <strong className="text-ink">{form.email}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setForm((f) => ({ ...f, subject: '', message: '' }));
                    }}
                    className="btn-press mt-7 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
                  >
                    Send another message
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="contact-form"
                  initial={false}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                  onSubmit={handleSubmit}
                  className="space-y-5"
                >
                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                      Direct message
                    </p>
                    <h2 className="mt-1 font-display text-[21px] font-semibold tracking-[-0.025em] text-ink">
                      How can we help?
                    </h2>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.p
                        key="contact-error"
                        role="alert"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, transition: { duration: 0.12 } }}
                        transition={SPRING_GLASS_CARD}
                        className="flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-[13.5px] text-danger"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{error}</span>
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="c-name" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                        Name
                      </label>
                      <input
                        id="c-name"
                        required
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Your name"
                        className="h-12 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="c-email" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                        Email
                      </label>
                      <input
                        id="c-email"
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="h-12 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-subj" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                      Subject
                    </label>
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {SUBJECT_PRESETS.map((preset) => {
                        const active = form.subject === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, subject: preset }))}
                            className={`btn-press rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                              active
                                ? 'bg-ink text-white'
                                : 'bg-canvas text-ink-muted hover:text-ink'
                            }`}
                          >
                            {preset}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      id="c-subj"
                      required
                      value={form.subject}
                      onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                      placeholder="Bulk GST quote, order update, warranty question..."
                      className="h-12 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="c-msg" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                      Message
                    </label>
                    <textarea
                      id="c-msg"
                      rows={5}
                      required
                      minLength={10}
                      value={form.message}
                      onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Include your Order ID or device serial if relevant..."
                      className="w-full rounded-2xl border border-black/10 bg-canvas p-4 text-[14px] leading-relaxed text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <motion.button
                    type="submit"
                    disabled={submitting || sendPhase === 'sent'}
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    className={`btn-press relative inline-flex min-h-12 w-full items-center justify-center overflow-hidden rounded-full px-7 text-[14.5px] font-semibold text-white transition-colors duration-300 sm:w-auto sm:min-w-44 disabled:cursor-default ${
                      sendPhase === 'sent'
                        ? 'bg-ok'
                        : 'bg-brand hover:bg-brand-hover'
                    }`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {sendPhase === 'sent' ? (
                        <motion.span
                          key="btn-sent"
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
                          key="btn-send"
                          initial={{ opacity: 1 }}
                          exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                          className="inline-flex items-center gap-2"
                        >
                          <span className="relative inline-flex h-4.5 w-4.5 items-center justify-center">
                            <motion.span
                              animate={
                                sendPhase === 'flying' && !reduceMotion
                                  ? {
                                      x: [0, -3, 38],
                                      y: [0, 2, -28],
                                      rotate: [0, -10, 14],
                                      scale: [1, 0.94, 0.72],
                                      opacity: [1, 1, 0],
                                    }
                                  : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                              }
                              transition={
                                sendPhase === 'flying'
                                  ? { duration: 0.56, ease: [0.22, 1, 0.36, 1] }
                                  : { duration: 0.2 }
                              }
                              className="inline-flex"
                            >
                              <Send className="h-4 w-4" aria-hidden="true" />
                            </motion.span>
                          </span>
                          <span>{sendPhase === 'flying' ? 'Sending...' : 'Send message'}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </section>
        </div>
      </div>
    </div>
  );
}
