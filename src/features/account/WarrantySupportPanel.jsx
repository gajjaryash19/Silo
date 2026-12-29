import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Plus, ShieldCheck } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function WarrantySupportPanel() {
  const { showToast } = useToast();
  const [devices, setDevices] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ category: 'warranty', subject: '', body: '' });
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/support.php');
      setDevices(res.devices || []);
      setTickets(res.tickets || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/api/support.php', { action: 'create_ticket', ...form });
      showToast('Support ticket submitted', 'success');
      setShowNew(false);
      setForm({ category: 'warranty', subject: '', body: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticketId) => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body) return;
    try {
      await api.post('/api/support.php', { action: 'reply', ticket_id: ticketId, body });
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      showToast('Reply sent', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <p className="py-10 text-center text-[14px] text-ink-muted">Loading warranty &amp; support records...</p>;
  }

  return (
    <div className="space-y-8">
      {/* Registered Devices */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Warranty &amp; Devices</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-muted">
              Registered IMEI/serial hardware linked to your account.
            </p>
          </div>
          <Link
            to="/imei-checker"
            className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
          >
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            Check IMEI / Serial
          </Link>
        </div>

        {devices.length === 0 ? (
          <p className="mt-4 rounded-[18px] bg-canvas px-5 py-6 text-[13.5px] text-ink-muted">
            No registered devices linked to your account yet. Use the IMEI &amp; Serial Checker anytime for format checks and official brand warranty links.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-[18px] bg-canvas px-5 ring-1 ring-black/[0.05]">
            {devices.map((d) => (
              <li key={d.device_id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-semibold text-ink">
                    {d.brand_name} {d.model_name}
                  </p>
                  <p className="font-mono text-[12px] text-ink-muted">
                    {d.identifier_type.toUpperCase()}: {d.identifier_value}
                  </p>
                  {d.warranty_expiry_date && (
                    <p className="text-[12px] text-ink-muted tabular-nums">
                      Warranty until {formatDate(d.warranty_expiry_date)}
                    </p>
                  )}
                </div>
                <StatusBadge status={d.warranty_status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Support Tickets */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-[18px] font-semibold tracking-[-0.02em] text-ink">
            <MessageSquare className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
            Support &amp; warranty tickets
          </h3>
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-obsidian px-4 text-[13px] font-semibold text-white hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showNew ? 'Cancel' : 'New ticket'}
          </button>
        </div>

        {showNew && (
          <form onSubmit={handleCreate} className="mt-4 space-y-3 rounded-[20px] bg-canvas p-5 ring-1 ring-black/[0.05]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]"
              >
                <option value="warranty">Warranty claim</option>
                <option value="order">Order / Shipping</option>
                <option value="return">Return / Refund</option>
                <option value="gst">GST Invoice</option>
                <option value="product">Product query</option>
                <option value="other">Other</option>
              </select>
              <input
                required
                placeholder="Subject"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] sm:col-span-2"
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Describe your warranty issue or question (include IMEI/serial or Order ID if helpful)..."
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              className="w-full rounded-[10px] border border-line-strong bg-surface p-3 text-[14px]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="btn-press min-h-10 rounded-full bg-brand px-5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit ticket'}
            </button>
          </form>
        )}

        {tickets.length === 0 ? (
          <p className="mt-3 rounded-[18px] bg-canvas px-5 py-6 text-[13.5px] text-ink-muted">
            No support tickets opened yet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {tickets.map((t) => (
              <article key={t.ticket_id} className="rounded-[20px] bg-canvas p-5 ring-1 ring-black/[0.05]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">
                      #{t.ticket_id} · {t.subject}
                    </p>
                    <p className="text-[12px] text-ink-muted capitalize">
                      {t.category} · Updated {formatDate(t.updated_at, true)}
                    </p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>

                <div className="mt-3 space-y-2 border-t border-line pt-3">
                  {t.messages.map((m) => (
                    <div
                      key={m.message_id}
                      className={`rounded-xl px-3.5 py-2.5 text-[13.5px] ${
                        m.is_staff_reply ? 'bg-brand-soft text-ink' : 'bg-surface text-ink'
                      }`}
                    >
                      <p className="text-[11.5px] font-semibold text-ink-muted">
                        {m.is_staff_reply ? `Silo Support (${m.sender_name})` : 'You'} · {formatDate(m.created_at, true)}
                      </p>
                      <p className="mt-0.5 whitespace-pre-line">{m.body}</p>
                    </div>
                  ))}
                </div>

                {t.status !== 'Closed' && (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyDrafts[t.ticket_id] || ''}
                      onChange={(e) => setReplyDrafts((d) => ({ ...d, [t.ticket_id]: e.target.value }))}
                      className="h-10 flex-1 rounded-full border border-line-strong bg-surface px-4 text-[13.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(t.ticket_id)}
                      className="min-h-10 rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
