import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus } from 'lucide-react';
import { Query } from '@lucasmarkes/hairline/react';
import { SPRING_GLASS_BOUNCE } from '../../lib/animations';
import { SplitTextReveal } from '../ui/LiquidBits';

const FAQ_ITEMS = [
  {
    q: 'Are all devices genuine with official manufacturer warranty?',
    a: 'Every smartphone, watch, and accessory ships factory-sealed from authorized distributors with full manufacturer warranty coverage inside India.',
  },
  {
    q: 'What is the delivery fee and timeframe?',
    a: 'Orders of ₹1,999 or more ship free; orders below ₹1,999 carry a flat ₹150 insured delivery fee. Dispatches leave within 24 hours and arrive in 2–4 business days.',
  },
  {
    q: 'How does the 7-day replacement policy work?',
    a: 'If a device arrives damaged or develops a manufacturing fault within 7 days of delivery, open a return request from your Orders tab for free pickup and replacement.',
  },
  {
    q: 'Are no-cost EMI plans available?',
    a: 'Yes. Indicative 3, 6, 9, and 12-month plans are shown on every product page; final bank eligibility is confirmed at payment.',
  },
];

/**
 * Centered open-sheet hairline FAQ replacing the old 5/7 split boxes.
 * Anchored by the interactive Query hairline + compact honest Restock Alerts pill bar.
 */
export function OrderConciergeFaq({ hasReviews = false }) {
  const reduceMotion = useReducedMotion();
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <section
      aria-label="Frequently asked questions"
      className={`relative overflow-x-clip ${hasReviews ? 'bg-canvas' : 'bg-surface'} py-16 md:py-24 lg:py-28`}
    >
      <div className="wrap">
        <div className="mx-auto max-w-4xl">
          {/* Centered header paired with interactive Query hairline */}
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <SplitTextReveal
                text="Questions, answered"
                className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
              />
              <p className="mt-2.5 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
                Warranty, insured shipping timelines, replacement coverage, and EMI terms.
              </p>
            </div>
            <div className="hidden w-28 shrink-0 sm:block">
              <Query
                className={hasReviews ? 'hairline-on-canvas w-full' : 'hairline-on-surface w-full'}
                intensity={0.7}
                label="Interactive question mark figure"
              />
            </div>
          </div>

          {/* Open-sheet hairline accordion */}
          <div className="mt-10 divide-y divide-black/12 border-y border-black/12">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              const buttonId = `faq-btn-${idx}`;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={item.q}>
                  <button
                    id={buttonId}
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="group flex min-h-18 w-full items-center justify-between gap-6 py-5 text-left"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-6">
                      <span className="hidden text-[12.5px] font-medium text-ink-subtle tabular-nums sm:inline">
                        0{idx + 1}
                      </span>
                      <span className="font-display text-[clamp(1.05rem,1.8vw,1.3rem)] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-brand">
                        {item.q}
                      </span>
                    </div>

                    <motion.span
                      animate={{
                        rotate: isOpen ? 45 : 0,
                        backgroundColor: isOpen ? '#000000' : 'rgba(0,0,0,0.06)',
                        color: isOpen ? '#FFFFFF' : '#000000',
                      }}
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      aria-hidden="true"
                    >
                      <Plus className="h-4.5 w-4.5" strokeWidth={1.85} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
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
                        <p className="pb-6 pr-12 text-[15px] leading-relaxed text-ink-muted sm:pl-11">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Horizontal honest restock-alerts bar */}
          <div className="mt-10 flex flex-col gap-4 rounded-[26px] border border-black/[0.07] bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-[14.5px] font-semibold text-ink">Restock email alerts</p>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Coming soon. Newsletter subscriptions are not active yet.
              </p>
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              <input
                type="email"
                disabled
                placeholder="Alerts launching soon"
                aria-label="Restock email alerts (coming soon)"
                className="h-11 flex-1 cursor-not-allowed rounded-full border border-line bg-canvas px-4 text-[14px] text-ink-muted placeholder:text-ink-muted sm:w-56 sm:flex-none"
              />
              <button
                type="button"
                disabled
                className="h-11 shrink-0 cursor-not-allowed rounded-full bg-surface-sunk px-5 text-[14px] font-medium text-ink-muted"
              >
                Notify me
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
