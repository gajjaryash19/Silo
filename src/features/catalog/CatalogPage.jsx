import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Loupe } from '@lucasmarkes/hairline/react';
import { api } from '@/services/apiClient';
import {
  SPRING_DOCK_CLOSE,
  SPRING_DOCK_EXPAND,
  SPRING_GLASS_BOUNCE,
  SPRING_GLASS_CARD,
} from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { ProductCard } from '@/components/ui/ProductCard';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import {
  FilterControls,
  MobileFilterSheet,
  formatCategoryLabel,
  isCategoryMatch,
} from '@/features/catalog/components/CatalogFilterSheet';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to high' },
  { value: 'price_desc', label: 'Price: High to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name (A–Z)' },
];

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useTransitionNavigate();
  const reduceMotion = useReducedMotion();
  const { cartCount } = useAuth();

  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  // Floating glass dock elevation state (driven by 1px IntersectionObserver sentinel)
  const sentinelRef = useRef(null);
  const [isStuck, setIsStuck] = useState(false);

  // Active desktop/mobile Liquid Glass popover ('brand' | 'sort' | 'sort-mobile' | null)
  const [openMenu, setOpenMenu] = useState(null);
  const menuContainerRef = useRef(null);
  const brandTriggerRef = useRef(null);
  const sortTriggerRef = useRef(null);
  const searchInputRef = useRef(null);
  const categoryNavRef = useRef(null);
  const [searchFocused, setSearchFocused] = useState(false);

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

  // Observe whether the floating Liquid Glass bar has docked at the top edge
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { threshold: 0, rootMargin: '-12px 0px 0px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Keep active category pill fully scrolled into view inside narrow viewports
  useEffect(() => {
    const activeBtn = categoryNavRef.current?.querySelector('[aria-pressed="true"]');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [category, categories]);

  // Dismiss open popover on outside pointerdown or Escape
  useEffect(() => {
    if (!openMenu) return undefined;
    const onPointerDown = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const prev = openMenu;
        setOpenMenu(null);
        requestAnimationFrame(() => {
          if (prev === 'brand') brandTriggerRef.current?.focus();
          else if (prev === 'sort') sortTriggerRef.current?.focus();
        });
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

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
    }, 320);
    return () => clearTimeout(timer);
  }, [searchDraft, search, setSearchParams]);

  const fetchProducts = useCallback(() => {
    const controller = new AbortController();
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
      .get(`/api/products.php?${qs.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setProducts(res.products || []);
        setBrands(res.brands || []);
        setCategories(res.categories || []);
        setWishlistIds(res.wishlist_ids || []);
      })
      .catch((err) => {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Unable to load products.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [search, brand, category, minPrice, maxPrice, sort]);

  useEffect(() => fetchProducts(), [fetchProducts]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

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
    setOpenMenu(null);
  };

  const handleSelectPreset = (min, max) => {
    const isSame = minPriceDraft === min && maxPriceDraft === max;
    const nextMin = isSame ? '' : min;
    const nextMax = isSame ? '' : max;
    setMinPriceDraft(nextMin);
    setMaxPriceDraft(nextMax);
    applyPriceRange(nextMin, nextMax);
    setOpenMenu(null);
  };

  const clearAll = () => {
    setSearchDraft('');
    setMinPriceDraft('');
    setMaxPriceDraft('');
    setSearchParams({});
    setOpenMenu(null);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchDraft.trim());
  };

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) navigate(-1);
    else navigate('/');
  };

  const categoryLabel = useMemo(() => {
    if (!category) return '';
    const lower = category.toLowerCase();
    const aliasMap = {
      phones: 'Smartphones',
      'smart-phones': 'Smartphones',
      'smart phones': 'Smartphones',
      watches: 'Smartwatches',
      accessories: 'Accessories',
      'smart-tags-and-trackers': 'Accessories',
      'smart tags and trackers': 'Accessories',
      'audio & earbuds': 'Earbuds and Headphones',
    };
    const found = categories.find((c) => isCategoryMatch(category, c));
    return found
      ? formatCategoryLabel(found.category_name, found.slug)
      : aliasMap[lower] || formatCategoryLabel(category, category);
  }, [category, categories]);

  const priceLabel = useMemo(() => {
    if (!minPrice && !maxPrice) return 'Price';
    if (minPrice && maxPrice) return `${formatINRCompact(minPrice)}–${formatINRCompact(maxPrice)}`;
    if (minPrice) return `From ${formatINRCompact(minPrice)}`;
    return `Up to ${formatINRCompact(maxPrice)}`;
  }, [minPrice, maxPrice]);

  const sortLabel = useMemo(
    () => SORT_OPTIONS.find((o) => o.value === sort)?.label || 'Newest',
    [sort]
  );

  const activeChips = useMemo(() => {
    const chips = [];
    if (search) chips.push({ key: 'search', label: `“${search}”`, remove: () => updateParam('search', '') });
    if (category) chips.push({ key: 'category', label: categoryLabel, remove: () => updateParam('category', '') });
    if (brand) chips.push({ key: 'brand', label: brand, remove: () => updateParam('brand', '') });
    if (minPrice || maxPrice) {
      chips.push({ key: 'price', label: priceLabel, remove: () => applyPriceRange('', '') });
    }
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, categoryLabel, brand, minPrice, maxPrice, priceLabel, searchParams]);

  const hasFilters = activeChips.length > 0;
  const pageTitle = brand
    ? `${brand} devices`
    : search
      ? `Results for “${search}”`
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

  const popoverMotion = reduceMotion
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1, transition: { duration: 0.12 } },
        exit: { opacity: 0, transition: { duration: 0.1 } },
      }
    : {
        initial: { opacity: 0, y: -8, scale: 0.94 },
        animate: { opacity: 1, y: 0, scale: 1, transition: SPRING_DOCK_EXPAND },
        exit: { opacity: 0, y: -6, scale: 0.96, transition: SPRING_DOCK_CLOSE },
      };

  const catalogKey = `${category}|${brand}|${minPrice}|${maxPrice}|${sort}|${search}`;

  return (
    <div className="min-h-svh bg-canvas pb-20">
      {/* Quiet non-sticky top chrome: Back pill, Silo mark, Bag orb (scrolls away cleanly) */}
      <div className="wrap flex h-18 items-center justify-between gap-4 pt-2 sm:h-20">
        <motion.button
          type="button"
          onClick={handleBack}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          transition={SPRING_GLASS_BOUNCE}
          className="liquid-pill inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-white/80"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Back</span>
        </motion.button>

        <Link
          to="/"
          aria-label="Silo home"
          className="brand-mark-trigger btn-press inline-flex min-h-10 items-center gap-2 text-ink"
        >
          <BrandMark className="h-5.5 w-5.5" />
          <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>

        <motion.button
          type="button"
          data-bag-target="catalog"
          onClick={() => navigate('/cart')}
          aria-label={cartCount > 0 ? `Open shopping bag, ${cartCount} items` : 'Open shopping bag'}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          transition={SPRING_GLASS_BOUNCE}
          className="liquid-pill relative inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 text-[13.5px] font-medium text-ink transition-colors hover:bg-white/80"
        >
          <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">Bag</span>
          <AnimatePresence>
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={reduceMotion ? { opacity: 0 } : { scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={SPRING_GLASS_BOUNCE}
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white tabular-nums"
              >
                {cartCount}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      <div className="wrap">
        {/* Editorial Title Header */}
        <header className="mt-3 flex flex-col gap-2 pb-5 sm:mt-5 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
          <div className="min-w-0">
            <h1 className="font-display overflow-visible pb-[0.06em] text-[clamp(2.2rem,4.6vw,3.75rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-4 pb-1">
            <p className="text-[14px] font-medium text-ink-muted tabular-nums">
              {loading
                ? 'Updating...'
                : `${products.length} device${products.length === 1 ? '' : 's'}`}
            </p>
          </div>
        </header>

        {/* 1px sentinel to elevate the floating Liquid Glass dock once pinned */}
        <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />

        {/* STICKY LIQUID GLASS FILTER & SEARCH DOCK */}
        <div ref={menuContainerRef} className="sticky top-3 z-40">
          <motion.div
            animate={
              reduceMotion
                ? undefined
                : {
                    scale: isStuck ? 0.996 : 1,
                    y: isStuck ? 2 : 0,
                  }
            }
            transition={SPRING_GLASS_BOUNCE}
            className={`liquid-glass-panel relative flex items-center gap-2 rounded-full p-1.5 backdrop-blur-[20px] transition-[box-shadow,background-color,border-color] duration-250 ${
              isStuck
                ? 'bg-white/76 shadow-[0_22px_48px_-18px_rgba(0,0,0,0.24),inset_0_1px_0.5px_rgba(255,255,255,0.98),0_0_0_0.5px_rgba(0,0,0,0.1)]'
                : 'bg-white/58 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.14),inset_0_1px_0.5px_rgba(255,255,255,0.95),0_0_0_0.5px_rgba(0,0,0,0.07)]'
            }`}
          >
            {/* Search Input Well */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="relative flex min-w-0 flex-1 lg:w-52 lg:flex-none xl:w-60"
            >
              <label htmlFor="catalog-search-bar" className="sr-only">
                Search catalog
              </label>
              <Search
                aria-hidden="true"
                strokeWidth={1.85}
                className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors ${
                  searchFocused ? 'text-brand' : 'text-ink-subtle'
                }`}
              />
              <input
                ref={searchInputRef}
                id="catalog-search-bar"
                type="search"
                value={searchDraft}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (searchDraft) setSearchDraft('');
                    else searchInputRef.current?.blur();
                  }
                }}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Search devices..."
                className="h-10.5 w-full rounded-full bg-black/[0.045] pl-10 pr-9 text-[13.5px] font-medium text-ink placeholder:text-ink-subtle transition-[background-color,box-shadow] duration-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/35 [&::-webkit-search-cancel-button]:hidden"
              />
              <AnimatePresence>
                {searchDraft && (
                  <motion.button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchDraft('');
                      updateParam('search', '');
                      searchInputRef.current?.focus();
                    }}
                    initial={reduceMotion ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={SPRING_GLASS_BOUNCE}
                    className="btn-press absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/[0.08] text-ink-muted hover:bg-black/[0.14] hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </motion.button>
                )}
              </AnimatePresence>
            </form>

            {/* Desktop Divider + Bouncy Category Pill Strip */}
            <div aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-black/[0.08] lg:block" />

            <nav
              ref={categoryNavRef}
              aria-label="Categories"
              className="no-scrollbar hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto py-0.5 lg:flex xl:gap-1"
            >
              <motion.button
                type="button"
                aria-pressed={!category}
                onClick={() => updateParam('category', '')}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                transition={SPRING_GLASS_BOUNCE}
                className={`relative inline-flex h-9.5 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  !category ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {!category && (
                  <motion.span
                    layoutId="catalog-cat-pill"
                    transition={reduceMotion ? { duration: 0.12 } : SPRING_GLASS_BOUNCE}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-obsidian shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]"
                  />
                )}
                <span className="relative z-10">All</span>
              </motion.button>

              {categories.map((cat) => {
                const key = cat.slug || cat.category_name;
                const active = isCategoryMatch(category, cat);
                const label = formatCategoryLabel(cat.category_name, cat.slug);
                return (
                  <motion.button
                    key={cat.category_id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateParam('category', active ? '' : key)}
                    whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                    transition={SPRING_GLASS_BOUNCE}
                    className={`relative inline-flex h-9.5 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                      active ? 'text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalog-cat-pill"
                        transition={reduceMotion ? { duration: 0.12 } : SPRING_GLASS_BOUNCE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-obsidian shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </motion.button>
                );
              })}
            </nav>

            {/* Desktop Divider + Brand / Sort Popovers */}
            <div aria-hidden="true" className="hidden h-6 w-px shrink-0 bg-black/[0.08] lg:block" />

            <div className="hidden shrink-0 items-center gap-1 lg:flex">
              {/* Brand Popover */}
              <div className="relative">
                <motion.button
                  ref={brandTriggerRef}
                  type="button"
                  aria-expanded={openMenu === 'brand'}
                  aria-haspopup="listbox"
                  onClick={() => setOpenMenu((m) => (m === 'brand' ? null : 'brand'))}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className={`inline-flex h-9.5 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                    brand || openMenu === 'brand'
                      ? 'bg-obsidian text-white shadow-[0_4px_12px_-4px_rgba(0,0,0,0.38)]'
                      : 'text-ink-muted hover:bg-black/[0.05] hover:text-ink'
                  }`}
                >
                  <span>{brand || 'Brand'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      openMenu === 'brand' ? 'rotate-180' : ''
                    }`}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </motion.button>

                <AnimatePresence>
                  {openMenu === 'brand' && (
                    <motion.div
                      role="listbox"
                      aria-label="Filter by brand"
                      style={{ transformOrigin: 'top right' }}
                      {...popoverMotion}
                      className="liquid-glass-panel absolute right-0 top-[calc(100%+12px)] z-50 w-56 overflow-hidden rounded-[20px] bg-white/96 p-1.5"
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={!brand}
                        onClick={() => {
                          updateParam('brand', '');
                          setOpenMenu(null);
                        }}
                        className={`flex min-h-9.5 w-full items-center justify-between rounded-[14px] px-3 text-[13px] font-medium transition-colors ${
                          !brand
                            ? 'bg-black/[0.06] text-ink'
                            : 'text-ink-muted hover:bg-black/[0.04] hover:text-ink'
                        }`}
                      >
                        <span>All brands</span>
                        {!brand && <Check className="h-3.5 w-3.5 text-brand" strokeWidth={2.4} />}
                      </button>
                      <div className="mt-1 max-h-64 overflow-y-auto">
                        {brands.map((b) => {
                          const active = brand.toLowerCase() === b.brand_name.toLowerCase();
                          return (
                            <button
                              key={b.brand_id}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                updateParam('brand', active ? '' : b.brand_name);
                                setOpenMenu(null);
                              }}
                              className={`flex min-h-9.5 w-full items-center justify-between rounded-[14px] px-3 text-[13px] font-medium transition-colors ${
                                active
                                  ? 'bg-black/[0.06] text-ink'
                                  : 'text-ink-muted hover:bg-black/[0.04] hover:text-ink'
                              }`}
                            >
                              <span>{b.brand_name}</span>
                              {active && <Check className="h-3.5 w-3.5 text-brand" strokeWidth={2.4} />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Sort Popover (desktop) */}
              <div className="relative">
                <motion.button
                  ref={sortTriggerRef}
                  type="button"
                  aria-expanded={openMenu === 'sort'}
                  aria-haspopup="listbox"
                  onClick={() => setOpenMenu((m) => (m === 'sort' ? null : 'sort'))}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className={`inline-flex h-9.5 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                    openMenu === 'sort'
                      ? 'bg-obsidian text-white shadow-[0_4px_12px_-4px_rgba(0,0,0,0.38)]'
                      : 'bg-black/[0.045] text-ink hover:bg-black/[0.08]'
                  }`}
                >
                  <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                  <span>{sortLabel}</span>
                </motion.button>

                <AnimatePresence>
                  {openMenu === 'sort' && (
                    <motion.div
                      role="listbox"
                      aria-label="Sort products"
                      style={{ transformOrigin: 'top right' }}
                      {...popoverMotion}
                      className="liquid-glass-panel absolute right-0 top-[calc(100%+12px)] z-50 w-52 overflow-hidden rounded-[20px] bg-white/96 p-1.5"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const active = sort === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              updateParam('sort', opt.value);
                              setOpenMenu(null);
                            }}
                            className={`flex min-h-9.5 w-full items-center justify-between rounded-[14px] px-3 text-[13px] font-medium transition-colors ${
                              active
                                ? 'bg-black/[0.06] text-ink'
                                : 'text-ink-muted hover:bg-black/[0.04] hover:text-ink'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="h-3.5 w-3.5 text-brand" strokeWidth={2.4} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Mobile Filter & Sort Controls (compact single row) */}
            <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
              <motion.button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-label="Open filters"
                whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                transition={SPRING_GLASS_BOUNCE}
                className={`inline-flex h-10.5 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  activeChips.length > 0
                    ? 'bg-obsidian text-white'
                    : 'bg-black/[0.055] text-ink hover:bg-black/[0.09]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                <span>Filter</span>
                {activeChips.length > 0 && (
                  <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-white/22 px-1 text-[10.5px] font-semibold tabular-nums">
                    {activeChips.length}
                  </span>
                )}
              </motion.button>

              <div className="relative">
                <motion.button
                  type="button"
                  aria-label="Sort products"
                  aria-expanded={openMenu === 'sort-mobile'}
                  onClick={() => setOpenMenu((m) => (m === 'sort-mobile' ? null : 'sort-mobile'))}
                  whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className={`flex h-10.5 w-10.5 items-center justify-center rounded-full transition-colors ${
                    openMenu === 'sort-mobile'
                      ? 'bg-obsidian text-white'
                      : 'bg-black/[0.055] text-ink hover:bg-black/[0.09]'
                  }`}
                >
                  <ArrowUpDown className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                </motion.button>

                <AnimatePresence>
                  {openMenu === 'sort-mobile' && (
                    <motion.div
                      role="listbox"
                      aria-label="Sort products"
                      style={{ transformOrigin: 'top right' }}
                      {...popoverMotion}
                      className="liquid-glass-panel absolute right-0 top-[calc(100%+12px)] z-50 w-52 overflow-hidden rounded-[20px] bg-white/96 p-1.5"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const active = sort === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              updateParam('sort', opt.value);
                              setOpenMenu(null);
                            }}
                            className={`flex min-h-10 w-full items-center justify-between rounded-[14px] px-3 text-[13px] font-medium transition-colors ${
                              active
                                ? 'bg-black/[0.06] text-ink'
                                : 'text-ink-muted hover:bg-black/[0.04] hover:text-ink'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="h-3.5 w-3.5 text-brand" strokeWidth={2.4} />}
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Active Filter Chips (scroll cleanly under sticky glass dock) */}
        <AnimatePresence initial={false}>
          {activeChips.length > 0 && (
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={SPRING_GLASS_BOUNCE}
              className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1"
            >
              <AnimatePresence>
                {activeChips.map((chip) => (
                  <motion.button
                    key={chip.key}
                    type="button"
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { scale: 0.82, opacity: 0 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                    transition={SPRING_GLASS_BOUNCE}
                    onClick={chip.remove}
                    className="liquid-pill inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full pl-3.5 pr-2.5 text-[12.5px] font-medium text-ink hover:bg-white/90"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  </motion.button>
                ))}
              </AnimatePresence>
              <button
                type="button"
                onClick={clearAll}
                className="btn-press inline-flex min-h-9 shrink-0 items-center px-2.5 text-[12.5px] font-semibold text-brand hover:underline"
              >
                Clear all
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full-Width Product Gallery Grid */}
        <section className="mt-8 sm:mt-10" aria-label="Devices">
          {error && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-danger-soft px-5 py-3.5 text-[14px] text-danger">
              <span>{error}</span>
              <button
                type="button"
                onClick={fetchProducts}
                className="btn-press inline-flex min-h-10 items-center rounded-full bg-surface px-4 text-[13px] font-semibold text-ink hover:bg-surface-sunk"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-6 lg:gap-y-12">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING_GLASS_CARD}
              className="flex flex-col items-center justify-center rounded-[28px] bg-surface-sunk/80 px-6 py-20 text-center ring-1 ring-black/[0.05]"
            >
              <Loupe
                className="hairline-on-sunk w-44 max-w-full"
                intensity={0.6}
                label="Magnifying loupe over empty search grid"
              />
              <h2 className="mt-3 font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
                No devices match these filters.
              </h2>
              <p className="mt-1.5 max-w-[36ch] text-[14px] text-ink-muted">
                Try widening your price range or removing one of the active selections.
              </p>
              {hasFilters && (
                <motion.button
                  type="button"
                  onClick={clearAll}
                  whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-obsidian px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
                >
                  Clear filters
                </motion.button>
              )}
            </motion.div>
          ) : (
            <div
              key={catalogKey}
              className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-6 lg:gap-y-12"
            >
              {products.map((prod, idx) => (
                <motion.div
                  key={prod.product_id}
                  initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.12 }
                      : {
                          ...SPRING_GLASS_CARD,
                          delay: Math.min(idx, 8) * 0.032,
                        }
                  }
                >
                  <ProductCard
                    product={prod}
                    isWishlisted={wishlistSet.has(prod.product_id)}
                    onWishlistChange={(id, added) =>
                      setWishlistIds((prev) =>
                        added ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
                      )
                    }
                  />
                </motion.div>
              ))}
            </div>
          )}
        </section>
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
