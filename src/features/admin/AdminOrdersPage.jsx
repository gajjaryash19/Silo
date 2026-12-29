import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  PackageOpen,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const STATUSES = [
  'All',
  'Pending',
  'Processing',
  'Accepted',
  'Shipping',
  'Out for Delivery',
  'Delivered',
  'Return Processing',
  'Returned',
  'Cancelled',
  'Rejected',
];

const IN_PROGRESS_SET = new Set(['Pending', 'Processing', 'Accepted', 'Shipping', 'Out for Delivery']);
const RETURN_ISSUE_SET = new Set(['Return Processing', 'Returned', 'Cancelled', 'Rejected']);

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatOrderPayment(method = '') {
  const m = String(method).toLowerCase();
  if (m === 'emi') return 'EMI';
  return formatPaymentMethod(method);
}

function getPaymentTone(paymentStatus = '') {
  const s = String(paymentStatus).toLowerCase();
  if (s.includes('paid') || s.includes('captured') || s.includes('completed')) return 'bg-ok';
  if (s.includes('fail') || s.includes('refund')) return 'bg-danger';
  return 'bg-warn';
}

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/api/admin/orders.php')
      .then((res) => {
        if (active) setOrders(res.orders || []);
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { All: orders.length };
    for (const st of STATUSES) {
      if (st !== 'All') counts[st] = 0;
    }
    for (const o of orders) {
      if (o.status && o.status in counts) counts[o.status] += 1;
      else if (o.status) counts[o.status] = 1;
    }
    return counts;
  }, [orders]);

  const metrics = useMemo(() => {
    let inProgress = 0;
    let delivered = 0;
    let issues = 0;
    let totalValue = 0;
    for (const o of orders) {
      if (IN_PROGRESS_SET.has(o.status)) inProgress += 1;
      if (o.status === 'Delivered') delivered += 1;
      if (RETURN_ISSUE_SET.has(o.status)) issues += 1;
      if (!['Cancelled', 'Rejected', 'Returned'].includes(o.status)) {
        totalValue += Number(o.total_amount) || 0;
      }
    }
    return { total: orders.length, inProgress, delivered, issues, totalValue };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== 'All' && o.status !== status) return false;
      if (!q) return true;
      return (
        String(o.order_id).includes(q) ||
        `#${o.order_id}`.includes(q) ||
        String(o.full_name || '').toLowerCase().includes(q) ||
        String(o.email || '').toLowerCase().includes(q) ||
        String(o.payment_method || '').toLowerCase().includes(q) ||
        String(o.status || '').toLowerCase().includes(q)
      );
    });
  }, [orders, status, search]);

  const hasFilters = status !== 'All' || search.trim().length > 0;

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
            Orders
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Review purchases, verify payments, and manage fulfillment inline.
          </p>
        </div>

        <span className="liquid-pill inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-medium text-ink-muted tabular-nums">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
          <span>
            {filtered.length} {filtered.length === 1 ? 'order' : 'orders'}
            {hasFilters ? ` of ${orders.length}` : ''}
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
            <span>Net order value</span>
            <ShoppingBag className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.35rem,2.2vw,1.75rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : formatINR(metrics.totalValue)}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${metrics.total} total orders`}
          </p>
        </motion.div>

        {[
          {
            label: 'Active fulfillment',
            value: metrics.inProgress,
            sub: 'Pending to out for delivery',
            icon: Clock,
            tone: metrics.inProgress > 0 ? 'text-brand' : 'text-ink',
            filter: 'Processing',
          },
          {
            label: 'Delivered',
            value: metrics.delivered,
            sub: 'Completed purchases',
            icon: CheckCircle2,
            tone: 'text-ok',
            filter: 'Delivered',
          },
          {
            label: 'Returns & cancelled',
            value: metrics.issues,
            sub: 'Flagged for attention',
            icon: RotateCcw,
            tone: metrics.issues > 0 ? 'text-warn' : 'text-ink',
            filter: 'Return Processing',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => setStatus((prev) => (prev === item.filter ? 'All' : item.filter))}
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

      {/* Filter & Ledger Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.14 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        {/* Instant Filter Toolbar */}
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
                placeholder="Search order #, customer, email..."
                aria-label="Filter orders"
                className="h-10.5 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-10 text-[13.5px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
              <AnimatePresence>
                {search && (
                  <motion.button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear filter"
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
                  setStatus('All');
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

          {/* Bouncy Liquid Glass Status Pills */}
          <div
            role="tablist"
            aria-label="Order status filter"
            className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible"
          >
            {STATUSES.map((st) => {
              const active = status === st;
              const count = statusCounts[st] || 0;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatus(st)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="orders-status-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{st}</span>
                  {(st === 'All' || count > 0) && (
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

        {/* Loading State */}
        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-black/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-32 animate-pulse rounded-md bg-black/[0.06]" />
                    <div className="h-3 w-44 animate-pulse rounded-md bg-black/[0.04]" />
                  </div>
                </div>
                <div className="h-5 w-24 animate-pulse rounded-full bg-black/[0.05]" />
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
              <PackageOpen className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              No matching orders
            </p>
            <p className="mt-1 max-w-sm text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing the search query or selecting a different order status.'
                : 'New customer orders will appear here automatically.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatus('All');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all orders
              </button>
            )}
          </motion.div>
        ) : (
          <>
            {/* Desktop Ledger Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((o, idx) => (
                    <motion.tr
                      key={o.order_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.1 }
                          : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.22) }
                      }
                      onClick={() => ws?.openOrder(o.order_id)}
                      className="group cursor-pointer transition-colors hover:bg-canvas/70"
                    >
                      <td className="px-6 py-3.5">
                        <span className="inline-flex rounded-full bg-canvas px-2.5 py-1 text-[12.5px] font-semibold text-ink tabular-nums group-hover:bg-white">
                          #{o.order_id}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[11.5px] font-semibold text-white">
                            {getInitials(o.full_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{o.full_name}</p>
                            <p className="truncate text-[12px] text-ink-muted">{o.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-[13.5px] text-ink-muted tabular-nums">
                        {formatDate(o.order_date, true)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[13.5px] font-medium text-ink">
                          {formatOrderPayment(o.payment_method)}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11.5px] text-ink-muted">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${getPaymentTone(o.payment_status)}`}
                            aria-hidden="true"
                          />
                          {o.payment_status || 'Pending'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right text-[14px] font-semibold text-ink tabular-nums">
                        {formatINR(o.total_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            ws?.openOrder(o.order_id);
                          }}
                          aria-label={`Open order ${o.order_id}`}
                          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-all duration-200 group-hover:bg-black group-hover:text-white"
                        >
                          <ArrowUpRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
                            aria-hidden="true"
                          />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Sculpted Order Cards */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((o) => (
                <button
                  key={o.order_id}
                  type="button"
                  onClick={() => ws?.openOrder(o.order_id)}
                  className="flex w-full cursor-pointer flex-col gap-3 p-4 text-left transition-colors active:bg-canvas"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[11px] font-semibold text-white">
                        {getInitials(o.full_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-ink">
                          #{o.order_id} · {o.full_name}
                        </p>
                        <p className="truncate text-[12px] text-ink-muted tabular-nums">
                          {formatDate(o.order_date, true)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>

                  <div className="flex items-center justify-between gap-3 pl-11.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${getPaymentTone(o.payment_status)}`}
                        aria-hidden="true"
                      />
                      {formatOrderPayment(o.payment_method)} · {o.payment_status || 'Pending'}
                    </span>
                    <span className="font-display text-[15px] font-semibold text-ink tabular-nums">
                      {formatINR(o.total_amount)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </motion.section>
    </div>
  );
}
