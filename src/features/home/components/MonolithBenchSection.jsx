import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  FileText,
  RefreshCw,
  Truck,
} from 'lucide-react';
import { SPRING_SETTLE } from '@/utils/animations';
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, formatINRCompact } from '@/utils/format';
import { validateLuhnImei } from '@/utils/deviceFinishes';
import { ScaleComparator } from '@/features/home/components/ScaleComparator';
import { EmiSplitPanel } from '@/features/home/components/EmiSplitPanel';
import { GstInvoiceXRay } from '@/features/home/components/GstInvoiceXRay';

const BENCH_TABS = [
  { id: 'compare', num: '01', label: 'Relative scale', short: 'Scale', to: '/compare', cta: 'Open matrix' },
  { id: 'emi', num: '02', label: 'EMI cost split', short: 'EMI', to: '/emi', cta: 'Open planner' },
  { id: 'gst', num: '03', label: 'GST invoice X-ray', short: 'GST', to: '/policies#terms', cta: 'Tax rules' },
  { id: 'imei', num: '04', label: 'IMEI Luhn check', short: 'IMEI', to: '/imei-checker', cta: 'Warranty tool' },
  { id: 'track', num: '05', label: 'Order tracking', short: 'Track', to: '/track-order', cta: 'Track order' },
];

const STANDARDS = [
  { icon: BadgeCheck, title: 'Condition stated', body: 'Sealed-box, open-box, or refurbished status labeled on every SKU.' },
  { icon: FileText, title: 'GST & HSN math', body: 'CGST/SGST or IGST itemized per line with optional GSTIN capture.' },
  { icon: Truck, title: 'Shipping rule', body: `Free at ${formatINRCompact(FREE_SHIPPING_THRESHOLD)}+, flat ${formatINRCompact(FLAT_SHIPPING_FEE)} below.` },
  { icon: RefreshCw, title: '7-day replace', body: 'Doorstep replacement requests from your account Orders panel.' },
];

const SAMPLE_VALID_IMEI = '353915108421035';
const TRACK_STEPS = ['Placed', 'Confirmed', 'Shipped', 'Delivered'];

