import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { Loupe } from '@lucasmarkes/hairline/react';
import { api } from '../lib/api';
import { formatINRCompact } from '../lib/format';
import { ProductCard } from '../components/ui/ProductCard';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { FilterControls, MobileFilterSheet } from '../components/catalog/FilterSheet';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const brand = searchParams.get('brand') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const sort = searchParams.get('sort') || 'newest';

  const [searchDraft, setSearchDraft] = useState(search);
  const [minPriceDraft, setMinPriceDraft] = useState(minPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(maxPrice);

  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  useEffect(() => {
    setMinPriceDraft(minPrice);
    setMaxPriceDraft(maxPrice);
  }, [minPrice, maxPrice]);

  // Debounce search typing -> URL (replace history, functional update avoids clobbering other filters)
  useEffect(() => {
    const trimmed = searchDraft.trim();
    if (trimmed === search) return undefined;
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) next.set('search', trimmed);
          else next.delete('search');
          return next;
        },
        { replace: true }
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [searchDraft, search, setSearchParams]);

  const fetchProducts = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (brand) qs.set('brand', brand);
    if (category) qs.set('category', category);
    if (minPrice) qs.set('min_price', minPrice);
    if (maxPrice) qs.set('max_price', maxPrice);
    if (sort) qs.set('sort', sort);

    api
      .get(`/api/products.php?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setBrands(res.brands || []);
        setCategories(res.categories || []);
        setWishlistIds(res.wishlist_ids || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, brand, category, minPrice, maxPrice, sort]);

  useEffect(() => fetchProducts(), [fetchProducts]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const applyPriceRange = (min, max) => {
    const next = new URLSearchParams(searchParams);
    if (min !== '') next.set('min_price', String(min));
    else next.delete('min_price');
    if (max !== '') next.set('max_price', String(max));
    else next.delete('max_price');
    setSearchParams(next);
  };

  const handleApplyPriceForm = (e) => {
    e.preventDefault();
    applyPriceRange(minPriceDraft.trim(), maxPriceDraft.trim());
  };

  const handleSelectPreset = (min, max) => {
    const isSame = minPriceDraft === min && maxPriceDraft === max;
    const nextMin = isSame ? '' : min;
    const nextMax = isSame ? '' : max;
    setMinPriceDraft(nextMin);
    setMaxPriceDraft(nextMax);
    applyPriceRange(nextMin, nextMax);
  };

  const clearAll = () => {
    setSearchDraft('');
    setMinPriceDraft('');
    setMaxPriceDraft('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchDraft.trim());
  };

  const categoryLabel = useMemo(() => {
    if (!category) return '';
    const lower = category.toLowerCase();
    const aliasMap = {
      phones: 'Smartphones',
      'smart-phones': 'Smartphones',
      'smart phones': 'Smartphones',
      watches: 'Smartwatches',
      accessories: 'Smart Tags and Trackers',
      'audio & earbuds': 'Earbuds and Headphones',
    };
    const found = categories.find(
      (c) =>
        c.category_name.toLowerCase() === lower ||
        String(c.slug || '').toLowerCase() === lower
    );
    return found ? found.category_name : aliasMap[lower] || category;
  }, [category, categories]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (search) chips.push({ key: 'search', label: `Search: ${search}`, remove: () => updateParam('search', '') });
    if (category) chips.push({ key: 'category', label: categoryLabel, remove: () => updateParam('category', '') });
    if (brand) chips.push({ key: 'brand', label: brand, remove: () => updateParam('brand', '') });
    if (minPrice || maxPrice) {
      const label =
        minPrice && maxPrice
          ? `${formatINRCompact(minPrice)} – ${formatINRCompact(maxPrice)}`
          : minPrice
            ? `From ${formatINRCompact(minPrice)}`
            : `Up to ${formatINRCompact(maxPrice)}`;
      chips.push({ key: 'price', label, remove: () => applyPriceRange('', '') });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, categoryLabel, brand, minPrice, maxPrice, searchParams]);

  const hasFilters = activeChips.length > 0;
  const pageTitle = brand
    ? `${brand} devices`
    : search
      ? `Results for "${search}"`
      : categoryLabel || 'Catalog';

  const filterProps = {
    searchDraft,
    onSearchDraftChange: setSearchDraft,
    onSearchSubmit: handleSearchSubmit,
    categories,
    category,
    onCategoryChange: (val) => updateParam('category', val),
    brands,
    brand,
    onBrandChange: (val) => updateParam('brand', val),
    minPriceDraft,
    maxPriceDraft,
    onMinPriceChange: setMinPriceDraft,
    onMaxPriceChange: setMaxPriceDraft,
    onApplyPrice: handleApplyPriceForm,
    onSelectPreset: handleSelectPreset,
    hasFilters,
    onClearAll: clearAll,
  };

  return (
    <div className="bg-canvas py-10 lg:py-14">
      <div className="wrap">
        {/* Page Heading + Sort */}
        <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.06] tracking-tight text-ink">
              {pageTitle}
            </h1>
            <p className="mt-1.5 text-[14px] text-ink-muted tabular-nums">
              {loading
                ? 'Loading devices...'
                : `${products.length} device${products.length === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <label htmlFor="catalog-sort-desktop" className="text-[13px] font-medium text-ink-muted">
              Sort
            </label>
            <select
              id="catalog-sort-desktop"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-11 rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] font-medium text-ink focus:border-brand focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="rating">Top rated</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Mobile Sticky Filter & Sort Bar */}
        <div className="glass-chrome sticky top-0 z-30 -mx-5 flex items-center gap-2.5 border-b border-line px-5 py-2.5 sm:top-19 sm:-mx-8 sm:px-8 lg:hidden">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="btn-press inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
          </button>

          <label htmlFor="catalog-sort-mobile" className="sr-only">
            Sort products
          </label>
          <div className="relative flex-1">
            <select
              id="catalog-sort-mobile"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-11 w-full appearance-none rounded-full border border-line-strong bg-surface pl-4 pr-10 text-[14px] font-medium text-ink focus:border-brand focus:outline-none"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="rating">Top rated</option>
              <option value="name">Name (A–Z)</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
          </div>
        </div>

        {/* Active Chips */}
        {activeChips.length > 0 && (
          <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.remove}
                className="btn-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line-strong bg-surface pl-4 pr-3 text-[13px] font-medium text-ink hover:bg-surface-sunk"
              >
                <span>{chip.label}</span>
                <X className="h-3.5 w-3.5 text-ink-muted" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="btn-press inline-flex min-h-11 shrink-0 items-center px-3 text-[13px] font-medium text-brand hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[248px_1fr]">
          {/* Desktop Sidebar Rail */}
          <aside className="hidden h-fit lg:sticky lg:top-24 lg:block" aria-label="Catalog filters">
            <FilterControls {...filterProps} />
          </aside>

          {/* Product Grid */}
          <section>
            {error && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-danger-soft px-4 py-3.5 text-[14px] text-danger">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={fetchProducts}
                  className="btn-press inline-flex min-h-11 items-center rounded-lg bg-surface px-4 text-[13px] font-semibold text-ink hover:bg-surface-sunk"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 lg:gap-x-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <SkeletonCard key={n} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-plinth bg-surface-sunk px-6 py-16 text-center">
                <Loupe className="hairline-on-sunk w-44 max-w-full" intensity={0.6} label="Magnifying loupe over empty search grid" />
                <h2 className="mt-2 text-[18px] font-semibold text-ink">
                  No devices match these filters.
                </h2>
                <p className="mt-1.5 max-w-[36ch] text-[14px] text-ink-muted">
                  Try widening your price range or removing one of the active selections.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="btn-press mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 lg:gap-x-6">
                {products.map((prod) => (
                  <ProductCard
                    key={prod.product_id}
                    product={prod}
                    isWishlisted={wishlistIds.includes(prod.product_id)}
                    onWishlistChange={(id, added) =>
                      setWishlistIds((prev) =>
                        added ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
                      )
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <MobileFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        resultCount={products.length}
        hasFilters={hasFilters}
        onClearAll={clearAll}
      >
        <FilterControls {...filterProps} />
      </MobileFilterSheet>
    </div>
  );
}
