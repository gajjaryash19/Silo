import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { api } from '../../lib/api';
import { EASE_OUT, SPRING_GLASS_BOUNCE } from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';
import { DraftingGridBg, SplitTextReveal } from '../ui/LiquidBits';
import { SmartProductImage } from '../ui/SmartProductImage';

const COLOR_SWATCH = {
  burgundy: '#5C2634',
  glacier: '#B8CBD6',
  silver: '#D7D8DC',
  black: '#1A1A1E',
  'space black': '#1A1A1E',
  midnight: '#1D2433',
  starlight: '#E3D9C8',
  'sky blue': '#9BC0DC',
  'light gold': '#DFCFB1',
  'cloud white': '#EDEDEF',
  'cobalt violet': '#6F6D9E',
  lavender: '#ABA4C8',
  canyon: '#B87A5C',
  olive: '#686D52',
};

const COMPARE_GROUPS = [
  {
    id: 'flagships',
    label: 'Flagship phones',
    ids: [1, 14, 24], // iPhone 18 Pro, Galaxy S26 Ultra, Pixel 11 Pro
  },
  {
    id: 'foldables',
    label: 'Foldables & Pro Max',
    ids: [2, 16, 25], // iPhone 18 Pro Max, Galaxy Z Fold 8, Pixel 11 Pro Fold
  },
];

const SPEC_ROWS = [
  { key: 'Processor', label: 'Chip' },
  { key: 'Display', label: 'Display' },
  { key: 'Camera', label: 'Camera' },
  { key: 'Battery', label: 'Battery' },
  { key: 'Charging', label: 'Charging' },
];

function cleanSpec(val) {
  if (!val) return '—';
  return String(val).trim();
}

/**
 * Side-by-side flagship comparison studio replacing the decorative dark runway.
 * Loads real device specs and multi-color transparent studio photos from /api/products.php?id=.
 */