function LiveImeiPlate() {
  const [value, setValue] = useState(SAMPLE_VALID_IMEI);
  const verdict = useMemo(() => validateLuhnImei(value), [value]);

  return (
    <div className="space-y-8 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label
          htmlFor="monolith-imei-input"
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/55"
        >
          15-digit IMEI Luhn format check
        </label>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold ${
            verdict.ok
              ? 'border-[#6EE7A8]/35 bg-[#0B6B3A]/25 text-[#6EE7A8]'
              : verdict.digits.length === 0
                ? 'border-white/18 text-white/65'
                : 'border-[#F5B971]/40 bg-[#92400E]/25 text-[#F5B971]'
          }`}
        >
          {verdict.ok && <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />}
          {verdict.ok ? 'Luhn valid' : verdict.digits.length === 0 ? 'Waiting' : 'Check failed'}
        </span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <input
          id="monolith-imei-input"
          name="monolith-imei-input"
          type="text"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^\d\s-]/g, '').slice(0, 19))}
          placeholder="Enter 15-digit IMEI"
          className="min-h-14 flex-1 border-b border-white/25 bg-transparent px-0 font-mono text-[1.45rem] tracking-[0.08em] text-white placeholder:text-white/35 tabular-nums focus:border-[#7CB8FF] focus:outline-none sm:text-[2.1rem]"
        />
        <button
          type="button"
          onClick={() => setValue(SAMPLE_VALID_IMEI)}
          className="btn-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-white/20 px-5 text-[13px] font-medium text-white transition-colors hover:border-white/50 hover:bg-white/10"
        >
          Reset valid sample
        </button>
      </div>

      <p className="text-[14px] text-white/65">{verdict.reason}</p>

      <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-3">
        {['Apple', 'Samsung', 'Google'].map((brand) => (
          <Link
            key={brand}
            to={`/imei-checker?brand=${encodeURIComponent(brand)}`}
            className="group flex min-h-12 flex-col justify-center pr-4 transition-colors"
          >
            <span className="font-display text-[17px] font-semibold text-white transition-colors group-hover:text-[#7CB8FF]">
              {brand}
            </span>
            <span className="font-mono text-[11px] text-white/50 transition-colors group-hover:text-white/75">
              Warranty portal &rarr;
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function TrackingPlate({ reduceMotion }) {
  return (
    <div className="space-y-9 py-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
            Fulfillment pipeline
          </p>
          <p className="mt-1.5 font-display text-[2rem] font-semibold tracking-[-0.035em] text-white tabular-nums sm:text-[2.4rem]">
            4 tracked milestones
          </p>
        </div>
        <span className="font-mono text-[11.5px] uppercase tracking-[0.08em] text-[#7CB8FF]">
          6-digit PIN ETA ready
        </span>
      </div>

      <div className="relative pt-3">
        <div aria-hidden="true" className="relative mx-[12.5%] h-1 bg-white/14">
          <motion.div
            initial={reduceMotion ? { scaleX: 2 / 3 } : { scaleX: 0 }}
            animate={{ scaleX: 2 / 3 }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="h-full w-full bg-[#7CB8FF]"
          />
        </div>
        <div className="-mt-[7px] grid grid-cols-4 gap-2 text-center text-[13px]">
          {TRACK_STEPS.map((step, idx) => (
            <div key={step} className="flex flex-col items-center gap-3">
              <span
                className={`h-3.5 w-3.5 rounded-full ring-4 ring-obsidian ${
                  idx <= 2 ? 'bg-white' : 'bg-white/25'
                }`}
                aria-hidden="true"
              />
              <span className={idx <= 2 ? 'font-semibold text-white' : 'text-white/45'}>
                {step}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 border-t border-white/10 pt-6 text-[14px] sm:grid-cols-2">
        <div>
          <p className="font-semibold text-white">Courier tracking</p>
          <p className="mt-1 text-white/60">One-click copy and direct carrier lookup link.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Serviceability</p>
          <p className="mt-1 text-white/60">Instant 6-digit PIN &amp; COD availability check.</p>
        </div>
      </div>
    </div>
  );
}

function brandLogoClass(name = '') {
  return String(name).toLowerCase().includes('samsung')
    ? 'h-9 w-auto max-w-[116px] object-contain'
    : 'h-5.5 w-auto max-w-[78px] object-contain';
}

/**
 * Act III — Unified Obsidian Laboratory Bench (rounded-stage #08080A surface).
 * Single cohesive dark monolith eliminates abrupt square edges, box-in-box nesting,
 * and jarring light/dark flashes when switching between inspection tools.
 */
export function MonolithBenchSection({
  sectionRef,
  brands = [],
  products = [],
  categoryCount = 6,
  reduceMotion = false,
}) {
  const [activeId, setActiveId] = useState('compare');
  const activeTab = BENCH_TABS.find((t) => t.id === activeId) || BENCH_TABS[0];

  const flagshipPrice = useMemo(() => {
    const p = products.find((item) => Number(item.starting_price) >= 100000);
    return Number(p?.starting_price) || 164900;
  }, [products]);

  const displayBrands = brands.length
    ? brands
    : [
        { name: 'Apple', src: '/media/logo/Apple.webp' },
        { name: 'Google', src: '/media/logo/Google.webp' },
        { name: 'Samsung', src: '/media/logo/Samsung.webp' },
      ];

  return (
    <section
      ref={sectionRef}
      id="inspection-bench"
      aria-labelledby="monolith-bench-title"
      className="scroll-mt-16 bg-canvas pt-16 pb-16 sm:pt-24 sm:pb-24"
    >
      <div className="wrap">
        {/* Architectural Standards Ledger (pure 1px hairlines on Mist canvas) */}
        <div className="grid grid-cols-1 gap-10 border-b border-line-strong pb-12 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-subtle">
              [ 03 / Precision Standards &amp; Lab ]
            </p>
            <h2
              id="monolith-bench-title"
              className="mt-2.5 max-w-[14ch] pb-[0.06em] font-display text-[2.15rem] font-semibold leading-[1.02] tracking-[-0.042em] text-ink sm:text-[3rem] lg:text-[3.75rem]"
            >
              Nothing hidden before checkout.
            </h2>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-6 lg:items-end">
            <dl className="grid w-full grid-cols-3 gap-4 border-t border-line pt-5 lg:max-w-[440px]">
              {[
                { value: products.length || 29, label: 'Live SKUs' },
                { value: displayBrands.length, label: 'Brands' },
                { value: categoryCount, label: 'Categories' },
              ].map((stat) => (
                <div key={stat.label}>
                  <dd className="font-display text-[2rem] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>

            <div className="flex flex-wrap items-center gap-6">
              {displayBrands.map((brand) => {
                const name = brand.name || brand.brand_name;
                const src = brand.src || brand.logo_src;
                if (!src) return null;
                return (
                  <Link
                    key={name}
                    to={`/products?brand=${encodeURIComponent(name)}`}
                    aria-label={`Browse ${name}`}
                    className="inline-flex min-h-11 min-w-11 items-center opacity-75 transition-opacity hover:opacity-100"
                  >
                    <img
                      src={src}
                      alt={name}
                      width={469}
                      height={313}
                      className={brandLogoClass(name)}
                      loading="lazy"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-line border-b border-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {STANDARDS.map(({ icon: Icon, title, body }, i) => (
            <div
              key={title}
              className={`py-6 sm:py-7 lg:pr-8 ${
                i > 0 ? 'lg:border-l lg:border-line lg:pl-8' : ''
              }`}
            >
              <Icon className="h-4.5 w-4.5 text-ink" strokeWidth={1.6} aria-hidden="true" />
              <h3 className="mt-3 font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                {title}
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{body}</p>
            </div>
          ))}
        </div>

        {/* Single Unified Obsidian Laboratory Monolith (tabs integrated inside top rail) */}
        <div
          data-header-dark
          className="relative mt-10 overflow-hidden rounded-stage bg-obsidian text-white sm:mt-12"
        >
          {/* Whisper-subtle top rim highlight echoing Section 4 closing monolith */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 8%, rgba(255,255,255,0.22) 50%, transparent 92%)',
            }}
          />

          {/* Integrated Bench Tab Bar */}
          <div
            role="tablist"
            aria-label="Interactive inspection bench"
            className="scroll-fade-x flex flex-nowrap overflow-x-auto border-b border-white/10 px-2 sm:px-6 lg:px-8"
          >
            {BENCH_TABS.map((tab, idx) => {
              const active = tab.id === activeId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(tab.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      setActiveId(BENCH_TABS[(idx + 1) % BENCH_TABS.length].id);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      setActiveId(BENCH_TABS[(idx - 1 + BENCH_TABS.length) % BENCH_TABS.length].id);
                    }
                  }}
                  className={`relative flex min-h-14 shrink-0 items-center gap-2.5 whitespace-nowrap px-4 text-[13.5px] font-medium transition-colors sm:flex-1 sm:justify-center sm:px-5 ${
                    active ? 'text-white' : 'text-white/50 hover:text-white/85'
                  }`}
                >
                  <span
                    className={`font-mono text-[10.5px] tracking-[0.06em] tabular-nums ${
                      active ? 'text-[#7CB8FF]' : 'text-white/40'
                    }`}
                  >
                    {tab.num}
                  </span>
                  <span className="sm:hidden">{tab.short}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId="monolith-tab-rule"
                      transition={reduceMotion ? { duration: 0.08 } : SPRING_SETTLE}
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[2px] bg-[#7CB8FF]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Instrument Stage */}
          <div className="p-6 sm:p-9 lg:p-11">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: reduceMotion ? 0.05 : 0.18 } }}
                exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.04 : 0.09 } }}
              >
                {activeId === 'compare' && (
                  <ScaleComparator products={products} reduceMotion={reduceMotion} />
                )}
                {activeId === 'emi' && (
                  <EmiSplitPanel flagshipPrice={flagshipPrice} reduceMotion={reduceMotion} />
                )}
                {activeId === 'gst' && (
                  <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                    <div className="space-y-3 lg:col-span-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7CB8FF]">
                        Printed tax specimen
                      </p>
                      <h3 className="font-display text-[1.75rem] font-semibold leading-[1.08] tracking-[-0.03em] text-white sm:text-[2.15rem]">
                        Every rupee split before you pay.
                      </h3>
                      <p className="max-w-[38ch] text-[14.5px] leading-relaxed text-white/65">
                        Toggle intra-state versus inter-state supply or switch HSN codes to see
                        CGST, SGST, and IGST recompute live on the invoice sheet.
                      </p>
                    </div>
                    <div className="text-ink lg:col-span-7">
                      <GstInvoiceXRay />
                    </div>
                  </div>
                )}
                {activeId === 'imei' && <LiveImeiPlate />}
                {activeId === 'track' && <TrackingPlate reduceMotion={reduceMotion} />}
              </motion.div>
            </AnimatePresence>

            {/* Unified Bottom Telemetry & Action Rail */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/45 tabular-nums">
                  [ {activeTab.num} / 05 &middot; {activeTab.short} ]
                </span>
                <p className="text-[12px] text-white/50">
                  Portfolio demo &mdash; checkout, seller GSTIN, and EMI terms are simulated.
                </p>
              </div>
              <Link
                to={activeTab.to}
                className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-[13.5px] font-semibold text-ink transition-colors hover:bg-canvas"
              >
                <span>{activeTab.cta}</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
