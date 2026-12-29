import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Percent,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { SPRING_SETTLE, gsap, useGSAP } from '@/utils/animations';
import { formatINR, formatINRCompact } from '@/utils/format';

const EMI_TENURES = [3, 6, 9, 12];

const FEATURES = [
  {
    id: 'compare',
    label: 'Side-by-side compare',
    description: 'Weigh pricing, finishes, stock, and full technical specs across up to 4 devices.',
    to: '/compare',
    cta: 'Open comparison matrix',
    icon: ArrowLeftRight,
  },
  {
    id: 'emi',
    label: 'Transparent EMI planner',
    description: 'Preview monthly instalments, annual rates, processing fees, and No-Cost options before checkout.',
    to: '/emi',
    cta: 'Open EMI planner',
    icon: Percent,
  },
  {
    id: 'imei',
    label: 'IMEI & serial verification',
    description: 'Validate 15-digit IMEIs with instant Luhn format checks and direct brand warranty links.',
    to: '/imei-checker',
    cta: 'Verify a device',
    icon: ShieldCheck,
  },
  {
    id: 'tracking',
    label: 'Live order tracking',
    description: 'Follow every fulfillment milestone and verify 6-digit PIN delivery ETAs across India.',
    to: '/track-order',
    cta: 'Track an order',
    icon: Truck,
  },
];

const TRACK_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

function displayModelName(product) {
  if (!product?.brand_name) return product?.product_name || '';
  return String(product.product_name || '').replace(
    new RegExp(`^${product.brand_name}\\s+`, 'i'),
    ''
  );
}

function ComparePreview({ products }) {
  const pair = useMemo(() => {
    const phones = products.filter(
      (p) =>
        p.image_src &&
        String(p.category_slug || '').toLowerCase() === 'smartphones'
    );
    const apple = phones.find((p) => String(p.brand_name).toLowerCase() === 'apple');
    const samsung = phones.find((p) => String(p.brand_name).toLowerCase() === 'samsung');
    const picked = [apple, samsung].filter(Boolean);
    return picked.length === 2 ? picked : phones.slice(0, 2);
  }, [products]);

  if (pair.length < 2) {
    return (
      <div className="flex h-full items-center justify-center text-[14px] text-white/60">
        Side-by-side device specs update live from the catalog.
      </div>
    );
  }

  const priceDiff = Math.abs(
    (Number(pair[0].starting_price) || 0) - (Number(pair[1].starting_price) || 0)
  );

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
        {pair.map((p) => (
          <div
            key={p.product_id}
            className="flex flex-col items-center rounded-plinth border border-white/10 bg-white/[0.03] p-4 text-center sm:p-5"
          >
            <div className="h-32 w-full sm:h-40">
              <img
                src={p.image_src}
                alt={p.product_name}
                width={200}
                height={200}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </div>
            <p className="mt-3 text-[12px] text-white/60">{p.brand_name}</p>
            <p className="mt-0.5 line-clamp-2 min-h-[2.4em] font-display text-[14px] font-semibold leading-[1.2] text-white sm:text-[15px]">
              {displayModelName(p)}
            </p>
            <p className="mt-1 text-[14px] font-semibold text-white tabular-nums">
              {formatINRCompact(p.starting_price)}
            </p>
          </div>
        ))}
      </div>

      <div className="divide-y divide-white/10 rounded-card border border-white/10 bg-white/[0.02] px-4 text-[13px]">
        <div className="flex items-center justify-between py-3">
          <span className="text-white/60">Price difference</span>
          <span className="font-medium text-white tabular-nums">
            {formatINRCompact(priceDiff)} apart
          </span>
        </div>
        <div className="grid grid-cols-3 items-center py-3">
          <span className="text-white/60">Availability</span>
          <span className="text-center text-white/88 tabular-nums">
            {Number(pair[0].total_stock) > 0 ? 'In stock' : 'Out of stock'}
          </span>
          <span className="text-center text-white/88 tabular-nums">
            {Number(pair[1].total_stock) > 0 ? 'In stock' : 'Out of stock'}
          </span>
        </div>
      </div>
    </div>
  );
}

