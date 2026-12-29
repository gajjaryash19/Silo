import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Smartphone, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';
import { SmartProductImage } from '../../components/ui/SmartProductImage';

const STATUS_FILTERS = ['All', 'Active', 'Inactive', 'Out of Stock'];

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (q = '') => {
    setLoading(true);
    try {
      const qs = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : '';
      const res = await api.get(`/api/admin/products.php${qs}`);
      setProducts(res.products || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(search), 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return products;
    return products.filter((p) => {
      if (statusFilter === 'Out of Stock') {
        return p.status === 'Out of Stock' || Number(p.total_stock) === 0;
      }
      return p.status === statusFilter;
    });
  }, [products, statusFilter]);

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
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Products</h1>
          <p className="text-[14px] text-ink-muted">Manage devices, variants, pricing, and stock.</p>
        </div>
        <Link
          to="/admin/products/new"
          className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add product
        </Link>
      </div>

      <div className="rounded-[10px] border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-[13px] font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-ink text-white'
                    : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, brands..."
              aria-label="Search products"
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-9 pr-3 text-[14px] text-ink focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Variants / Stock</th>
                <th className="px-4 py-3 text-right">Price range</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={5} cols={6} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                    No products match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const stock = Number(p.total_stock) || 0;
                  const lowStock = stock > 0 && stock <= 5;
                  return (
                    <tr key={p.product_id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-surface ring-1 ring-black/[0.06]">
                            {p.image_src ? (
                              <SmartProductImage src={p.image_src} alt="" paddingClass="p-1" />
                            ) : (
                              <Smartphone className="h-5 w-5 text-ink-muted/60" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{p.product_name}</p>
                            <p className="text-[12px] text-ink-muted">{p.brand_name || 'No brand'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">{p.category_name || '—'}</td>
                      <td className="px-4 py-3 tabular-nums">
                        <span className="text-ink-muted">{p.variant_count} var, </span>
                        <strong className={lowStock ? 'text-warn' : stock === 0 ? 'text-danger' : 'text-ink'}>
                          {stock} in stock
                        </strong>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-ink tabular-nums">
                        {p.min_price === null
                          ? '—'
                          : Number(p.min_price) === Number(p.max_price)
                            ? formatINR(p.min_price)
                            : `${formatINR(p.min_price)} – ${formatINR(p.max_price)}`}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/admin/products/${p.product_id}/edit`}
                            aria-label={`Edit ${p.product_name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.product_name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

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
