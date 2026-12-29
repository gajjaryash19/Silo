import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Phone } from '@lucasmarkes/hairline/react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '../../lib/animations';
import { ProductCard } from '../ui/ProductCard';
import { SkeletonCard } from '../ui/SkeletonCard';
import { MagneticButton, SplitTextReveal } from '../ui/LiquidBits';

/**
 * Horizontal snap-scroll showcase rail replacing the old flat 4-column Latest Arrivals grid.
 * Powered by the full catalog so every category pill has rich real products (zero empty tabs).
 */
export function ArrivalsShelf({
  products = [],
  loading = false,
  wishlistIds = [],
  onWishlistChange,
}) {
  const railRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [activeCat, setActiveCat] = useState('All');
  const [scrollState, setScrollState] = useState({ pct: 0, canPrev: false, canNext: true });

  const categories = useMemo(() => {
    const order = [
      'Smartphones',
      'Laptops',
      'Earbuds and Headphones',
      'Smartwatches',
      'Tablets',
      'Smart Tags and Trackers',
    ];
    const present = new Set(products.map((p) => p.category_name).filter(Boolean));
    const ordered = order.filter((c) => present.has(c));
    present.forEach((c) => {
      if (!ordered.includes(c)) ordered.push(c);
    });
    return ordered.length >= 2 ? ['All', ...ordered] : [];
  }, [products]);

  const filtered = useMemo(() => {
    const base = activeCat === 'All' ? products : products.filter((p) => p.category_name === activeCat);
    return base.slice(0, 10);
  }, [products, activeCat]);

  const updateScrollState = () => {
    const el = railRef.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    setScrollState({
      pct: max > 0 ? Math.min(1, el.scrollLeft / max) : 1,
      canPrev: el.scrollLeft > 12,
      canNext: max > 12 && el.scrollLeft < max - 12,
    });
  };

  useEffect(() => {
    if (railRef.current) {
      railRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
    const raf = requestAnimationFrame(updateScrollState);
    return () => cancelAnimationFrame(raf);
  }, [activeCat, filtered.length]);

  const nudgeRail = (dir) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * step, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <section
      aria-label="New arrivals showcase rail"
      className="relative overflow-x-clip bg-canvas py-16 md:py-24 lg:py-28"
    >
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SplitTextReveal
              text="New in the vault"
              className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
            />
            <p className="mt-2.5 max-w-[44ch] text-[15px] leading-relaxed text-ink-muted">
              Swipe across fresh stock or jump straight into a department.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MagneticButton>
              <Link
                to="/products"
                className="btn-press inline-flex min-h-11 w-fit items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-semibold text-ink hover:bg-surface-sunk"
              >
                View all {products.length > 0 ? `${products.length} ` : ''}devices
              </Link>
            </MagneticButton>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => nudgeRail(-1)}
                disabled={!scrollState.canPrev}
                aria-label="Previous devices"
                className="btn-press flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-opacity hover:bg-surface-sunk disabled:opacity-35"
              >
                <ChevronLeft className="h-4.5 w-4.5" strokeWidth={1.8} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => nudgeRail(1)}
                disabled={!scrollState.canNext}
                aria-label="Next devices"
                className="btn-press flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-ink transition-opacity hover:bg-surface-sunk disabled:opacity-35"
              >
                <ChevronRight className="h-4.5 w-4.5" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic bouncy Liquid Glass category filter rail */}
        {categories.length > 0 && (
          <div className="mt-7 overflow-x-auto no-scrollbar pb-1">
            <div
              role="tablist"
              aria-label="Filter showcase by category"
              className="liquid-pill inline-flex items-center gap-1 rounded-full p-1"
            >
              {categories.map((cat) => {
                const active = activeCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCat(cat)}
                    className={`btn-press relative inline-flex min-h-9.5 items-center rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors ${
                      active ? 'text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="vault-filter-pill"
                        transition={SPRING_GLASS_BOUNCE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-obsidian"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Horizontal snap rail */}
      <div className="mt-9">
        {loading ? (
          <div className="wrap grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div
            ref={railRef}
            onScroll={updateScrollState}
            data-lenis-prevent
            className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 pt-1 sm:px-8 lg:px-12"
            style={{ scrollPaddingInline: '2rem' }}
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((prod, idx) => (
                <motion.div
                  key={`${activeCat}-${prod.product_id}`}
                  layout
                  initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.12 }
                      : { ...SPRING_GLASS_CARD, delay: Math.min(idx * 0.04, 0.24) }
                  }
                  className="w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-[290px] lg:w-[310px]"
                >
                  <ProductCard
                    product={prod}
                    isWishlisted={wishlistIds.includes(prod.product_id)}
                    onWishlistChange={onWishlistChange}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="wrap">
            <div className="flex flex-col items-center justify-center rounded-plinth bg-surface-sunk px-6 py-14 text-center">
              <Phone className="hairline-on-sunk w-40 max-w-full" intensity={0.5} label="Smartphone hardware layers" />
              <p className="mt-2 text-[15px] font-medium text-ink-muted">
                No active devices yet. Add products and variants in the admin panel.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Rail progress indicator */}
      <div className="wrap mt-6 flex items-center gap-4">
        <div className="h-[2px] w-full max-w-[320px] overflow-hidden rounded-full bg-black/10">
          <motion.div
            animate={{ scaleX: Math.max(0.12, scrollState.pct) }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="h-full w-full origin-left bg-ink"
          />
        </div>
        <span className="text-[12.5px] font-medium text-ink-subtle tabular-nums">
          {filtered.length} shown
        </span>
      </div>
    </section>
  );
}
