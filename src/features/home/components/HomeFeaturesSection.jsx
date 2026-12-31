import { useMemo, useState } from 'react';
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
import { SPRING_SETTLE } from '@/utils/animations';
import { validateLuhnImei } from '@/utils/deviceFinishes';
import { ScaleComparator } from '@/features/home/components/ScaleComparator';
import { EmiSplitPanel } from '@/features/home/components/EmiSplitPanel';

const FEATURES = [
  {
    id: 'compare',
    label: 'Relative-scale compare',
    shortLabel: 'Compare',
    hint: 'Live from catalog · drag divider or use Arrow keys',
    description: 'Drag to compare two real devices side by side with price and display diagonal deltas.',
    to: '/compare',
    cta: 'Open comparison matrix',
    icon: ArrowLeftRight,
  },
  {
    id: 'emi',
    label: 'EMI cost-of-ownership',
    shortLabel: 'EMI',
    hint: 'Illustrative reducing-balance estimate',
    description: 'See exact principal, interest, processing fee, and GST shares across tenures before checkout.',
    to: '/emi',
    cta: 'Open EMI planner',
    icon: Percent,
  },
  {
    id: 'imei',
    label: 'IMEI & serial check',
    shortLabel: 'IMEI',
    hint: 'Offline Luhn format validation',
    description: 'Test any 15-digit IMEI right here and jump directly to official brand warranty portals.',
    to: '/imei-checker',
    cta: 'Open warranty checker',
    icon: ShieldCheck,
  },
  {
    id: 'tracking',
    label: 'Order tracking',
    shortLabel: 'Tracking',
    hint: '6-digit PIN serviceability preview',
    description: 'Follow four clear fulfillment milestones and check estimated delivery windows.',
    to: '/track-order',
    cta: 'Track an order',
    icon: Truck,
  },
];

const TRACK_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];
const SAMPLE_VALID_IMEI = '353915108421035';

