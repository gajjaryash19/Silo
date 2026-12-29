import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, CreditCard, FileText, Package, RotateCcw, Search, ShieldCheck, Smartphone, Truck } from 'lucide-react';
import { gsap, safeScrollReveal, useGSAP } from '../../lib/animations';
import {
  FLAT_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  formatINRCompact,
} from '../../lib/format';
import { SmartProductImage } from '../ui/SmartProductImage';

const FEATURES = [
  {
    id: 'search',
    tab: 'Instant search',
    shortTab: 'Search',
    title: 'Find any device in seconds.',
    body: 'Press / anywhere on the store to search across every brand, category, and specification with live stock and INR pricing.',
    cta: 'Open full catalog',
    to: '/products',
  },
  {
    id: 'variants',
    tab: 'Exact variants',
    shortTab: 'Variants',
    title: 'No guesswork on RAM, storage, or finish.',
    body: 'Every product page maps valid combinations against real inventory, disabling unavailable pairs before anything enters your bag.',
    cta: 'Try a live configurator',
    to: '/products',
  },
  {
    id: 'checkout',
    tab: 'Insured checkout',
    shortTab: 'Checkout',
    title: 'Transparent totals before you pay.',
    body: 'Orders of ₹1,999 or more ship free with transit cover. Pay by UPI, card, or Cash on Delivery with zero hidden fees.',
    cta: 'Open shopping bag',
    to: '/cart',
  },
  {
    id: 'aftercare',
    tab: 'GST & returns',
    shortTab: 'Returns',
    title: 'Documented from dispatch to delivery.',
    body: 'Download itemized GST tax invoices from your account and request free pickup for transit damage or defects within 7 days.',
    cta: 'View orders & returns',
    to: '/profile?tab=orders',
  },
];

const PAYMENT_OPTIONS = [
  { id: 'upi', label: 'UPI', note: 'Instant confirmation' },
  { id: 'card', label: 'Card', note: 'Credit, debit, and EMI' },
  { id: 'cod', label: 'Cash on Delivery', note: 'Pay on doorstep arrival' },
];

const ORDER_STEPS = [
  { label: 'Order placed', meta: 'Instant confirmation', icon: Package },
  { label: 'Sealed & verified', meta: 'IMEI checked in stock', icon: ShieldCheck },
  { label: 'Insured dispatch', meta: 'Leaves within 24 hrs', icon: Truck },
  { label: 'GST invoice ready', meta: 'Download in Orders', icon: FileText },
  { label: '7-day replacement', meta: 'Free fault pickup', icon: RotateCcw },
];

