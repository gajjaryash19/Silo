import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Plus, Search, X } from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_ICON_MORPH } from '@/utils/animations';

const TOPICS = [
  { id: 'all', label: 'All' },
  { id: 'billing', label: 'Billing & GST' },
  { id: 'emi', label: 'EMI & checkout' },
  { id: 'devices', label: 'Devices & tracking' },
];

const FAQS = [
  {
    topic: 'devices',
    q: 'Why does the IMEI checker also support serial numbers?',
    a: 'IMEI numbers apply to cellular devices (smartphones, cellular tablets, and LTE smartwatches). Wi-Fi tablets, laptops, earbuds, headphones, and smart tags typically use manufacturer serial numbers instead.',
  },
  {
    topic: 'billing',
    q: 'How are CGST, SGST, and IGST calculated on my invoice?',
    a: 'When the seller registered state code (configured in Admin Settings) matches the buyer delivery/GST state code, tax splits into equal CGST and SGST. Otherwise, IGST is applied. HSN codes (e.g. 8517, 8471, 8518) are printed per line item.',
  },
  {
    topic: 'billing',
    q: 'Does entering my GSTIN automatically guarantee Input Tax Credit (ITC)?',
    a: 'No. Silo issues tax invoices containing your submitted GSTIN and business details, while actual ITC eligibility depends on applicable GST law and your registration/use conditions.',
  },
  {
    topic: 'emi',
    q: 'How do No-Cost EMI and Standard EMI plans work?',
    a: 'You can compare monthly instalments, annual interest rates, processing fees, and total payable amounts on product pages, on the /emi planner, and during card checkout before confirming an order.',
  },
  {
    topic: 'emi',
    q: 'How long is stock reserved during checkout?',
    a: 'When you enter checkout with items in your bag, Silo holds available stock for 15 minutes. If you leave or the timer expires, reserved units are released automatically for other shoppers.',
  },
  {
    topic: 'devices',
    q: 'How can I track an order or raise a warranty request?',
    a: 'Use the Track Order page with your Order ID (and order email if signed out), or open your Account dashboard under Orders / Warranty to download invoices and message support.',
  },
];

export function FaqPage() {
  const reduceMotion = useReducedMotion();
  const [topic, setTopic] = useState('all');
  const [query, setQuery] = useState('');
  const [openKey, setOpenKey] = useState(FAQS[0].q);

  const visibleFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (topic !== 'all' && item.topic !== topic) return false;
      if (!q) return true;
      return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
    });
  }, [topic, query]);

  return (
    <div className="bg-canvas py-6 sm:py-10 lg:py-12">
      <div className="wrap max-w-4xl space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="max-w-2xl">
          <p className="text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
            Help center
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            Frequently asked questions
          </h1>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
            Clear answers on GST billing, EMI plans, stock holds, IMEI/serial checks, shipping, and warranty support.
          </p>
        </header>

        {/* Search + Topic Filter Bar */}
        <div className="space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search answers (GST, EMI, IMEI, shipping...)"
              aria-label="Search frequently asked questions"
              className="h-13 w-full rounded-full border border-black/10 bg-surface pl-11 pr-11 text-[14.5px] text-ink placeholder:text-ink-subtle shadow-[0_8px_24px_-18px_rgba(0,0,0,0.18)] transition-colors focus:border-brand focus:outline-none"
            />
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="btn-press absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="FAQ topics"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {TOPICS.map((t) => {
              const active = topic === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTopic(t.id)}
                  className={`btn-press relative shrink-0 rounded-full px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'text-white'
                      : 'border border-black/[0.08] bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="faq-topic-pill"
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Animated Accordion List */}
        <section className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-surface shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)]">
          {visibleFaqs.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[15px] font-medium text-ink">No matching answers</p>
              <p className="mt-1.5 text-[13.5px] text-ink-muted">
                Try clearing your search or switching back to All topics.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06]">
              <AnimatePresence initial={false}>
                {visibleFaqs.map((item) => {
                  const isOpen = openKey === item.q;
                  return (
                    <motion.div
                      key={item.q}
                      layout="position"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }
                      }
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenKey(isOpen ? null : item.q)}
                        className="group flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-canvas/50 sm:px-8 sm:py-6"
                      >
                        <span className="font-display text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ink sm:text-[17px]">
                          {item.q}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_ICON_MORPH}
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isOpen
                              ? 'border-ink bg-ink text-white'
                              : 'border-black/10 bg-canvas text-ink group-hover:border-black/25'
                          }`}
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                        </motion.span>
                      </button>

                      <div className="accordion-body" data-open={isOpen ? 'true' : 'false'}>
                        <div className="accordion-inner">
                          <p className="max-w-[68ch] px-6 pb-6 text-[14.5px] leading-relaxed text-ink-muted sm:px-8">
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Obsidian Help Footer Rail */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-[28px] bg-obsidian p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="font-display text-[20px] font-semibold tracking-[-0.025em]">
              Still have a question?
            </p>
            <p className="mt-1 text-[13.5px] text-white/60">
              Send a message to our support team for order, GST, or warranty help.
            </p>
          </div>
          <Link
            to="/contact"
            className="btn-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-6 text-[14px] font-semibold text-ink hover:bg-canvas"
          >
            Contact support
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