function EmiPreview({ flagshipPrice, tenure, setTenure, reduceMotion }) {
  const monthly = Math.round(flagshipPrice / tenure);
  const progress = tenure / 12;

  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12px] text-white/60">Example principal</p>
          <p className="mt-1 font-display text-[22px] font-semibold tracking-[-0.025em] text-white tabular-nums">
            {formatINRCompact(flagshipPrice)}
          </p>
        </div>

        <div
          role="group"
          aria-label="Preview EMI tenure"
          className="inline-flex rounded-full border border-white/14 bg-white/[0.04] p-1"
        >
          {EMI_TENURES.map((m) => {
            const active = tenure === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setTenure(m)}
                aria-pressed={active}
                className={`relative min-h-9 rounded-full px-3.5 text-[13px] font-semibold tabular-nums transition-colors ${
                  active ? 'text-ink' : 'text-white/70 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-emi-tenure"
                    transition={reduceMotion ? { duration: 0.1 } : SPRING_SETTLE}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <span className="relative z-10">{m} mo</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-plinth border border-white/12 bg-white/[0.03] p-6">
        <p className="text-[13px] text-white/62">Estimated No-Cost instalment</p>
        <p className="mt-2 font-display text-[clamp(2.25rem,1.6rem+2vw,3.25rem)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
          {formatINR(monthly, { decimals: 0 })}
          <span className="ml-2 text-[15px] font-normal text-white/55">/ month</span>
        </p>

        <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <motion.div
            initial={false}
            animate={{ scaleX: progress }}
            transition={reduceMotion ? { duration: 0.1 } : SPRING_SETTLE}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full rounded-full bg-white"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-white/60 tabular-nums">
          <span>{tenure} monthly payments</span>
          <span>Exact bank fees shown in planner</span>
        </div>
      </div>
    </div>
  );
}

function ImeiPreview() {
  return (
    <div className="flex h-full flex-col justify-center gap-4">
      <div className="rounded-plinth border border-white/12 bg-white/[0.03] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-white/60">15-digit IMEI check (format example)</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/16 px-2.5 py-1 text-[12px] font-medium text-white">
            <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            Luhn valid
          </span>
        </div>
        <p className="mt-4 font-mono text-[clamp(1.25rem,2.4vw,1.8rem)] font-medium tracking-[0.08em] text-white tabular-nums">
          353915 10 842103 4
        </p>
        <p className="mt-3 text-[13px] text-white/62">
          Supports cellular IMEIs as well as serial numbers for Wi-Fi tablets, laptops, audio, and trackers.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-[13px]">
        {['Apple', 'Samsung', 'Google'].map((brand) => (
          <div
            key={brand}
            className="flex flex-col gap-1 rounded-card border border-white/10 bg-white/[0.02] px-4 py-3.5"
          >
            <span className="font-semibold text-white">{brand}</span>
            <span className="text-[12px] text-white/58">Warranty link</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TrackingPreview({ reduceMotion }) {
  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div className="rounded-plinth border border-white/12 bg-white/[0.03] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] text-white/60">Live shipment status</p>
            <p className="mt-1 font-display text-[22px] font-semibold text-white tabular-nums">
              4 tracked milestones
            </p>
          </div>
          <span className="rounded-full border border-white/16 px-3 py-1 text-[12px] font-medium text-white/85">
            PIN ETA ready
          </span>
        </div>

        <div className="relative mt-8">
          <div aria-hidden="true" className="relative mx-[12.5%] h-1 rounded-full bg-white/14">
            <motion.div
              initial={reduceMotion ? { scaleX: 2 / 3 } : { scaleX: 0 }}
              animate={{ scaleX: 2 / 3 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full rounded-full bg-brand"
            />
          </div>

          <div className="-mt-[6px] grid grid-cols-4 gap-2 text-center text-[12px]">
            {TRACK_STEPS.map((step, idx) => {
              const done = idx <= 2;
              return (
                <div key={step} className="flex flex-col items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ring-2 ring-obsidian ${
                      done ? 'bg-white' : 'bg-white/25'
                    }`}
                    aria-hidden="true"
                  />
                  <span className={done ? 'font-semibold text-white' : 'text-white/55'}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
        <div className="rounded-card border border-white/10 bg-white/[0.02] px-4 py-3.5">
          <p className="text-white/58">Courier tracking</p>
          <p className="mt-1 font-semibold text-white">One-click copy &amp; carrier link</p>
        </div>
        <div className="rounded-card border border-white/10 bg-white/[0.02] px-4 py-3.5">
          <p className="text-white/58">Serviceability</p>
          <p className="mt-1 font-semibold text-white">6-digit PIN &amp; COD availability</p>
        </div>
      </div>
    </div>
  );
}

