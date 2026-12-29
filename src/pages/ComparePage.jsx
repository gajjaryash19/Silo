import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Star, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import { formatINRCompact } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SmartProductImage } from '../components/ui/SmartProductImage';
import { Modal } from '../components/ui/Modal';

const STORAGE_KEY = 'silo_compare_ids';

export function ComparePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [specKeys, setSpecKeys] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const loadIds = async (idsParam) => {
    setLoading(true);
    try {
      const qs = idsParam ? `?ids=${encodeURIComponent(idsParam)}` : '';
      const res = await api.get(`/api/compare.php${qs}`);
      setProducts(res.products || []);
      setSpecKeys(res.spec_keys || []);
      setCatalog(res.catalog || []);
      if (res.ids?.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.ids));
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fromUrl = searchParams.get('ids');
    if (fromUrl) {
      loadIds(fromUrl);
      return;
    }
    if (!isAuthenticated) {
      try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        if (Array.isArray(stored) && stored.length > 0) {
          loadIds(stored.join(','));
          return;
        }
      } catch {
        // ignore bad localStorage
      }
    }
    loadIds('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const syncIds = (nextIds) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
    if (nextIds.length > 0) {
      searchParams.set('ids', nextIds.join(','));
    } else {
      searchParams.delete('ids');
    }
    setSearchParams(searchParams, { replace: true });
    loadIds(nextIds.join(','));
  };

  const handleAdd = async (productId) => {
    const curIds = products.map((p) => p.product_id);
    if (curIds.includes(productId)) return;
    if (curIds.length >= 4) {
      showToast('Compare up to 4 products at a time.', 'warning');
      return;
    }
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'add', product_id: productId }).catch(() => {});
    }
    setPickerOpen(false);
    setPickerSearch('');
    syncIds([...curIds, productId]);
  };

  const handleRemove = async (productId) => {
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'remove', product_id: productId }).catch(() => {});
    }
    const nextIds = products.map((p) => p.product_id).filter((id) => id !== productId);
    syncIds(nextIds);
  };

  const handleClear = async () => {
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'clear' }).catch(() => {});
    }
    syncIds([]);
  };

  const filteredCatalog = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const chosen = new Set(products.map((p) => p.product_id));
    return catalog.filter((item) => {
      if (chosen.has(item.product_id)) return false;
      if (!q) return true;
      return (
        item.product_name.toLowerCase().includes(q) ||
        item.brand_name.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q)
      );
    });
  }, [catalog, pickerSearch, products]);

  const visibleSpecKeys = useMemo(() => {
    if (!diffOnly || products.length < 2) return specKeys;
    return specKeys.filter((k) => {
      const vals = products.map((p) => String(p.specifications?.[k] ?? '—'));
      return new Set(vals).size > 1;
    });
  }, [specKeys, diffOnly, products]);

  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
              Compare devices
            </h1>
            <p className="mt-2 text-[15px] text-ink-muted">
              Side-by-side pricing, condition, availability, and technical specifications (up to 4 devices).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {products.length >= 2 && (
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={diffOnly}
                  onChange={(e) => setDiffOnly(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                Differences only
              </label>
            )}
            {products.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink-muted hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Clear
              </button>
            )}
            {products.length < 4 && (
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-ink-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add device
              </button>
            )}
          </div>
        </header>

        {loading ? (
          <p className="py-16 text-center text-[14px] text-ink-muted">Loading comparison...</p>
        ) : products.length === 0 ? (
          <div className="rounded-plinth bg-surface p-12 text-center">
            <h2 className="text-[20px] font-semibold text-ink">Start comparing</h2>
            <p className="mt-2 text-[14px] text-ink-muted">
              Select 2 to 4 smartphones, laptops, tablets, smartwatches, earbuds, or trackers to compare side by side.
            </p>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="btn-press mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Choose devices
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-plinth bg-surface">
            <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-line align-top">
                  <th className="w-48 bg-surface-sunk px-5 py-5 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                    Device
                  </th>
                  {products.map((p) => (
                    <th key={p.product_id} className="min-w-[200px] px-5 py-5">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => handleRemove(p.product_id)}
                          aria-label={`Remove ${p.product_name}`}
                          className="absolute right-0 top-0 inline-flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:text-danger"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <Link to={`/products/${p.product_id}`} className="block">
                          <div className="mx-auto mb-3 h-32 w-32">
                            {p.image_src && <SmartProductImage src={p.image_src} alt={p.product_name} paddingClass="p-2" />}
                          </div>
                          <p className="text-[12px] font-medium text-ink-muted">{p.brand_name}</p>
                          <p className="mt-0.5 text-[15px] font-semibold text-ink hover:text-brand">
                            {p.product_name}
                          </p>
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Price</td>
                  {products.map((p) => (
                    <td key={p.product_id} className="px-5 py-3.5 font-semibold text-ink tabular-nums">
                      {p.max_price > p.min_price
                        ? `${formatINRCompact(p.min_price)} – ${formatINRCompact(p.max_price)}`
                        : formatINRCompact(p.min_price)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Category</td>
                  {products.map((p) => (
                    <td key={p.product_id} className="px-5 py-3.5 text-ink">{p.category_name}</td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Condition</td>
                  {products.map((p) => (
                    <td key={p.product_id} className="px-5 py-3.5 text-ink">{p.condition}</td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Rating</td>
                  {products.map((p) => (
                    <td key={p.product_id} className="px-5 py-3.5 tabular-nums">
                      {p.review_count > 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
                          {Number(p.avg_rating).toFixed(1)} ({p.review_count})
                        </span>
                      ) : (
                        <span className="text-ink-subtle">No reviews</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Availability</td>
                  {products.map((p) => (
                    <td key={p.product_id} className={`px-5 py-3.5 font-medium tabular-nums ${p.total_stock > 0 ? 'text-ok' : 'text-danger'}`}>
                      {p.total_stock > 0 ? `In stock (${p.total_stock})` : 'Out of stock'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">Finishes</td>
                  {products.map((p) => (
                    <td key={p.product_id} className="px-5 py-3.5 text-[13px] text-ink-muted">
                      {p.colors.join(', ') || '—'}
                    </td>
                  ))}
                </tr>
                {visibleSpecKeys.map((key) => (
                  <tr key={key}>
                    <td className="bg-surface-sunk px-5 py-3.5 text-[13px] font-medium text-ink-muted">
                      {key}
                    </td>
                    {products.map((p) => (
                      <td key={p.product_id} className="px-5 py-3.5 text-[13.5px] text-ink">
                        {p.specifications?.[key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Add device to comparison">
        <div className="space-y-4">
          <input
            type="search"
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            placeholder="Search by product, brand, or category..."
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] focus:border-brand focus:outline-none"
          />
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">
            {filteredCatalog.slice(0, 30).map((item) => (
              <li key={item.product_id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-canvas p-1">
                    {item.image_src && <SmartProductImage src={item.image_src} alt="" paddingClass="p-0.5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-ink">{item.product_name}</p>
                    <p className="text-[12px] text-ink-muted tabular-nums">
                      {item.brand_name} · {item.category_name} · {formatINRCompact(item.starting_price)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdd(item.product_id)}
                  className="shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-ink-hover"
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </div>
  );
}
