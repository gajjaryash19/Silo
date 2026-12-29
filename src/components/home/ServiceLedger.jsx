import { motion, useReducedMotion } from 'motion/react';
import { CreditCard, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { Padlock } from '@lucasmarkes/hairline/react';
import { SPRING_GLASS_BOUNCE } from '../../lib/animations';
import { SplitTextReveal } from '../ui/LiquidBits';

const LEDGER_ITEMS = [
  {
    num: '01',
    icon: Truck,
    title: '24-hour insured dispatch',
    desc: 'Free on orders of ₹1,999 or more (₹150 below); tracked doorstep delivery in 2–4 business days.',
  },
  {
    num: '02',
    icon: ShieldCheck,
    title: 'Factory-sealed GST invoice',
    desc: 'Sourced strictly from authorized distributors with official warranty and IMEI listed on your receipt.',
  },
  {
    num: '03',
    icon: RefreshCw,
    title: '7-day doorstep replacement',
    desc: 'Free pickup and replacement for transit damage or manufacturing faults opened straight from your Orders tab.',
  },
  {
    num: '04',
    icon: CreditCard,
    title: 'Flexible payment & no-cost EMI',
    desc: 'UPI, major cards, Cash on Delivery, and indicative 3, 6, 9, or 12-month plans verified at payment.',
  },
];

/**
 * Swiss/Apple 5/7 numbered index ledger replacing the old 4-card trust bento.
 * Zero card boxes — pure hairline rules drawing in on scroll + sticky Padlock hairline figure.
 */
export function ServiceLedger() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-label="Included with every order"
      className="relative overflow-x-clip bg-canvas py-16 md:py-24 lg:py-28"
    >
      <div className="wrap grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <SplitTextReveal
              text="Built for buying straight"
              className="max-w-[14ch] font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink"
            />
            <p className="mt-4 max-w-[36ch] text-[15px] leading-relaxed text-ink-muted">
              Every device leaves the vault sealed, documented, and insured from our warehouse to
              your hand.
            </p>
            <div className="mt-10 hidden w-44 lg:block">
              <Padlock
                className="hairline-on-canvas w-full"
                intensity={0.7}
                label="Sealed authenticity padlock"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="border-t border-black/14">
            {LEDGER_ITEMS.map(({ num, icon: Icon, title, desc }, idx) => (
              <motion.div
                key={num}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { ...SPRING_GLASS_BOUNCE, delay: idx * 0.06 }
                }
                className="group relative flex flex-col gap-4 border-b border-black/14 py-7 transition-colors sm:flex-row sm:items-start sm:gap-8 sm:py-9"
              >
                {/* Hover accent rule gliding across bottom hairline */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] origin-left scale-x-0 bg-brand transition-transform duration-350 ease-out group-hover:scale-x-100"
                />

                <div className="flex items-center gap-4 sm:w-28 sm:shrink-0">
                  <span className="text-[13px] font-medium text-ink-subtle tabular-nums">
                    {num}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.08] bg-surface text-ink transition-[background-color,border-color,color,transform] duration-250 group-hover:scale-110 group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </div>

                <div className="flex-1 transition-transform duration-300 ease-out group-hover:translate-x-1">
                  <h3 className="font-display text-[clamp(1.25rem,2vw,1.6rem)] font-semibold tracking-[-0.025em] text-ink">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-[50ch] text-[15px] leading-relaxed text-ink-muted">
                    {desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