function SearchWorkbench({ catalog }) {
  const [term, setTerm] = useState('');

  const matches = useMemo(() => {
    const q = term.trim().toLowerCase();
    const list = q
      ? catalog.filter(
          (p) =>
            String(p.product_name || '').toLowerCase().includes(q) ||
            String(p.category_name || '').toLowerCase().includes(q) ||
            String(p.brand_name || '').toLowerCase().includes(q)
        )
      : [...catalog].sort((a, b) => Number(b.total_stock || 0) - Number(a.total_stock || 0));
    return list.slice(0, 4);
  }, [catalog, term]);

  return (
    <div className="w-full rounded-[24px] border border-white/14 bg-white/[0.03] p-5 sm:p-6">
      <div className="flex items-center gap-3 rounded-full border border-white/18 bg-black/50 px-4 min-h-12 focus-within:border-white/55">
        <Search className="h-4 w-4 shrink-0 text-white/55" strokeWidth={1.75} aria-hidden="true" />
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search any device or category..."
          aria-label="Live store search preview"
          className="h-full min-w-0 flex-1 bg-transparent text-[14.5px] text-white placeholder:text-white/45 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd className="hidden rounded border border-white/20 px-1.5 py-0.5 text-[11px] font-medium text-white/55 sm:inline">
          /
        </kbd>
      </div>

      <div className="mt-4 divide-y divide-white/10">
        {matches.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-white/55">
            No catalog match for &ldquo;{term.trim()}&rdquo;.
          </p>
        ) : (
          matches.map((item) => (
            <Link
              key={item.product_id}
              to={`/products/${item.product_id}`}
              className="group flex min-h-16 items-center justify-between gap-4 py-3 transition-colors hover:text-white"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.07]">
                  {item.image_src ? (
                    <SmartProductImage
                      src={item.image_src}
                      alt={item.product_name}
                      paddingClass="p-1"
                    />
                  ) : (
                    <Smartphone className="h-4.5 w-4.5 text-white/50" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14.5px] font-medium text-white transition-colors group-hover:text-white">
                    {item.product_name}
                  </p>
                  <p className="text-[12.5px] text-white/55 tabular-nums">
                    {item.category_name}, {item.total_stock > 0 ? `${item.total_stock} in stock` : 'Out of stock'}
                  </p>
                </div>
              </div>

              <span className="shrink-0 text-[14px] font-semibold text-white/90 tabular-nums">
                {formatINRCompact(item.starting_price)}
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

function VariantWorkbench({ catalog, details, onEnsureDetails }) {
  // Dynamically grab the first catalog product with multiple variants
  const sample = useMemo(() => {
    const multi = [...catalog].sort(
      (a, b) => Number(b.variant_count || 0) - Number(a.variant_count || 0)
    )[0];
    return multi || null;
  }, [catalog]);

  useEffect(() => {
    if (sample?.product_id) onEnsureDetails?.([sample.product_id]);
  }, [sample?.product_id, onEnsureDetails]);

  const variants = details[sample?.product_id]?.variants || [];

  const colors = useMemo(
    () => [...new Set(variants.map((v) => v.color).filter(Boolean))],
    [variants]
  );
  const storages = useMemo(
    () => [...new Set(variants.map((v) => v.storage_gb).filter(Boolean))].sort((a, b) => a - b),
    [variants]
  );

  const [pickedColor, setPickedColor] = useState('');
  const [pickedStorage, setPickedStorage] = useState(null);

  const activeColor = colors.includes(pickedColor) ? pickedColor : colors[0] || '';
  const activeStorage = storages.includes(pickedStorage) ? pickedStorage : storages[0] || null;

  const exactVariant =
    variants.find(
      (v) =>
        (!activeColor || v.color === activeColor) &&
        (!activeStorage || Number(v.storage_gb) === Number(activeStorage))
    ) ||
    variants[0] ||
    null;

  const displayPrice = exactVariant
    ? Number(exactVariant.price)
    : Number(sample?.starting_price || 0);
  const displayStock = exactVariant
    ? Number(exactVariant.stock_quantity ?? exactVariant.stock ?? sample?.total_stock ?? 0)
    : Number(sample?.total_stock || 0);

  return (
    <div className="w-full rounded-[24px] border border-white/14 bg-white/[0.03] p-6 sm:p-7">
      <div className="flex items-baseline justify-between gap-4 border-b border-white/12 pb-4">
        <p className="text-[13px] font-medium text-white/60">Live variant check</p>
        <p className="font-display text-[17px] font-semibold tracking-[-0.02em] text-white tabular-nums">
          {formatINRCompact(displayPrice)}
        </p>
      </div>

      <div className="mt-5 space-y-5">
        {colors.length > 0 && (
          <div>
            <p className="text-[12.5px] text-white/55">Finish</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {colors.slice(0, 5).map((col) => {
                const selected = col === activeColor;
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setPickedColor(col)}
                    className={`btn-press min-h-9.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                      selected
                        ? 'border-white bg-white text-obsidian'
                        : 'border-white/20 text-white/75 hover:border-white/55 hover:text-white'
                    }`}
                  >
                    {col}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {storages.length > 0 && (
          <div>
            <p className="text-[12.5px] text-white/55">Storage</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {storages.map((gb) => {
                const available = variants.some(
                  (v) =>
                    Number(v.storage_gb) === Number(gb) &&
                    (!activeColor || v.color === activeColor)
                );
                const selected = Number(gb) === Number(activeStorage);
                return (
                  <button
                    key={gb}
                    type="button"
                    disabled={!available}
                    onClick={() => setPickedStorage(gb)}
                    className={`btn-press min-h-9.5 rounded-full border px-3.5 text-[13px] font-medium tabular-nums transition-colors ${
                      !available
                        ? 'variant-incompatible cursor-not-allowed border-white/10 text-white/30'
                        : selected
                          ? 'border-white bg-white text-obsidian'
                          : 'border-white/20 text-white/75 hover:border-white/55 hover:text-white'
                    }`}
                  >
                    {gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/12 pt-4">
        <span className="inline-flex items-center gap-2 text-[13px] text-white/75 tabular-nums">
          <Check className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />
          {displayStock > 0 ? `${displayStock} units ready` : 'Out of stock'}
        </span>
        {sample && (
          <Link
            to={`/products/${sample.product_id}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-white hover:text-white/75"
          >
            <span>Open item</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}

function CheckoutWorkbench() {
  const [tier, setTier] = useState('above');
  const [payment, setPayment] = useState('upi');

  const subtotal = tier === 'above' ? 24900 : 1499;
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = subtotal + shipping;

  return (
    <div className="w-full rounded-[24px] border border-white/14 bg-white/[0.03] p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
        <p className="text-[13px] font-medium text-white/60">Shipping threshold calculator</p>
        <div className="inline-flex rounded-full border border-white/16 p-0.5">
          {[
            { id: 'below', label: 'Under ₹1,999' },
            { id: 'above', label: '₹1,999 or more' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTier(opt.id)}
              className={`min-h-8 rounded-full px-3 text-[12px] font-medium tabular-nums transition-colors ${
                tier === opt.id ? 'bg-white text-obsidian' : 'text-white/65 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 space-y-2.5 text-[14px]">
        <div className="flex items-center justify-between text-white/75">
          <span>Order subtotal (GST included)</span>
          <span className="tabular-nums">{formatINRCompact(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-white/75">
          <span>Insured express delivery</span>
          <span className="tabular-nums text-white">
            {shipping === 0 ? 'Free' : formatINRCompact(shipping)}
          </span>
        </div>
        <div className="flex items-baseline justify-between border-t border-white/12 pt-3">
          <span className="text-[14.5px] font-medium text-white">Payable total</span>
          <span className="font-display text-[26px] font-semibold tracking-[-0.03em] text-white tabular-nums">
            {formatINRCompact(total)}
          </span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {PAYMENT_OPTIONS.map((pm) => {
          const selected = pm.id === payment;
          return (
            <button
              key={pm.id}
              type="button"
              onClick={() => setPayment(pm.id)}
              className={`btn-press flex min-h-14 flex-col items-start justify-center rounded-[12px] border px-3 py-2 text-left transition-colors ${
                selected
                  ? 'border-white bg-white text-obsidian'
                  : 'border-white/14 text-white/75 hover:border-white/40 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold">
                <CreditCard className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{pm.label}</span>
              </span>
              <span
                className={`mt-0.5 line-clamp-1 text-[11px] ${
                  selected ? 'text-obsidian/70' : 'text-white/50'
                }`}
              >
                {pm.note}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AftercareWorkbench() {
  return (
    <div className="w-full rounded-[24px] border border-white/14 bg-white/[0.03] p-6 sm:p-7">
      <div className="flex items-center justify-between border-b border-white/12 pb-4">
        <p className="text-[13px] font-medium text-white/60">Order lifecycle</p>
        <p className="text-[12.5px] font-medium text-white/75">Every Silo order</p>
      </div>

      <ol className="mt-4 divide-y divide-white/10">
        {ORDER_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <li key={step.label} className="flex min-h-13 items-center justify-between gap-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/18 text-white/85">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-[14.5px] font-medium text-white">{step.label}</span>
              </div>
              <span className="text-right text-[12.5px] text-white/55">{step.meta}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Act IV — Monochrome Store Feature Showcase (Obsidian #000000).
 * Promotes Silo's actual ecommerce capabilities — live search, exact variant rules,
 * transparent insured checkout, and GST invoices/7-day returns — zero brand promotion.
 */
export function BuyingJourney({ catalog = [], details = {}, onEnsureDetails }) {
  const sectionRef = useRef(null);
  const sheetRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const [activeId, setActiveId] = useState(FEATURES[0].id);
  const active = FEATURES.find((f) => f.id === activeId) || FEATURES[0];

  const featuredSampleId = useMemo(() => {
    const multi = [...catalog].sort(
      (a, b) => Number(b.variant_count || 0) - Number(a.variant_count || 0)
    )[0];
    return multi?.product_id || null;
  }, [catalog]);

  useGSAP(
    () => {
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
              end: 'top 15%',
              scrub: true,
            },
          }
        );

        const cleanups = [
          safeScrollReveal(
            '[data-journey-line]',
            { yPercent: 108, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.78,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 76%' }
          ),
          safeScrollReveal(
            '[data-journey-stage]',
            { y: 20, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.07,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 72%' }
          ),
        ];

        return () => {
          cleanups.forEach((fn) => fn());
          radiusTween.kill();
        };
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        return safeScrollReveal(
          '[data-journey-line], [data-journey-stage]',
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.06,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity',
          },
          { trigger: sectionRef.current, start: 'top 84%' }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      data-header-dark
      aria-label="How Silo works"
      className="relative z-30 -mt-10 overflow-x-clip rounded-t-[36px] bg-obsidian text-white shadow-[0_-24px_60px_-28px_rgba(0,0,0,0.34)] lg:rounded-t-[44px]"
    >
      <div
        ref={sheetRef}
        className="relative flex min-h-screen min-h-dvh flex-col justify-between overflow-hidden rounded-t-[36px] border-t border-white/10 pt-20 pb-28 sm:pt-24 sm:pb-24 lg:rounded-t-[44px] lg:pt-24 lg:pb-22"
      >
        {/* Top bar: Plain statement heading + 4 store workflow tabs */}
        <div className="wrap relative z-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="pb-[0.14em] font-display text-[clamp(2.2rem,4.7vw,4.25rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-white">
              <span className="silo-line-mask">
                <span data-journey-line className="inline-block">
                  Built for confident buying.
                </span>
              </span>
            </h2>

            <div
              role="tablist"
              aria-label="Store features"
              className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-white/14 sm:gap-7"
            >
              {FEATURES.map((feat) => {
                const selected = feat.id === activeId;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveId(feat.id)}
                    className={`relative inline-flex min-h-11 shrink-0 items-center pb-2.5 text-[14px] font-medium whitespace-nowrap transition-colors ${
                      selected ? 'text-white' : 'text-white/55 hover:text-white'
                    }`}
                  >
                    <span>
                      <span className="sm:hidden">{feat.shortTab}</span>
                      <span className="hidden sm:inline">{feat.tab}</span>
                    </span>
                    {selected && (
                      <motion.span
                        layoutId="journey-tab-underline"
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-px h-[1.5px] bg-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive feature explanation + live working store artifact */}
        <div className="wrap relative z-10 my-auto grid flex-1 grid-cols-1 items-center gap-10 py-10 lg:grid-cols-12 lg:gap-14 lg:py-8">
          <div data-journey-stage className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.14 } }}
                transition={{ duration: 0.28, ease: [0.14, 0.82, 0.2, 1] }}
              >
                <h3 className="font-display text-[clamp(1.7rem,3vw,2.55rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-white [text-wrap:balance]">
                  {active.title}
                </h3>
                <p className="mt-4 max-w-[42ch] text-[15.5px] leading-[1.6] text-white/70">
                  {active.body}
                </p>

                <div className="mt-7">
                  <Link
                    to={active.id === 'variants' && featuredSampleId ? `/products/${featuredSampleId}` : active.to}
                    className="btn-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[14.5px] font-semibold text-obsidian hover:bg-canvas"
                  >
                    <span>{active.cta}</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div data-journey-stage className="lg:col-span-7 lg:pr-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, transition: { duration: 0.14 } }}
                transition={{ duration: 0.3, ease: [0.14, 0.82, 0.2, 1] }}
              >
                {active.id === 'search' && <SearchWorkbench catalog={catalog} />}
                {active.id === 'variants' && (
                  <VariantWorkbench
                    catalog={catalog}
                    details={details}
                    onEnsureDetails={onEnsureDetails}
                  />
                )}
                {active.id === 'checkout' && <CheckoutWorkbench />}
                {active.id === 'aftercare' && <AftercareWorkbench />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
