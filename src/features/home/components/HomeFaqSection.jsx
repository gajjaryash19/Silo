import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { gsap, useGSAP } from '@/utils/animations';

const HOME_FAQS = [
  {
    q: 'Are all devices factory-sealed with official warranty?',
    a: 'Every device ships in original sealed manufacturer packaging with an official India warranty card valid at authorized service centers.',
  },
  {
    q: 'How are CGST, SGST, and IGST calculated on my invoice?',
    a: 'Intra-state orders split tax into equal CGST and SGST. Inter-state orders apply IGST. HSN codes are itemized per product, with optional buyer GSTIN entry at checkout.',
  },
  {
    q: 'How do No-Cost and Standard EMI plans work?',
    a: 'Preview exact monthly instalments, annual interest rates, processing fees, and total payable amounts on product pages, on the EMI planner, and during card checkout.',
  },
  {
    q: 'How long is stock reserved during checkout?',
    a: 'Available units are held for 15 minutes once you enter checkout. If the timer expires or you leave, the reserved stock returns automatically to the catalog.',
  },
  {
    q: 'What does the 7-day replacement window cover?',
    a: 'Delivered devices arriving damaged in transit or with a verified manufacturing defect qualify for doorstep replacement within 7 days via your account Orders tab.',
  },
];

export function HomeFaqSection({ productCount = 0, categoryCount = 6 }) {
  const sectionRef = useRef(null);
  const [openIndex, setOpenIndex] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [];

        const headTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-faq-left]',
            start: 'top 86%',
            toggleActions: 'play none none none',
            refreshPriority: 4,
          },
        });
        headTl
          .fromTo(
            '[data-faq-line]',
            { yPercent: 112 },
            {
              yPercent: 0,
              duration: 0.82,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform',
            },
            0
          )
          .fromTo(
            '[data-faq-copy]',
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.64,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.16
          );
        cleanups.push(() => headTl.kill());

        const rowsTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-faq-list]',
            start: 'top 86%',
            toggleActions: 'play none none none',
            refreshPriority: 4,
          },
        });
        rowsTl
          .fromTo(
            '[data-faq-top-rule]',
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
            '[data-faq-row]',
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.68,
              stagger: 0.07,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.06
          )
          .fromTo(
            '[data-faq-row-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.66,
              stagger: 0.07,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            0.1
          );
        cleanups.push(() => rowsTl.kill());

        const closeTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-faq-close]',
            start: 'top 92%',
            toggleActions: 'play none none none',
            refreshPriority: 4,
          },
        });
        closeTl
          .fromTo(
            '[data-faq-close-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.76,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            0
          )
          .fromTo(
            '[data-faq-close-item]',
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.68,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.12
          );
        cleanups.push(() => closeTl.kill());

        return () => cleanups.forEach((fn) => fn());
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const leftShift = gsap.fromTo(
          '[data-faq-left]',
          { y: 18 },
          {
            y: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
              refreshPriority: 4,
            },
          }
        );
        return () => leftShift.kill();
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="home-faq-title"
      className="relative z-10 -mt-6 scroll-mt-16 overflow-x-clip rounded-t-stage bg-surface py-16 sm:py-22 lg:py-28"
    >
      <div className="wrap">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Calm Anchor */}
          <div data-faq-left className="lg:col-span-4">
            <p className="text-[13px] font-medium text-ink-subtle">
              <span className="silo-line-mask">
                <span data-faq-line className="inline-block">
                  Questions
                </span>
              </span>
            </p>
            <h2
              id="home-faq-title"
              className="mt-2.5 max-w-[12ch] font-display text-[clamp(2rem,1.4rem+2.2vw,3.35rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink"
            >
              <span className="silo-line-mask">
                <span data-faq-line className="inline-block">
                  Before you
                </span>
              </span>{' '}
              <span className="silo-line-mask">
                <span data-faq-line className="inline-block">
                  order.
                </span>
              </span>
            </h2>
            <p
              data-faq-copy
              className="mt-4 max-w-[34ch] text-[15px] leading-relaxed text-ink-muted"
            >
              Straight answers on warranty, GST invoices, EMI billing, and replacement protection.
            </p>

            <div data-faq-copy className="mt-7 flex flex-wrap items-center gap-4 text-[14px] font-medium">
              <Link
                to="/faq"
                className="link-underline inline-flex min-h-10 items-center gap-1.5 text-ink hover:text-brand"
              >
                <span>All FAQs</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="link-underline inline-flex min-h-10 items-center gap-1.5 text-ink-muted hover:text-ink"
              >
                <span>Contact support</span>
              </Link>
            </div>
          </div>

          {/* Right Swiss Hairline Accordion */}
          <div data-faq-list className="lg:col-span-8">
            <div
              data-faq-top-rule
              aria-hidden="true"
              className="silo-rule h-px w-full bg-line-strong"
            />
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <div data-faq-row>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`home-faq-panel-${idx}`}
                        onClick={() => setOpenIndex((prev) => (prev === idx ? -1 : idx))}
                        className="flex min-h-16 w-full items-center justify-between gap-6 py-5 text-left transition-colors hover:text-brand"
                      >
                        <span className="font-display text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[18px]">
                          {item.q}
                        </span>
                        <Plus
                          aria-hidden="true"
                          strokeWidth={1.6}
                          className={`h-4.5 w-4.5 shrink-0 text-ink-muted transition-transform duration-200 ${
                            isOpen ? 'rotate-45 text-ink' : ''
                          }`}
                        />
                      </button>
                    </h3>
                    <div
                      id={`home-faq-panel-${idx}`}
                      className="accordion-body"
                      data-open={isOpen}
                    >
                      <div className="accordion-inner">
                        <p className="max-w-[62ch] pb-6 text-[14px] leading-relaxed text-ink-muted">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div
                    data-faq-row-rule
                    aria-hidden="true"
                    className="silo-rule h-px w-full bg-line"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Quiet Closing Strip */}
        <div data-faq-close className="mt-16 sm:mt-20">
          <div
            data-faq-close-rule
            aria-hidden="true"
            className="silo-rule h-px w-full bg-line"
          />
          <div className="flex flex-col items-start justify-between gap-5 pt-8 sm:flex-row sm:items-center">
            <div data-faq-close-item>
              <p className="font-display text-[20px] font-semibold tracking-[-0.025em] text-ink">
                Ready to explore the catalog?
              </p>
              <p className="mt-1 text-[14px] text-ink-muted tabular-nums">
                {productCount || 29} authorized devices across {categoryCount} categories.
              </p>
            </div>
            <Link to="/products" data-faq-close-item className="btn-primary btn-lg">
              <span>Browse catalog</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
