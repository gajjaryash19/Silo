import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, ShieldCheck, Truck } from 'lucide-react';
import { api } from '@/services/apiClient';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function ContactPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/contact.php', form);
      setSent(true);
      showToast('Message sent to support', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap max-w-5xl">
        <header className="max-w-2xl">
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Contact support
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
            Questions about orders, GST business purchasing, EMI plans, or warranty verification? Send us a message directly.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            {[
              { icon: Truck, title: 'Order & shipment help', body: 'Check live status anytime with your Order ID.', to: '/track-order', cta: 'Track order' },
              { icon: ShieldCheck, title: 'Warranty & IMEI checks', body: 'Verify device format, Silo registry records, and official portals.', to: '/imei-checker', cta: 'Open IMEI checker' },
              { icon: Mail, title: 'Signed-in ticket support', body: 'Open warranty or GST tickets and track replies inside your account.', to: '/profile?tab=warranty', cta: 'Go to tickets' },
            ].map(({ icon: Icon, title, body, to, cta }) => (
              <div key={title} className="rounded-plinth bg-surface p-5">
                <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 className="mt-2.5 text-[15px] font-semibold text-ink">{title}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{body}</p>
                <Link to={to} className="mt-2.5 inline-flex text-[13px] font-semibold text-brand hover:underline">
                  {cta}
                </Link>
              </div>
            ))}
          </div>

          <section className="rounded-plinth bg-surface p-6 sm:p-8 lg:col-span-8">
            {sent ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-ok" aria-hidden="true" />
                <h2 className="mt-3 text-[20px] font-semibold text-ink">Message received</h2>
                <p className="mt-2 text-[14px] text-ink-muted">
                  Your inquiry has been saved for our support team. We will get back to you at <strong>{form.email}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setForm((f) => ({ ...f, subject: '', message: '' }));
                  }}
                  className="btn-press mt-6 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <p role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-[13.5px] text-danger">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="c-name" className="mb-1.5 block text-[13px] font-medium text-ink">Name</label>
                    <input
                      id="c-name"
                      required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="h-11 w-full rounded-[4px] border border-line-strong px-3.5 text-[14px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="c-email" className="mb-1.5 block text-[13px] font-medium text-ink">Email</label>
                    <input
                      id="c-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      className="h-11 w-full rounded-[4px] border border-line-strong px-3.5 text-[14px]"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="c-subj" className="mb-1.5 block text-[13px] font-medium text-ink">Subject</label>
                  <input
                    id="c-subj"
                    required
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    placeholder="Bulk GST quote, order update, warranty question..."
                    className="h-11 w-full rounded-[4px] border border-line-strong px-3.5 text-[14px]"
                  />
                </div>
                <div>
                  <label htmlFor="c-msg" className="mb-1.5 block text-[13px] font-medium text-ink">Message</label>
                  <textarea
                    id="c-msg"
                    rows={5}
                    required
                    minLength={10}
                    value={form.message}
                    onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                    className="w-full rounded-[4px] border border-line-strong p-3.5 text-[14px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-press min-h-11 rounded-full bg-brand px-7 text-[14.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send message'}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
