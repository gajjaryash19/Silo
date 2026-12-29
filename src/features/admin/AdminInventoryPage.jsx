import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  History,
  PackageX,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatVariantLabel } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { Modal } from '@/components/ui/Modal';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const FILTERS = [
  { key: 'all', label: 'All SKUs' },
  { key: 'low_stock', label: 'Low stock' },
  { key: 'out_of_stock', label: 'Out of stock' },
  { key: 'reserved', label: 'Reserved' },
];

export function AdminInventoryPage({ initialFilterProp }) {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [tab, setTab] = useState('stock');
  const [filter, setFilter] = useState(initialFilterProp || 'all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [summary, setSummary] = useState({
    total_skus: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    reserved_units: 0,
  });

  const [sweeping, setSweeping] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjMode, setAdjMode] = useState('delta');
  const [adjValue, setAdjValue] = useState('10');
  const [adjType, setAdjType] = useState('restock');
  const [adjThreshold, setAdjThreshold] = useState('5');
  const [adjNote, setAdjNote] = useState('');
  const [savingAdj, setSavingAdj] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/inventory.php');
      setVariants(res.variants || []);
      if (res.summary) setSummary(res.summary);
      setMovements(res.movements || []);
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

  const filterCounts = useMemo(() => {
    let low = 0;
    let out = 0;
    let reserved = 0;
    let totalPhysical = 0;
    let totalAvailable = 0;
    for (const v of variants) {
      totalPhysical += Number(v.stock_quantity) || 0;
      totalAvailable += Number(v.available_quantity) || 0;
      if (v.is_low_stock) low += 1;
      if (v.is_out_of_stock) out += 1;
      if ((Number(v.reserved_quantity) || 0) > 0) reserved += 1;
    }
    return {
      all: variants.length,
      low_stock: low,
      out_of_stock: out,
      reserved,
      totalPhysical,
      totalAvailable,
    };
  }, [variants]);

  const filteredVariants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variants.filter((v) => {
      if (filter === 'low_stock' && !v.is_low_stock) return false;
      if (filter === 'out_of_stock' && !v.is_out_of_stock) return false;
      if (filter === 'reserved' && (Number(v.reserved_quantity) || 0) === 0) return false;
      if (!q) return true;
      return (
        String(v.product_name || '').toLowerCase().includes(q) ||
        String(v.sku || '').toLowerCase().includes(q) ||
        String(v.color || '').toLowerCase().includes(q)
      );
    });
  }, [variants, filter, search]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return movements;
    return movements.filter(
      (m) =>
        String(m.product_name || '').toLowerCase().includes(q) ||
        String(m.sku || '').toLowerCase().includes(q) ||
        String(m.actor_name || '').toLowerCase().includes(q) ||
        String(m.movement_type || '').toLowerCase().includes(q) ||
        String(m.note || '').toLowerCase().includes(q)
    );
  }, [movements, search]);

  const handleFilterChange = (next) => {
    setFilter(next);
    setTab('stock');
    if (window.location.pathname.startsWith('/admin/inventory')) {
      const nextUrl =
        next && next !== 'all'
          ? `/admin/inventory?filter=${encodeURIComponent(next)}`
          : '/admin/inventory';
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  };

  const openAdjust = (variant) => {
    setAdjustTarget(variant);
    setAdjMode('delta');
    setAdjValue('10');
    setAdjType('restock');
    setAdjThreshold(String(variant.low_stock_threshold ?? 5));
    setAdjNote('');
  };

  const previewNextStock = useMemo(() => {
    if (!adjustTarget) return 0;
    const current = Number(adjustTarget.stock_quantity) || 0;
    const val = Number(adjValue);
    if (Number.isNaN(val)) return current;
    return adjMode === 'delta' ? current + val : val;
  }, [adjustTarget, adjMode, adjValue]);

  const handleSubmitAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSavingAdj(true);
    try {
      await api.post('/api/admin/inventory.php', {
        action: 'adjust',
        variant_id: adjustTarget.variant_id,
        mode: adjMode,
        value: Number(adjValue),
        movement_type: adjType,
        low_stock_threshold: adjThreshold === '' ? '' : Number(adjThreshold),
        note: adjNote.trim(),
      });
      showToast('Inventory updated', 'success');
      setAdjustTarget(null);
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingAdj(false);
    }
  };

  const handleSweepExpired = async () => {
    setSweeping(true);
    try {
      const res = await api.post('/api/admin/inventory.php', { action: 'release_expired' });
      showToast(res.message || 'Expired holds checked', 'info');
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSweeping(false);
    }
  };

  const hasFilters = filter !== 'all' || search.trim().length > 0;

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
            Inventory
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            SKU stock levels, active checkout holds, low-stock alerts, and movement ledger.
          </p>
        </div>

        <motion.button
          type="button"
          disabled={sweeping}
          onClick={handleSweepExpired}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          className="liquid-pill inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] font-medium text-ink transition-colors hover:bg-white disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${sweeping ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Release expired holds
        </motion.button>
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
            <span>Total SKUs</span>
            <Warehouse className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.6rem,2.5vw,2rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : Number(summary.total_skus).toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading
              ? 'Loading...'
              : `${filterCounts.totalAvailable.toLocaleString('en-IN')} available · ${filterCounts.totalPhysical.toLocaleString('en-IN')} total`}
          </p>
        </motion.div>

        {[
          {
            label: 'Low stock alerts',
            value: summary.low_stock_count,
            sub: 'At or below threshold',
            icon: AlertTriangle,
            tone: summary.low_stock_count > 0 ? 'text-warn' : 'text-ink',
            filterKey: 'low_stock',
          },
          {
            label: 'Out of stock',
            value: summary.out_of_stock_count,
            sub: 'Zero sellable units',
            icon: PackageX,
            tone: summary.out_of_stock_count > 0 ? 'text-danger' : 'text-ink',
            filterKey: 'out_of_stock',
          },
          {
            label: 'Reserved units',
            value: summary.reserved_units,
            sub: 'Held in active checkouts',
            icon: Clock,
            tone: summary.reserved_units > 0 ? 'text-brand' : 'text-ink',
            filterKey: 'reserved',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => handleFilterChange(filter === item.filterKey ? 'all' : item.filterKey)}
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
                {loading ? '—' : Number(item.value).toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[11.5px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* View Switcher Pill Bar */}
      <div
        role="tablist"
        aria-label="Inventory view"
        className="inline-flex gap-1 rounded-full border border-black/[0.06] bg-surface p-1 shadow-[0_10px_28px_-22px_rgba(0,0,0,0.2)]"
      >
        {[
          { id: 'stock', label: 'Stock levels', icon: SlidersHorizontal, count: variants.length },
          { id: 'movements', label: 'Movement ledger', icon: History, count: movements.length },
        ].map((v) => {
          const active = tab === v.id;
          const Icon = v.icon;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(v.id)}
              className={`relative flex min-h-9.5 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors ${
                active ? 'text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="inventory-view-pill"
                  transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-black shadow-sm"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
              <span className="relative z-10">{v.label}</span>
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                }`}
              >
                {v.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Sculpted Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          {tab === 'stock' ? (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                const count = filterCounts[f.key] || 0;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => handleFilterChange(f.key)}
                    className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                      active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="inventory-filter-pill"
                        transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-black shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                    {(f.key === 'all' || count > 0) && (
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
          ) : (
            <p className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
              Recent stock movements
            </p>
          )}

          <div className="relative w-full lg:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'stock' ? 'Search product, SKU, color...' : 'Search SKU, actor, note...'
              }
              aria-label="Search inventory"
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
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tab === 'stock' ? (
            <motion.div
              key="stock-panel"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? false : { opacity: 0, y: -4, transition: { duration: 0.1 } }}
              transition={SPRING_SETTLE}
            >
              {loading ? (
                <div className="divide-y divide-black/[0.05] p-5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-44 animate-pulse rounded-md bg-black/[0.06]" />
                        <div className="h-3 w-28 animate-pulse rounded-md bg-black/[0.04]" />
                      </div>
                      <div className="h-8 w-20 animate-pulse rounded-full bg-black/[0.05]" />
                    </div>
                  ))}
                </div>
              ) : filteredVariants.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                    <Warehouse className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                    No matching SKUs
                  </p>
                  <p className="mt-1 max-w-sm text-[13.5px] text-ink-muted">
                    {hasFilters
                      ? 'Try clearing the search query or selecting another filter.'
                      : 'Add products with variants to track inventory here.'}
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        handleFilterChange('all');
                        setSearch('');
                      }}
                      className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
                    >
                      Show all SKUs
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-[14px]">
                      <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                        <tr>
                          <th className="px-6 py-3">SKU / Product</th>
                          <th className="px-4 py-3">Variant</th>
                          <th className="px-4 py-3 text-right">Selling / MRP</th>
                          <th className="px-4 py-3 text-right">Available</th>
                          <th className="px-4 py-3 text-right">Reserved</th>
                          <th className="px-4 py-3 text-right">Alert at</th>
                          <th className="px-6 py-3 text-right">Adjust</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.05]">
                        {filteredVariants.map((v, idx) => (
                          <motion.tr
                            key={v.variant_id}
                            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={
                              reduceMotion
                                ? { duration: 0.1 }
                                : { ...SPRING_SETTLE, delay: Math.min(idx * 0.022, 0.2) }
                            }
                            className="group transition-colors hover:bg-canvas/70"
                          >
                            <td className="px-6 py-3.5">
                              <button
                                type="button"
                                onClick={() => ws?.openProductEditor(v.product_id)}
                                className="cursor-pointer text-left font-semibold text-ink transition-colors hover:text-brand"
                              >
                                {v.product_name}
                              </button>
                              <div>
                                <span className="mt-1 inline-flex rounded-full bg-canvas px-2 py-0.5 font-mono text-[10.5px] text-ink-muted group-hover:bg-white">
                                  {v.sku || `VAR-${v.variant_id}`}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[13.5px] text-ink-muted">
                              {formatVariantLabel(v)}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums">
                              <div className="font-semibold text-ink">{formatINR(v.price)}</div>
                              {v.discount_percent > 0 && v.mrp && (
                                <div className="text-[11.5px] text-ink-muted">
                                  <span className="line-through">{formatINR(v.mrp)}</span>{' '}
                                  <span className="font-medium text-ok">{v.discount_percent}% off</span>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  v.is_out_of_stock
                                    ? 'text-danger'
                                    : v.is_low_stock
                                      ? 'text-warn'
                                      : 'text-ink'
                                }`}
                              >
                                {(v.is_low_stock || v.is_out_of_stock) && (
                                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {v.available_quantity}
                              </span>
                              <span className="block text-[11.5px] text-ink-subtle">
                                of {v.stock_quantity} total
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums">
                              {v.reserved_quantity > 0 ? (
                                <span className="inline-flex rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand">
                                  {v.reserved_quantity}
                                </span>
                              ) : (
                                <span className="text-ink-subtle">0</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-right text-[13.5px] text-ink-muted tabular-nums">
                              &le; {v.low_stock_threshold}
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <motion.button
                                type="button"
                                onClick={() => openAdjust(v)}
                                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                                className="inline-flex min-h-8.5 cursor-pointer items-center gap-1.5 rounded-full bg-canvas px-3.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
                              >
                                Adjust
                              </motion.button>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile SKU Cards */}
                  <div className="divide-y divide-black/[0.06] md:hidden">
                    {filteredVariants.map((v) => (
                      <div key={v.variant_id} className="flex flex-col gap-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => ws?.openProductEditor(v.product_id)}
                              className="cursor-pointer truncate text-left text-[14px] font-semibold text-ink hover:text-brand"
                            >
                              {v.product_name}
                            </button>
                            <p className="mt-0.5 text-[12px] text-ink-muted">
                              {formatVariantLabel(v)} ·{' '}
                              <span className="font-mono text-[11px]">{v.sku || `VAR-${v.variant_id}`}</span>
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-[13.5px] font-semibold tabular-nums ${
                              v.is_out_of_stock
                                ? 'text-danger'
                                : v.is_low_stock
                                  ? 'text-warn'
                                  : 'text-ink'
                            }`}
                          >
                            {v.available_quantity} avail
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[12.5px] text-ink-muted tabular-nums">
                            {formatINR(v.price)} · {v.stock_quantity} total
                            {v.reserved_quantity > 0 ? ` · ${v.reserved_quantity} held` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => openAdjust(v)}
                            className="inline-flex min-h-8.5 cursor-pointer items-center rounded-full bg-canvas px-3.5 text-[12px] font-semibold text-ink hover:bg-black hover:text-white"
                          >
                            Adjust
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="movements-panel"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? false : { opacity: 0, y: -4, transition: { duration: 0.1 } }}
              transition={SPRING_SETTLE}
            >
              {filteredMovements.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                    <History className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                    No stock movements logged
                  </p>
                  <p className="mt-1 text-[13.5px] text-ink-muted">
                    Adjustments, restocks, and order reservations appear here chronologically.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full text-left text-[13.5px]">
                      <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                        <tr>
                          <th className="px-6 py-3">Time</th>
                          <th className="px-4 py-3">SKU / Product</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-right">Delta</th>
                          <th className="px-4 py-3 text-right">Balance</th>
                          <th className="px-4 py-3">Actor</th>
                          <th className="px-6 py-3">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.05]">
                        {filteredMovements.map((m) => (
                          <tr key={m.movement_id} className="hover:bg-canvas/65">
                            <td className="px-6 py-3.5 whitespace-nowrap text-ink-muted tabular-nums">
                              {formatDate(m.created_at, true)}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-ink">{m.product_name}</p>
                              <p className="font-mono text-[11px] text-ink-muted">{m.sku}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-medium capitalize text-ink">
                                {m.movement_type}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums">
                              <span
                                className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                                  m.quantity_delta > 0
                                    ? 'bg-ok-soft text-ok'
                                    : m.quantity_delta < 0
                                      ? 'bg-danger-soft text-danger'
                                      : 'bg-canvas text-ink-muted'
                                }`}
                              >
                                {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right tabular-nums text-ink-muted">
                              {m.stock_before} &rarr; <strong className="text-ink">{m.stock_after}</strong>
                            </td>
                            <td className="px-4 py-3.5 text-ink-muted">{m.actor_name}</td>
                            <td className="px-6 py-3.5 text-ink-muted">{m.note || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-black/[0.06] md:hidden">
                    {filteredMovements.map((m) => (
                      <div key={m.movement_id} className="space-y-1.5 p-4 text-[13px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-ink">{m.product_name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums ${
                              m.quantity_delta > 0
                                ? 'bg-ok-soft text-ok'
                                : m.quantity_delta < 0
                                  ? 'bg-danger-soft text-danger'
                                  : 'bg-canvas text-ink-muted'
                            }`}
                          >
                            {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                          </span>
                        </div>
                        <p className="text-[12px] text-ink-muted tabular-nums">
                          {m.stock_before} &rarr; {m.stock_after} · {m.movement_type} · {m.actor_name}
                        </p>
                        {m.note && <p className="text-[12px] text-ink-subtle">{m.note}</p>}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust stock · ${adjustTarget?.sku || ''}`}
      >
        {adjustTarget && (
          <form onSubmit={handleSubmitAdjust} className="space-y-4">
            <div className="space-y-2 rounded-2xl bg-canvas p-4 text-[13px] text-ink-muted">
              <p className="font-semibold text-ink">
                {adjustTarget.product_name}{' '}
                <span className="font-normal text-ink-muted">({formatVariantLabel(adjustTarget)})</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                <span>
                  Physical: <strong className="text-ink">{adjustTarget.stock_quantity}</strong>
                </span>
                <span>
                  Reserved: <strong className="text-brand">{adjustTarget.reserved_quantity}</strong>
                </span>
                <span>
                  Available: <strong className="text-ink">{adjustTarget.available_quantity}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 border-t border-black/[0.06] pt-2 text-[12.5px] font-medium tabular-nums">
                <span>Projected physical stock:</span>
                <span className="inline-flex items-center gap-1.5 text-ink">
                  {adjustTarget.stock_quantity}
                  <ArrowRight className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                  <strong
                    className={
                      previewNextStock < 0
                        ? 'text-danger'
                        : previewNextStock <= Number(adjThreshold || 0)
                          ? 'text-warn'
                          : 'text-ok'
                    }
                  >
                    {previewNextStock}
                  </strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adj-mode" className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                  Mode
                </label>
                <select
                  id="adj-mode"
                  value={adjMode}
                  onChange={(e) => setAdjMode(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink focus:border-brand focus:bg-white focus:outline-none"
                >
                  <option value="delta">Add / Subtract (+/-)</option>
                  <option value="set">Set exact count</option>
                </select>
              </div>
              <div>
                <label htmlFor="adj-value" className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                  {adjMode === 'delta' ? 'Change qty' : 'New total'}
                </label>
                <input
                  id="adj-value"
                  type="number"
                  required
                  value={adjValue}
                  onChange={(e) => setAdjValue(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="adj-type" className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                  Reason
                </label>
                <select
                  id="adj-type"
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink focus:border-brand focus:bg-white focus:outline-none"
                >
                  <option value="restock">Restock</option>
                  <option value="adjustment">Manual adjustment</option>
                  <option value="return">Return received</option>
                </select>
              </div>
              <div>
                <label htmlFor="adj-threshold" className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                  Low-stock alert (&le;)
                </label>
                <input
                  id="adj-threshold"
                  type="number"
                  min={0}
                  value={adjThreshold}
                  onChange={(e) => setAdjThreshold(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="adj-note" className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                Note (optional)
              </label>
              <input
                id="adj-note"
                placeholder="Supplier batch, recount note..."
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdj || previewNextStock < 0}
                className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {savingAdj ? 'Saving...' : 'Save stock'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
