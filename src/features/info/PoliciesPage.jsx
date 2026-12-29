import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Lock, RotateCcw, ScrollText } from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';

const POLICY_TABS = [
  {
    id: 'returns',
    num: '01',
    label: 'Returns & warranty',
    short: 'Returns',
    icon: RotateCcw,
    title: '7-day replacement & returns',
    summary: 'Doorstep replacement protection for transit damage or manufacturing defects.',
    clauses: [
      {
        heading: 'Eligibility window',
        body: 'Delivered devices damaged in transit or arriving with a manufacturing defect are eligible for a replacement request within 7 days from delivery through your account Orders tab.',
      },
      {
        heading: 'Return condition',
        body: 'Devices must be returned with original manufacturer packaging, IMEI match, and all in-box accessories. Only one active return request can be open per order.',
      },
      {
        heading: 'Shipping & insurance',
        body: 'Shipping is free on orders of ₹1,999 or more, with a flat ₹150 insured delivery fee below ₹1,999.',
      },
    ],
  },
  {
    id: 'privacy',
    num: '02',
    label: 'Privacy policy',
    short: 'Privacy',
    icon: Lock,
    title: 'Privacy policy',
    summary: 'Minimal data retention strictly required to fulfill orders and support accounts.',
    clauses: [
      {
        heading: 'What we store',
        body: 'We store only the account, shipping address, and order history records required to fulfill purchases, provide invoices, and process returns.',
      },
      {
        heading: 'Session & payment safety',
        body: 'Session cookies use CSRF token protection for state-changing requests. Demo checkout payments are simulated locally on the server and do not transmit card credentials to any external payment network.',
      },
    ],
  },
  {
    id: 'terms',
    num: '03',
    label: 'Terms of service',
    short: 'Terms',
    icon: ScrollText,
    title: 'Terms of service',
    summary: 'Pricing, stock validation, and manufacturer warranty terms across India.',
    clauses: [
      {
        heading: 'Pricing & availability',
        body: 'Prices are displayed in Indian Rupees (INR). Product availability, variant stock counts, and active status are validated at checkout.',
      },
      {
        heading: 'Official warranty',
        body: "Manufacturer warranty claims follow the respective brand's authorized service terms inside India.",
      },
    ],
  },
];

const KEY_FACTS = [
  { value: '7 days', label: 'Replacement window' },
  { value: 'Free', label: 'Insured delivery ₹1,999+' },
  { value: '₹150', label: 'Flat delivery under ₹1,999' },
];

