import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, ChevronDown, Plus } from 'lucide-react';
import { gsap, safeScrollReveal, useGSAP } from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';

const TERMS = [
  {
    title: 'Factory-sealed stock',
    detail: 'Authorized India inventory with full manufacturer warranty.',
  },
  {
    title: 'Itemized GST invoice',
    detail: 'Issued with every order for personal or business claims.',
  },
  {
    title: 'Insured 24-hour dispatch',
    detail: 'Free delivery at ₹1,999 and above. Flat ₹150 below ₹1,999.',
  },
  {
    title: '7-day replacement',
    detail: 'Free pickup for transit damage or manufacturing defects.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are all devices genuine with official warranty?',
    a: 'Every smartphone, watch, laptop, tablet, and accessory ships sealed from authorized distributors with official manufacturer warranty inside India.',
  },
  {
    q: 'How long does insured delivery take?',
    a: 'Orders leave within 24 hours and arrive in 2 to 4 business days. Shipping is free at ₹1,999 or above, and ₹150 below.',
  },
  {
    q: 'How do I request a replacement?',
    a: 'If a device arrives damaged or shows a hardware defect within 7 days, open a return request from Orders in your profile for free pickup.',
  },
  {
    q: 'Are monthly EMI plans available?',
    a: 'Indicative 3, 6, 9, and 12-month no-cost EMI plans appear on product pages; final bank eligibility is confirmed at payment.',
  },
];

const TENURES = [3, 6, 9, 12];

/**
 * Act V — Dieter Rams closing clarity ledger (Mist #F5F5F7).
 * Plain written terms, dynamic 1-line monthly payment check across live catalog items,
 * and collapsed hairline FAQ before handing off to the Obsidian fulfillment cart Footer.
 */
