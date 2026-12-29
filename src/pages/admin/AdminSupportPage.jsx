import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

const TABS = [
  { id: 'tickets', label: 'Support Tickets' },
  { id: 'devices', label: 'Device & Warranty Registry' },
  { id: 'checks', label: 'IMEI / Serial Lookup Logs' },
];

export function AdminSupportPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [devices, setDevices] = useState([]);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState({});

  const [deviceModal, setDeviceModal] = useState(false);
  const [deviceForm, setDeviceForm] = useState({
    identifier_type: 'imei',
    identifier_value: '',
    brand_name: 'Apple',
    model_name: '',
    model_number: '',
    condition: 'New',
    order_id: '',
    owner_email: '',
    purchase_date: '',
    warranty_provider: '',
    warranty_type: 'Manufacturer',
    warranty_start_date: '',
    warranty_expiry_date: '',
    coverage_summary: '1-year official manufacturer hardware warranty.',
    support_url: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/support.php');
      setTickets(res.tickets || []);
      setDevices(res.devices || []);
      setChecks(res.checks || []);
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

  const handleReply = async (ticketId, status = 'In Progress') => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body) return;
    try {
      await api.post('/api/admin/support.php', {
        action: 'reply_ticket',
        ticket_id: ticketId,
        body,
        status,
      });
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      showToast('Reply sent', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleStatus = async (ticketId, status) => {
    try {
      await api.post('/api/admin/support.php', { action: 'update_ticket_status', ticket_id: ticketId, status });
      showToast(`Ticket marked ${status}`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/support.php', {
        action: 'register_device',
        ...deviceForm,
      });
      showToast('Device & warranty saved', 'success');
      setDeviceModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    try {
      await api.post('/api/admin/support.php', { action: 'delete_device', device_id: deviceId });
      showToast('Device removed', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Support &amp; Warranty</h1>
          <p className="text-[14px] text-ink-muted">
            Handle customer tickets, manage verified IMEI/serial warranty records, and inspect lookup logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDeviceModal(true)}
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
        >
          <Plus className="h-4 w-4" /> Register device
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-10 rounded-full px-4 text-[13px] font-medium ${
              tab === t.id ? 'bg-ink text-white' : 'bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-12 text-center text-[14px] text-ink-muted">Loading...</p>
      ) : tab === 'tickets' ? (
        tickets.length === 0 ? (
          <p className="rounded-control border border-line bg-surface p-10 text-center text-[14px] text-ink-muted">
            No support tickets submitted yet.
          </p>
        ) : (
          <div className="space-y-4">
            {tickets.map((t) => (
              <article key={t.ticket_id} className="rounded-control border border-line bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">
                      #{t.ticket_id} · {t.subject}
                    </p>
                    <p className="text-[12.5px] text-ink-muted">
                      {t.customer_name} ({t.customer_email}) · <span className="capitalize">{t.category}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={t.status} />
                    <select
                      value={t.status}
                      onChange={(e) => handleStatus(t.ticket_id, e.target.value)}
                      className="h-9 rounded-full border border-line-strong bg-surface px-3 text-[12.5px]"
                    >
                      {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-3 space-y-2 border-t border-line pt-3">
                  {t.messages.map((m) => (
                    <div
                      key={m.message_id}
                      className={`rounded-lg px-3.5 py-2 text-[13px] ${m.is_staff_reply ? 'bg-brand-soft' : 'bg-canvas'}`}
                    >
                      <p className="text-[11px] font-semibold text-ink-muted">
                        {m.sender_name} {m.is_staff_reply ? '(Staff)' : '(Customer)'} · {formatDate(m.created_at, true)}
                      </p>
                      <p className="mt-0.5 whitespace-pre-line text-ink">{m.body}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Write a staff reply..."
                    value={replyDrafts[t.ticket_id] || ''}
                    onChange={(e) => setReplyDrafts((d) => ({ ...d, [t.ticket_id]: e.target.value }))}
                    className="h-10 min-w-[200px] flex-1 rounded-[4px] border border-line-strong px-3 text-[13.5px]"
                  />
                  <button
                    type="button"
                    onClick={() => handleReply(t.ticket_id, 'In Progress')}
                    className="min-h-10 rounded-full bg-brand px-4 text-[13px] font-semibold text-white"
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReply(t.ticket_id, 'Resolved')}
                    className="min-h-10 rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink"
                  >
                    Reply &amp; Resolve
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : tab === 'devices' ? (
        <div className="overflow-hidden rounded-control border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Identifier</th>
                  <th className="px-4 py-3">Device</th>
                  <th className="px-4 py-3">Owner / Order</th>
                  <th className="px-4 py-3">Warranty</th>
                  <th className="px-5 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {devices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-ink-muted">
                      No devices registered yet. Register sold IMEI/serial numbers to enable verified lookups.
                    </td>
                  </tr>
                ) : (
                  devices.map((d) => (
                    <tr key={d.device_id}>
                      <td className="px-5 py-3">
                        <p className="font-mono text-[12.5px] font-semibold text-ink">{d.identifier_value}</p>
                        <p className="text-[11px] uppercase text-ink-muted">{d.identifier_type}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{d.brand_name} {d.model_name}</p>
                        <p className="text-[12px] text-ink-muted">{d.condition}</p>
                      </td>
                      <td className="px-4 py-3 text-[12.5px] text-ink-muted">
                        {d.owner_email || '—'} {d.order_id ? `· #${d.order_id}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={d.warranty_status} />
                        {d.warranty_expiry_date && (
                          <p className="mt-0.5 text-[11.5px] text-ink-muted tabular-nums">
                            Exp: {formatDate(d.warranty_expiry_date)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteDevice(d.device_id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-control border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Checked</th>
                  <th className="px-4 py-3">Identifier</th>
                  <th className="px-4 py-3">Type / Luhn</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-5 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {checks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-ink-muted">
                      No device checks logged yet.
                    </td>
                  </tr>
                ) : (
                  checks.map((c) => (
                    <tr key={c.check_id}>
                      <td className="px-5 py-3 text-ink-muted tabular-nums">{formatDate(c.checked_at, true)}</td>
                      <td className="px-4 py-3 font-mono text-ink">{c.identifier_value}</td>
                      <td className="px-4 py-3 text-ink-muted uppercase">
                        {c.identifier_type}
                        {c.luhn_valid !== null ? ` · ${c.luhn_valid ? 'OK' : 'Bad Luhn'}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.lookup_source === 'internal_registry' ? 'Active' : 'Pending'} />
                      </td>
                      <td className="px-5 py-3 text-ink-muted">{c.actor_name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={deviceModal} onClose={() => setDeviceModal(false)} title="Register device & warranty">
        <form onSubmit={handleRegisterDevice} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Identifier type</label>
              <select
                value={deviceForm.identifier_type}
                onChange={(e) => setDeviceForm((f) => ({ ...f, identifier_type: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              >
                <option value="imei">IMEI (15 digits)</option>
                <option value="serial">Serial number</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Condition</label>
              <select
                value={deviceForm.condition}
                onChange={(e) => setDeviceForm((f) => ({ ...f, condition: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              >
                <option value="New">New</option>
                <option value="Open-Box">Open-Box</option>
                <option value="Refurbished">Refurbished</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink">IMEI / Serial number</label>
              <input
                required
                value={deviceForm.identifier_value}
                onChange={(e) => setDeviceForm((f) => ({ ...f, identifier_value: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 font-mono text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Brand</label>
              <input
                required
                value={deviceForm.brand_name}
                onChange={(e) => setDeviceForm((f) => ({ ...f, brand_name: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Model name</label>
              <input
                required
                value={deviceForm.model_name}
                onChange={(e) => setDeviceForm((f) => ({ ...f, model_name: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Owner email (optional)</label>
              <input
                type="email"
                value={deviceForm.owner_email}
                onChange={(e) => setDeviceForm((f) => ({ ...f, owner_email: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Order ID (optional)</label>
              <input
                type="number"
                value={deviceForm.order_id}
                onChange={(e) => setDeviceForm((f) => ({ ...f, order_id: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Warranty start</label>
              <input
                type="date"
                value={deviceForm.warranty_start_date}
                onChange={(e) => setDeviceForm((f) => ({ ...f, warranty_start_date: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink">Warranty expiry</label>
              <input
                type="date"
                value={deviceForm.warranty_expiry_date}
                onChange={(e) => setDeviceForm((f) => ({ ...f, warranty_expiry_date: e.target.value }))}
                className="h-10 w-full rounded-[4px] border border-line-strong px-3 text-[13.5px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDeviceModal(false)} className="min-h-10 rounded-full border border-line-strong px-4 text-[13.5px]">
              Cancel
            </button>
            <button type="submit" className="btn-press min-h-10 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-white">
              Save record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
