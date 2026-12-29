import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  PackageOpen,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AvatarInitials } from '@/components/ui/AvatarInitials';
import { SearchField } from '@/components/ui/SearchField';
import { FilterPills } from '@/components/ui/FilterPills';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';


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

        <span className="liquid-pill inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-ink-muted tabular-nums">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
          <span>
            {filtered.length} {filtered.length === 1 ? 'order' : 'orders'}
            {hasFilters ? ` of ${orders.length}` : ''}
          </span>
        </span>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          variant="dark"
          label="Net order value"
          value={formatINR(metrics.totalValue)}
          sub={`${metrics.total} total orders`}
          icon={ShoppingBag}
          loading={loading}
        />
        <StatCard
          label="Active fulfillment"
          value={metrics.inProgress}
          sub="Pending to out for delivery"
          icon={Clock}
          valueClassName={metrics.inProgress > 0 ? 'text-brand' : 'text-ink'}
          loading={loading}
          delay={0.05}
          onClick={() => setStatus((prev) => (prev === 'Processing' ? 'All' : 'Processing'))}
        />
        <StatCard
          label="Delivered"
          value={metrics.delivered}
          sub="Completed purchases"
          icon={CheckCircle2}
          valueClassName="text-ok"
          loading={loading}
          delay={0.095}
          onClick={() => setStatus((prev) => (prev === 'Delivered' ? 'All' : 'Delivered'))}
        />
        <StatCard
          label="Returns & cancelled"
          value={metrics.issues}
          sub="Flagged for attention"
          icon={RotateCcw}
          valueClassName={metrics.issues > 0 ? 'text-warn' : 'text-ink'}
          loading={loading}
          delay={0.14}
          onClick={() => setStatus((prev) => (prev === 'Return Processing' ? 'All' : 'Return Processing'))}
        />
      </div>

      {/* Filter & Ledger Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.14 }}
        className="overflow-hidden rounded-plinth border border-black/[0.06] bg-surface shadow-(--shadow-card)"
      >
        {/* Instant Filter Toolbar */}
        <div className="space-y-3 border-b border-black/[0.06] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search order #, customer, email..."
              ariaLabel="Filter orders"
            />

            {hasFilters && (
              <motion.button
                type="button"
                onClick={() => {
                  setStatus('All');
                  setSearch('');
                }}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 self-start rounded-full bg-canvas px-3.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-black hover:text-white sm:self-auto"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </motion.button>
            )}
          </div>

          {/* Bouncy Liquid Glass Status Pills */}
          <FilterPills
            layoutId="orders-status-pill"
            activeKey={status}
            onChange={setStatus}
            className="no-scrollbar flex gap-1 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible"
            items={STATUSES.map((st) => ({
              key: st,
              label: st,
              count: st === 'All' || (statusCounts[st] || 0) > 0 ? statusCounts[st] || 0 : undefined,
            }))}
          />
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
          <EmptyState
            icon={PackageOpen}
            title="No matching orders"
            description={
              hasFilters
                ? 'Try clearing the search query or selecting a different order status.'
                : 'New customer orders will appear here automatically.'
            }
            action={
              hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setStatus('All');
                    setSearch('');
                  }}
                  className="btn-press inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
                >
                  Show all orders
                </button>
              )
            }
          />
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
                        <span className="inline-flex rounded-full bg-canvas px-2.5 py-1 text-[13px] font-semibold text-ink tabular-nums group-hover:bg-white">
                          #{o.order_id}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <AvatarInitials name={o.full_name} className="bg-black text-white" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{o.full_name}</p>
                            <p className="truncate text-[12px] text-ink-muted">{o.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-[14px] text-ink-muted tabular-nums">
                        {formatDate(o.order_date, true)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-[14px] font-medium text-ink">
                          {formatOrderPayment(o.payment_method)}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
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
                          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-[background-color,color] duration-200 group-hover:bg-black group-hover:text-white"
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
                      <AvatarInitials name={o.full_name} size="sm" className="h-9 w-9 bg-black text-white" />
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
