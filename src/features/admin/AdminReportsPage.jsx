import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Boxes,
  Check,
  Download,
  FileSpreadsheet,
  IndianRupee,
  PackageOpen,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINR } from '@/utils/format';
import { SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const EXPORTS = [
  {
    key: 'orders',
    label: 'Orders CSV',
    desc: 'Status, payment, coupons, GSTIN & totals',
    icon: ShoppingBag,
    countKey: 'total_orders',
  },
  {
    key: 'inventory',
    label: 'Inventory & SKUs CSV',
    desc: 'Variants, pricing, MRP, stock & thresholds',
    icon: Boxes,
    countKey: null,
  },
  {
    key: 'customers',
    label: 'Customers CSV',
    desc: 'Roles, verification, orders & net spend',
    icon: Users,
    countKey: 'total_customers',
  },
  {
    key: 'invoices',
    label: 'GST Invoices CSV',
    desc: 'FY, buyer GSTIN, CGST, SGST & IGST splits',
    icon: FileSpreadsheet,
    countKey: 'gst_invoices',
  },
];

export function AdminReportsPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadedKey, setDownloadedKey] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    api
      .get('/api/admin/reports.php')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [showToast]);

  const s = data?.summary || {};
  const byStatus = useMemo(() => data?.orders_by_status || [], [data]);
  const topProducts = useMemo(() => data?.top_products || [], [data]);

  const totalStatusOrders = useMemo(
    () => byStatus.reduce((sum, r) => sum + (Number(r.order_count) || 0), 0),
    [byStatus]
  );
  const maxStatusCount = useMemo(
    () => Math.max(1, ...byStatus.map((r) => Number(r.order_count) || 0)),
    [byStatus]
  );
  const maxProductRevenue = useMemo(
    () => Math.max(1, ...topProducts.map((p) => Number(p.revenue) || 0)),
    [topProducts]
  );

  const handleExportClick = (ex) => {
    setDownloadedKey(ex.key);
    showToast(`Downloading ${ex.label}`, 'info');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDownloadedKey(null), 1800);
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
            Reports &amp; CSV
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Sales performance, product rankings, and spreadsheet-ready CSV exports.
          </p>
        </div>
      </motion.div>

      {/* 4-Tile Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex flex-col justify-between rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Net revenue</span>
            <IndianRupee className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="mt-3">
            <p className="font-display text-[19px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[23px]">
              {loading ? '—' : formatINR(s.net_revenue ?? 0)}
            </p>
            <p className="mt-2 text-[11.5px] text-white/45 tabular-nums">
              {loading ? 'Loading...' : `${s.total_orders ?? 0} total orders`}
            </p>
          </div>
        </motion.div>

        {[
          {
            label: 'Avg order value',
            value: formatINR(s.avg_order_value ?? 0),
            sub: 'Active & fulfilled orders',
            icon: TrendingUp,
          },
          {
            label: 'Customers',
            value: String(s.total_customers ?? 0),
            sub: `${s.contact_messages ?? 0} contact inquiries`,
            icon: Users,
          },
          {
            label: 'Verified emails',
            value: String(s.verified_emails ?? 0),
            sub: `${s.gst_invoices ?? 0} GST invoices issued`,
            icon: ShieldCheck,
          },
        ].map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className="flex flex-col justify-between rounded-[24px] border border-black/[0.06] bg-surface p-5 shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)]"
            >
              <span className="flex items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="font-display text-[19px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums sm:text-[22px]">
                  {loading ? '—' : k.value}
                </p>
                <p className="mt-2 text-[11.5px] text-ink-muted tabular-nums">
                  {loading ? 'Loading...' : k.sub}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* CSV Export Deck */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.1 }}
        aria-labelledby="csv-exports-heading"
        className="space-y-3"
      >
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <h2
            id="csv-exports-heading"
            className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink"
          >
            CSV exports
          </h2>
          <span className="text-[12px] text-ink-muted">UTF-8 · Formula-safe</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {EXPORTS.map((ex, idx) => {
            const Icon = ex.icon;
            const justDownloaded = downloadedKey === ex.key;
            const count = ex.countKey && !loading ? s[ex.countKey] : null;
            return (
              <motion.a
                key={ex.key}
                href={`/api/admin/reports.php?export=${ex.key}`}
                download
                onClick={() => handleExportClick(ex)}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_SETTLE, delay: 0.12 + idx * 0.035 }}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                className="group flex flex-col rounded-[22px] border border-black/[0.06] bg-surface p-4.5 shadow-[0_14px_34px_-28px_rgba(0,0,0,0.16)] transition-all hover:border-black/15 hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.28)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-canvas text-ink transition-colors group-hover:bg-black group-hover:text-white">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                      justDownloaded
                        ? 'bg-ok-soft text-ok'
                        : 'bg-canvas text-ink-muted group-hover:bg-brand group-hover:text-white'
                    }`}
                  >
                    {justDownloaded ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    )}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-[15px] font-semibold tracking-[-0.015em] text-ink">
                      {ex.label}
                    </p>
                    {typeof count === 'number' && (
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-ink-muted tabular-nums">
                        {count}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">{ex.desc}</p>
                </div>
              </motion.a>
            );
          })}
        </div>
      </motion.section>

      {/* Analytics Split */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Orders by Status */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.16 }}
          className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)] lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Orders by status
              </h2>
              <p className="mt-0.5 text-[12px] text-ink-muted tabular-nums">
                {loading ? 'Loading...' : `${totalStatusOrders} orders across ${byStatus.length} statuses`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => ws?.openSection('orders')}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-canvas px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
            >
              Orders
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="divide-y divide-black/[0.05] px-5 py-2 sm:px-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2 py-3.5">
                  <div className="flex justify-between">
                    <div className="h-5 w-24 animate-pulse rounded-full bg-black/[0.06]" />
                    <div className="h-4 w-20 animate-pulse rounded-md bg-black/[0.05]" />
                  </div>
                  <div className="h-1.5 w-full animate-pulse rounded-full bg-black/[0.05]" />
                </div>
              ))}
            </div>
          ) : byStatus.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                <ShoppingBag className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[15.5px] font-semibold text-ink">No orders yet</p>
              <p className="mt-1 text-[13px] text-ink-muted">Status distribution appears once orders arrive.</p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.05]">
              {byStatus.map((r, idx) => {
                const count = Number(r.order_count) || 0;
                const ratio = count / maxStatusCount;
                const share = totalStatusOrders > 0 ? Math.round((count / totalStatusOrders) * 100) : 0;
                return (
                  <div key={r.status} className="px-5 py-3.5 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <StatusBadge status={r.status} />
                        <span className="text-[12px] text-ink-muted tabular-nums">
                          {count} · {share}%
                        </span>
                      </div>
                      <span className="text-[13.5px] font-semibold text-ink tabular-nums">
                        {formatINR(r.total_amount)}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                      <motion.div
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: ratio }}
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { ...SPRING_SETTLE, delay: 0.2 + Math.min(idx * 0.045, 0.25) }
                        }
                        className="h-full origin-left rounded-full bg-black"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.section>

        {/* Top Products by Revenue */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.2 }}
          className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)] lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Top products by revenue
              </h2>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Excludes cancelled, rejected, and returned orders
              </p>
            </div>
            <button
              type="button"
              onClick={() => ws?.openSection('products')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3 py-1.5 text-[12px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
            >
              Catalog
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          {loading ? (
            <div className="divide-y divide-black/[0.05] px-5 py-2 sm:px-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="h-7 w-7 animate-pulse rounded-full bg-black/[0.06]" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-44 animate-pulse rounded-md bg-black/[0.06]" />
                      <div className="h-3 w-20 animate-pulse rounded-md bg-black/[0.04]" />
                    </div>
                  </div>
                  <div className="h-4 w-24 animate-pulse rounded-md bg-black/[0.05]" />
                </div>
              ))}
            </div>
          ) : topProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                <PackageOpen className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[15.5px] font-semibold text-ink">No sales data yet</p>
              <p className="mt-1 text-[13px] text-ink-muted">Top-performing devices will rank here automatically.</p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.05]">
              {topProducts.map((p, idx) => {
                const rev = Number(p.revenue) || 0;
                const ratio = rev / maxProductRevenue;
                return (
                  <motion.button
                    key={p.product_id}
                    type="button"
                    onClick={() => ws?.openProductEditor(p.product_id)}
                    initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0.1 }
                        : { ...SPRING_SETTLE, delay: 0.18 + Math.min(idx * 0.03, 0.24) }
                    }
                    className="group block w-full cursor-pointer px-5 py-3.5 text-left transition-colors hover:bg-canvas/65 sm:px-6"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums ${
                            idx === 0
                              ? 'bg-black text-white'
                              : 'bg-canvas text-ink-muted group-hover:bg-white'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 truncate font-medium text-ink">
                            <span className="truncate">{p.product_name}</span>
                            <ArrowUpRight
                              className="h-3.5 w-3.5 shrink-0 text-ink-subtle opacity-0 transition-opacity group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          </p>
                          <p className="truncate text-[12px] text-ink-muted">
                            {p.brand_name || 'Silo device'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                        <span className="hidden rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-medium text-ink-muted tabular-nums group-hover:bg-white sm:inline-flex">
                          {p.units_sold} sold
                        </span>
                        <div className="text-right">
                          <p className="text-[13.5px] font-semibold text-ink tabular-nums">
                            {formatINR(rev)}
                          </p>
                          <p className="text-[11px] text-ink-muted tabular-nums sm:hidden">
                            {p.units_sold} sold
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 ml-10 h-1 overflow-hidden rounded-full bg-black/[0.05]">
                      <motion.div
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: ratio }}
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { ...SPRING_SETTLE, delay: 0.24 + Math.min(idx * 0.04, 0.28) }
                        }
                        className={`h-full origin-left rounded-full ${
                          idx === 0 ? 'bg-black' : 'bg-black/35 group-hover:bg-black/60'
                        }`}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