export function PolicyPage() {
  const { hash } = useLocation();
  const reduceMotion = useReducedMotion();
  const initialId = (() => {
    const clean = hash.replace('#', '');
    return POLICY_TABS.some((t) => t.id === clean) ? clean : 'returns';
  })();
  const [activeId, setActiveId] = useState(initialId);

  useEffect(() => {
    const clean = hash.replace('#', '');
    if (POLICY_TABS.some((t) => t.id === clean)) {
      setActiveId(clean);
    }
  }, [hash]);

  const selectTab = (id) => {
    setActiveId(id);
    window.history.replaceState(window.history.state, '', `#${id}`);
  };

  const activePolicy = POLICY_TABS.find((t) => t.id === activeId) || POLICY_TABS[0];
  const ActiveIcon = activePolicy.icon;

  return (
    <div className="bg-canvas py-6 sm:py-10 lg:py-12">
      <div className="wrap max-w-4xl space-y-8 sm:space-y-9">
        {/* Centered Editorial Header */}
        <header className="space-y-4">
          <p className="text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
            Legal &amp; customer protection
          </p>
          <h1 className="font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            Store policies
          </h1>
          <p className="max-w-[60ch] text-[15px] leading-relaxed text-ink-muted">
            Summary of shipping, 7-day replacement, privacy, and order terms. Formal legal entity details, registered GSTIN, and support email are finalized prior to live payment processing.
          </p>
        </header>

        {/* Full-Width Key Facts Strip */}
        <section
          aria-label="Key store terms"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {KEY_FACTS.map((fact) => (
            <div
              key={fact.label}
              className="rounded-[22px] border border-black/[0.06] bg-surface px-6 py-5 shadow-[0_12px_32px_-26px_rgba(0,0,0,0.14)]"
            >
              <p className="font-display text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
                {fact.value}
              </p>
              <p className="mt-2 text-[13px] text-ink-subtle">{fact.label}</p>
            </div>
          ))}
        </section>

        {/* Floating Horizontal Bouncy Pill Switcher */}
        <div
          role="tablist"
          aria-label="Policy sections"
          className="inline-flex w-full items-center justify-between rounded-full border border-black/[0.08] bg-surface p-1.5 shadow-[0_10px_28px_-20px_rgba(0,0,0,0.16)] sm:w-auto sm:justify-start sm:gap-1"
        >
          {POLICY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(tab.id)}
                className={`btn-press relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-[13.5px] font-medium transition-colors sm:flex-none sm:px-5 ${
                  active ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="policy-pill-active"
                    transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <Icon className="relative z-10 hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
                <span className="relative z-10 sm:hidden">{tab.short}</span>
                <span className="relative z-10 hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Spacious Full-Width Structured Clause Dossier */}
        <AnimatePresence mode="wait">
          <motion.section
            key={activePolicy.id}
            id={activePolicy.id}
            role="tabpanel"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -8, transition: { duration: 0.14, ease: EASE_OUT } }
            }
            transition={SPRING_GLASS_CARD}
            className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-surface shadow-[0_20px_54px_-34px_rgba(0,0,0,0.14)]"
          >
            {/* Sheet Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.08] px-6 py-7 sm:px-9 sm:py-8">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-canvas text-ink">
                  <ActiveIcon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-[clamp(1.4rem,2.6vw,1.95rem)] font-semibold leading-tight tracking-[-0.03em] text-ink">
                    {activePolicy.title}
                  </h2>
                  <p className="mt-1.5 text-[14px] text-ink-muted">{activePolicy.summary}</p>
                </div>
              </div>
              <span className="font-mono text-[11.5px] font-medium tracking-[0.14em] text-ink-subtle">
                SECTION {activePolicy.num}
              </span>
            </div>

            {/* Structured 2-Column Editorial Clause Rows */}
            <div className="divide-y divide-black/[0.07]">
              {activePolicy.clauses.map((clause, idx) => (
                <div
                  key={clause.heading}
                  className="grid grid-cols-1 gap-2 px-6 py-6 sm:grid-cols-12 sm:gap-6 sm:px-9 sm:py-7"
                >
                  <div className="sm:col-span-4">
                    <p className="font-mono text-[11px] text-ink-subtle">
                      {activePolicy.num}.{idx + 1}
                    </p>
                    <h3 className="mt-1 text-[15px] font-semibold tracking-[-0.01em] text-ink">
                      {clause.heading}
                    </h3>
                  </div>
                  <p className="text-[15px] leading-relaxed text-ink-muted sm:col-span-8">
                    {clause.body}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>
        </AnimatePresence>

        {/* Full-Width Obsidian Action Rail */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-[28px] bg-obsidian p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="font-display text-[20px] font-semibold tracking-[-0.025em]">
              Need to start a replacement or ask a question?
            </p>
            <p className="mt-1 text-[13.5px] text-white/60">
              Request returns directly from your Orders tab or reach our support desk.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/profile?tab=orders"
              className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[13.5px] font-semibold text-ink hover:bg-canvas"
            >
              Open orders
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="btn-press inline-flex min-h-11 items-center rounded-full border border-white/20 bg-white/[0.06] px-5 text-[13.5px] font-medium text-white hover:border-white/40 hover:bg-white/[0.12]"
            >
              Contact support
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
