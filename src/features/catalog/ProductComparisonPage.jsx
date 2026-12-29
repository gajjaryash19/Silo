import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { readStorage, writeStorage } from '@/services/storage';
import {
  EASE_OUT,
  SPRING_GLASS_BOUNCE,
  SPRING_GLASS_CARD,
} from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { Modal } from '@/components/ui/Modal';
import {
  formatCategoryLabel,
  sortCategories,
} from '@/features/catalog/components/CatalogFilterSheet';

const STORAGE_KEY = 'compare:v1';
const MAX_DEVICES = 4;

function normalizeVal(val) {
  return String(val ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function ComparePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [specKeys, setSpecKeys] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState('all');

  const loadIds = async (idsParam) => {
    setLoading(true);
    try {
      const qs = idsParam ? `?ids=${encodeURIComponent(idsParam)}` : '';
      const res = await api.get(`/api/compare.php${qs}`);
      setProducts(res.products || []);
      setSpecKeys(res.spec_keys || []);
      setCatalog(res.catalog || []);
      if (res.ids?.length) {
        writeStorage(STORAGE_KEY, res.ids);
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
      const stored = readStorage(STORAGE_KEY, []);
      if (Array.isArray(stored) && stored.length > 0) {
        loadIds(stored.join(','));
        return;
      }
    }
    loadIds('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const syncIds = (nextIds) => {
    writeStorage(STORAGE_KEY, nextIds);
    const next = new URLSearchParams(searchParams);
    if (nextIds.length > 0) {
      next.set('ids', nextIds.join(','));
    } else {
      next.delete('ids');
    }
    setSearchParams(next, { replace: true });
    loadIds(nextIds.join(','));
  };

  const handleAdd = async (productId) => {
    const curIds = products.map((p) => p.product_id);
    if (curIds.length >= MAX_DEVICES) {
      showToast('Compare up to 4 products at a time.', 'warning');
      return;
    }
    if (new Set(curIds).has(productId)) return;
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'add', product_id: productId }).catch(() => {});
    }
    setPickerOpen(false);
    setPickerSearch('');
    setPickerCategory('all');
    syncIds([...curIds, productId]);
  };

  const handleRemove = async (productId) => {
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'remove', product_id: productId }).catch(() => {});
    }
    const nextIds = products.map((p) => p.product_id).filter((id) => id !== productId);
    if (nextIds.length < 2) setDiffOnly(false);
    syncIds(nextIds);
  };

  const handleClear = async () => {
    if (isAuthenticated) {
      await api.post('/api/compare.php', { action: 'clear' }).catch(() => {});
    }
    setDiffOnly(false);
    syncIds([]);
  };

  const pickerCategories = useMemo(() => {
    const map = new Map();
    catalog.forEach((item) => {
      if (item.category_name && !map.has(item.category_name)) {
        map.set(item.category_name, { category_name: item.category_name });
      }
    });
    return sortCategories(Array.from(map.values()));
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const chosen = new Set(products.map((p) => p.product_id));
    return catalog.filter((item) => {
      if (chosen.has(item.product_id)) return false;
      if (pickerCategory !== 'all' && item.category_name !== pickerCategory) return false;
      if (!q) return true;
      const catLabel = formatCategoryLabel(item.category_name).toLowerCase();
      return (
        item.product_name.toLowerCase().includes(q) ||
        item.brand_name.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [catalog, pickerSearch, pickerCategory, products]);

  // Suggest up to 3 un-selected devices (prioritizing matching category of current selection)
  const quickSuggestions = useMemo(() => {
    const chosen = new Set(products.map((p) => p.product_id));
    const activeCats = new Set(products.map((p) => p.category_name));
    const available = catalog.filter((item) => !chosen.has(item.product_id));
    const sameCat = available.filter((item) => activeCats.has(item.category_name));
    const rest = available.filter((item) => !activeCats.has(item.category_name));
    return [...sameCat, ...rest].slice(0, 3);
  }, [catalog, products]);

  const { bestPriceId, bestRatingId, diffSpecSet } = useMemo(() => {
    const diffSet = new Set();
    specKeys.forEach((k) => {
      if (products.length < 2) return;
      const vals = products.map((p) => normalizeVal(p.specifications?.[k] ?? '—'));
      if (new Set(vals).size > 1) diffSet.add(k);
    });

    if (products.length < 2) {
      return { bestPriceId: null, bestRatingId: null, diffSpecSet: diffSet };
    }

    const prices = products.map((p) => Number(p.min_price) || 0).filter((n) => n > 0);
    const minP = prices.length ? Math.min(...prices) : null;
    const maxP = prices.length ? Math.max(...prices) : null;
    const bpId =
      minP !== null && maxP !== null && minP < maxP
        ? products.find((p) => Number(p.min_price) === minP)?.product_id ?? null
        : null;

    const rated = products.filter((p) => Number(p.review_count) > 0);
    const maxR = rated.length ? Math.max(...rated.map((p) => Number(p.avg_rating) || 0)) : 0;
    const minR = rated.length ? Math.min(...rated.map((p) => Number(p.avg_rating) || 0)) : 0;
    const brId =
      rated.length >= 2 && maxR > minR
        ? rated.find((p) => Number(p.avg_rating) === maxR)?.product_id ?? null
        : null;

    return { bestPriceId: bpId, bestRatingId: brId, diffSpecSet: diffSet };
  }, [products, specKeys]);

  const baseRows = useMemo(
    () => [
      {
        key: '__price',
        label: 'Starting price',
        diff:
          products.length >= 2 &&
          new Set(products.map((p) => `${Number(p.min_price) || 0}-${Number(p.max_price) || 0}`)).size > 1,
        render: (p) => (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15.5px] font-semibold tracking-[-0.01em] text-ink tabular-nums">
              {p.max_price > p.min_price
                ? `${formatINRCompact(p.min_price)} – ${formatINRCompact(p.max_price)}`
                : formatINRCompact(p.min_price)}
            </span>
            {bestPriceId === p.product_id && (
              <span className="inline-flex items-center rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
                Best value
              </span>
            )}
          </div>
        ),
      },
      {
        key: '__category',
        label: 'Category',
        diff:
          products.length >= 2 &&
          new Set(products.map((p) => normalizeVal(p.category_name))).size > 1,
        render: (p) => (
          <span className="text-[14px] text-ink">{formatCategoryLabel(p.category_name)}</span>
        ),
      },
      {
        key: '__condition',
        label: 'Condition',
        diff:
          products.length >= 2 &&
          new Set(products.map((p) => normalizeVal(p.condition))).size > 1,
        render: (p) => (
          <span className="inline-flex items-center rounded-full bg-surface-sunk px-2.5 py-0.5 text-[12px] font-medium text-ink">
            {p.condition}
          </span>
        ),
      },
      {
        key: '__rating',
        label: 'Rating',
        diff:
          products.length >= 2 &&
          new Set(products.map((p) => `${Number(p.avg_rating) || 0}:${Number(p.review_count) || 0}`)).size > 1,
        render: (p) =>
          p.review_count > 0 ? (
            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
                {Number(p.avg_rating).toFixed(1)}
              </span>
              <span className="text-[12.5px] text-ink-subtle">({p.review_count})</span>
              {bestRatingId === p.product_id && (
                <span className="inline-flex items-center rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn">
                  Top rated
                </span>
              )}
            </div>
          ) : (
            <span className="text-[13px] text-ink-subtle">No reviews yet</span>
          ),
      },
      {
        key: '__stock',
        label: 'Availability',
        diff:
          products.length >= 2 &&
          new Set(products.map((p) => (Number(p.total_stock) > 0 ? 'in' : 'out'))).size > 1,
        render: (p) => (
          <span
            className={`inline-flex items-center gap-1.5 text-[13.5px] font-medium tabular-nums ${
              p.total_stock > 0 ? 'text-ok' : 'text-danger'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${p.total_stock > 0 ? 'bg-ok' : 'bg-danger'}`}
            />
            {p.total_stock > 0 ? `In stock (${p.total_stock})` : 'Out of stock'}
          </span>
        ),
      },
      {
        key: '__colors',
        label: 'Finishes',
        diff:
          products.length >= 2 &&
          new Set(
            products.map((p) =>
              (p.colors || [])
                .map((c) => normalizeVal(c))
                .sort()
                .join('|')
            )
          ).size > 1,
        render: (p) => (
          <span className="text-[13.5px] text-ink-muted">
            {p.colors?.length ? p.colors.join(', ') : '—'}
          </span>
        ),
      },
    ],
    [products, bestPriceId, bestRatingId]
  );

  const visibleBaseRows = useMemo(() => {
    if (!diffOnly || products.length < 2) return baseRows;
    return baseRows.filter((row) => row.diff);
  }, [baseRows, diffOnly, products.length]);

  const visibleSpecKeys = useMemo(() => {
    if (!diffOnly || products.length < 2) return specKeys;
    return specKeys.filter((k) => diffSpecSet.has(k));
  }, [specKeys, diffOnly, products.length, diffSpecSet]);

  const baseDiffCount = baseRows.filter((r) => r.diff).length;
  const totalDiffCount = baseDiffCount + diffSpecSet.size;
  const totalFieldCount = baseRows.length + specKeys.length;

  const emptySlotCount = Math.max(0, MAX_DEVICES - products.length);
  const totalCols = Math.max(1, products.length + (emptySlotCount > 0 ? 1 : 0));
  const gridColClass =
    'grid [grid-template-columns:132px_repeat(var(--cmp-cols),minmax(216px,1fr))] sm:[grid-template-columns:minmax(156px,190px)_repeat(var(--cmp-cols),minmax(224px,1fr))]';
  const gridColStyle = { '--cmp-cols': totalCols };

  return (
    <div className="bg-canvas py-6 sm:py-10 lg:py-12">
      <div className="wrap space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <p className="text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
                Side-by-side matrix
              </p>
              <span className="h-3 w-px bg-black/15" aria-hidden="true" />
              <span className="tabular-nums text-[12.5px] font-medium text-ink">
                {products.length} of {MAX_DEVICES} selected
              </span>
            </div>
            <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
              Compare devices
            </h1>
            <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
              Evaluate pricing, finishes, stock, and technical specifications across up to four devices in one aligned view.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {products.length >= 2 && (
              <div
                role="tablist"
                aria-label="Specification filter"
                className="inline-flex items-center rounded-full border border-black/[0.08] bg-surface-sunk p-1"
              >
                {[
                  { id: false, label: 'All specs', count: totalFieldCount },
                  { id: true, label: 'Differences', count: totalDiffCount },
                ].map((opt) => {
                  const active = diffOnly === opt.id;
                  return (
                    <button
                      key={String(opt.id)}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDiffOnly(opt.id)}
                      className={`btn-press relative inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-colors ${
                        active ? 'text-white' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="cmp-diff-pill"
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                          className="absolute inset-0 rounded-full bg-ink"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                      <span
                        className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-black/[0.07] text-ink-subtle'
                        }`}
                      >
                        {opt.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {products.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/10 bg-surface px-4 text-[13px] font-medium text-ink-muted transition-colors hover:border-danger/30 hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}

            {products.length < MAX_DEVICES && (
              <motion.button
                type="button"
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                onClick={() => setPickerOpen(true)}
                className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-ink-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add device</span>
              </motion.button>
            )}
          </div>
        </header>

        {/* Body */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-[24px] border border-black/[0.06] bg-surface"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <section className="rounded-[28px] border border-black/[0.06] bg-surface p-6 shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)] sm:p-10">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {['01', '02', '03', '04'].map((num) => (
                <motion.button
                  key={num}
                  type="button"
                  whileHover={reduceMotion ? undefined : { y: -3 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={SPRING_GLASS_BOUNCE}
                  onClick={() => setPickerOpen(true)}
                  className="group flex min-h-48 flex-col items-center justify-center rounded-[22px] border border-dashed border-black/15 bg-canvas/70 p-6 text-center transition-colors hover:border-black/35 hover:bg-canvas"
                >
                  <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-subtle">
                    SLOT {num}
                  </span>
                  <span className="mt-4 flex h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-surface text-ink transition-transform duration-200 group-hover:scale-105 group-hover:bg-ink group-hover:text-white">
                    <Plus className="h-4.5 w-4.5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="mt-3 text-[13.5px] font-medium text-ink-muted group-hover:text-ink">
                    Select device
                  </span>
                </motion.button>
              ))}
            </div>

            {quickSuggestions.length > 0 && (
              <div className="mt-8 border-t border-black/[0.06] pt-6">
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-subtle">
                    Quick add from catalog
                  </p>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="text-[13px] font-semibold text-brand hover:underline"
                  >
                    Browse all
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {quickSuggestions.map((item) => (
                    <button
                      key={item.product_id}
                      type="button"
                      onClick={() => handleAdd(item.product_id)}
                      className="btn-press group flex items-center gap-3 rounded-[18px] border border-black/[0.06] bg-canvas/60 p-3 text-left transition-colors hover:border-black/20 hover:bg-canvas"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface p-1.5">
                        {item.image_src && (
                          <SmartProductImage src={item.image_src} alt="" paddingClass="p-0.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-ink">
                          {item.product_name}
                        </p>
                        <p className="text-[12px] text-ink-subtle tabular-nums">
                          {formatINRCompact(item.starting_price)}
                        </p>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="overflow-x-auto no-scrollbar rounded-[28px] border border-black/[0.06] bg-surface shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)]">
            <div className="min-w-[680px]">
              {/* Sticky Floating Device Header Rail */}
              <div
                style={gridColStyle}
                className={`sticky top-0 z-10 items-stretch border-b border-black/[0.08] bg-surface/95 backdrop-blur-md ${gridColClass}`}
              >
                <div className="flex flex-col justify-end p-3.5 sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    Specification
                  </p>
                  {products.length >= 2 && (
                    <p className="mt-1 text-[12px] text-ink-muted tabular-nums">
                      {diffOnly
                        ? `${totalDiffCount} difference${totalDiffCount === 1 ? '' : 's'}`
                        : `${totalDiffCount} of ${totalFieldCount} differ`}
                    </p>
                  )}
                </div>

                {products.map((p) => (
                  <motion.div
                    key={p.product_id}
                    layout="position"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_GLASS_CARD}
                    className="relative flex flex-col border-l border-black/[0.06] p-5 sm:p-6"
                  >
                    <button
                      type="button"
                      onClick={() => handleRemove(p.product_id)}
                      aria-label={`Remove ${p.product_name}`}
                      className="btn-press absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-canvas text-ink-muted transition-colors hover:border-danger/30 hover:bg-danger-soft hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <Link to={`/products/${p.product_id}`} className="group block flex-1">
                      <div className="mb-4 flex h-36 items-center justify-center rounded-[18px] bg-canvas p-3 transition-transform duration-300 group-hover:scale-[1.02]">
                        {p.image_src && (
                          <SmartProductImage
                            src={p.image_src}
                            alt={p.product_name}
                            paddingClass="p-1"
                          />
                        )}
                      </div>
                      <p className="text-[11.5px] font-medium text-ink-subtle">{p.brand_name}</p>
                      <h2 className="mt-0.5 text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-ink group-hover:text-brand">
                        {p.product_name}
                      </h2>
                    </Link>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-2">
                      <span className="text-[14px] font-semibold text-ink tabular-nums">
                        {formatINRCompact(p.min_price)}
                      </span>
                      <Link
                        to={`/products/${p.product_id}`}
                        className="btn-press inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-white hover:bg-ink-hover"
                      >
                        View
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </motion.div>
                ))}

                {/* Redesigned Interactive Quick-Add Studio Slot */}
                {emptySlotCount > 0 && (
                  <div className="flex flex-col border-l border-black/[0.06] bg-canvas/45 p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-medium tracking-[0.12em] text-ink-subtle">
                        SLOT 0{products.length + 1}
                      </span>
                      <span className="text-[11.5px] text-ink-subtle">
                        {emptySlotCount} open
                      </span>
                    </div>

                    <div className="mt-3 flex-1 space-y-2">
                      {quickSuggestions.map((item) => (
                        <button
                          key={item.product_id}
                          type="button"
                          onClick={() => handleAdd(item.product_id)}
                          className="btn-press group flex w-full items-center gap-2.5 rounded-[14px] border border-black/[0.06] bg-surface p-2 text-left transition-colors hover:border-black/25"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas p-1">
                            {item.image_src && (
                              <SmartProductImage src={item.image_src} alt="" paddingClass="p-0.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12.5px] font-semibold text-ink">
                              {item.product_name}
                            </p>
                            <p className="text-[11px] text-ink-subtle tabular-nums">
                              {formatINRCompact(item.starting_price)}
                            </p>
                          </div>
                          <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full bg-canvas text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="btn-press mt-3 inline-flex min-h-9.5 w-full items-center justify-center gap-1.5 rounded-full border border-black/12 bg-surface text-[12.5px] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      Browse all devices
                    </button>
                  </div>
                )}
              </div>

              {/* Overview Rows (now properly filtered when Differences is active!) */}
              {visibleBaseRows.length > 0 && (
                <div className="divide-y divide-black/[0.06]">
                  <AnimatePresence initial={false}>
                    {visibleBaseRows.map((row) => (
                      <motion.div
                        key={row.key}
                        layout="position"
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }
                        }
                        transition={SPRING_GLASS_CARD}
                        style={gridColStyle}
                        className={`items-center transition-colors hover:bg-canvas/55 ${gridColClass}`}
                      >
                        <div className="flex items-center gap-2 px-3.5 py-4 text-[13px] font-medium text-ink-muted sm:px-6">
                          <span>{row.label}</span>
                          {row.diff && (
                            <span
                              aria-label="Differs across devices"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                            />
                          )}
                        </div>
                        {products.map((p) => (
                          <div key={p.product_id} className="border-l border-black/[0.06] px-5 py-4 sm:px-6">
                            {row.render(p)}
                          </div>
                        ))}
                        {emptySlotCount > 0 && (
                          <div className="border-l border-black/[0.06] bg-canvas/25" />
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {/* Technical Specifications Section */}
              {specKeys.length > 0 && (
                <>
                  <div className="flex items-center justify-between border-y border-black/[0.08] bg-canvas/70 px-3.5 py-3 sm:px-6">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                      Technical specifications
                    </span>
                    <span className="text-[12px] text-ink-subtle tabular-nums">
                      Showing {visibleSpecKeys.length} of {specKeys.length}
                    </span>
                  </div>

                  {visibleSpecKeys.length === 0 ? (
                    <div className="px-6 py-10 text-center text-[14px] text-ink-muted">
                      Every technical specification matches across these devices.{' '}
                      <button
                        type="button"
                        onClick={() => setDiffOnly(false)}
                        className="font-semibold text-brand hover:underline"
                      >
                        Show all specs
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-black/[0.06]">
                      <AnimatePresence initial={false}>
                        {visibleSpecKeys.map((key) => {
                          const isDiff = diffSpecSet.has(key);
                          return (
                            <motion.div
                              key={key}
                              layout="position"
                              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={
                                reduceMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }
                              }
                              transition={SPRING_GLASS_CARD}
                              style={gridColStyle}
                              className={`items-start transition-colors hover:bg-canvas/55 ${gridColClass}`}
                            >
                              <div className="flex items-center gap-2 px-3.5 py-4 text-[13px] font-medium text-ink-muted sm:px-6">
                                <span>{key}</span>
                                {isDiff && (
                                  <span
                                    aria-label="Differs across devices"
                                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                                  />
                                )}
                              </div>
                              {products.map((p) => {
                                const val = p.specifications?.[key];
                                return (
                                  <div
                                    key={p.product_id}
                                    className={`border-l border-black/[0.06] px-5 py-4 text-[13.5px] leading-relaxed sm:px-6 ${
                                      val ? 'text-ink' : 'text-ink-subtle'
                                    }`}
                                  >
                                    {val ?? '—'}
                                  </div>
                                );
                              })}
                              {emptySlotCount > 0 && (
                                <div className="border-l border-black/[0.06] bg-canvas/25" />
                              )}
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  )}
                </>
              )}

              {diffOnly && visibleBaseRows.length === 0 && visibleSpecKeys.length === 0 && (
                <div className="px-6 py-12 text-center text-[14px] text-ink-muted">
                  These devices are identical across all listed fields.{' '}
                  <button
                    type="button"
                    onClick={() => setDiffOnly(false)}
                    className="font-semibold text-brand hover:underline"
                  >
                    View all fields
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Redesigned 2-Column Category-Filtered Device Picker Modal */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add device to comparison"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Search devices, brands, or categories..."
              aria-label="Search devices to compare"
              className="h-12 w-full rounded-full border border-black/10 bg-canvas pl-11 pr-10 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-surface focus:outline-none"
            />
            {pickerSearch.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setPickerSearch('')}
                className="btn-press absolute right-2.5 top-1/2 flex h-7.5 w-7.5 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-black/[0.06] hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Horizontal Category Filter Track */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {[{ category_name: 'all', label: 'All' }, ...pickerCategories.map((c) => ({
              category_name: c.category_name,
              label: formatCategoryLabel(c.category_name),
            }))].map((cat) => {
              const active = pickerCategory === cat.category_name;
              return (
                <button
                  key={cat.category_name}
                  type="button"
                  onClick={() => setPickerCategory(cat.category_name)}
                  className={`btn-press relative shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                    active ? 'text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cmp-picker-cat"
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* 2-Column Sculpted Device Grid */}
          {filteredCatalog.length === 0 ? (
            <div className="rounded-[20px] bg-canvas/70 px-6 py-12 text-center text-[13.5px] text-ink-muted">
              No matching devices available to add.
            </div>
          ) : (
            <div className="grid max-h-[54vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredCatalog.slice(0, 36).map((item) => (
                <motion.button
                  key={item.product_id}
                  type="button"
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  onClick={() => handleAdd(item.product_id)}
                  className="group flex items-center gap-3.5 rounded-[18px] border border-black/[0.06] bg-canvas/55 p-3 text-left transition-colors hover:border-black/25 hover:bg-surface"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-surface p-1.5 ring-1 ring-black/[0.05]">
                    {item.image_src && (
                      <SmartProductImage src={item.image_src} alt="" paddingClass="p-0.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-ink-subtle">
                      {item.brand_name} · {formatCategoryLabel(item.category_name)}
                    </p>
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {item.product_name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-ink-muted tabular-nums">
                      {formatINRCompact(item.starting_price)}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink ring-1 ring-black/10 transition-colors group-hover:bg-ink group-hover:text-white group-hover:ring-ink">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </span>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
