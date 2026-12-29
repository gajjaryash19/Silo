import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { gsap, safeScrollReveal, ScrollTrigger, useGSAP } from '../../lib/animations';
import {
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatINRCompact,
} from '../../lib/format';
import { useLenisContext } from '../../context/LenisContext';
import { Modal } from '../ui/Modal';
import { SmartProductImage } from '../ui/SmartProductImage';

const FINISH_HEX = {
  burgundy: '#5C2634',
  glacier: '#9EB8C6',
  silver: '#D7D8DC',
  black: '#1A1A1E',
  'space black': '#1A1A1E',
  midnight: '#1D2433',
  starlight: '#E3D9C8',
  'sky blue': '#8FB8DA',
  'light gold': '#DFCFB1',
  'cloud white': '#EDEDEF',
  'cobalt violet': '#6F6D9E',
  lavender: '#ABA4C8',
  canyon: '#B87A5C',
  olive: '#686D52',
  white: '#F0F0F2',
  cream: '#EDE3D2',
  pink: '#E4B8BE',
  sage: '#9AAE9B',
  blue: '#4E79A7',
  purple: '#9B8AB8',
  orange: '#DC7D52',
  gray: '#8A8D91',
  graphite: '#3C3F44',
  chalk: '#E6E4DF',
  porcelain: '#EFECE6',
};

const COMPARE_SPECS = [
  { key: 'Processor', label: 'Processor' },
  { key: 'Display', label: 'Display' },
  { key: 'Camera', label: 'Camera' },
  { key: 'Battery', label: 'Battery' },
  { key: 'Charging', label: 'Charging' },
  { key: 'RAM', label: 'Memory' },
  { key: 'Storage', label: 'Storage' },
  { key: 'OS', label: 'System' },
  { key: 'Connectivity', label: 'Connectivity' },
  { key: 'Water Resistance', label: 'Durability' },
];

