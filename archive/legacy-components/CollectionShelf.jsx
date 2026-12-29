import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { gsap, safeScrollReveal, useGSAP } from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';
import { SmartProductImage } from '../ui/SmartProductImage';

const BUDGET_FILTERS = [
  { id: 'all', label: 'Any price', min: 0, max: Infinity, query: '' },
  { id: 'under50', label: 'Under ₹50k', min: 0, max: 50000, query: 'max_price=50000' },
  { id: 'mid', label: '₹50k–₹1.25L', min: 50000, max: 125000, query: 'min_price=50000&max_price=125000' },
  { id: 'pro', label: '₹1.25L+', min: 125000, max: Infinity, query: 'min_price=125000' },
];

const SHORT_CATEGORY_LABELS = {
  Smartphones: 'Smartphones',
  'Smart Phones': 'Smartphones',
  'Earbuds and Headphones': 'Earbuds & Audio',
  'Audio & Earbuds': 'Earbuds & Audio',
  'Smart Tags and Trackers': 'Smart Tags',
  Accessories: 'Smart Tags',
  Smartwatches: 'Watches',
};

const SWATCH_HEX = {
  midnight: '#1E2430',
  starlight: '#E3D8C5',
  blue: '#4E79A7',
  'sky blue': '#8FB8DA',
  'mist blue': '#B5CAD8',
  purple: '#9B8AB8',
  lavender: '#ABA4C8',
  orange: '#DC7D52',
  'light gold': '#DFCFB1',
  'cloud white': '#ECECEF',
  white: '#F0F0F2',
  'space black': '#1A1A1E',
  black: '#1A1A1E',
  silver: '#D4D6DA',
  sage: '#9AAE9B',
  cream: '#EDE3D2',
  pink: '#E4B8BE',
  'natural titanium': '#A8A39A',
  burgundy: '#5C2634',
  glacier: '#9EB8C6',
  canyon: '#B87A5C',
  olive: '#686D52',
  gray: '#8A8D91',
  graphite: '#3C3F44',
  chalk: '#E6E4DF',
  porcelain: '#EFECE6',
};

function getColors(detail) {
  const images = detail?.images || [];
  const colors = [];
  const seen = new Set();
  for (const img of images) {
    const label = String(img.color || '').trim();
    if (label && !seen.has(label.toLowerCase()) && img.image_src) {
      seen.add(label.toLowerCase());
      colors.push({ color: label, src: img.image_src });
    }
  }
  return colors;
}

/**
 * Act III — Dynamic Mist storefront catalog shelf.
 * Automatically derives categories and curated opening picks from whatever brands & categories
 * exist in the database — zero hardcoded brands or product IDs.
 */
