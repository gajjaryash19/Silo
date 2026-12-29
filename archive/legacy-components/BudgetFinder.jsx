import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';
import { ProductCard } from '../ui/ProductCard';
import { SkeletonCard } from '../ui/SkeletonCard';
import { SplitTextReveal } from '../ui/LiquidBits';

const TIERS = [
  {
    id: 'under50',
    label: 'Under ₹50,000',
    shortLabel: 'Under ₹50k',
    min: 0,
    max: 49999.99,
    query: '/products?max_price=50000',
    desc: 'Audio, smartwatches, smart tags, and everyday essentials ready to ship.',
  },
  {
    id: 'mid',
    label: '₹50,000 – ₹1.25L',
    shortLabel: '₹50k–₹1.25L',
    min: 50000,
    max: 124999.99,
    query: '/products?min_price=50000&max_price=125000',
    desc: 'Daily-driver flagships, ultrabooks, tablets, and titanium wearables.',
  },
  {
    id: 'pro',
    label: '₹1,25,000+',
    shortLabel: '₹1.25L+',
    min: 125000,
    max: Infinity,
    query: '/products?min_price=125000',
    desc: 'Pro Max, Ultra, foldables, and workstation silicon.',
  },
];

function formatAddedDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/**
 * Interactive budget finder & real catalog distribution chart.
 * Defaults to "Under ₹50,000" so visitors discover products not already shown in Section 2 & 3.
 */
export function BudgetFinder({
  products = [],
  loading = false,
  wishlistIds = [],
  onWishlistChange,
}) {
  const reduceMotion = useReducedMotion();
  const [tierId, setTierId] = useState('under50');

  const bucketed = useMemo(() => {
    return TIERS.map((t) => {
      const items = products
        .filter((p) => {
          const price = Number(p.starting_price || 0);
          return price >= t.min && price <= t.max;
        })
        .sort((a, b) => Number(a.starting_price) - Number(b.starting_price));
      return { ...t, items, count: items.length };
    });
  }, [products]);

  const maxCount = Math.max(1, ...bucketed.map((b) => b.count));
  const activeTier = bucketed.find((b) => b.id === tierId) || bucketed[0];

  const latestThree = useMemo(() => {
    return [...products]
      .filter((p) => p.created_at)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 3);
  }, [products]);

  return (
    <section
      aria-label="Shop by budget"
      className="relative overflow-x-clip bg-canvas py-16 md:py-24"
    >
      <div className="wrap">
        {/* Top split: Heading + Interactive catalog price-distribution chart */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <SplitTextReveal
              text="Shop by budget"
              className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
            />
            <p className="mt-2.5 max-w-[42ch] text-[15px] leading-relaxed text-ink-muted">
              {activeTier.desc}
            </p>
            <Link
              to={activeTier.query}
              className="btn-press mt-6 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-obsidian px-5 text-[14px] font-semibold text-white hover:bg-brand"
            >
              <span>See all {activeTier.count} in {activeTier.shortLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Clickable price-distribution bar selector */}
          <div className="lg:col-span-7">
            <div
              role="tablist"
              aria-label="Filter catalog by price bracket"
              className="grid grid-cols-3 gap-3 rounded-[26px] border border-black/[0.07] bg-surface p-4 sm:gap-4 sm:p-5"
            >
              {bucketed.map((b) => {
                const active = b.id === tierId;
                const heightPct = Math.max(28, Math.round((b.count / maxCount) * 100));
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTierId(b.id)}
                    className={`btn-press group flex flex-col justify-between rounded-[18px] p-3 text-left transition-colors sm:p-4 ${
                      active ? 'bg-canvas ring-1 ring-black/10' : 'hover:bg-canvas/70'
                    }`}
                  >
                    <div className="flex h-20 items-end sm:h-24">
                      <motion.div
                        initial={false}
                        animate={{
                          scaleY: heightPct / 100,
                          backgroundColor: active ? '#0066CC' : '#D2D2D7',
                        }}
                        transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                        className="h-full w-full origin-bottom rounded-[10px]"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[26px]">
                        {b.count}
                      </p>
                      <p className={`mt-1 text-[12px] font-medium sm:text-[13px] ${active ? 'text-brand' : 'text-ink-muted'}`}>
                        {b.shortLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Filtered real products grid */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {activeTier.items.slice(0, 8).map((prod, idx) => (
                  <motion.div
                    key={`${tierId}-${prod.product_id}`}
                    layout
                    initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    transition={
                      reduceMotion
                        ? { duration: 0.1 }
                        : { ...SPRING_GLASS_CARD, delay: Math.min(idx * 0.03, 0.18) }
                    }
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
          )}
        </div>

        {/* Honest compact latest-added date strip from live database timestamps */}
        {latestThree.length > 0 && (
          <div className="mt-10 flex flex-col gap-3 border-t border-black/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] font-medium text-ink-subtle">Most recently added</span>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {latestThree.map((item) => (
                <Link
                  key={item.product_id}
                  to={`/products/${item.product_id}`}
                  className="inline-flex min-h-9 items-center gap-2 text-[13.5px] font-medium text-ink hover:text-brand"
                >
                  <span>{item.product_name}</span>
                  <span className="text-ink-subtle tabular-nums">
                    {formatINRCompact(item.starting_price)}
                  </span>
                  {formatAddedDate(item.created_at) && (
                    <span className="text-[12px] text-ink-subtle tabular-nums">
                      ({formatAddedDate(item.created_at)})
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
