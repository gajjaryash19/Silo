import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  MessageSquareQuote,
  Package,
  RotateCcw,
  ShoppingBag,
  Tags,
  Users,
  Warehouse,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SPRING_SETTLE = { type: 'spring', stiffness: 300, damping: 30, mass: 0.88 };

function useAnimatedCount(target, active, duration = 760) {
  const reduceMotion = useReducedMotion();
  const numericTarget = Number(target) || 0;
  const [value, setValue] = useState(reduceMotion ? numericTarget : 0);

  useEffect(() => {
    if (!active) return undefined;
    if (reduceMotion) {
      setValue(numericTarget);
      return undefined;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(numericTarget * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setValue(numericTarget);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, active, duration, reduceMotion]);

  return value;
}

function CountNumber({ value, active, formatter }) {
  const animated = useAnimatedCount(value, active);
  const rounded = formatter ? animated : Math.round(animated);
  return <>{formatter ? formatter(rounded) : rounded.toLocaleString('en-IN')}</>;
}

export function AdminDashboardPage() {
  const { hasPermission } = useAuth();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hoveredBar, setHoveredBar] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/api/admin/dashboard.php')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats || {};
  const recentOrders = data?.recent_orders || [];
  const hasRevenue = stats.revenue !== null && stats.revenue !== undefined;
  const pendingReturns = Number(stats.pending_returns) || 0;
  const pendingReviews = Number(stats.pending_reviews) || 0;
  const lowStock = Number(stats.low_stock_count) || 0;
  const outOfStock = Number(stats.out_of_stock_count) || 0;
  const reservedUnits = Number(stats.reserved_units) || 0;
  const attentionTotal = Math.max(lowStock + outOfStock + reservedUnits, 1);
  const hasAttention = lowStock + outOfStock + reservedUnits > 0;

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  // Real chart series derived strictly from the latest orders returned by /api/admin/dashboard.php
  const orderBars = useMemo(() => {
    if (!recentOrders.length) return [];
    const chronological = [...recentOrders].reverse();
    const maxVal = Math.max(...chronological.map((o) => Number(o.total_amount) || 0), 1);
    return chronological.map((o) => ({
      id: o.order_id,
      label: `#${o.order_id}`,
      customer: o.full_name,
      dateLabel: formatDate(o.order_date, true),
      amount: Number(o.total_amount) || 0,
      status: o.status,
      heightPct: Math.max(16, Math.round(((Number(o.total_amount) || 0) / maxVal) * 100)),
    }));
  }, [recentOrders]);

  const recentTotal = useMemo(
    () => recentOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0),
    [recentOrders]
  );

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading overview">
        <div className="space-y-2">
          <div className="h-8 w-44 animate-pulse rounded-xl bg-black/[0.06]" />
          <div className="h-4 w-72 animate-pulse rounded-lg bg-black/[0.04]" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-72 animate-pulse rounded-[28px] bg-black/[0.12] lg:col-span-7" />
          <div className="h-72 animate-pulse rounded-[28px] bg-black/[0.05] lg:col-span-5" />
        </div>
        <div className="h-24 animate-pulse rounded-[24px] bg-black/[0.04]" />
        <div className="h-72 animate-pulse rounded-[26px] bg-black/[0.04]" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-[22px] bg-danger-soft p-5 text-[14px] font-medium text-danger">
        {error}
      </div>
    );
  }

  const activeBar = hoveredBar !== null ? orderBars[hoveredBar] : null;
  const ready = Boolean(data);

  const secondaryMetrics = [
    { label: 'Products', value: stats.products ?? 0, icon: Package, section: 'products', perm: 'products.manage' },
    { label: 'Orders', value: stats.orders ?? 0, icon: ShoppingBag, section: 'orders', perm: 'orders.manage' },
    { label: 'Users', value: stats.users ?? 0, icon: Users, section: 'users', perm: 'users.view' },
    { label: 'Brands', value: stats.brands ?? 0, icon: Tags, section: 'brands', perm: 'brands.manage' },
    {
      label: 'Low stock',
      value: lowStock,
      icon: Warehouse,
      action: () => ws?.openInventory('low_stock'),
      perm: 'inventory.manage',
      tone: lowStock > 0 ? 'warn' : 'neutral',
    },
    {
      label: 'Reserved units',
      value: reservedUnits,
      icon: AlertTriangle,
      action: () => ws?.openInventory('reserved'),
      perm: 'inventory.manage',
      tone: reservedUnits > 0 ? 'brand' : 'neutral',
    },
  ];

  const queueCards = [
    {
      key: 'returns',
      label: 'Pending returns',
      value: pendingReturns,
      icon: RotateCcw,
      cta: 'Review',
      perm: 'returns.manage',
      action: () => ws?.openSection('returns'),
      activeTone: 'border-warn/30 bg-warn-soft/75 hover:bg-warn-soft',
      dotColor: 'bg-warn',
    },
    {
      key: 'reviews',
      label: 'Pending reviews',
      value: pendingReviews,
      icon: MessageSquareQuote,
      cta: 'Moderate',
      perm: 'reviews.moderate',
      action: () => ws?.openSection('reviews'),
      activeTone: 'border-brand/25 bg-brand-soft/80 hover:bg-brand-soft',
      dotColor: 'bg-brand',
    },
  ];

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
          <p className="text-[12px] font-medium text-ink-subtle tabular-nums">{todayLabel}</p>
          <h1 className="mt-1 font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
            Overview
          </h1>
        </div>

        {hasPermission('reports.export') && (
          <motion.button
            type="button"
            onClick={() => ws?.openSection('reports')}
            whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={SPRING_GLASS_BOUNCE}
            className="liquid-pill inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white"
          >
            <span>Reports &amp; CSV</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </motion.button>
        )}
      </motion.div>

      {/* Primary Hero Bento */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Monolithic Pure-Black Revenue Terminal */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.992 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_SETTLE}
          className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-black p-6 text-white shadow-[0_28px_68px_-34px_rgba(0,0,0,0.58)] sm:p-8 lg:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[12.5px] font-medium text-white/55">
                <span>{hasRevenue ? 'Net revenue' : 'Active catalogue'}</span>
                {hasRevenue && (
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                )}
              </p>
              <p className="mt-2.5 font-display text-[clamp(2.1rem,3.8vw,3.1rem)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
                {hasRevenue ? (
                  <CountNumber value={stats.revenue} active={ready} formatter={formatINR} />
                ) : (
                  <>
                    <CountNumber value={stats.products ?? 0} active={ready} /> devices
                  </>
                )}
              </p>
              <p className="mt-2.5 max-w-md text-[12.5px] leading-relaxed text-white/46">
                {hasRevenue
                  ? 'Active orders excluding cancelled, rejected, and returned totals.'
                  : 'Revenue and order records are scoped to Admin and Order & Support roles.'}
              </p>
            </div>

            {hasPermission('orders.manage') && (
              <motion.button
                type="button"
                onClick={() => ws?.openSection('orders')}
                whileHover={reduceMotion ? undefined : { y: -1, scale: 1.03 }}
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                transition={SPRING_GLASS_BOUNCE}
                className="group inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-white/[0.16]"
              >
                <span>Open orders</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </motion.button>
            )}
          </div>

          {/* Animated Institutional Order-Value Bar Chart */}
          {hasRevenue && orderBars.length > 0 ? (
            <div className="mt-7 border-t border-white/10 pt-5">
              <div className="mb-4 flex min-h-5 items-center justify-between gap-3 text-[12px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeBar ? `bar-${activeBar.id}` : 'summary'}
                    initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? false : { opacity: 0, y: -4, transition: { duration: 0.1 } }}
                    transition={SPRING_SETTLE}
                    className="truncate font-medium text-white/58"
                  >
                    {activeBar
                      ? `${activeBar.label} · ${activeBar.customer} · ${activeBar.status}`
                      : `Latest ${orderBars.length} orders · Avg ${formatINR(recentTotal / orderBars.length)}`}
                  </motion.span>
                </AnimatePresence>
                <span className="shrink-0 font-semibold text-white tabular-nums">
                  {activeBar ? (
                    formatINR(activeBar.amount)
                  ) : (
                    <CountNumber value={recentTotal} active={ready} formatter={formatINR} />
                  )}
                </span>
              </div>

              {/* Chart Plot Area with Hairline Horizontal Guides */}
              <div className="relative h-44 pt-8">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-8 bottom-7 flex flex-col justify-between">
                  <div className="border-t border-dashed border-white/[0.08]" />
                  <div className="border-t border-dashed border-white/[0.08]" />
                  <div className="border-t border-white/[0.12]" />
                </div>

                <div
                  className="relative flex h-full items-end gap-3"
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {orderBars.map((bar, idx) => {
                    const focused = hoveredBar === idx;
                    return (
                      <button
                        key={bar.id}
                        type="button"
                        onMouseEnter={() => setHoveredBar(idx)}
                        onFocus={() => setHoveredBar(idx)}
                        onClick={() => ws?.openOrder(bar.id)}
                        aria-label={`Open order ${bar.label} for ${formatINR(bar.amount)}`}
                        className="group relative flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-2 focus:outline-none"
                      >
                        <div className="relative flex w-full flex-1 items-end justify-center">
                          <AnimatePresence>
                            {focused && (
                              <motion.span
                                initial={reduceMotion ? false : { opacity: 0, y: 6, scale: 0.9 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.92 }}
                                transition={SPRING_GLASS_BOUNCE}
                                style={{ bottom: `calc(${bar.heightPct}% + 8px)` }}
                                className="pointer-events-none absolute z-10 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-black shadow-lg tabular-nums"
                              >
                                {formatINR(bar.amount)}
                              </motion.span>
                            )}
                          </AnimatePresence>

                          <motion.span
                            initial={reduceMotion ? false : { scaleY: 0, opacity: 0.35 }}
                            animate={{
                              scaleY: 1,
                              opacity: hoveredBar === null || focused ? 1 : 0.3,
                            }}
                            transition={
                              reduceMotion
                                ? { duration: 0.1 }
                                : {
                                    scaleY: { ...SPRING_SETTLE, delay: 0.12 + idx * 0.065 },
                                    opacity: { duration: 0.18 },
                                  }
                            }
                            style={{ height: `${bar.heightPct}%`, transformOrigin: 'bottom' }}
                            className={`block w-full max-w-[44px] rounded-t-[10px] rounded-b-[3px] transition-colors duration-200 ${
                              focused ? 'bg-brand' : 'bg-white/90 group-hover:bg-brand'
                            }`}
                          />
                        </div>

                        <span
                          className={`text-[11px] font-medium tabular-nums transition-colors ${
                            focused ? 'text-white' : 'text-white/44'
                          }`}
                        >
                          {bar.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-[11.5px] text-white/45">Low stock</p>
                <p className="mt-1 text-[22px] font-semibold text-white tabular-nums">
                  <CountNumber value={lowStock} active={ready} />
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-white/45">Out of stock</p>
                <p className="mt-1 text-[22px] font-semibold text-white tabular-nums">
                  <CountNumber value={outOfStock} active={ready} />
                </p>
              </div>
              <div>
                <p className="text-[11.5px] text-white/45">Reserved</p>
                <p className="mt-1 text-[22px] font-semibold text-white tabular-nums">
                  <CountNumber value={reservedUnits} active={ready} />
                </p>
              </div>
            </div>
          )}
        </motion.section>

        {/* Action Queues & Live Stock Breakdown */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {queueCards.map((card, idx) => {
            const Icon = card.icon;
            const allowed = hasPermission(card.perm);
            return (
              <motion.button
                key={card.key}
                type="button"
                disabled={!allowed}
                onClick={() => allowed && card.action()}
                initial={reduceMotion ? false : { opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={allowed && !reduceMotion ? { y: -2, scale: 1.006 } : undefined}
                whileTap={allowed && !reduceMotion ? { scale: 0.98 } : undefined}
                transition={{
                  opacity: { ...SPRING_SETTLE, delay: 0.08 + idx * 0.06 },
                  x: { ...SPRING_SETTLE, delay: 0.08 + idx * 0.06 },
                  y: SPRING_GLASS_BOUNCE,
                  scale: SPRING_GLASS_BOUNCE,
                }}
                className={`group flex w-full items-center justify-between gap-4 rounded-[24px] border p-5 text-left transition-colors ${
                  card.value > 0
                    ? card.activeTone
                    : 'border-black/[0.06] bg-surface hover:bg-white'
                } ${allowed ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black/[0.06] text-ink">
                      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    {card.value > 0 && (
                      <span className="relative flex h-2 w-2" aria-hidden="true">
                        <span
                          className={`absolute inline-flex h-full w-full rounded-full opacity-55 ${card.dotColor} ${
                            reduceMotion ? '' : 'animate-ping'
                          }`}
                        />
                        <span className={`relative inline-flex h-2 w-2 rounded-full ${card.dotColor}`} />
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-[13px] font-medium text-ink-muted">{card.label}</p>
                  <p className="mt-1 font-display text-[34px] font-semibold leading-none tracking-[-0.035em] text-ink tabular-nums">
                    <CountNumber value={card.value} active={ready} />
                  </p>
                </div>

                {allowed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-2 text-[12.5px] font-semibold text-ink shadow-xs transition-all group-hover:bg-black group-hover:text-white">
                    {card.cta}{' '}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                )}
              </motion.button>
            );
          })}

          {/* Stock Attention Breakdown Card */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.2 }}
            className="flex flex-col justify-between gap-3 rounded-[24px] border border-black/[0.06] bg-surface px-5 py-4 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[12.5px] font-medium text-ink-muted">Stock attention</p>
                <p className="mt-0.5 font-display text-[22px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                  <CountNumber value={lowStock + outOfStock + reservedUnits} active={ready} />{' '}
                  <span className="text-[12.5px] font-normal text-ink-muted">units flagged</span>
                </p>
              </div>
              {hasPermission('inventory.manage') && (
                <motion.button
                  type="button"
                  onClick={() => ws?.openInventory(outOfStock > 0 ? 'out_of_stock' : lowStock > 0 ? 'low_stock' : 'all')}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  className="group inline-flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
                >
                  Inventory{' '}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </motion.button>
              )}
            </div>

            {hasAttention ? (
              <div className="space-y-2">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-canvas">
                  {outOfStock > 0 && (
                    <motion.span
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.25 }}
                      style={{ width: `${(outOfStock / attentionTotal) * 100}%`, transformOrigin: 'left' }}
                      className="h-full bg-danger"
                    />
                  )}
                  {lowStock > 0 && (
                    <motion.span
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.31 }}
                      style={{ width: `${(lowStock / attentionTotal) * 100}%`, transformOrigin: 'left' }}
                      className="h-full bg-warn"
                    />
                  )}
                  {reservedUnits > 0 && (
                    <motion.span
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.37 }}
                      style={{ width: `${(reservedUnits / attentionTotal) * 100}%`, transformOrigin: 'left' }}
                      className="h-full bg-brand"
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-ink-muted tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
                    {outOfStock} out of stock
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-warn" aria-hidden="true" />
                    {lowStock} low
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                    {reservedUnits} reserved
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[12px] text-ok">All SKU stock levels are healthy.</p>
            )}
          </motion.div>
        </div>
      </div>

      {/* Staggered 6-Tile Bento Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {secondaryMetrics.map((m, idx) => {
          const Icon = m.icon;
          const allowed = hasPermission(m.perm);
          const valueClass =
            m.tone === 'warn'
              ? 'text-warn'
              : m.tone === 'brand'
                ? 'text-brand'
                : 'text-ink';
          const onClick = allowed
            ? () => (m.action ? m.action() : ws?.openSection(m.section))
            : undefined;

          return allowed ? (
            <motion.button
              key={m.label}
              type="button"
              onClick={onClick}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={reduceMotion ? undefined : { y: -3, scale: 1.015 }}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              transition={{
                opacity: { ...SPRING_SETTLE, delay: 0.16 + idx * 0.038 },
                y: { ...SPRING_SETTLE, delay: 0.16 + idx * 0.038 },
                scale: SPRING_GLASS_BOUNCE,
              }}
              className="group flex cursor-pointer flex-col items-start rounded-[22px] border border-black/[0.06] bg-surface p-4 text-left shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)] transition-colors hover:border-black/[0.14]"
            >
              <span className="flex w-full items-center justify-between">
                <Icon className="h-4 w-4 text-ink-subtle transition-colors group-hover:text-ink" strokeWidth={1.75} aria-hidden="true" />
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden="true" />
              </span>
              <span className="mt-3 text-[12px] font-medium text-ink-muted">{m.label}</span>
              <span className={`mt-1 font-display text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${valueClass}`}>
                <CountNumber value={m.value} active={ready} />
              </span>
            </motion.button>
          ) : (
            <motion.div
              key={m.label}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.16 + idx * 0.038 }}
              className="flex flex-col items-start rounded-[22px] border border-black/[0.05] bg-surface/80 p-4"
            >
              <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              <span className="mt-3 text-[12px] font-medium text-ink-muted">{m.label}</span>
              <span className={`mt-1 font-display text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${valueClass}`}>
                <CountNumber value={m.value} active={ready} />
              </span>
            </motion.div>
          );
        })}
      </div>

      {/* Recent Orders Ledger */}
      {hasPermission('orders.manage') && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.28 }}
          className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_18px_46px_-34px_rgba(0,0,0,0.18)]"
        >
          <div className="flex items-center justify-between gap-4 border-b border-black/[0.06] px-6 py-4">
            <div>
              <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
                Recent orders
              </h2>
              <p className="text-[12.5px] text-ink-muted">Select any order to inspect fulfillment and shipment inline.</p>
            </div>
            <motion.button
              type="button"
              onClick={() => ws?.openSection('orders')}
              whileTap={reduceMotion ? undefined : { scale: 0.95 }}
              className="group inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
            >
              View all{' '}
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </motion.button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-14 text-center text-[14px] text-ink-muted">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/70 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {recentOrders.map((ord, idx) => (
                    <motion.tr
                      key={ord.order_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.34 + idx * 0.035 }}
                      onClick={() => ws?.openOrder(ord.order_id)}
                      className="group cursor-pointer transition-colors hover:bg-canvas/70"
                    >
                      <td className="px-6 py-3.5 font-semibold text-ink tabular-nums">
                        #{ord.order_id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">{ord.full_name}</p>
                        <p className="text-[12px] text-ink-muted">{ord.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted tabular-nums">
                        {formatDate(ord.order_date, true)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                        {formatINR(ord.total_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={ord.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted transition-all duration-200 group-hover:bg-black group-hover:text-white">
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" aria-hidden="true" />
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>
      )}
    </div>
  );
}