export function FlagshipComparator({ catalog = [] }) {
  const reduceMotion = useReducedMotion();
  const [groupId, setGroupId] = useState('flagships');
  const [details, setDetails] = useState({});
  const [selectedColor, setSelectedColor] = useState({});

  const activeGroup = COMPARE_GROUPS.find((g) => g.id === groupId) || COMPARE_GROUPS[0];

  useEffect(() => {
    let active = true;
    const missing = activeGroup.ids.filter((id) => !details[id]);
    if (missing.length === 0) return undefined;

    Promise.all(
      missing.map((id) =>
        api
          .get(`/api/products.php?id=${id}`)
          .then((res) => (res?.product ? [id, res.product] : null))
          .catch(() => null)
      )
    ).then((entries) => {
      if (!active) return;
      const patch = {};
      for (const entry of entries) {
        if (entry) patch[entry[0]] = entry[1];
      }
      if (Object.keys(patch).length > 0) {
        setDetails((prev) => ({ ...prev, ...patch }));
      }
    });

    return () => {
      active = false;
    };
  }, [activeGroup, details]);

  const devices = useMemo(() => {
    return activeGroup.ids
      .map((id) => {
        const detail = details[id];
        const summary = catalog.find((p) => p.product_id === id);
        if (!detail && !summary) return null;
        const images = detail?.images || [];
        const uniqueColors = [];
        const seen = new Set();
        for (const img of images) {
          const c = String(img.color || '').trim();
          if (c && !seen.has(c.toLowerCase()) && img.image_src) {
            seen.add(c.toLowerCase());
            uniqueColors.push({ color: c, src: img.image_src });
          }
        }
        const chosenColor = selectedColor[id];
        const activeImg =
          uniqueColors.find((u) => u.color === chosenColor)?.src ||
          uniqueColors[0]?.src ||
          summary?.image_src ||
          null;
        const prices = (detail?.variants || [])
          .map((v) => Number(v.price))
          .filter((n) => Number.isFinite(n) && n > 0);
        const startPrice =
          prices.length > 0 ? Math.min(...prices) : Number(summary?.starting_price || 0);
        const specs = detail?.specifications || {};
        return {
          product_id: id,
          product_name: detail?.product_name || summary?.product_name || '',
          brand_name: detail?.brand_name || summary?.brand_name || '',
          startPrice,
          activeImg,
          colors: uniqueColors,
          chosenColor: chosenColor || uniqueColors[0]?.color || '',
          specs,
          variantCount: detail?.variants?.length || summary?.variant_count || 0,
        };
      })
      .filter(Boolean);
  }, [activeGroup, details, catalog, selectedColor]);

  return (
    <section
      data-header-dark
      aria-label="Compare flagship devices"
      className="relative w-full overflow-x-clip rounded-t-[36px] bg-obsidian py-16 text-white shadow-[0_-28px_72px_-28px_rgba(0,0,0,0.34)] md:py-24 lg:rounded-t-[44px]"
    >
      <DraftingGridBg tone="dark" />
      <div className="wrap relative z-10">
        {/* Header + group switch */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SplitTextReveal
              text="Compare the flagships side by side"
              className="max-w-[18ch] font-display text-[clamp(2rem,3.8vw,3.2rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white"
            />
            <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-white/65">
              Real hardware specs, finishes, and India pricing pulled straight from live stock.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Flagship comparison group"
            className="liquid-pill-dark inline-flex w-fit items-center gap-1 rounded-full p-1"
          >
            {COMPARE_GROUPS.map((g) => {
              const active = g.id === groupId;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGroupId(g.id)}
                  className={`btn-press relative inline-flex min-h-10 items-center rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active ? 'text-obsidian' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="compare-group-pill"
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-white"
                    />
                  )}
                  <span className="relative z-10">{g.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Side-by-side 3-column comparison deck (horizontal scroll on narrow phones) */}
        <div className="mt-10 overflow-x-auto no-scrollbar pb-2 lg:overflow-visible">
          <div className="grid min-w-[900px] grid-cols-3 gap-4 lg:min-w-0 lg:gap-6">
            {devices.map((dev) => (
              <div
                key={`${groupId}-${dev.product_id}`}
                className="flex flex-col rounded-[28px] border border-white/12 bg-white/[0.035] p-6"
              >
                {/* Brand + Title + Price */}
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-white/55">{dev.brand_name}</p>
                    <h3 className="mt-0.5 font-display text-[19px] font-semibold leading-snug tracking-[-0.025em] text-white xl:text-[20px]">
                      {dev.product_name}
                    </h3>
                  </div>
                  <span className="shrink-0 text-[15px] font-semibold text-white tabular-nums">
                    {dev.startPrice > 0 ? formatINRCompact(dev.startPrice) : '—'}
                  </span>
                </div>

                {/* Floating transparent studio hardware cutout */}
                <div className="relative my-5 h-[220px] w-full">
                  <AnimatePresence mode="sync">
                    {dev.activeImg && (
                      <motion.div
                        key={dev.activeImg}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE_OUT }}
                        className="absolute inset-0"
                      >
                        <SmartProductImage
                          src={dev.activeImg}
                          alt={`${dev.product_name}${dev.chosenColor ? ` in ${dev.chosenColor}` : ''}`}
                          paddingClass="p-2"
                          className="drop-shadow-[0_24px_38px_rgba(0,0,0,0.7)]"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Interactive Finish Swatches (only when device has real multi-color assets) */}
                <div className="mb-5 flex min-h-8 items-center justify-between gap-2">
                  {dev.colors.length > 1 ? (
                    <div className="flex items-center gap-2">
                      {dev.colors.map((c) => {
                        const active = c.color === dev.chosenColor;
                        const hex = COLOR_SWATCH[c.color.toLowerCase()] || '#8E8E93';
                        return (
                          <button
                            key={c.color}
                            type="button"
                            onClick={() =>
                              setSelectedColor((prev) => ({ ...prev, [dev.product_id]: c.color }))
                            }
                            aria-label={`${dev.product_name} in ${c.color}`}
                            aria-pressed={active}
                            title={c.color}
                            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                              active ? 'border-white' : 'border-white/25 hover:border-white/60'
                            }`}
                          >
                            <span
                              className="h-4.5 w-4.5 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[12.5px] text-white/50">
                      {dev.chosenColor || `${dev.variantCount} variants`}
                    </span>
                  )}
                  {dev.colors.length > 1 && (
                    <span className="truncate text-[12px] text-white/55">{dev.chosenColor}</span>
                  )}
                </div>

                {/* Structured real hardware spec rows */}
                <dl className="flex-1 divide-y divide-white/10 border-t border-white/10 text-[13px]">
                  {SPEC_ROWS.map((row) => (
                    <div key={row.key} className="grid grid-cols-12 gap-2 py-2.5">
                      <dt className="col-span-4 font-medium text-white/48">{row.label}</dt>
                      <dd className="col-span-8 line-clamp-2 leading-snug text-white/88">
                        {cleanSpec(dev.specs[row.key])}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Direct CTA */}
                <Link
                  to={`/products/${dev.product_id}`}
                  className="btn-press mt-6 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-semibold text-obsidian transition-colors hover:bg-canvas"
                >
                  <span>Configure &amp; buy</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