function LiveImeiPreview() {
  const [value, setValue] = useState(SAMPLE_VALID_IMEI);
  const verdict = useMemo(() => validateLuhnImei(value), [value]);

  return (
    <div className="flex h-full flex-col justify-center gap-4">
      <div className="rounded-plinth border border-white/12 bg-white/[0.03] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="bench-imei-input" className="text-[12px] font-medium text-white/70">
            15-digit IMEI format check
          </label>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${
              verdict.ok
                ? 'border-white/25 bg-white/10 text-white'
                : verdict.digits.length === 0
                  ? 'border-white/15 text-white/65'
                  : 'border-[#f5b971]/50 bg-[#f5b971]/15 text-[#fbd3a2]'
            }`}
          >
            {verdict.ok && <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />}
            {verdict.ok ? 'Luhn valid' : verdict.digits.length === 0 ? 'Waiting' : 'Check failed'}
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            id="bench-imei-input"
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^\d\s-]/g, '').slice(0, 19))}
            placeholder="Enter 15-digit IMEI"
            className="min-h-12 flex-1 rounded-input border border-white/18 bg-obsidian px-4 font-mono text-[16px] tracking-[0.06em] text-white placeholder:text-white/40 tabular-nums focus:border-[#7cb8ff] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setValue(SAMPLE_VALID_IMEI)}
            className="min-h-12 shrink-0 rounded-full border border-white/18 px-4 text-[13px] font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white"
          >
            Try valid sample
          </button>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-white/68">{verdict.reason}</p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-[13px]">
        {['Apple', 'Samsung', 'Google'].map((brand) => (
          <Link
            key={brand}
            to={`/imei-checker?brand=${encodeURIComponent(brand)}`}
            className="flex min-h-14 flex-col justify-center gap-0.5 rounded-card border border-white/10 bg-white/[0.02] px-4 py-3 transition-colors hover:border-white/25 hover:bg-white/[0.05]"
          >
            <span className="font-semibold text-white">{brand}</span>
            <span className="text-[12px] text-white/60">Warranty portal</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function TrackingPreview({ reduceMotion }) {
  return (
    <div className="flex h-full flex-col justify-center gap-5">
      <div className="rounded-plinth border border-white/12 bg-white/[0.03] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] text-white/60">Example shipment progress</p>
            <p className="mt-1 font-display text-[22px] font-semibold text-white tabular-nums">
              4 tracked milestones
            </p>
          </div>
          <span className="rounded-full border border-white/18 px-3 py-1 text-[12px] font-medium text-white/85">
            PIN ETA ready
          </span>
        </div>

        <div className="relative mt-8">
          <div aria-hidden="true" className="relative mx-[12.5%] h-1 rounded-full bg-white/14">
            <motion.div
              initial={reduceMotion ? { scaleX: 2 / 3 } : { scaleX: 0 }}
              animate={{ scaleX: 2 / 3 }}
              transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full rounded-full bg-[#7cb8ff]"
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
          <p className="text-white/60">Courier tracking</p>
          <p className="mt-1 font-semibold text-white">One-click copy &amp; carrier link</p>
        </div>
        <div className="rounded-card border border-white/10 bg-white/[0.02] px-4 py-3.5">
          <p className="text-white/60">Serviceability</p>
          <p className="mt-1 font-semibold text-white">6-digit PIN &amp; COD availability</p>
        </div>
      </div>
    </div>
  );
}

export function HomeFeaturesSection({ sectionRef, products = [], reduceMotion }) {
  const [activeId, setActiveId] = useState('compare');

  const activeFeature = FEATURES.find((f) => f.id === activeId) || FEATURES[0];
  const flagshipPrice = useMemo(() => {
    const p = products.find((item) => Number(item.starting_price) >= 100000);
    return Number(p?.starting_price) || 164900;
  }, [products]);

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveId(FEATURES[(idx + 1) % FEATURES.length].id);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveId(FEATURES[(idx - 1 + FEATURES.length) % FEATURES.length].id);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="inspection-bench"
      aria-labelledby="features-section-title"
      data-header-dark
      className="scroll-mt-20 bg-obsidian py-16 text-white sm:py-22 lg:py-26"
    >
      <div className="wrap">
        <div className="max-w-2xl">
          <h2
            id="features-section-title"
            className="font-display text-[clamp(1.95rem,1.35rem+2vw,3.15rem)] font-semibold leading-[1.05] tracking-[-0.038em] text-white pb-[0.05em]"
          >
            Inspect before you add to bag.
          </h2>
          <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-white/70">
            Four working buyer tools running right inside the bench — compare relative device scale,
            split EMI interest, validate a 15-digit IMEI, or preview delivery milestones.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          {/* Mobile Compact Pill Switcher (>=44px height + right fade affordance) */}
          <div
            role="tablist"
            aria-label="Storefront inspection tools"
            className="scroll-fade-x flex gap-2 overflow-x-auto pb-1 pr-6 lg:hidden"
          >
            {FEATURES.map((feat, idx) => {
              const active = feat.id === activeId;
              return (
                <button
                  key={feat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(feat.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'border-white bg-white text-ink'
                      : 'border-white/18 bg-transparent text-white/75 hover:text-white'
                  }`}
                >
                  {feat.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Desktop Left Rail */}
          <div
            role="tablist"
            aria-label="Storefront inspection tools"
            aria-orientation="vertical"
            className="hidden flex-col border-t border-white/14 lg:col-span-5 lg:flex"
          >
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              const active = feat.id === activeId;
              return (
                <div key={feat.id} className="border-b border-white/12">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveId(feat.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="group relative flex min-h-14 w-full items-start gap-4 py-5.5 pl-5 pr-2 text-left transition-colors"
                  >
                    {active && (
                      <motion.span
                        layoutId="home-feature-rail"
                        transition={reduceMotion ? { duration: 0.08 } : SPRING_SETTLE}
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
                          active ? 'text-white' : 'text-white/72 group-hover:text-white'
                        }`}
                      >
                        {feat.label}
                      </span>
                      <span className="mt-1 block text-[14px] leading-relaxed text-white/62">
                        {feat.description}
                      </span>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Live Tool Stage */}
          <div className="flex flex-col lg:col-span-7">
            <div className="flex flex-1 flex-col justify-between rounded-stage border border-white/12 bg-white/[0.025] p-5 sm:p-7">
              <div className="min-h-[320px] flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { duration: reduceMotion ? 0.05 : 0.16 } }}
                    exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.04 : 0.09 } }}
                    className="h-full"
                  >
                    {activeId === 'compare' && (
                      <ScaleComparator products={products} reduceMotion={reduceMotion} />
                    )}
                    {activeId === 'emi' && (
                      <EmiSplitPanel flagshipPrice={flagshipPrice} reduceMotion={reduceMotion} />
                    )}
                    {activeId === 'imei' && <LiveImeiPreview />}
                    {activeId === 'tracking' && <TrackingPreview reduceMotion={reduceMotion} />}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-5 flex flex-col items-start gap-3 border-t border-white/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[12px] text-white/60">{activeFeature.hint}</span>
                <Link
                  to={activeFeature.to}
                  className="btn-press inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-canvas"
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
  );
}
