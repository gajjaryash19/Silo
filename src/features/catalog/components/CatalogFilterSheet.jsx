import { useEffect, useId, useRef } from 'react';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { Search, X } from 'lucide-react';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_SHEET,
  projectMomentum,
  rubberband,
} from '@/utils/animations';
import { useLenisContext } from '@/contexts/SmoothScrollContext';

export const PRICE_PRESETS = [
  { label: 'Under ₹25k', min: '', max: '25000' },
  { label: '₹25k–₹60k', min: '25000', max: '60000' },
  { label: '₹60k–₹1L', min: '60000', max: '100000' },
  { label: '₹1L+', min: '100000', max: '' },
];

const CATEGORY_ORDER = [
  'smartphones',
  'laptops',
  'tablets',
  'smartwatches',
  'earbuds-and-headphones',
  'smart-tags-and-trackers',
];

function getCategoryOrderKey(cat) {
  const slug = String(cat?.slug || '').toLowerCase();
  const name = String(cat?.category_name || '').toLowerCase();
  if (slug === 'smartphones' || name === 'phones' || name === 'smartphones') return 'smartphones';
  if (slug === 'laptops' || name.includes('laptop')) return 'laptops';
  if (slug === 'tablets' || name.includes('tablet')) return 'tablets';
  if (slug === 'smartwatches' || name.includes('watch')) return 'smartwatches';
  if (slug === 'earbuds-and-headphones' || name.includes('earbud') || name.includes('headphone') || name === 'audio') {
    return 'earbuds-and-headphones';
  }
  if (slug === 'smart-tags-and-trackers' || name.includes('smart tag') || name.includes('tracker') || name === 'accessories') {
    return 'smart-tags-and-trackers';
  }
  return slug || name;
}

export function sortCategories(categories = []) {
  return [...categories].sort((a, b) => {
    const ai = CATEGORY_ORDER.indexOf(getCategoryOrderKey(a));
    const bi = CATEGORY_ORDER.indexOf(getCategoryOrderKey(b));
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return String(a?.category_name || '').localeCompare(String(b?.category_name || ''));
  });
}

export function formatCategoryLabel(name = '', slug = '') {
  const s = String(slug || '').toLowerCase();
  const n = String(name || '').toLowerCase();
  if (s === 'smart-tags-and-trackers' || n.includes('smart tag') || n.includes('smart tracker')) {
    return 'Accessories';
  }
  if (s === 'earbuds-and-headphones' || (n.includes('earbud') && n.includes('headphone')) || n === 'audio & earbuds') {
    return 'Audio';
  }
  return name;
}

export function isCategoryMatch(categoryParam, cat) {
  if (!categoryParam || !cat) return false;
  const catLower = String(categoryParam).toLowerCase();
  const catSlug = String(cat.slug || '').toLowerCase();
  const catName = String(cat.category_name || '').toLowerCase();
  return (
    catLower === catName ||
    catLower === catSlug ||
    (catLower === 'phones' && catSlug === 'smartphones') ||
    (catLower === 'watches' && catSlug === 'smartwatches') ||
    (catLower === 'accessories' && catSlug === 'smart-tags-and-trackers') ||
    (['audio', 'audio & earbuds'].includes(catLower) && catSlug === 'earbuds-and-headphones')
  );
}

