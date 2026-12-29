import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Clock3,
  LifeBuoy,
  Plus,
  SearchCheck,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const TABS = [
  { id: 'tickets', label: 'Support tickets' },
  { id: 'devices', label: 'Device & warranty' },
  { id: 'checks', label: 'Lookup logs' },
];

const INITIAL_DEVICE = {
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
};

export function AdminSupportPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [tab, setTab] = useState('tickets');
  const [tickets, setTickets] = useState([]);
  const [devices, setDevices] = useState([]);
  const [checks, setChecks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [sendingTicketId, setSendingTicketId] = useState(null);

  const [deviceModal, setDeviceModal] = useState(false);
  const [savingDevice, setSavingDevice] = useState(false);
  const [deviceForm, setDeviceForm] = useState(INITIAL_DEVICE);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const openTicketCount = useMemo(
    () => tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length,
    [tickets]
  );
  const activeWarrantyCount = useMemo(
    () => devices.filter((d) => String(d.warranty_status || '').toLowerCase() === 'active').length,
    [devices]
  );

  const handleReply = async (ticketId, status = 'In Progress') => {
    const body = (replyDrafts[ticketId] || '').trim();
    if (!body) return;
    setSendingTicketId(ticketId);
    try {
      await api.post('/api/admin/support.php', {
        action: 'reply_ticket',
        ticket_id: ticketId,
        body,
        status,
      });
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
      showToast(status === 'Resolved' ? 'Reply sent & resolved' : 'Reply sent', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSendingTicketId(null);
    }
  };

  const handleStatus = async (ticketId, status) => {
    try {
      await api.post('/api/admin/support.php', {
        action: 'update_ticket_status',
        ticket_id: ticketId,
        status,
      });
      showToast(`Ticket marked ${status}`, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    setSavingDevice(true);
    try {
      await api.post('/api/admin/support.php', {
        action: 'register_device',
        ...deviceForm,
      });
      showToast('Device & warranty saved', 'success');
      setDeviceModal(false);
      setDeviceForm(INITIAL_DEVICE);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingDevice(false);
    }
  };

  const handleConfirmDeleteDevice = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/support.php', {
        action: 'delete_device',
        device_id: deleteTarget.device_id,
      });
      showToast('Device removed', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const inputCls =
    'h-10.5 w-full rounded-xl border border-black/[0.1] bg-canvas px-3.5 text-[13.5px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12';

  const tabCounts = {
    tickets: tickets.length,
    devices: devices.length,
    checks: checks.length,
  };

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
            Support &amp; Warranty
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Customer tickets, verified IMEI/serial warranty records, and lookup logs.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={() => setDeviceModal(true)}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          className="inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-ink-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Register device
        </motion.button>
      </motion.div>

      {/* 4-Tile KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.button
          type="button"
          onClick={() => setTab('tickets')}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex cursor-pointer flex-col justify-between rounded-[24px] bg-black p-5 text-left text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)] transition-transform hover:-translate-y-0.5"
        >
          <span className="flex w-full items-center justify-between text-[12px] font-medium text-white/55">
            <span>Open tickets</span>
            <LifeBuoy className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="mt-3">
            <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
              {loading ? '—' : openTicketCount}
            </p>
            <p className="mt-2 text-[11.5px] text-white/45 tabular-nums">
              {loading ? 'Loading...' : `${tickets.length} total conversations`}
            </p>
          </div>
        </motion.button>

        {[
          {
            id: 'tickets',
            label: 'Total tickets',
            value: tickets.length,
            sub: `${tickets.length - openTicketCount} resolved / closed`,
            icon: Clock3,
          },
          {
            id: 'devices',
            label: 'Registered devices',
            value: devices.length,
            sub: `${activeWarrantyCount} active warranties`,
            icon: ShieldCheck,
          },
          {
            id: 'checks',
            label: 'Lookup logs',
            value: checks.length,
            sub: 'IMEI & serial verifications',
            icon: SearchCheck,
          },
        ].map((k, idx) => {
          const Icon = k.icon;
          const active = tab === k.id && k.label !== 'Total tickets';
          return (
            <motion.button
              key={k.label}
              type="button"
              onClick={() => setTab(k.id)}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className={`flex cursor-pointer flex-col justify-between rounded-[24px] border bg-surface p-5 text-left transition-all hover:-translate-y-0.5 ${
                active
                  ? 'border-black shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]'
                  : 'border-black/[0.06] shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)]'
              }`}
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                  {loading ? '—' : k.value}
                </p>
                <p className="mt-2 text-[11.5px] text-ink-muted tabular-nums">
                  {loading ? 'Loading...' : k.sub}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Main Workspace Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        {/* Tab Bar */}
        <div className="border-b border-black/[0.06] p-4 sm:p-5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="support-tab-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                    }`}
                  >
                    {tabCounts[t.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2 py-4">
                <div className="h-4 w-56 animate-pulse rounded-md bg-black/[0.06]" />
                <div className="h-3 w-80 animate-pulse rounded-md bg-black/[0.04]" />
              </div>
            ))}
          </div>
        ) : tab === 'tickets' ? (
          tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                <LifeBuoy className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                No support tickets yet
              </p>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Customer inquiries and warranty claims will thread here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              {tickets.map((t) => {
                const isSending = sendingTicketId === t.ticket_id;
                return (
                  <article key={t.ticket_id} className="space-y-4 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-ink tabular-nums">
                            #{t.ticket_id}
                          </span>
                          <h3 className="font-display text-[16px] font-semibold text-ink">
                            {t.subject}
                          </h3>
                          <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-medium capitalize text-ink-muted">
                            {t.category}
                          </span>
                        </div>
                        <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-muted">
                          <span>
                            {t.customer_name} ({t.customer_email})
                          </span>
                          {t.order_id && (
                            <button
                              type="button"
                              onClick={() => ws?.openOrder(t.order_id)}
                              className="inline-flex cursor-pointer items-center gap-0.5 font-medium text-ink hover:text-brand tabular-nums"
                            >
                              · Order #{t.order_id}
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={t.status} />
                        <select
                          aria-label={`Status for ticket ${t.ticket_id}`}
                          value={t.status}
                          onChange={(e) => handleStatus(t.ticket_id, e.target.value)}
                          className="h-9 rounded-full border border-black/[0.1] bg-canvas pl-3 text-[12.5px] font-medium text-ink focus:border-brand focus:bg-white focus:outline-none"
                        >
                          {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(t.messages || []).map((m) => (
                        <div
                          key={m.message_id}
                          className={`rounded-2xl px-4 py-2.5 text-[13px] ${
                            m.is_staff_reply
                              ? 'ml-0 border border-brand/15 bg-brand-soft/65 sm:ml-6'
                              : 'mr-0 bg-canvas sm:mr-6'
                          }`}
                        >
                          <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-muted tabular-nums">
                            <span className="font-semibold text-ink">{m.sender_name}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                m.is_staff_reply
                                  ? 'bg-black text-white'
                                  : 'bg-black/[0.06] text-ink-muted'
                              }`}
                            >
                              {m.is_staff_reply ? 'Staff' : 'Customer'}
                            </span>
                            <span>· {formatDate(m.created_at, true)}</span>
                          </p>
                          <p className="mt-1 whitespace-pre-line leading-relaxed text-ink">
                            {m.body}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Write a staff reply..."
                        aria-label={`Reply to ticket ${t.ticket_id}`}
                        value={replyDrafts[t.ticket_id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((d) => ({ ...d, [t.ticket_id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleReply(t.ticket_id, 'In Progress');
                          }
                        }}
                        className="h-10 min-w-[200px] flex-1 rounded-full border border-black/[0.08] bg-canvas px-4 text-[13.5px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
                      />
                      <button
                        type="button"
                        disabled={isSending || !(replyDrafts[t.ticket_id] || '').trim()}
                        onClick={() => handleReply(t.ticket_id, 'In Progress')}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 text-[13px] font-semibold text-white transition-colors hover:bg-ink-hover disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        Reply
                      </button>
                      <button
                        type="button"
                        disabled={isSending || !(replyDrafts[t.ticket_id] || '').trim()}
                        onClick={() => handleReply(t.ticket_id, 'Resolved')}
                        className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-ok-soft px-4 text-[13px] font-semibold text-ok transition-colors hover:bg-ok hover:text-white disabled:opacity-40"
                      >
                        Reply &amp; Resolve
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : tab === 'devices' ? (
          devices.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                <Smartphone className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                No registered devices yet
              </p>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Register sold IMEI or serial numbers to power verified warranty checks.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-[13.5px]">
                  <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                    <tr>
                      <th className="px-6 py-3">Identifier</th>
                      <th className="px-4 py-3">Device</th>
                      <th className="px-4 py-3">Owner / Order</th>
                      <th className="px-4 py-3">Warranty</th>
                      <th className="px-6 py-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {devices.map((d) => (
                      <tr key={d.device_id} className="group transition-colors hover:bg-canvas/65">
                        <td className="px-6 py-3.5">
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[12px] font-semibold text-ink group-hover:bg-white">
                            {d.identifier_value}
                          </span>
                          <p className="mt-1 text-[11px] font-medium uppercase text-ink-muted">
                            {d.identifier_type}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-ink">
                            {d.brand_name} {d.model_name}
                          </p>
                          <p className="text-[12px] text-ink-muted">{d.condition}</p>
                        </td>
                        <td className="px-4 py-3.5 text-[12.5px] text-ink-muted">
                          <p>{d.owner_email || '—'}</p>
                          {d.order_id && (
                            <button
                              type="button"
                              onClick={() => ws?.openOrder(d.order_id)}
                              className="inline-flex cursor-pointer items-center gap-0.5 font-medium text-ink hover:text-brand tabular-nums"
                            >
                              Order #{d.order_id}
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={d.warranty_status} />
                          {d.warranty_expiry_date && (
                            <p className="mt-1 text-[11.5px] text-ink-muted tabular-nums">
                              Exp: {formatDate(d.warranty_expiry_date)}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(d)}
                            aria-label={`Remove ${d.identifier_value}`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-black/[0.06] md:hidden">
                {devices.map((d) => (
                  <div key={d.device_id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[12.5px] font-semibold text-ink">
                          {d.identifier_value}
                        </p>
                        <p className="text-[13px] font-medium text-ink">
                          {d.brand_name} {d.model_name}
                        </p>
                        <p className="text-[11.5px] text-ink-muted">
                          {d.identifier_type.toUpperCase()} · {d.condition}
                          {d.owner_email ? ` · ${d.owner_email}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(d)}
                        aria-label={`Remove ${d.identifier_value}`}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={d.warranty_status} />
                      {d.warranty_expiry_date && (
                        <span className="text-[11.5px] text-ink-muted tabular-nums">
                          Exp: {formatDate(d.warranty_expiry_date)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )
        ) : checks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <SearchCheck className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              No lookup logs yet
            </p>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              IMEI and serial number checks from the storefront appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Checked</th>
                    <th className="px-4 py-3">Identifier</th>
                    <th className="px-4 py-3">Type / Luhn</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-6 py-3">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {checks.map((c) => (
                    <tr key={c.check_id} className="transition-colors hover:bg-canvas/65">
                      <td className="px-6 py-3 text-ink-muted tabular-nums">
                        {formatDate(c.checked_at, true)}
                      </td>
                      <td className="px-4 py-3 font-mono font-medium text-ink">
                        {c.identifier_value}
                      </td>
                      <td className="px-4 py-3 uppercase text-ink-muted">
                        {c.identifier_type}
                        {c.luhn_valid !== null && (
                          <span
                            className={`ml-2 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold normal-case ${
                              c.luhn_valid
                                ? 'bg-ok-soft text-ok'
                                : 'bg-danger-soft text-danger'
                            }`}
                          >
                            {c.luhn_valid ? 'Luhn OK' : 'Invalid Luhn'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={c.lookup_source === 'internal_registry' ? 'Active' : 'Pending'}
                        />
                      </td>
                      <td className="px-6 py-3 text-ink-muted">{c.actor_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-black/[0.06] md:hidden">
              {checks.map((c) => (
                <div key={c.check_id} className="space-y-1.5 p-4 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-ink">{c.identifier_value}</span>
                    <StatusBadge
                      status={c.lookup_source === 'internal_registry' ? 'Active' : 'Pending'}
                    />
                  </div>
                  <p className="text-ink-muted tabular-nums">
                    {c.identifier_type.toUpperCase()} · {c.actor_name} · {formatDate(c.checked_at, true)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </motion.section>

      {/* Register Device Modal */}
      <Modal
        open={deviceModal}
        onClose={() => setDeviceModal(false)}
        title="Register device & warranty"
      >
        <form onSubmit={handleRegisterDevice} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Identifier type
              </label>
              <select
                value={deviceForm.identifier_type}
                onChange={(e) =>
                  setDeviceForm((f) => ({ ...f, identifier_type: e.target.value }))
                }
                className={inputCls}
              >
                <option value="imei">IMEI (15 digits)</option>
                <option value="serial">Serial number</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">Condition</label>
              <select
                value={deviceForm.condition}
                onChange={(e) => setDeviceForm((f) => ({ ...f, condition: e.target.value }))}
                className={inputCls}
              >
                <option value="New">New</option>
                <option value="Open-Box">Open-Box</option>
                <option value="Refurbished">Refurbished</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                IMEI / Serial number
              </label>
              <input
                required
                placeholder="356938035643809"
                value={deviceForm.identifier_value}
                onChange={(e) =>
                  setDeviceForm((f) => ({ ...f, identifier_value: e.target.value }))
                }
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">Brand</label>
              <input
                required
                value={deviceForm.brand_name}
                onChange={(e) => setDeviceForm((f) => ({ ...f, brand_name: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">Model name</label>
              <input
                required
                placeholder="iPhone 18 Pro"
                value={deviceForm.model_name}
                onChange={(e) => setDeviceForm((f) => ({ ...f, model_name: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Owner email (optional)
              </label>
              <input
                type="email"
                placeholder="buyer@example.com"
                value={deviceForm.owner_email}
                onChange={(e) => setDeviceForm((f) => ({ ...f, owner_email: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Order ID (optional)
              </label>
              <input
                type="number"
                placeholder="101"
                value={deviceForm.order_id}
                onChange={(e) => setDeviceForm((f) => ({ ...f, order_id: e.target.value }))}
                className={`${inputCls} tabular-nums`}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Warranty start
              </label>
              <input
                type="date"
                value={deviceForm.warranty_start_date}
                onChange={(e) =>
                  setDeviceForm((f) => ({ ...f, warranty_start_date: e.target.value }))
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-ink">
                Warranty expiry
              </label>
              <input
                type="date"
                value={deviceForm.warranty_expiry_date}
                onChange={(e) =>
                  setDeviceForm((f) => ({ ...f, warranty_expiry_date: e.target.value }))
                }
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeviceModal(false)}
              className="min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-black/[0.08]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingDevice}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-black px-5 text-[13.5px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              {savingDevice ? 'Saving...' : 'Save record'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteDevice}
        title="Remove device record?"
        description={`Deletes ${deleteTarget?.brand_name || ''} ${deleteTarget?.model_name || ''} (${deleteTarget?.identifier_value || ''}) from the warranty registry.`}
        confirmLabel="Remove"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
