import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Inbox,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const STATUSES = ['all', 'Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];
const ACTIVE_STATES = new Set(['Requested', 'Approved', 'Processing']);
const TERMINAL_STATES = new Set(['Completed', 'Rejected']);
const LOCKED_STATES = new Set(['Completed', 'Rejected', 'Cancelled']);

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminReturnsPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [returns, setReturns] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('Approved');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/returns.php');
      setReturns(res.returns || []);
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

  const statusCounts = useMemo(() => {
    const counts = { all: returns.length };
    for (const s of STATUSES) {
      if (s !== 'all') counts[s] = 0;
    }
    for (const r of returns) {
      if (r.status && r.status in counts) counts[r.status] += 1;
      else if (r.status) counts[r.status] = 1;
    }
    return counts;
  }, [returns]);

  const metrics = useMemo(() => {
    let requested = 0;
    let inProgress = 0;
    let completed = 0;
    let exposure = 0;
    for (const r of returns) {
      if (r.status === 'Requested') requested += 1;
      if (r.status === 'Approved' || r.status === 'Processing') inProgress += 1;
      if (r.status === 'Completed') completed += 1;
      if (ACTIVE_STATES.has(r.status)) exposure += Number(r.total_amount) || 0;
    }
    return { total: returns.length, requested, inProgress, completed, exposure };
  }, [returns]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return returns.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        String(r.return_id).includes(q) ||
        `#${r.return_id}`.includes(q) ||
        String(r.order_id).includes(q) ||
        String(r.user_name || '').toLowerCase().includes(q) ||
        String(r.reason || '').toLowerCase().includes(q) ||
        String(r.comments || '').toLowerCase().includes(q)
      );
    });
  }, [returns, filter, search]);

  const hasFilters = filter !== 'all' || search.trim().length > 0;

  const openModal = (ret) => {
    setSelected(ret);
    setNewStatus(ret.status === 'Requested' ? 'Approved' : ret.status);
    setNotes(ret.admin_notes || '');
  };

  const executeSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.post('/api/admin/returns.php', {
        return_id: selected.return_id,
        status: newStatus,
        admin_notes: notes,
      });
      showToast('Return updated', 'success');
      setConfirmOpen(false);
      setSelected(null);
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubmit = (e) => {
    e.preventDefault();
    if (TERMINAL_STATES.has(newStatus)) {
      setConfirmOpen(true);
      return;
    }
    executeSave();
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
            Returns
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Review replacement claims, approve pickups, and finalize refunds.
          </p>
        </div>

        <span className="liquid-pill inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-medium text-ink-muted tabular-nums">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              metrics.requested > 0 ? 'bg-warn' : 'bg-ok'
            }`}
            aria-hidden="true"
          />
          <span>
            {filtered.length} {filtered.length === 1 ? 'request' : 'requests'}
            {hasFilters ? ` of ${returns.length}` : ''}
          </span>
        </span>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Active exposure</span>
            <RotateCcw className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.35rem,2.2vw,1.75rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : formatINR(metrics.exposure)}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${metrics.total} total claims`}
          </p>
        </motion.div>

        {[
          {
            label: 'Needs review',
            value: metrics.requested,
            sub: 'Awaiting store decision',
            icon: Inbox,
            tone: metrics.requested > 0 ? 'text-warn' : 'text-ink',
            filterKey: 'Requested',
          },
          {
            label: 'In progress',
            value: metrics.inProgress,
            sub: 'Approved & processing',
            icon: Clock,
            tone: metrics.inProgress > 0 ? 'text-brand' : 'text-ink',
            filterKey: 'Processing',
          },
          {
            label: 'Completed',
            value: metrics.completed,
            sub: 'Refunded & closed',
            icon: CheckCircle2,
            tone: 'text-ok',
            filterKey: 'Completed',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => setFilter((prev) => (prev === item.filterKey ? 'all' : item.filterKey))}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.01 }}
              whileTap={reduceMotion ? undefined : { scale: 0.975 }}
              transition={{
                opacity: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                y: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                scale: SPRING_GLASS_BOUNCE,
              }}
              className="flex cursor-pointer flex-col items-start justify-between rounded-[24px] border border-black/[0.06] bg-surface p-5 text-left shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)] transition-colors hover:border-black/[0.14]"
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className={`mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${item.tone}`}>
                {loading ? '—' : item.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[11.5px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Filter & Claims Ledger */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.14 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        <div className="space-y-3 border-b border-black/[0.06] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search return #, order #, customer..."
                aria-label="Search returns"
                className="h-10.5 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-10 text-[13.5px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
              <AnimatePresence>
                {search && (
                  <motion.button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                    transition={SPRING_GLASS_BOUNCE}
                    className="absolute right-2 top-1/2 flex h-6.5 w-6.5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/[0.08] text-ink-muted hover:bg-black hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {hasFilters && (
              <motion.button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 self-start rounded-full bg-canvas px-3.5 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-black hover:text-white sm:self-auto"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </motion.button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Return status filter"
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible"
          >
            {STATUSES.map((s) => {
              const active = filter === s;
              const count = statusCounts[s] || 0;
              const label = s === 'all' ? 'All' : s;
              return (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(s)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="returns-status-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                  {(s === 'all' || count > 0) && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-black/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-36 animate-pulse rounded-md bg-black/[0.06]" />
                    <div className="h-3 w-48 animate-pulse rounded-md bg-black/[0.04]" />
                  </div>
                </div>
                <div className="h-8 w-20 animate-pulse rounded-full bg-black/[0.05]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_SETTLE}
            className="flex flex-col items-center justify-center px-6 py-16 text-center"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <RotateCcw className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              No return requests found
            </p>
            <p className="mt-1 max-w-sm text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing the search query or selecting another status pill.'
                : 'Customer return and replacement claims will show up here.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all returns
              </button>
            )}
          </motion.div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Return / Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((r, idx) => (
                    <motion.tr
                      key={r.return_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.1 }
                          : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.22) }
                      }
                      onClick={() => openModal(r)}
                      className="group cursor-pointer transition-colors hover:bg-canvas/70"
                    >
                      <td className="px-6 py-3.5 tabular-nums">
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[12.5px] font-semibold text-ink group-hover:bg-white">
                            #{r.return_id}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ws?.openOrder(r.order_id);
                            }}
                            className="inline-flex cursor-pointer items-center gap-0.5 text-[11.5px] font-medium text-ink-muted hover:text-brand"
                          >
                            Order #{r.order_id}
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[11.5px] font-semibold text-white">
                            {getInitials(r.user_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{r.user_name}</p>
                            <p className="text-[12px] text-ink-muted tabular-nums">
                              {formatDate(r.created_at)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5">
                        <p className="truncate font-medium text-ink">{r.reason}</p>
                        {r.comments && (
                          <p className="truncate text-[12px] text-ink-muted">{r.comments}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                        {formatINR(r.total_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <motion.button
                          type="button"
                          onClick={() => openModal(r)}
                          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                          className="inline-flex min-h-8.5 cursor-pointer items-center gap-1.5 rounded-full bg-canvas px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
                        >
                          {LOCKED_STATES.has(r.status) ? (
                            <>
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              View
                            </>
                          ) : (
                            <>
                              <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                              Manage
                            </>
                          )}
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((r) => (
                <button
                  key={r.return_id}
                  type="button"
                  onClick={() => openModal(r)}
                  className="flex w-full cursor-pointer flex-col gap-3 p-4 text-left transition-colors active:bg-canvas"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[11px] font-semibold text-white">
                        {getInitials(r.user_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-ink tabular-nums">
                          #{r.return_id} · {r.user_name}
                        </p>
                        <p className="text-[12px] text-ink-muted tabular-nums">
                          Order #{r.order_id} · {formatDate(r.created_at)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>

                  <p className="pl-11.5 text-[13px] text-ink-muted line-clamp-2">{r.reason}</p>

                  <div className="flex items-center justify-between gap-3 pl-11.5">
                    <span className="text-[12px] font-medium text-brand">
                      {LOCKED_STATES.has(r.status) ? 'View claim' : 'Manage claim'}
                    </span>
                    <span className="font-display text-[15px] font-semibold text-ink tabular-nums">
                      {formatINR(r.total_amount)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </motion.section>

      {/* Manage Return Modal */}
      <Modal
        open={Boolean(selected) && !confirmOpen}
        onClose={() => setSelected(null)}
        title={`Return #${selected?.return_id} · Order #${selected?.order_id}`}
        maxWidth="max-w-xl"
      >
        {selected && (
          <form onSubmit={handleSaveSubmit} className="space-y-4">
            <div className="space-y-2 rounded-2xl bg-canvas p-4 text-[13.5px] text-ink-muted">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink">{selected.user_name}</span>
                <span className="font-display text-[15px] font-semibold text-ink tabular-nums">
                  {formatINR(selected.total_amount)}
                </span>
              </div>
              <p>
                <strong className="text-ink">Reason:</strong> {selected.reason}
              </p>
              {selected.comments && (
                <p>
                  <strong className="text-ink">Customer note:</strong> {selected.comments}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  const oid = selected.order_id;
                  setSelected(null);
                  ws?.openOrder(oid);
                }}
                className="inline-flex cursor-pointer items-center gap-1 pt-1 text-[12.5px] font-semibold text-brand hover:underline"
              >
                Open order #{selected.order_id}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {LOCKED_STATES.has(selected.status) ? (
              <div className="flex items-center gap-2.5 rounded-2xl bg-surface-sunk px-4 py-3 text-[13.5px] text-ink-muted">
                <Lock className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                <span>
                  This return request is <strong className="text-ink">{selected.status}</strong> and locked.
                  {selected.admin_notes ? ` Note: ${selected.admin_notes}` : ''}
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label htmlFor="ar-status" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                    Update status
                  </label>
                  <select
                    id="ar-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
                  >
                    {['Requested', 'Approved', 'Processing', 'Completed', 'Rejected'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ar-notes" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                    Store notes
                  </label>
                  <textarea
                    id="ar-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Pickup schedule, inspection findings, refund reference..."
                    className="w-full rounded-2xl border border-black/10 bg-canvas p-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Update return'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeSave}
        title={`Mark return #${selected?.return_id} as ${newStatus}?`}
        description={
          newStatus === 'Completed'
            ? 'Finalizes the return, updates the order status to Returned, and marks the payment as Refunded.'
            : 'Rejecting closes this return request permanently.'
        }
        confirmLabel={`Confirm ${newStatus}`}
        tone="danger"
        busy={saving}
      />
    </div>
  );
}