export function HomeFeaturesSection({ products = [], reduceMotion }) {
  const outerRef = useRef(null);
  const stageRef = useRef(null);
  const [activeId, setActiveId] = useState('compare');
  const [emiTenure, setEmiTenure] = useState(12);

  const activeFeature = FEATURES.find((f) => f.id === activeId) || FEATURES[0];
  const flagshipPrice = useMemo(() => {
    const p = products.find((item) => Number(item.starting_price) >= 100000);
    return Number(p?.starting_price) || 164900;
  }, [products]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Expanding obsidian curtain reveal (desktop)
      mm.add('(min-width: 640px) and (prefers-reduced-motion: no-preference)', () => {
        const curtain = gsap.fromTo(
          stageRef.current,
          { clipPath: 'inset(0% 4.5% 0% 4.5% round 28px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: outerRef.current,
              start: 'top 96%',
              end: 'top 30%',
              scrub: 0.45,
              refreshPriority: 3,
            },
          }
        );
        return () => curtain.kill();
      });

      // Expanding obsidian curtain reveal (mobile)
      mm.add('(max-width: 639px) and (prefers-reduced-motion: no-preference)', () => {
        const curtain = gsap.fromTo(
          stageRef.current,
          { clipPath: 'inset(0% 3% 0% 3% round 22px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
            ease: 'none',
            scrollTrigger: {
              trigger: outerRef.current,
              start: 'top 96%',
              end: 'top 36%',
              scrub: 0.4,
              refreshPriority: 3,
            },
          }
        );
        return () => curtain.kill();
      });

      // Inner text, rail, stage reveals & exit recede transition
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [];

        const headTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-features-head]',
            start: 'top 86%',
            toggleActions: 'play none none none',
            refreshPriority: 3,
          },
        });
        headTl.fromTo(
          '[data-features-line]',
          { yPercent: 112 },
          {
            yPercent: 0,
            duration: 0.84,
            stagger: 0.08,
            ease: 'silo-reveal',
            clearProps: 'transform',
          }
        );
        cleanups.push(() => headTl.kill());

        const contentTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-features-grid]',
            start: 'top 92%',
            toggleActions: 'play none none none',
            refreshPriority: 3,
          },
        });
        contentTl
          .fromTo(
            '[data-features-rail-top]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.72,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            0
          )
          .fromTo(
            '[data-features-pill-item]',
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.56,
              stagger: 0.055,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.04
          )
          .fromTo(
            '[data-features-rail-item]',
            { opacity: 0, y: 22 },
            {
              opacity: 1,
              y: 0,
              duration: 0.68,
              stagger: 0.075,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.06
          )
          .fromTo(
            '[data-features-stage]',
            { opacity: 0, y: 36, scale: 0.98 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.82,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.12
          );
        cleanups.push(() => contentTl.kill());

        // Subtle recede as the white FAQ sheet glides up over this dark stage
        const exitTween = gsap.fromTo(
          '[data-features-inner]',
          { scale: 1, y: 0, opacity: 1 },
          {
            scale: 0.965,
            y: -36,
            opacity: 0.62,
            ease: 'none',
            scrollTrigger: {
              trigger: outerRef.current,
              start: 'bottom 95%',
              end: 'bottom 15%',
              scrub: 0.5,
              refreshPriority: 3,
            },
          }
        );
        cleanups.push(() => exitTween.kill());

        return () => cleanups.forEach((fn) => fn());
      });

      // Desktop scrubbed vertical drift between left tool rail and right preview stage
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const drift = gsap.fromTo(
          '[data-features-stage-wrap]',
          { y: 24 },
          {
            y: -20,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-features-grid]',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
              refreshPriority: 3,
            },
          }
        );
        return () => drift.kill();
      });

      return () => mm.revert();
    },
    { scope: outerRef }
  );

  return (
    <div ref={outerRef} className="relative z-0 bg-canvas">
      <section
        ref={stageRef}
        aria-labelledby="features-section-title"
        className="relative scroll-mt-16 overflow-x-clip bg-obsidian pb-24 pt-16 text-white sm:pb-28 sm:pt-22 lg:pb-34 lg:pt-28"
      >
        <div data-features-inner className="wrap origin-bottom">
          <div data-features-head className="max-w-2xl">
            <p className="text-[13px] font-medium text-white/62">
              <span className="silo-line-mask">
                <span data-features-line className="inline-block">
                  Built-in tools
                </span>
              </span>
            </p>
            <h2
              id="features-section-title"
              className="mt-2.5 font-display text-[clamp(2rem,1.4rem+2.2vw,3.35rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-white"
            >
              <span className="silo-line-mask">
                <span data-features-line className="inline-block">
                  Every tool you need
                </span>
              </span>{' '}
              <span className="silo-line-mask">
                <span data-features-line className="inline-block">
                  before you buy.
                </span>
              </span>
            </h2>
          </div>

          <div
            data-features-grid
            className="mt-10 grid grid-cols-1 gap-6 lg:mt-14 lg:grid-cols-12 lg:items-stretch lg:gap-10"
          >
            {/* Mobile Compact Pill Switcher */}
            <div
              role="tablist"
              aria-label="Storefront tools"
              className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:hidden"
            >
              {FEATURES.map((feat) => {
                const active = feat.id === activeId;
                const shortLabel =
                  feat.id === 'compare'
                    ? 'Compare'
                    : feat.id === 'emi'
                      ? 'EMI'
                      : feat.id === 'imei'
                        ? 'IMEI'
                        : 'Tracking';
                return (
                  <button
                    key={feat.id}
                    type="button"
                    role="tab"
                    data-features-pill-item
                    aria-selected={active}
                    onClick={() => setActiveId(feat.id)}
                    className={`min-h-10 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-colors ${
                      active
                        ? 'border-white bg-white text-ink'
                        : 'border-white/18 bg-transparent text-white/75'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Desktop Left Rail */}
            <div
              role="tablist"
              aria-label="Storefront tools"
              aria-orientation="vertical"
              className="hidden flex-col lg:col-span-5 lg:flex"
            >
              <div
                data-features-rail-top
                aria-hidden="true"
                className="silo-rule h-px w-full bg-white/14"
              />
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                const active = feat.id === activeId;
                return (
                  <div key={feat.id} className="border-b border-white/12">
                    <button
                      type="button"
                      role="tab"
                      data-features-rail-item
                      aria-selected={active}
                      onClick={() => setActiveId(feat.id)}
                      className="group relative flex w-full items-start gap-4 py-6 pl-5 pr-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      {active && (
                        <motion.span
                          layoutId="home-feature-rail"
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_SETTLE}
                          aria-hidden="true"
                          className="absolute inset-y-4 left-0 w-[2px] rounded-full bg-white"
                        />
                      )}
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? 'border-white bg-white text-ink'
                            : 'border-white/18 text-white/70 group-hover:border-white/40 group-hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block font-display text-[17px] font-semibold tracking-[-0.02em] transition-colors ${
                            active ? 'text-white' : 'text-white/70 group-hover:text-white'
                          }`}
                        >
                          {feat.label}
                        </span>
                        <span className="mt-1 block text-[14px] leading-relaxed text-white/60">
                          {feat.description}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Right Preview Stage */}
            <div data-features-stage-wrap className="flex flex-col lg:col-span-7">
              <div
                data-features-stage
                className="flex flex-1 flex-col justify-between rounded-stage border border-white/12 bg-white/[0.025] p-6 sm:p-8"
              >
                <div className="min-h-[260px] flex-1">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1, transition: { duration: 0.18 } }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      className="h-full"
                    >
                      {activeId === 'compare' && <ComparePreview products={products} />}
                      {activeId === 'emi' && (
                        <EmiPreview
                          flagshipPrice={flagshipPrice}
                          tenure={emiTenure}
                          setTenure={setEmiTenure}
                          reduceMotion={reduceMotion}
                        />
                      )}
                      {activeId === 'imei' && <ImeiPreview />}
                      {activeId === 'tracking' && <TrackingPreview reduceMotion={reduceMotion} />}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-6 flex flex-col items-start gap-3 border-t border-white/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[13px] text-white/60">{activeFeature.label}</span>
                  <Link
                    to={activeFeature.to}
                    className="btn-press inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-canvas"
                  >
                    <span>{activeFeature.cta}</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