function cleanSentence(text = '', maxLen = 200) {
  const clean = String(text || '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  const periodIdx = clean.indexOf('. ');
  if (periodIdx > 24 && periodIdx < maxLen) return clean.slice(0, periodIdx + 1);
  return `${clean.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[,;:\s]+$/, '')}.`;
}

function resolveSwatchHex(label = '') {
  const lower = String(label || '').trim().toLowerCase();
  if (FINISH_HEX[lower]) return FINISH_HEX[lower];
  for (const [k, hex] of Object.entries(FINISH_HEX)) {
    if (lower.includes(k)) return hex;
  }
  return '#9CA3AF';
}

function isPackOptionList(colors = []) {
  return colors.length > 1 && colors.some((c) => /pack/i.test(c.color));
}

function pickStoreSpotlight(catalog = [], featured = []) {
  const inStock = catalog.filter(
    (p) => p && p.image_src && Number(p.total_stock || 0) > 0 && Number(p.starting_price || 0) > 0
  );
  const pool =
    inStock.length >= 3
      ? inStock
      : catalog.filter((p) => p && p.image_src && Number(p.starting_price || 0) > 0);
  if (pool.length === 0) return [];

  const used = new Set();
  const picks = [];

  const pickDiverse = (candidates) =>
    candidates.find(
      (p) =>
        !picks.some((pk) => pk.item.category_name === p.category_name) &&
        !picks.some((pk) => pk.item.brand_id === p.brand_id)
    ) ||
    candidates.find((p) => !picks.some((pk) => pk.item.category_name === p.category_name)) ||
    candidates.find((p) => !picks.some((pk) => pk.item.brand_id === p.brand_id)) ||
    candidates[0];

  // 1. Just added — newest arrival (prefers featured when recent)
  const byNewest = [...pool].sort((a, b) => {
    const ta = Date.parse(a.created_at || '') || 0;
    const tb = Date.parse(b.created_at || '') || 0;
    if (tb !== ta) return tb - ta;
    return Number(b.product_id || 0) - Number(a.product_id || 0);
  });
  const newest = featured.find((f) => pool.some((p) => p.product_id === f.product_id)) || byNewest[0];
  if (newest) {
    used.add(newest.product_id);
    picks.push({
      lens: 'Just added',
      shortLens: 'Latest',
      item: pool.find((p) => p.product_id === newest.product_id) || newest,
    });
  }

  // 2. Ready to ship — highest live inventory (diverse brand & category preferred)
  const byStock = [...pool]
    .filter((p) => !used.has(p.product_id))
    .sort((a, b) => Number(b.total_stock || 0) - Number(a.total_stock || 0));
  const mostStocked = pickDiverse(byStock);
  if (mostStocked) {
    used.add(mostStocked.product_id);
    picks.push({ lens: 'Ready to ship', shortLens: 'In stock', item: mostStocked });
  }

  // 3. Entry price — lowest starting price >= ₹1,500 (diverse brand & category preferred)
  const byValue = [...pool]
    .filter((p) => !used.has(p.product_id) && Number(p.starting_price || 0) >= 1500)
    .sort((a, b) => Number(a.starting_price || 0) - Number(b.starting_price || 0));
  const entryPick = pickDiverse(byValue);
  if (entryPick) {
    used.add(entryPick.product_id);
    picks.push({ lens: 'Entry price', shortLens: 'Value', item: entryPick });
  }

  return picks;
}

function hydrateSpotlight(entry, details, chosenColorMap) {
  const { lens, shortLens, item: summary } = entry;
  const detail = details[summary.product_id];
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

  const chosen = chosenColorMap[summary.product_id];
  const activeColor = colors.find((c) => c.color === chosen)?.color || colors[0]?.color || '';
  const activeSrc =
    colors.find((c) => c.color === activeColor)?.src || colors[0]?.src || summary.image_src || null;

  const prices = (detail?.variants || [])
    .map((v) => Number(v.price))
    .filter((n) => Number.isFinite(n) && n > 0);
  const startingPrice = prices.length > 0 ? Math.min(...prices) : Number(summary.starting_price || 0);

  return {
    lens,
    shortLens: shortLens || lens,
    product_id: summary.product_id,
    product_name: detail?.product_name || summary.product_name || '',
    brand_name: detail?.brand_name || summary.brand_name || '',
    category_name: detail?.category_name || summary.category_name || '',
    summary: cleanSentence(detail?.description || summary.description || ''),
    startingPrice,
    totalStock: Number(summary.total_stock || 0),
    variantCount: detail?.variants?.length || Number(summary.variant_count || 1),
    colors,
    activeColor,
    activeSrc,
    specs: detail?.specifications || {},
  };
}

/**
 * Act II — Optic White store spotlight.
 * 100% brand-agnostic: switches across live Silo store lenses (Just added, Ready to ship, Entry price)
 * highlighting real stock, 24-hour dispatch, shipping fee threshold, and indicative EMI.
 */
export function StoreSpotlight({ catalog = [], featured = [], details = {}, onEnsureDetails }) {
  const sectionRef = useRef(null);
  const sheetRef = useRef(null);
  const pinRef = useRef(null);
  const tiltRef = useRef(null);
  const railFillRef = useRef(null);
  const stRef = useRef(null);
  const { scrollTo } = useLenisContext();
  const reduceMotion = useReducedMotion();

  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedColors, setSelectedColors] = useState({});
  const [compareOpen, setCompareOpen] = useState(false);

  const rawPicks = useMemo(() => pickStoreSpotlight(catalog, featured), [catalog, featured]);

  // Dynamically pick top 3 in-stock devices from the largest category for apples-to-apples comparison
  const compareCategory = useMemo(() => {
    const counts = new Map();
    for (const p of catalog) {
      if (!p.category_name || !p.image_src) continue;
      counts.set(p.category_name, (counts.get(p.category_name) || 0) + 1);
    }
    let best = '';
    let bestCount = 0;
    for (const [cat, c] of counts.entries()) {
      if (c > bestCount) {
        best = cat;
        bestCount = c;
      }
    }
    return best;
  }, [catalog]);

  const comparePicks = useMemo(() => {
    if (!compareCategory) return [];
    return catalog
      .filter((p) => p.category_name === compareCategory && p.image_src)
      .sort((a, b) => Number(b.total_stock || 0) - Number(a.total_stock || 0))
      .slice(0, 3);
  }, [catalog, compareCategory]);

  useEffect(() => {
    const ids = rawPicks.map((p) => p.item.product_id);
    if (ids.length > 0) onEnsureDetails?.(ids);
  }, [rawPicks, onEnsureDetails]);

  useEffect(() => {
    if (!compareOpen) return;
    const ids = comparePicks.map((p) => p.product_id);
    if (ids.length > 0) onEnsureDetails?.(ids);
  }, [compareOpen, comparePicks, onEnsureDetails]);

  const devices = useMemo(
    () => rawPicks.map((entry) => hydrateSpotlight(entry, details, selectedColors)),
    [rawPicks, details, selectedColors]
  );

  const compareDevices = useMemo(
    () => comparePicks.map((item) => hydrateSpotlight({ lens: '', item }, details, selectedColors)),
    [comparePicks, details, selectedColors]
  );

  const populatedCompareSpecs = useMemo(
    () =>
      COMPARE_SPECS.filter(
        (row) =>
          compareDevices.filter((d) => Boolean(d.specs[row.key])).length >=
          Math.min(2, compareDevices.length)
      ),
    [compareDevices]
  );

  const safeIdx = Math.min(activeIdx, Math.max(0, devices.length - 1));
  const active = devices[safeIdx] || null;

  useGSAP(
    () => {
      if (devices.length < 2) return undefined;
      const mm = gsap.matchMedia();

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const radiusTween = gsap.fromTo(
          [sectionRef.current, sheetRef.current],
          { borderTopLeftRadius: 44, borderTopRightRadius: 44 },
          {
            borderTopLeftRadius: 0,
            borderTopRightRadius: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'top top',
              scrub: true,
            },
          }
        );

        const st = ScrollTrigger.create({
          trigger: sectionRef.current,
          pin: pinRef.current,
          start: 'top top',
          end: '+=130%',
          scrub: 0.45,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            if (railFillRef.current) {
              railFillRef.current.style.transform = `scaleX(${Math.max(0.08, p).toFixed(4)})`;
            }
            const next = p < 0.34 ? 0 : p < 0.68 ? 1 : Math.min(devices.length - 1, 2);
            setActiveIdx((prev) => (prev === next ? prev : next));
          },
        });
        stRef.current = st;

        const cleanups = [
          safeScrollReveal(
            '[data-spot-enter]',
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.68,
              stagger: 0.06,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 76%' }
          ),
          safeScrollReveal(
            '[data-spot-ring]',
            { scale: 0.9, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.9,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 78%' }
          ),
        ];

        return () => {
          stRef.current = null;
          cleanups.forEach((fn) => fn());
          radiusTween.kill();
          st.kill();
        };
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        return safeScrollReveal(
          '[data-spot-enter]',
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.56,
            stagger: 0.06,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity',
          },
          { trigger: sectionRef.current, start: 'top 84%' }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [devices.length] }
  );

  // Subtle fine-pointer 3D tilt on studio cutout
  useEffect(() => {
    const el = tiltRef.current;
    const stage = pinRef.current;
    if (!el || !stage || reduceMotion) return undefined;
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;

    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.55, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.55, ease: 'power3.out' });
    const tx = gsap.quickTo(el, 'x', { duration: 0.65, ease: 'power3.out' });
    const ty = gsap.quickTo(el, 'y', { duration: 0.65, ease: 'power3.out' });

    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      ry(nx * 4.5);
      rx(-ny * 3.5);
      tx(nx * 8);
      ty(ny * 6);
    };

    const onLeave = () => {
      rx(0);
      ry(0);
      tx(0);
      ty(0);
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave);
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, [reduceMotion, active?.product_id]);

  const handleSelect = useCallback(
    (idx) => {
      setActiveIdx(idx);
      const st = stRef.current;
      if (st && window.innerWidth >= 1024 && !reduceMotion && st.end > st.start) {
        const marks = [0.14, 0.51, 0.88];
        const targetY = st.start + (st.end - st.start) * (marks[idx] ?? 0);
        if (Math.abs(window.scrollY - targetY) > 12) {
          scrollTo(targetY, { duration: 0.55 });
        }
      }
    },
    [scrollTo, reduceMotion]
  );

  if (!active) return null;

  const isFreeShipping = active.startingPrice >= FREE_SHIPPING_THRESHOLD;
  const monthly12 = Math.round(active.startingPrice / 12);

  return (
    <>
      <section
        ref={sectionRef}
        aria-label="In-stock store spotlight"
        className="relative z-10 overflow-x-clip rounded-t-[36px] bg-surface text-ink shadow-[0_-18px_52px_-26px_rgba(0,0,0,0.12)] lg:rounded-t-[44px]"
      >
        <div
          ref={pinRef}
          className="relative flex min-h-screen min-h-dvh flex-col justify-between lg:h-dvh"
        >
          <div
            ref={sheetRef}
            className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-t-[36px] border-t border-black/[0.07] bg-surface pt-18 pb-16 sm:pt-24 sm:pb-16 lg:rounded-t-[44px] lg:pt-24 lg:pb-14"
          >
            {/* Top hairline rail: 3 dynamic store lenses + compare action */}
            <div data-spot-enter className="wrap relative z-10">
              <div className="flex items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Store spotlight selection"
                  className="no-scrollbar flex min-w-0 items-center gap-5 overflow-x-auto sm:gap-8"
                >
                  {devices.map((dev, i) => {
                    const selected = i === safeIdx;
                    return (
                      <button
                        key={dev.lens}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => handleSelect(i)}
                        className={`relative inline-flex min-h-11 shrink-0 items-center pb-2 text-[13.5px] font-medium whitespace-nowrap transition-colors sm:text-[14.5px] ${
                          selected ? 'text-ink' : 'text-ink-subtle hover:text-ink'
                        }`}
                      >
                        <span>
                          <span className="sm:hidden">{dev.shortLens}</span>
                          <span className="hidden sm:inline">{dev.lens}</span>
                        </span>
                        {selected && (
                          <motion.span
                            layoutId="spotlight-lens-underline"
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

                {comparePicks.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    aria-label="Compare in-stock specs"
                    className="btn-press inline-flex min-h-11 shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-brand sm:text-[13.5px]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span className="sm:hidden">Compare</span>
                    <span className="hidden sm:inline">Compare specs</span>
                  </button>
                )}
              </div>

              <div className="relative h-px w-full overflow-hidden bg-black/10">
                <div
                  ref={railFillRef}
                  className="h-full w-full origin-left bg-ink/80"
                  style={{ transform: 'scaleX(0.08)' }}
                />
              </div>
            </div>

            {/* Centerpiece: Calm gallery split */}
            <div className="wrap relative z-10 my-auto grid flex-1 grid-cols-1 items-center gap-8 py-8 lg:grid-cols-12 lg:gap-6 lg:py-4">
              <div className="order-2 lg:order-1 lg:col-span-5 lg:pr-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active.product_id}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.14 } }}
                    transition={{ duration: 0.28, ease: [0.14, 0.82, 0.2, 1] }}
                  >
                    <h2 className="pb-[0.14em] font-display text-[clamp(2.25rem,min(4.8vw,7.2dvh),4.8rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-ink [text-wrap:balance]">
                      {active.product_name}
                    </h2>

                    {active.summary && (
                      <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.58] text-ink-muted sm:text-[16px]">
                        {active.summary}
                      </p>
                    )}

                    {active.colors.length > 1 && (
                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {isPackOptionList(active.colors) ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {active.colors.map((c) => {
                              const selected = c.color === active.activeColor;
                              return (
                                <button
                                  key={c.color}
                                  type="button"
                                  onClick={() =>
                                    setSelectedColors((prev) => ({
                                      ...prev,
                                      [active.product_id]: c.color,
                                    }))
                                  }
                                  aria-pressed={selected}
                                  className={`btn-press min-h-9 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                                    selected
                                      ? 'border-ink bg-ink text-white'
                                      : 'border-black/14 text-ink-muted hover:border-black/45 hover:text-ink'
                                  }`}
                                >
                                  {c.color}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              {active.colors.map((c) => {
                                const selected = c.color === active.activeColor;
                                const hex = resolveSwatchHex(c.color);
                                return (
                                  <button
                                    key={c.color}
                                    type="button"
                                    onClick={() =>
                                      setSelectedColors((prev) => ({
                                        ...prev,
                                        [active.product_id]: c.color,
                                      }))
                                    }
                                    aria-label={`Show ${active.product_name} in ${c.color}`}
                                    aria-pressed={selected}
                                    title={c.color}
                                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                                      selected
                                        ? 'border-ink'
                                        : 'border-black/14 hover:border-black/45'
                                    }`}
                                  >
                                    <span
                                      className="h-5 w-5 rounded-full border border-black/12"
                                      style={{ backgroundColor: hex }}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                            <span className="text-[13px] text-ink-subtle">{active.activeColor}</span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="mt-7 flex flex-wrap items-center gap-4 sm:gap-5">
                      <Link
                        to={`/products/${active.product_id}`}
                        className="btn-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 text-[14.5px] font-semibold text-white hover:bg-brand-hover sm:px-7"
                      >
                        <span className="sm:hidden">Configure</span>
                        <span className="hidden sm:inline">Configure and buy</span>
                        <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </Link>

                      <span className="font-display text-[22px] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                        {formatINRCompact(active.startingPrice)}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Studio cutout floating inside quiet drafting compass */}
              <div className="order-1 flex items-center justify-center lg:order-2 lg:col-span-7 [perspective:1200px]">
                <div className="relative flex h-[270px] w-full max-w-[540px] items-center justify-center sm:h-[360px] lg:h-[min(52dvh,470px)]">
                  <div
                    data-spot-ring
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[250px] w-[250px] rounded-full border border-black/[0.06] sm:h-[340px] sm:w-[340px] lg:h-[min(48dvh,440px)] lg:w-[min(48dvh,440px)]"
                  >
                    <span className="absolute left-1/2 -top-1.5 h-3 w-px -translate-x-1/2 bg-black/16" />
                    <span className="absolute -bottom-1.5 left-1/2 h-3 w-px -translate-x-1/2 bg-black/16" />
                    <span className="absolute -left-1.5 top-1/2 h-px w-3 -translate-y-1/2 bg-black/16" />
                    <span className="absolute -right-1.5 top-1/2 h-px w-3 -translate-y-1/2 bg-black/16" />
                  </div>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3 left-1/2 h-5 w-[44%] -translate-x-1/2 rounded-full bg-black/[0.08] blur-xl"
                  />

                  <div
                    ref={tiltRef}
                    className="relative z-10 h-full w-full"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <AnimatePresence mode="wait">
                      {active.activeSrc && (
                        <motion.div
                          key={`${active.product_id}-${active.activeSrc}`}
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02, y: -8, transition: { duration: 0.14 } }}
                          transition={{ duration: 0.3, ease: [0.14, 0.82, 0.2, 1] }}
                          className="h-full w-full"
                        >
                          <SmartProductImage
                            src={active.activeSrc}
                            alt={`${active.product_name}${active.activeColor ? ` in ${active.activeColor}` : ''}`}
                            loading="eager"
                            paddingClass="p-3 sm:p-5"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom 3-column store-service readout for this item (NOT brand marketing specs) */}
            <div data-spot-enter className="wrap relative z-10">
              <div className="grid grid-cols-1 gap-x-8 gap-y-4 border-t border-black/12 pt-4 sm:grid-cols-3 lg:pr-16">
                <div>
                  <p className="text-[12px] font-medium text-ink-subtle">Availability</p>
                  <p className="mt-1 text-[14px] font-medium text-ink tabular-nums">
                    {active.totalStock > 0
                      ? `${active.totalStock} in stock across ${active.variantCount} ${active.variantCount === 1 ? 'option' : 'options'}`
                      : 'Check variants for availability'}
                  </p>
                </div>

                <div>
                  <p className="text-[12px] font-medium text-ink-subtle">Insured delivery</p>
                  <p className="mt-1 text-[14px] font-medium text-ink tabular-nums">
                    {isFreeShipping
                      ? 'Free insured shipping, dispatches in 24 hrs'
                      : `Flat ${formatINRCompact(FLAT_SHIPPING_FEE)} shipping, dispatches in 24 hrs`}
                  </p>
                </div>

                <div>
                  <p className="text-[12px] font-medium text-ink-subtle">Monthly option</p>
                  <p className="mt-1 text-[14px] font-medium text-ink tabular-nums">
                    From {formatINRCompact(monthly12)}/mo over 12 months
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic category comparison modal (no hardcoded brand IDs) */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={`Compare in-stock ${compareCategory || 'devices'}`}
        maxWidth="max-w-5xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] table-fixed border-collapse text-left text-[13px]">
            <colgroup>
              <col className="w-[116px]" />
              {compareDevices.map((dev) => (
                <col key={`col-${dev.product_id}`} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-line-strong">
                <th className="py-3 pr-4 align-bottom text-[12px] font-medium text-ink-subtle">
                  Model
                </th>
                {compareDevices.map((dev) => (
                  <th key={dev.product_id} className="px-4 py-3 align-bottom font-normal">
                    <div className="relative mb-2 h-20 w-full">
                      {dev.activeSrc && (
                        <SmartProductImage
                          src={dev.activeSrc}
                          alt={dev.product_name}
                          loading="eager"
                          paddingClass="p-1"
                        />
                      )}
                    </div>
                    <p className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                      {dev.product_name}
                    </p>
                    <p className="mt-0.5 text-[13.5px] font-semibold text-ink tabular-nums">
                      {formatINRCompact(dev.startingPrice)}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {populatedCompareSpecs.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="py-2.5 pr-4 align-top font-medium text-ink-subtle">
                    {row.label}
                  </th>
                  {compareDevices.map((dev) => (
                    <td
                      key={`${dev.product_id}-${row.key}`}
                      className="px-4 py-2.5 align-top leading-snug text-ink"
                    >
                      {dev.specs[row.key] ? String(dev.specs[row.key]) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-line-strong">
                <td />
                {compareDevices.map((dev) => (
                  <td key={`${dev.product_id}-cta`} className="px-4 pt-3 pb-0">
                    <Link
                      to={`/products/${dev.product_id}`}
                      onClick={() => setCompareOpen(false)}
                      className="btn-press inline-flex min-h-10.5 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-hover"
                    >
                      <span>Configure</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </Modal>
    </>
  );
}
