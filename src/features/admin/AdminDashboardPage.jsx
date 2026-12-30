import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, AlertTriangle, MessageSquareQuote, Package, RotateCcw, ShoppingBag, Tags, Users, Warehouse } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatINRCompact } from '@/utils/format';
import { SPRING_SETTLE } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AvatarInitials } from '@/components/ui/AvatarInitials';


function formatCountValue(num, formatter) {
  return formatter ? formatter(num) : Math.round(num).toLocaleString('en-IN');
}

function CountNumber({ value, active, formatter, duration = 760 }) {
  const reduceMotion = useReducedMotion();
  const numericTarget = Number(value) || 0;
  const spanRef = useRef(null);
  const formatterRef = useRef(formatter);
  formatterRef.current = formatter;

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !active) return undefined;
    if (reduceMotion) {
      el.textContent = formatCountValue(numericTarget, formatterRef.current);
      return undefined;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatCountValue(numericTarget * eased, formatterRef.current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        el.textContent = formatCountValue(numericTarget, formatterRef.current);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, active, duration, reduceMotion]);

  return (
    <span ref={spanRef}>
      {formatCountValue(reduceMotion ? numericTarget : 0, formatter)}
    </span>
  );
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
  const { orderBars, maxOrderVal } = useMemo(() => {
    if (!recentOrders.length) return { orderBars: [], maxOrderVal: 1 };
    const chronological = [...recentOrders].reverse();
    const maxVal = Math.max(...chronological.map((o) => Number(o.total_amount) || 0), 1);
    return {
      maxOrderVal: maxVal,
      orderBars: chronological.map((o) => ({
        id: o.order_id,
        label: `#${o.order_id}`,
        customer: o.full_name,
        dateLabel: formatDate(o.order_date, true),
        amount: Number(o.total_amount) || 0,
        status: o.status,
        heightPct: Math.max(14, Math.round(((Number(o.total_amount) || 0) / maxVal) * 100)),
      })),
    };
  }, [recentOrders]);

  const recentTotal = useMemo(
    () => recentOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0),
    [recentOrders]
  );

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading overview">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3.5 w-36 animate-pulse rounded-md bg-black/[0.05]" />
            <div className="h-8 w-36 animate-pulse rounded-xl bg-black/[0.06]" />
          </div>
          <div className="h-10 w-36 animate-pulse rounded-full bg-black/[0.05]" />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="min-h-[435px] animate-pulse rounded-stage bg-black/[0.12] lg:col-span-7" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <div className="h-[142px] animate-pulse rounded-plinth bg-black/[0.05]" />
            <div className="h-[142px] animate-pulse rounded-plinth bg-black/[0.05]" />
            <div className="h-[118px] animate-pulse rounded-plinth bg-black/[0.05] sm:col-span-2 lg:col-span-1" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-[108px] animate-pulse rounded-plinth bg-black/[0.04]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-plinth bg-black/[0.04]" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-plinth bg-danger-soft p-5 text-[14px] font-medium text-danger">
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
          <button
            type="button"
            onClick={() => ws?.openSection('reports')}
            className="btn-secondary btn-sm min-h-10 px-4"
          >
            <span>Reports &amp; CSV</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </button>
        )}
      </motion.div>

      {/* Primary Hero Bento */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Monolithic Pure-Black Revenue Terminal */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="relative flex flex-col justify-between overflow-hidden rounded-stage bg-obsidian p-6 text-white sm:p-8 lg:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[13px] font-medium text-white/68">
                <span>{hasRevenue ? 'Net revenue' : 'Active catalogue'}</span>
                {hasRevenue && (
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-white/80" aria-hidden="true" />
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
              <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-white/62">
                {hasRevenue
                  ? 'Active orders excluding cancelled, rejected, and returned totals.'
                  : 'Revenue and order records are scoped to Admin and Order & Support roles.'}
              </p>
            </div>

            {hasPermission('orders.manage') && (
              <button
                type="button"
                onClick={() => ws?.openSection('orders')}
                className="group inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.08] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.16]"
              >
                <span>Open orders</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Animated Institutional Order-Value Bar Chart with Y-Axis Scale */}
          {hasRevenue && orderBars.length > 0 ? (
            <div className="mt-7 border-t border-white/12 pt-5">
              <div className="mb-4 flex min-h-5 items-center justify-between gap-3 text-[12px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeBar ? `bar-${activeBar.id}` : 'summary'}
                    initial={reduceMotion ? false : { opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? false : { opacity: 0, y: -3, transition: { duration: 0.1 } }}
                    transition={SPRING_SETTLE}
                    className="truncate font-medium text-white/68"
                  >
                    {activeBar
                      ? `${activeBar.label} · ${activeBar.customer} · ${activeBar.status}`
                      : `Latest ${orderBars.length} orders · Avg ${formatINR(recentTotal / orderBars.length)}`}
                  </motion.span>
                </AnimatePresence>
                <span className="min-w-[96px] shrink-0 text-right font-semibold text-white tabular-nums">
                  {activeBar ? (
                    formatINR(activeBar.amount)
                  ) : (
                    <CountNumber value={recentTotal} active={ready} formatter={formatINR} />
                  )}
                </span>
              </div>

              {/* Chart Plot Area with Crisp Y-Axis Ticks */}
              <div className="grid h-44 grid-cols-[auto_1fr] gap-3 pt-8">
                <div
                  aria-hidden="true"
                  className="flex flex-col justify-between pb-7 text-right font-mono text-[11px] leading-none text-white/62 tabular-nums"
                >
                  <span>{formatINRCompact(maxOrderVal)}</span>
                  <span>{formatINRCompact(maxOrderVal / 2)}</span>
                  <span>₹0</span>
                </div>

                <div className="relative h-full">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
                    <div className="border-t border-dashed border-white/[0.12]" />
                    <div className="border-t border-dashed border-white/[0.12]" />
                    <div className="border-t border-white/[0.18]" />
                  </div>

                  <div
                    className="relative flex h-full items-end justify-around gap-3 px-2"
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
                                  initial={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.94 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={reduceMotion ? false : { opacity: 0, y: 2, scale: 0.96 }}
                                  transition={SPRING_SETTLE}
                                  style={{ bottom: `calc(${bar.heightPct}% + 8px)` }}
                                  className="pointer-events-none absolute z-10 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink tabular-nums"
                                >
                                  {formatINR(bar.amount)}
                                </motion.span>
                              )}
                            </AnimatePresence>

                            <motion.span
                              initial={reduceMotion ? false : { scaleY: 0, opacity: 0.4 }}
                              animate={{
                                scaleY: 1,
                                opacity: hoveredBar === null || focused ? 1 : 0.35,
                              }}
                              transition={
                                reduceMotion
                                  ? { duration: 0.1 }
                                  : {
                                      scaleY: { ...SPRING_SETTLE, delay: 0.1 + idx * 0.055 },
                                      opacity: { duration: 0.16 },
                                    }
                              }
                              style={{ height: `${bar.heightPct}%`, transformOrigin: 'bottom' }}
                              className={`block w-full max-w-[52px] rounded-t-[8px] rounded-b-[2px] transition-colors duration-150 ${
                                focused ? 'bg-brand' : 'bg-white/90 group-hover:bg-brand'
                              }`}
                            />
                          </div>

                          <span
                            className={`text-[11px] font-medium tabular-nums transition-colors ${
                              focused ? 'text-white' : 'text-white/62'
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
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-white/12 pt-5">
              <div>
                <p className="text-[12px] text-white/62">Low stock</p>
                <p className="mt-1 text-[22px] font-semibold text-white tabular-nums">
                  <CountNumber value={lowStock} active={ready} />
                </p>
              </div>
              <div>
                <p className="text-[12px] text-white/62">Out of stock</p>
                <p className="mt-1 text-[22px] font-semibold text-white tabular-nums">
                  <CountNumber value={outOfStock} active={ready} />
                </p>
              </div>
              <div>
                <p className="text-[12px] text-white/62">Reserved</p>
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
                initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                whileTap={allowed && !reduceMotion ? { scale: 0.985 } : undefined}
                transition={{ ...SPRING_SETTLE, delay: 0.06 + idx * 0.05 }}
                className={`group flex w-full items-center justify-between gap-4 rounded-plinth border p-5 text-left transition-colors ${
                  card.value > 0
                    ? card.activeTone
                    : 'border-line bg-surface hover:border-line-strong'
                } ${allowed ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-card bg-canvas text-ink">
                      <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    {card.value > 0 && (
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-2 w-2 rounded-full ${card.dotColor}`}
                      />
                    )}
                  </div>
                  <p className="mt-3 text-[13px] font-medium text-ink-muted">{card.label}</p>
                  <p className="mt-1 font-display text-[34px] font-semibold leading-none tracking-[-0.035em] text-ink tabular-nums">
                    <CountNumber value={card.value} active={ready} />
                  </p>
                </div>

                {allowed && (
                  <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-surface px-3.5 py-2 text-[12px] font-semibold text-ink ring-1 ring-black/[0.06] transition-[background-color,color] group-hover:bg-obsidian group-hover:text-white">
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
            className="flex flex-col justify-between gap-3 rounded-plinth border border-black/[0.06] bg-surface px-5 py-4 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-ink-muted">Stock attention</p>
                <p className="mt-0.5 font-display text-[22px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                  <CountNumber value={lowStock + outOfStock + reservedUnits} active={ready} />{' '}
                  <span className="text-[13px] font-normal text-ink-muted">units flagged</span>
                </p>
              </div>
              {hasPermission('inventory.manage') && (
                <motion.button
                  type="button"
                  onClick={() => ws?.openInventory(outOfStock > 0 ? 'out_of_stock' : lowStock > 0 ? 'low_stock' : 'all')}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  className="group inline-flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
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
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted tabular-nums">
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
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={reduceMotion ? undefined : { scale: 0.985 }}
              transition={{ ...SPRING_SETTLE, delay: 0.12 + idx * 0.03 }}
              className="group flex cursor-pointer flex-col items-start rounded-plinth border border-line bg-surface p-4 text-left transition-colors hover:border-line-strong"
            >
              <span className="flex w-full items-center justify-between">
                <Icon className="h-4 w-4 text-ink-subtle transition-colors group-hover:text-ink" strokeWidth={1.75} aria-hidden="true" />
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100" aria-hidden="true" />
              </span>
              <span className="mt-3 text-[12px] font-medium text-ink-muted">{m.label}</span>
              <span className={`mt-1 font-display text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${valueClass}`}>
                <CountNumber value={m.value} active={ready} />
              </span>
            </motion.button>
          ) : (
            <motion.div
              key={m.label}
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.12 + idx * 0.03 }}
              className="flex flex-col items-start rounded-plinth border border-line bg-surface p-4"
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
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_SETTLE, delay: 0.2 }}
          className="overflow-hidden rounded-plinth border border-line bg-surface"
        >
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
                Recent orders
              </h2>
              <p className="truncate text-[13px] text-ink-muted">
                Select any order to inspect fulfillment inline.
              </p>
            </div>
            <button
              type="button"
              onClick={() => ws?.openSection('orders')}
              className="group inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-canvas px-3.5 text-[13px] font-semibold text-ink transition-colors hover:bg-obsidian hover:text-white"
            >
              <span>View all</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-14 text-center text-[14px] text-ink-muted">No orders placed yet.</p>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-[14px]">
                  <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                    <tr>
                      <th className="px-6 py-3">Order</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recentOrders.map((ord) => (
                      <tr
                        key={ord.order_id}
                        onClick={() => ws?.openOrder(ord.order_id)}
                        className="group cursor-pointer transition-colors hover:bg-canvas/70"
                      >
                        <td className="px-6 py-3.5 font-semibold text-ink tabular-nums">
                          #{ord.order_id}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <AvatarInitials name={ord.full_name} tone="dark" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">{ord.full_name}</p>
                              <p className="truncate text-[12px] text-ink-muted">{ord.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-ink-muted tabular-nums">
                          {formatDate(ord.order_date, true)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                          {formatINR(ord.total_amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={ord.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors group-hover:bg-obsidian group-hover:text-white">
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Order Cards */}
              <div className="divide-y divide-line md:hidden">
                {recentOrders.map((ord) => (
                  <button
                    key={ord.order_id}
                    type="button"
                    onClick={() => ws?.openOrder(ord.order_id)}
                    className="flex w-full cursor-pointer flex-col gap-2.5 p-4 text-left transition-colors active:bg-canvas"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <AvatarInitials name={ord.full_name} size="sm" tone="dark" />
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-ink">
                            #{ord.order_id} · {ord.full_name}
                          </p>
                          <p className="text-[12px] text-ink-muted tabular-nums">
                            {formatDate(ord.order_date, true)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={ord.status} />
                    </div>
                    <div className="flex items-center justify-between pl-10.5 text-[13px]">
                      <span className="truncate text-ink-muted">{ord.email}</span>
                      <span className="shrink-0 font-display text-[15px] font-semibold text-ink tabular-nums">
                        {formatINR(ord.total_amount)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </motion.section>
      )}
    </div>
  );
}