export function OwnershipLedger({ catalog = [] }) {
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const [selectedId, setSelectedId] = useState(null);
  const [tenure, setTenure] = useState(12);
  const [openFaq, setOpenFaq] = useState(-1);

  // Dynamically pick up to 5 highest-stock in-stock items priced >= ₹15,000 (brand-agnostic)
  const emiDevices = useMemo(() => {
    const eligible = catalog.filter((p) => Number(p.starting_price || 0) >= 15000);
    const pool = eligible.length > 0 ? eligible : catalog.filter((p) => Number(p.starting_price || 0) > 0);
    const byCat = new Map();
    for (const p of pool.sort((a, b) => Number(b.total_stock || 0) - Number(a.total_stock || 0))) {
      if (p.category_name && !byCat.has(p.category_name)) byCat.set(p.category_name, p);
    }
    const diverse = [...byCat.values()];
    const used = new Set(diverse.map((p) => p.product_id));
    const extras = pool.filter((p) => !used.has(p.product_id));
    return [...diverse, ...extras].slice(0, 5);
  }, [catalog]);

  const activeDevice =
    emiDevices.find((d) => d.product_id === selectedId) || emiDevices[0] || null;
  const monthly = activeDevice ? Math.round(Number(activeDevice.starting_price) / tenure) : 0;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [
          safeScrollReveal(
            '[data-ledger-line]',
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
            '[data-ledger-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.65,
              stagger: 0.05,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            { trigger: sectionRef.current, start: 'top 76%' }
          ),
          safeScrollReveal(
            '[data-ledger-row]',
            { y: 14, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.54,
              stagger: 0.055,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            { trigger: sectionRef.current, start: 'top 76%' }
          ),
        ];

        return () => cleanups.forEach((fn) => fn());
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Order terms and questions"
      className="relative z-30 -mt-10 rounded-t-[36px] bg-canvas pt-20 pb-24 text-ink shadow-[0_-18px_48px_-28px_rgba(0,0,0,0.28)] md:pt-24 md:pb-28 lg:rounded-t-[44px] lg:pt-28 lg:pb-32"
    >
      <div className="wrap">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-20">
          {/* Left rail: written store terms + quiet 1-line monthly check */}
          <div className="lg:col-span-5">
            <h2 className="pb-[0.12em] font-display text-[clamp(2.1rem,4vw,3.45rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink [text-wrap:balance]">
              <span className="silo-line-mask">
                <span data-ledger-line className="inline-block">
                  Clear terms
                </span>
              </span>{' '}
              <span className="silo-line-mask">
                <span data-ledger-line className="inline-block">
                  before you pay.
                </span>
              </span>
            </h2>

            <div className="mt-10">
              <div data-ledger-rule className="silo-rule h-px w-full bg-black/14" />
              {TERMS.map((term) => (
                <div key={term.title} data-ledger-row>
                  <div className="py-4.5">
                    <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                      {term.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                      {term.detail}
                    </p>
                  </div>
                  <div data-ledger-rule className="silo-rule h-px w-full bg-black/12" />
                </div>
              ))}
            </div>

            {/* Quiet inline monthly estimate (zero bloated card monolith) */}
            {activeDevice && (
              <div data-ledger-row className="mt-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label htmlFor="silo-emi-device" className="sr-only">
                    Choose device for monthly estimate
                  </label>
                  <div className="relative inline-flex items-center">
                    <select
                      id="silo-emi-device"
                      value={activeDevice.product_id}
                      onChange={(e) => setSelectedId(Number(e.target.value))}
                      className="min-h-10 appearance-none rounded-full border border-black/14 bg-surface pl-4 pr-9 text-[13.5px] font-medium text-ink transition-colors hover:border-black/28 focus:border-brand focus:outline-none"
                    >
                      {emiDevices.map((dev) => (
                        <option key={dev.product_id} value={dev.product_id}>
                          {dev.product_name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 h-4 w-4 text-ink-muted"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="EMI tenure in months"
                    className="inline-flex items-center gap-1"
                  >
                    {TENURES.map((m) => {
                      const active = tenure === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setTenure(m)}
                          className={`btn-press min-h-9 rounded-full px-3 text-[12.5px] font-medium tabular-nums transition-colors ${
                            active
                              ? 'bg-ink text-white'
                              : 'text-ink-muted hover:bg-black/[0.06] hover:text-ink'
                          }`}
                        >
                          {m}m
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                    {formatINRCompact(monthly)}
                    <span className="ml-1 text-[14px] font-medium text-ink-subtle">/mo</span>
                  </p>
                  <p className="text-[12.5px] text-ink-subtle tabular-nums">
                    Indicative on {formatINRCompact(activeDevice.starting_price)}. Confirmed at checkout.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right rail: 4 collapsed plain hairline questions */}
          <div className="flex flex-col justify-between lg:col-span-7 lg:pt-3">
            <div>
              <div data-ledger-rule className="silo-rule h-px w-full bg-black/14" />
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                const btnId = `ledger-faq-btn-${idx}`;
                const panelId = `ledger-faq-panel-${idx}`;
                return (
                  <div key={item.q} data-ledger-row>
                    <button
                      id={btnId}
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="group flex min-h-19 w-full items-center justify-between gap-6 py-5 text-left"
                    >
                      <span className="font-display text-[clamp(1.08rem,1.7vw,1.35rem)] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-brand">
                        {item.q}
                      </span>

                      <motion.span
                        animate={{
                          rotate: isOpen ? 45 : 0,
                          backgroundColor: isOpen ? '#000000' : 'rgba(0,0,0,0.06)',
                          color: isOpen ? '#FFFFFF' : '#000000',
                        }}
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { type: 'spring', stiffness: 360, damping: 26 }
                        }
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        aria-hidden="true"
                      >
                        <Plus className="h-4.5 w-4.5" strokeWidth={1.6} />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={btnId}
                          initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={
                            reduceMotion
                              ? { duration: 0.12 }
                              : {
                                  height: { type: 'spring', stiffness: 320, damping: 28, mass: 0.85 },
                                  opacity: { duration: 0.2 },
                                }
                          }
                          className="overflow-hidden"
                        >
                          <p className="max-w-[58ch] pb-6 pr-10 text-[15px] leading-relaxed text-ink-muted">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div data-ledger-rule className="silo-rule h-px w-full bg-black/12" />
                  </div>
                );
              })}
            </div>

            <div data-ledger-row className="mt-8 flex items-center justify-between gap-4">
              <Link
                to="/policies#returns"
                className="link-underline link-underline-visible inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-medium text-ink hover:text-brand"
              >
                <span>Read full policies</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                to="/products"
                className="link-underline link-underline-visible inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-medium text-ink-muted hover:text-brand"
              >
                <span>Open catalog</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
