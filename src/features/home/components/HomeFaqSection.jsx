import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';

const HOME_FAQS = [
  {
    q: 'Is Silo a live store or a portfolio demo?',
    a: 'Silo is a full-stack portfolio demo storefront running live React 19, Core PHP 8.5, and PostgreSQL. Checkout payments, seller GSTIN details, and EMI estimates are simulated — no real orders or payments are processed.',
  },
  {
    q: 'How are CGST, SGST, and IGST calculated on the invoice?',
    a: 'Intra-state orders split GST evenly into CGST and SGST. Inter-state orders apply IGST. HSN codes are itemized per line item, with optional buyer GSTIN entry. Supplying a GSTIN records it on the invoice; actual ITC eligibility depends on your business registration.',
  },
  {
    q: 'Why does the scale comparator say "approximate"?',
    a: 'Only Nest Audio currently stores full H x W x D mm dimensions in the catalog database. Rather than inventing chassis mm values, the comparator scales devices from verified display diagonal inches and labels it clearly.',
  },
  {
    q: 'How long is stock reserved during checkout?',
    a: 'Available demo units are reserved for 15 minutes when you enter checkout. If the timer expires or you exit, reserved stock returns automatically to the catalog.',
  },
  {
    q: 'What does the 7-day replacement workflow cover?',
    a: 'Delivered orders include a 7-day replacement request flow for transit damage or manufacturing defects directly inside the Account Orders panel.',
  },
];

export function HomeFaqSection({ productCount = 0, categoryCount = 6 }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      aria-labelledby="home-faq-title"
      className="scroll-mt-20 border-t border-line bg-surface pt-16 pb-14 sm:pt-22 sm:pb-18 lg:rounded-b-stage lg:pt-26 lg:pb-22"
    >
      <div className="wrap">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Editorial Anchor */}
          <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-subtle">
              [ 04 / Answers &amp; Rules ]
            </p>
            <h2
              id="home-faq-title"
              className="mt-2.5 max-w-[12ch] font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.04em] text-ink pb-[0.06em] sm:text-[2.7rem] lg:text-[3.2rem]"
            >
              Before you order.
            </h2>
            <p className="mt-3.5 max-w-[34ch] text-[15px] leading-relaxed text-ink-muted">
              Plain answers on demo scope, GST invoicing, relative scale data, and checkout rules.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/faq"
                className="btn-secondary min-h-11 px-5 text-[13.5px]"
              >
                <span>All FAQs</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="link-underline inline-flex min-h-11 items-center gap-1.5 px-2 text-[13.5px] font-medium text-ink-muted transition-colors hover:text-ink"
              >
                <span>Contact support</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right Numbered Architectural Accordion */}
          <div className="border-t border-line-strong lg:col-span-8">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              const num = String(idx + 1).padStart(2, '0');
              return (
                <div
                  key={item.q}
                  className={`relative border-b border-line transition-colors duration-200 ${
                    isOpen ? 'bg-canvas/45' : ''
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-y-0 left-0 w-[2px] bg-brand transition-opacity duration-200 ${
                      isOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`home-faq-panel-${idx}`}
                      onClick={() => setOpenIndex((prev) => (prev === idx ? -1 : idx))}
                      className="group flex min-h-18 w-full items-center justify-between gap-4 py-5 pl-5 pr-3 text-left transition-colors sm:gap-6 sm:pl-6 sm:pr-4"
                    >
                      <span className="flex min-w-0 items-baseline gap-4 sm:gap-5">
                        <span
                          className={`shrink-0 font-mono text-[11.5px] tracking-[0.06em] tabular-nums transition-colors ${
                            isOpen ? 'text-brand font-semibold' : 'text-ink-subtle'
                          }`}
                        >
                          {num}
                        </span>
                        <span className="font-display text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink transition-colors group-hover:text-brand sm:text-[19px]">
                          {item.q}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-200 ${
                          isOpen
                            ? 'rotate-45 border-obsidian bg-obsidian text-white'
                            : 'border-line-strong bg-surface text-ink-muted group-hover:border-ink group-hover:text-ink'
                        }`}
                      >
                        <Plus strokeWidth={1.7} className="h-4 w-4" />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={`home-faq-panel-${idx}`}
                    className="accordion-body"
                    data-open={isOpen}
                  >
                    <div className="accordion-inner">
                      <p className="max-w-[60ch] pb-6 pl-12 pr-6 text-[14.5px] leading-[1.62] text-ink-muted sm:pl-15">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Architectural Closing Monolith Band */}
        <div
          data-header-dark
          className="relative mt-16 overflow-hidden rounded-stage bg-obsidian px-7 py-10 text-white sm:mt-20 sm:px-11 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, transparent 8%, rgba(255,255,255,0.22) 50%, transparent 92%)',
            }}
          />

          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/55 tabular-nums">
              [ {productCount || 29} Demo Devices &middot; {categoryCount} Categories ]
            </p>
            <p className="mt-2 font-display text-[1.75rem] font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[2.25rem]">
              Ready to explore the catalog?
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
            <Link
              to="/products"
              className="btn-press inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-7 text-[14.5px] font-semibold text-ink transition-colors hover:bg-canvas"
            >
              <span>Browse catalog</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            </Link>
            <Link
              to="/compare"
              className="btn-press inline-flex min-h-12 items-center gap-2 rounded-full border border-white/22 px-6 text-[14px] font-medium text-white transition-colors hover:border-white hover:bg-white/10"
            >
              <span>Compare devices</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
