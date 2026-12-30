import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  PackageOpen,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINR } from '@/utils/format';
import { SPRING_SETTLE } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { SearchField } from '@/components/ui/SearchField';

const STATUS_FILTERS = ['All', 'Active', 'Low Stock', 'Inactive', 'Out of Stock'];

function isLowStock(p) {
  const s = Number(p.total_stock) || 0;
  return s > 0 && s <= 5;
}

function isOutOfStock(p) {
  return p.status === 'Out of Stock' || (Number(p.total_stock) || 0) === 0;
}

export function AdminProductsPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/api/admin/products.php')
      .then((res) => {
        if (active) setProducts(res.products || []);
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

  const counts = useMemo(() => {
    let activeCount = 0;
    let inactiveCount = 0;
    let lowCount = 0;
    let outCount = 0;
    let totalStock = 0;
    let totalVariants = 0;

    for (const p of products) {
      const st = Number(p.total_stock) || 0;
      totalStock += st;
      totalVariants += Number(p.variant_count) || 0;
      if (p.status === 'Active') activeCount += 1;
      if (p.status === 'Inactive') inactiveCount += 1;
      if (isLowStock(p)) lowCount += 1;
      if (isOutOfStock(p)) outCount += 1;
    }

    return {
      All: products.length,
      Active: activeCount,
      Inactive: inactiveCount,
      'Low Stock': lowCount,
      'Out of Stock': outCount,
      totalStock,
      totalVariants,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'Active' && p.status !== 'Active') return false;
      if (statusFilter === 'Inactive' && p.status !== 'Inactive') return false;
      if (statusFilter === 'Low Stock' && !isLowStock(p)) return false;
      if (statusFilter === 'Out of Stock' && !isOutOfStock(p)) return false;
      if (!q) return true;
      return (
        String(p.product_name || '').toLowerCase().includes(q) ||
        String(p.brand_name || '').toLowerCase().includes(q) ||
        String(p.category_name || '').toLowerCase().includes(q)
      );
    });
  }, [products, statusFilter, search]);

  const hasFilters = statusFilter !== 'All' || search.trim().length > 0;

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/products.php', {
        action: 'delete',
        product_id: deleteTarget.product_id,
      });
      setProducts((prev) => prev.filter((p) => p.product_id !== deleteTarget.product_id));
      showToast('Product deleted', 'info');
      setDeleteTarget(null);
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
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
            Products
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Manage catalog devices, variants, pricing, and storefront media.
          </p>
        </div>

        <button
          type="button"
          onClick={() => ws?.openProductEditor(null)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          Add product
        </button>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-plinth bg-obsidian p-5 text-white"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/68">
            <span>Catalog inventory</span>
            <Package className="h-4 w-4 text-white/60" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.5rem,2.4vw,1.9rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : `${counts.totalStock.toLocaleString('en-IN')} units`}
          </p>
          <p className="mt-2 text-[12px] text-white/62 tabular-nums">
            {loading ? 'Loading...' : `${counts.All} products · ${counts.totalVariants} variants`}
          </p>
        </motion.div>

        {[
          {
            label: 'Active',
            value: counts.Active,
            sub: 'Visible in showroom',
            icon: CheckCircle2,
            tone: 'text-ok',
            filterKey: 'Active',
          },
          {
            label: 'Low stock',
            value: counts['Low Stock'],
            sub: '1 to 5 units remaining',
            icon: AlertTriangle,
            tone: counts['Low Stock'] > 0 ? 'text-warn' : 'text-ink',
            filterKey: 'Low Stock',
          },
          {
            label: 'Out of stock',
            value: counts['Out of Stock'],
            sub: 'Needs restock',
            icon: PackageOpen,
            tone: counts['Out of Stock'] > 0 ? 'text-danger' : 'text-ink',
            filterKey: 'Out of Stock',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === item.filterKey ? 'All' : item.filterKey))
              }
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={reduceMotion ? undefined : { scale: 0.985 }}
              transition={{ ...SPRING_SETTLE, delay: 0.04 + idx * 0.035 }}
              className="flex cursor-pointer flex-col items-start justify-between rounded-plinth border border-line bg-surface p-5 text-left transition-colors hover:border-line-strong"
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className={`mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${item.tone}`}>
                {loading ? '—' : item.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[12px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Filter & Catalog Ledger */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_SETTLE, delay: 0.1 }}
        className="overflow-hidden rounded-plinth border border-line bg-surface"
      >
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Product status filter"
            className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible"
          >
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              const count = counts[st] || 0;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(st)}
                  className={`relative flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas text-ink-muted hover:bg-surface-sunk hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="products-status-pill"
                      transition={reduceMotion ? { duration: 0.12 } : SPRING_SETTLE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-obsidian"
                    />
                  )}
                  <span className="relative z-10">{st}</span>
                  {!loading && (st === 'All' || count > 0) && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.07] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <SearchField
            id="admin-products-search"
            name="products_search"
            value={search}
            onChange={setSearch}
            placeholder="Search device or brand..."
            ariaLabel="Search products"
            className="w-full lg:w-72"
          />
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 animate-pulse rounded-2xl bg-black/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-40 animate-pulse rounded-md bg-black/[0.06]" />
                    <div className="h-3 w-24 animate-pulse rounded-md bg-black/[0.04]" />
                  </div>
                </div>
                <div className="h-6 w-24 animate-pulse rounded-full bg-black/[0.05]" />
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
              <Package className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              No matching products
            </p>
            <p className="mt-1 max-w-sm text-[14px] text-ink-muted">
              {hasFilters
                ? 'Try clearing your search or selecting another status pill.'
                : 'Publish your first device to populate the catalog.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('All');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all products
              </button>
            ) : (
              <button
                type="button"
                onClick={() => ws?.openProductEditor(null)}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] font-semibold text-white hover:bg-brand-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add product
              </button>
            )}
          </motion.div>
        ) : (
          <>
            {/* Desktop Catalog Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Device</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Inventory</th>
                    <th className="px-4 py-3 text-right">Price range</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((p, idx) => {
                    const stock = Number(p.total_stock) || 0;
                    const low = isLowStock(p);
                    const dotColor = stock === 0 ? 'bg-danger' : low ? 'bg-warn' : 'bg-ok';
                    return (
                      <motion.tr
                        key={p.product_id}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.22) }
                        }
                        onClick={() => ws?.openProductEditor(p.product_id)}
                        className="group cursor-pointer transition-colors hover:bg-canvas/70"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3.5">
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                              {p.image_src ? (
                                <SmartProductImage src={p.image_src} alt="" paddingClass="p-1.5" />
                              ) : (
                                <Smartphone className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{p.product_name}</p>
                              <p className="text-[12px] text-ink-muted">{p.brand_name || 'No brand'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-1 text-[12px] font-medium text-ink-muted">
                            {p.category_name || 'Uncategorized'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
                            <span className={stock === 0 ? 'text-danger' : low ? 'text-warn' : 'text-ink'}>
                              {stock} in stock
                            </span>
                          </span>
                          <span className="block text-[12px] text-ink-muted">
                            {p.variant_count} {Number(p.variant_count) === 1 ? 'variant' : 'variants'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                          {p.min_price === null
                            ? '—'
                            : Number(p.min_price) === Number(p.max_price)
                              ? formatINR(p.min_price)
                              : `${formatINR(p.min_price)} – ${formatINR(p.max_price)}`}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => ws?.openProductEditor(p.product_id)}
                              aria-label={`Edit ${p.product_name}`}
                              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-black hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              aria-label={`Delete ${p.product_name}`}
                              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((p) => {
                const stock = Number(p.total_stock) || 0;
                const low = isLowStock(p);
                return (
                  <div
                    key={p.product_id}
                    onClick={() => ws?.openProductEditor(p.product_id)}
                    className="flex cursor-pointer flex-col gap-3 p-4 transition-colors active:bg-canvas"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
                          {p.image_src ? (
                            <SmartProductImage src={p.image_src} alt="" paddingClass="p-1.5" />
                          ) : (
                            <Smartphone className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-ink">{p.product_name}</p>
                          <p className="truncate text-[12px] text-ink-muted">
                            {p.brand_name || 'No brand'} · {p.category_name || 'Uncategorized'}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={p.status} />
                    </div>

                    <div className="flex items-center justify-between gap-3 pl-15">
                      <span
                        className={`text-[12px] font-medium tabular-nums ${
                          stock === 0 ? 'text-danger' : low ? 'text-warn' : 'text-ink-muted'
                        }`}
                      >
                        {stock} in stock · {p.variant_count} var
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="mr-1 font-display text-[14px] font-semibold text-ink tabular-nums">
                          {p.min_price === null ? '—' : formatINR(p.min_price)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            ws?.openProductEditor(p.product_id);
                          }}
                          aria-label={`Edit ${p.product_name}`}
                          className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-obsidian hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(p);
                          }}
                          aria-label={`Delete ${p.product_name}`}
                          className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </motion.section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title={`Delete "${deleteTarget?.product_name}"?`}
        description={`Deletes ${deleteTarget?.variant_count ?? 0} variant(s) and all associated product images permanently.`}
        confirmLabel="Delete product"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