export function CollectionShelf({ catalog = [], details = {}, onEnsureDetails }) {
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const [activeCatId, setActiveCatId] = useState('all');
  const [activeBudgetId, setActiveBudgetId] = useState('all');
  const [chosenColors, setChosenColors] = useState({});

  // Build category tabs dynamically from live catalog
  const categoryTabs = useMemo(() => {
    const counts = new Map();
    for (const p of catalog) {
      if (!p?.category_name || !p.image_src) continue;
      counts.set(p.category_name, (counts.get(p.category_name) || 0) + 1);
    }
    const dynamic = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => {
        const sample = catalog.find((p) => p?.category_name === name);
        return {
          id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          label: SHORT_CATEGORY_LABELS[name] || name,
          match: name,
          queryParam: sample?.category_slug || name,
        };
      });
    return [{ id: 'all', label: 'All', match: null, queryParam: null }, ...dynamic];
  }, [catalog]);

  const activeCat = categoryTabs.find((t) => t.id === activeCatId) || categoryTabs[0];
  const activeBudget = BUDGET_FILTERS.find((b) => b.id === activeBudgetId) || BUDGET_FILTERS[0];

  const { items, totalCount, catalogHref } = useMemo(() => {
    const hasBudget = activeBudget.id !== 'all';

    if (activeCat.id === 'all' && !hasBudget) {
      // Pick one diverse in-stock item per live category so every shelf feels balanced for any store catalog
      const byCat = new Map();
      for (const p of catalog) {
        if (!p?.image_src || !p.category_name) continue;
        const curr = byCat.get(p.category_name);
        if (!curr || Number(p.total_stock || 0) > Number(curr.total_stock || 0)) {
          byCat.set(p.category_name, p);
        }
      }
      const picked = [...byCat.values()];
      const used = new Set(picked.map((p) => p.product_id));
      const extras = catalog.filter((p) => p?.image_src && !used.has(p.product_id));
      const finalItems = [...picked, ...extras].slice(0, 6);
      return {
        items: finalItems,
        totalCount: catalog.length,
        catalogHref: '/products',
      };
    }

    const list = catalog.filter((p) => {
      if (!p?.image_src) return false;
      if (
        activeCat.match &&
        String(p.category_name || '').toLowerCase() !== activeCat.match.toLowerCase()
      ) {
        return false;
      }
      if (hasBudget) {
        const minP = Number(p.starting_price || 0);
        const maxP = Number(p.max_price || minP);
        if (!(minP > 0 && maxP >= activeBudget.min && minP <= activeBudget.max)) return false;
      }
      return true;
    });

    const params = [];
    if (activeCat.queryParam) params.push(`category=${encodeURIComponent(activeCat.queryParam)}`);
    if (activeBudget.query) params.push(activeBudget.query);

    return {
      items: list.slice(0, 9),
      totalCount: list.length,
      catalogHref: params.length ? `/products?${params.join('&')}` : '/products',
    };
  }, [catalog, activeCat, activeBudget]);

  useEffect(() => {
    const ids = items.map((p) => p.product_id);
    if (ids.length > 0) onEnsureDetails?.(ids);
  }, [items, onEnsureDetails]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [
          safeScrollReveal(
            '[data-shelf-line]',
            { yPercent: 108, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.74,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 78%' }
          ),
          safeScrollReveal(
            '[data-shelf-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.72,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            { trigger: '[data-shelf-controls]', start: 'top 84%' }
          ),
          safeScrollReveal(
            '[data-shelf-grid]',
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: '[data-shelf-grid]', start: 'top 86%' }
          ),
        ];

        return () => cleanups.forEach((fn) => fn());
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  if (catalog.length === 0) return null;

  const filterKey = `${activeCatId}-${activeBudgetId}`;

  return (
    <section
      ref={sectionRef}
      aria-label="Shop the collection"
      className="relative z-20 -mt-10 rounded-t-[36px] bg-canvas pt-20 pb-24 text-ink shadow-[0_-18px_48px_-28px_rgba(0,0,0,0.12)] md:pt-24 md:pb-28 lg:rounded-t-[44px] lg:pt-28 lg:pb-32"
    >
      <div className="wrap">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="pb-[0.12em] font-display text-[clamp(2.15rem,4.6vw,4.15rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-ink">
            <span className="silo-line-mask">
              <span data-shelf-line className="inline-block">
                Shop the catalog
              </span>
            </span>
          </h2>

          <Link
            to={catalogHref}
            className="link-underline link-underline-visible inline-flex min-h-11 w-fit items-center gap-1.5 text-[14.5px] font-medium text-ink tabular-nums hover:text-brand"
          >
            <span>
              {activeCat.id === 'all' && activeBudget.id === 'all'
                ? `View all ${totalCount} items`
                : `Browse ${totalCount} ${totalCount === 1 ? 'match' : 'matches'}`}
            </span>
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* Dynamic category tabs + compact budget filter */}
        <div data-shelf-controls className="mt-10 lg:mt-12">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter catalog by category"
              className="no-scrollbar flex items-center gap-5 overflow-x-auto pb-1 lg:gap-7 lg:pb-0"
            >
              {categoryTabs.map((tab) => {
                const selected = tab.id === activeCatId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCatId(tab.id)}
                    className={`relative inline-flex min-h-11 shrink-0 items-center pb-2 text-[14px] font-medium whitespace-nowrap transition-colors ${
                      selected ? 'text-ink' : 'text-ink-subtle hover:text-ink'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {selected && (
                      <motion.span
                        layoutId="shelf-cat-underline"
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[1.5px] bg-ink"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div
              role="radiogroup"
              aria-label="Filter by price range"
              className="no-scrollbar inline-flex w-full max-w-full items-center justify-between gap-0.5 overflow-x-auto rounded-full border border-black/10 bg-surface/80 p-1 sm:w-fit sm:justify-start sm:gap-1"
            >
              {BUDGET_FILTERS.map((b) => {
                const selected = b.id === activeBudgetId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setActiveBudgetId(b.id)}
                    className={`btn-press relative inline-flex min-h-9 shrink-0 items-center justify-center rounded-full px-2.5 text-[11.5px] font-medium whitespace-nowrap tabular-nums transition-colors sm:px-3 sm:text-[12.5px] ${
                      selected ? 'text-white' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="shelf-budget-pill"
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { type: 'spring', stiffness: 400, damping: 32 }
                        }
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-ink"
                      />
                    )}
                    <span className="relative z-10">{b.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div data-shelf-rule className="silo-rule h-px w-full bg-black/12" />
        </div>

        {/* Dynamic Exhibition Plates */}
        <div data-shelf-grid className="mt-10 lg:mt-12">
          <AnimatePresence mode="wait">
            {items.length === 0 ? (
              <motion.div
                key={`empty-${filterKey}`}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-start justify-between gap-4 border-b border-black/12 py-16 sm:flex-row sm:items-center"
              >
                <p className="text-[16px] text-ink-muted">
                  No items match {activeCat.label} in {activeBudget.label}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCatId('all');
                    setActiveBudgetId('all');
                  }}
                  className="btn-press inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-obsidian hover:text-white"
                >
                  Reset filters
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={filterKey}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.14 } }}
                transition={{ duration: 0.28, ease: [0.14, 0.82, 0.2, 1] }}
                className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
              >
                {items.map((item) => {
                  const detail = details[item.product_id];
                  const colors = getColors(detail);
                  const chosen = chosenColors[item.product_id];
                  const activeColor =
                    colors.find((c) => c.color === chosen)?.color || colors[0]?.color || '';
                  const activeSrc =
                    colors.find((c) => c.color === activeColor)?.src || item.image_src;

                  return (
                    <article key={item.product_id} className="group flex flex-col">
                      <Link
                        to={`/products/${item.product_id}`}
                        aria-label={`Inspect ${item.product_name}`}
                        className="relative block aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-surface"
                      >
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={activeSrc}
                            initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.14 } }}
                            transition={{ duration: 0.24, ease: [0.14, 0.82, 0.2, 1] }}
                            className="h-full w-full"
                          >
                            <SmartProductImage
                              src={activeSrc}
                              alt={`${item.product_name}${activeColor ? ` in ${activeColor}` : ''}`}
                              loading="eager"
                              paddingClass="p-7 sm:p-8"
                              className="transition-transform duration-500 ease-[cubic-bezier(0.14,0.82,0.2,1)] group-hover:scale-[1.045]"
                            />
                          </motion.div>
                        </AnimatePresence>
                      </Link>

                      <div className="mt-4 flex flex-col gap-1.5 px-0.5">
                        <div className="flex items-baseline justify-between gap-4">
                          <h3 className="truncate font-display text-[17.5px] font-semibold tracking-[-0.025em] text-ink">
                            <Link
                              to={`/products/${item.product_id}`}
                              className="transition-colors hover:text-brand"
                            >
                              {item.product_name}
                            </Link>
                          </h3>
                          <span className="shrink-0 text-[14.5px] font-semibold text-ink tabular-nums">
                            {formatINRCompact(item.starting_price)}
                          </span>
                        </div>

                        <div className="flex min-h-7 items-center justify-between gap-3">
                          <span className="text-[13px] text-ink-subtle tabular-nums">
                            {item.category_name}
                          </span>

                          {colors.length > 1 && (
                            <div className="flex items-center gap-1.5">
                              {colors.map((c) => {
                                const selected = c.color === activeColor;
                                const hex = SWATCH_HEX[c.color.toLowerCase()] || '#9CA3AF';
                                return (
                                  <button
                                    key={c.color}
                                    type="button"
                                    onClick={() =>
                                      setChosenColors((prev) => ({
                                        ...prev,
                                        [item.product_id]: c.color,
                                      }))
                                    }
                                    aria-label={`${item.product_name} in ${c.color}`}
                                    aria-pressed={selected}
                                    title={c.color}
                                    className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                                      selected
                                        ? 'border-ink'
                                        : 'border-black/14 hover:border-black/45'
                                    }`}
                                  >
                                    <span
                                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                                      style={{ backgroundColor: hex }}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