export function FilterControls({
  searchDraft,
  onSearchDraftChange,
  onSearchSubmit,
  categories,
  category,
  onCategoryChange,
  brands,
  brand,
  onBrandChange,
  minPriceDraft,
  maxPriceDraft,
  onMinPriceChange,
  onMaxPriceChange,
  onApplyPrice,
  onSelectPreset,
  hasFilters,
  onClearAll,
}) {
  return (
    <div className="space-y-6">
      <form onSubmit={onSearchSubmit} role="search" className="relative">
        <label htmlFor="catalog-search" className="mb-1.5 block text-[13px] font-medium text-ink">
          Search
        </label>
        <div className="relative">
          <input
            id="catalog-search"
            type="search"
            value={searchDraft}
            onChange={(e) => onSearchDraftChange(e.target.value)}
            placeholder="Model or brand..."
            className="h-11 w-full rounded-[12px] border border-line-strong bg-surface pl-3.5 pr-11 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Apply search"
            className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-brand"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </form>

      <div className="border-t border-line pt-5">
        <h3 className="mb-2.5 text-[13px] font-medium text-ink">Category</h3>
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onCategoryChange('')}
            className={`flex min-h-11 items-center rounded-control px-3 text-left text-[14px] transition-colors ${
              !category
                ? 'bg-brand-soft font-semibold text-brand'
                : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
            }`}
          >
            All categories
          </button>
          {categories.map((cat) => {
            const key = cat.slug || cat.category_name;
            const active = isCategoryMatch(category, cat);
            return (
              <button
                key={cat.category_id}
                type="button"
                onClick={() => onCategoryChange(key)}
                className={`flex min-h-11 items-center rounded-control px-3 text-left text-[14px] transition-colors ${
                  active
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
                }`}
              >
                {formatCategoryLabel(cat.category_name, cat.slug)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <h3 className="mb-2.5 text-[13px] font-medium text-ink">Brand</h3>
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => onBrandChange('')}
            className={`flex min-h-11 items-center rounded-control px-3 text-left text-[14px] transition-colors ${
              !brand
                ? 'bg-brand-soft font-semibold text-brand'
                : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
            }`}
          >
            All brands
          </button>
          {brands.map((b) => {
            const active = brand.toLowerCase() === b.brand_name.toLowerCase();
            return (
              <button
                key={b.brand_id}
                type="button"
                onClick={() => onBrandChange(b.brand_name)}
                className={`flex min-h-11 items-center rounded-control px-3 text-left text-[14px] transition-colors ${
                  active
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
                }`}
              >
                {b.brand_name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <h3 className="mb-2.5 text-[13px] font-medium text-ink">Price (INR)</h3>
        <form onSubmit={onApplyPrice} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="price-min" className="sr-only">
                Minimum price
              </label>
              <input
                id="price-min"
                type="number"
                inputMode="numeric"
                min="0"
                step="500"
                value={minPriceDraft}
                onChange={(e) => onMinPriceChange(e.target.value)}
                placeholder="Min ₹"
                className="tabular-nums h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="price-max" className="sr-only">
                Maximum price
              </label>
              <input
                id="price-max"
                type="number"
                inputMode="numeric"
                min="0"
                step="500"
                value={maxPriceDraft}
                onChange={(e) => onMaxPriceChange(e.target.value)}
                placeholder="Max ₹"
                className="tabular-nums h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-press inline-flex min-h-11 w-full items-center justify-center rounded-control border border-line-strong bg-surface text-[14px] font-medium text-ink hover:bg-surface-sunk"
          >
            Apply price range
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_PRESETS.map((preset) => {
            const active = minPriceDraft === preset.min && maxPriceDraft === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onSelectPreset(preset.min, preset.max)}
                className={`btn-press inline-flex min-h-11 items-center rounded-full border px-3.5 text-[12px] font-medium tabular-nums ${
                  active
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line-strong bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-[12px] leading-snug text-ink-subtle">
          Starting prices reflect matching-range variants.
        </p>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={onClearAll}
          className="btn-press inline-flex min-h-11 w-full items-center justify-center rounded-control bg-surface-sunk text-[14px] font-medium text-ink hover:bg-line"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}

export function MobileFilterSheet({ open, onClose, resultCount, hasFilters, onClearAll, children }) {
  const titleId = useId();
  const sheetRef = useRef(null);
  const triggerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const { lockScroll } = useLenisContext();
  const y = useMotionValue(0);
  const dragRef = useRef({ active: false, pointerId: null, startY: 0, offsetAtStart: 0, samples: [] });
  const animRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    y.set(0);
    triggerRef.current = document.activeElement;
    const release = lockScroll();

    const focusSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const raf = requestAnimationFrame(() => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const focusables = Array.from(sheet.querySelectorAll(focusSelector)).filter((el) => el.offsetParent !== null);
      if (focusables.length > 0) focusables[0].focus();
      else sheet.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab' || !sheetRef.current) return;
      const focusables = Array.from(sheetRef.current.querySelectorAll(focusSelector)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !sheetRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !sheetRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      animRef.current?.stop?.();
      release();
      const prev = triggerRef.current;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) prev.focus();
    };
  }, [open, lockScroll, y]);

  const onHandlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('button, a, input, select, textarea')) return;
    animRef.current?.stop?.();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      offsetAtStart: y.get(),
      samples: [{ t: performance.now(), y: e.clientY }],
    };
  };

  const onHandlePointerMove = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dy = e.clientY - st.startY;
    const height = sheetRef.current?.offsetHeight || 520;
    const raw = st.offsetAtStart + dy;
    y.set(raw < 0 ? rubberband(raw, height, 0.55) : raw);
    const now = performance.now();
    st.samples.push({ t: now, y: e.clientY });
    st.samples = st.samples.filter((s) => now - s.t <= 120);
  };

  const onHandlePointerUp = (e) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    const height = sheetRef.current?.offsetHeight || 520;
    let velocity = 0;
    if (st.samples.length >= 2) {
      const a = st.samples[0];
      const b = st.samples[st.samples.length - 1];
      const dt = (b.t - a.t) / 1000;
      if (dt > 0.005) velocity = (b.y - a.y) / dt;
    }
    const projected = y.get() + projectMomentum(velocity, 0.99);
    if (projected > height * 0.3) {
      animRef.current = animate(y, height, {
        ...SPRING_SHEET,
        velocity,
        onComplete: () => {
          onCloseRef.current?.();
        },
      });
    } else {
      animRef.current = animate(y, 0, { ...SPRING_SHEET, velocity });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={onClose}
            className="fixed inset-0 z-160 bg-obsidian/45 backdrop-blur-[2px] lg:hidden"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.2, ease: EASE_OUT } }}
            transition={{ duration: 0.28, ease: EASE_DRAWER }}
            className="fixed inset-x-0 bottom-0 z-170 flex max-h-[88vh] flex-col lg:hidden"
          >
            <motion.div
              ref={sheetRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              data-lenis-prevent
              style={{ y }}
              className="flex max-h-[88vh] flex-col rounded-t-3xl bg-surface shadow-(--shadow-float) outline-none"
            >
            <div
              onPointerDown={onHandlePointerDown}
              onPointerMove={onHandlePointerMove}
              onPointerUp={onHandlePointerUp}
              onPointerCancel={onHandlePointerUp}
              className="flex shrink-0 cursor-grab touch-none flex-col items-center pb-2 pt-3 active:cursor-grabbing"
            >
              <div className="h-1 w-10 rounded-full bg-line-strong" />
              <div className="mt-2 flex w-full items-center justify-between px-5">
                <h2 id={titleId} className="text-[17px] font-semibold text-ink">
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close filters"
                  className="btn-press -mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-ink"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 pb-6 pt-2" data-lenis-prevent>
              {children}
            </div>

            <div className="flex items-center gap-3 border-t border-line bg-surface px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              {hasFilters && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="btn-press inline-flex min-h-12 items-center justify-center rounded-full px-4 text-[14px] font-medium text-ink-muted hover:text-ink"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn-press inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white tabular-nums hover:bg-brand-hover"
              >
                Show {resultCount} device{resultCount === 1 ? '' : 's'}
              </button>
            </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
