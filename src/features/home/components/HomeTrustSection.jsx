import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, FileText, RefreshCw, Truck } from 'lucide-react';
import { gsap, useGSAP } from '@/utils/animations';
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, formatINRCompact } from '@/utils/format';

const STANDARDS = [
  {
    icon: BadgeCheck,
    title: 'Factory-sealed hardware',
    description:
      'Every unit ships in original sealed retail packaging with an official manufacturer warranty card valid across India.',
  },
  {
    icon: FileText,
    title: 'Itemized GST invoicing',
    description:
      'Automatic CGST/SGST or IGST tax invoices with HSN codes per line item and optional buyer GSTIN capture at checkout.',
  },
  {
    icon: Truck,
    title: 'Insured express delivery',
    description: `Free insured shipping on orders of ${formatINRCompact(FREE_SHIPPING_THRESHOLD)} or more, and a flat ${formatINRCompact(FLAT_SHIPPING_FEE)} fee below that.`,
  },
  {
    icon: RefreshCw,
    title: '7-day replacement',
    description:
      'Request a straightforward replacement within 7 days for transit damage or verified manufacturing defects.',
  },
];

function brandLogoClass(name = '') {
  return String(name).toLowerCase().includes('samsung')
    ? 'h-9 w-auto max-w-[112px] object-contain'
    : 'h-5.5 w-auto max-w-[88px] object-contain';
}

export function HomeTrustSection({
  brands = [],
  productCount = 0,
  categoryCount = 0,
}) {
  const sectionRef = useRef(null);
  const countedRef = useRef(false);
  const countDoneRef = useRef(false);
  const statValuesRef = useRef([]);

  const displayBrands = brands.length
    ? brands
    : [
        { name: 'Apple', src: '/media/logo/Apple.webp' },
        { name: 'Google', src: '/media/logo/Google.webp' },
        { name: 'Samsung', src: '/media/logo/Samsung.webp' },
      ];

  const liveProductCount = productCount || 29;
  const liveBrandCount = displayBrands.length;
  const liveCategoryCount = categoryCount || 6;

  const stats = [
    { value: liveProductCount, label: 'Live catalog devices' },
    { value: liveBrandCount, label: 'Authorized brand partners' },
    { value: liveCategoryCount, label: 'Hardware categories' },
  ];

  // Keep live counts synced if API resolves after the count-up tween completes
  useEffect(() => {
    if (!countDoneRef.current) return;
    const values = [liveProductCount, liveBrandCount, liveCategoryCount];
    values.forEach((value, idx) => {
      const el = statValuesRef.current[idx];
      if (el) el.textContent = String(value);
    });
  }, [liveProductCount, liveBrandCount, liveCategoryCount]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [];

        const topRuleTween = gsap.fromTo(
          '[data-trust-top-rule]',
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.9,
            ease: 'silo-curtain',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 90%',
              toggleActions: 'play none none none',
              refreshPriority: 2,
            },
          }
        );
        cleanups.push(() => topRuleTween.kill());

        const headTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-trust-left]',
            start: 'top 86%',
            toggleActions: 'play none none none',
            refreshPriority: 2,
          },
        });
        headTl
          .fromTo(
            '[data-trust-line]',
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
            '[data-trust-copy]',
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.68,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.16
          )
          .fromTo(
            '[data-trust-logo]',
            { opacity: 0, y: 14 },
            {
              opacity: 1,
              y: 0,
              duration: 0.56,
              stagger: 0.07,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.28
          );
        cleanups.push(() => headTl.kill());

        const rowsTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-trust-ledger]',
            start: 'top 86%',
            toggleActions: 'play none none none',
            refreshPriority: 2,
          },
        });
        rowsTl
          .fromTo(
            '[data-trust-ledger-top]',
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
            '[data-trust-row-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.72,
              stagger: 0.08,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            0.08
          )
          .fromTo(
            '[data-trust-icon]',
            { opacity: 0, scale: 0.8 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.54,
              stagger: 0.08,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.08
          )
          .fromTo(
            '[data-trust-row-text]',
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
        cleanups.push(() => rowsTl.kill());

        const statsTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-trust-stats]',
            start: 'top 90%',
            toggleActions: 'play none none none',
            refreshPriority: 2,
            onEnter: () => {
              if (countedRef.current) return;
              countedRef.current = true;
              statValuesRef.current.forEach((el) => {
                if (!el) return;
                const target = Number(el.getAttribute('data-count-target')) || 0;
                const counter = { val: 0 };
                el.textContent = '0';
                gsap.to(counter, {
                  val: target,
                  duration: 0.95,
                  ease: 'silo-reveal',
                  onUpdate: () => {
                    el.textContent = String(Math.round(counter.val));
                  },
                  onComplete: () => {
                    const latest = Number(el.getAttribute('data-count-target')) || target;
                    el.textContent = String(latest);
                    countDoneRef.current = true;
                  },
                });
              });
            },
          },
        });
        statsTl.fromTo(
          '[data-trust-stat]',
          { opacity: 0, y: 22 },
          {
            opacity: 1,
            y: 0,
            duration: 0.68,
            stagger: 0.09,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity',
          }
        );
        cleanups.push(() => statsTl.kill());

        return () => cleanups.forEach((fn) => fn());
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const leftShift = gsap.fromTo(
          '[data-trust-left]',
          { y: 26 },
          {
            y: -22,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
              refreshPriority: 2,
            },
          }
        );
        const rightShift = gsap.fromTo(
          '[data-trust-right]',
          { y: -10 },
          {
            y: 14,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.7,
              refreshPriority: 2,
            },
          }
        );
        return () => {
          leftShift.kill();
          rightShift.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="trust-section-title"
      className="scroll-mt-16 overflow-x-clip bg-canvas py-16 sm:py-22 lg:py-28"
    >
      <div className="wrap">
        <div
          data-trust-top-rule
          aria-hidden="true"
          className="silo-rule mb-12 h-px w-full bg-line sm:mb-16"
        />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div data-trust-left className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-[13px] font-medium text-ink-subtle">
                <span className="silo-line-mask">
                  <span data-trust-line className="inline-block">
                    Why buy from Silo
                  </span>
                </span>
              </p>
              <h2
                id="trust-section-title"
                className="mt-2.5 max-w-[14ch] font-display text-[clamp(2rem,1.4rem+2.2vw,3.35rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink"
              >
                <span className="silo-line-mask">
                  <span data-trust-line className="inline-block">
                    Verified from
                  </span>
                </span>{' '}
                <span className="silo-line-mask">
                  <span data-trust-line className="inline-block">
                    seal to doorstep.
                  </span>
                </span>
              </h2>
              <p
                data-trust-copy
                className="mt-4 max-w-[42ch] text-[15px] leading-relaxed text-ink-muted"
              >
                Every policy, invoice rule, and shipping cost is stated plainly before you pay and stays accessible in your account after delivery.
              </p>

              <Link
                to="/policies#returns"
                data-trust-copy
                className="btn-secondary btn-lg mt-7 w-fit"
              >
                <span>Read store policies</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-12 border-t border-line pt-6">
              <p data-trust-copy className="text-[12px] font-medium text-ink-subtle">
                Authorized partners
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-4">
                {displayBrands.map((brand) => {
                  const name = brand.name || brand.brand_name;
                  const src = brand.src || brand.logo_src;
                  if (!src) return null;
                  return (
                    <Link
                      key={name}
                      data-trust-logo
                      to={`/products?brand=${encodeURIComponent(name)}`}
                      aria-label={`Browse ${name} devices`}
                      className="inline-flex min-h-10 items-center opacity-80 transition-opacity duration-200 hover:opacity-100"
                    >
                      <img src={src} alt={name} className={brandLogoClass(name)} loading="lazy" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div data-trust-right className="lg:col-span-7">
            <div data-trust-ledger>
              <div
                data-trust-ledger-top
                aria-hidden="true"
                className="silo-rule h-px w-full bg-line-strong"
              />
              {STANDARDS.map(({ icon: Icon, title, description }) => (
                <div key={title}>
                  <div className="grid grid-cols-[2.75rem_1fr] items-start gap-x-5 gap-y-2 py-6 sm:grid-cols-[3rem_13rem_1fr] sm:py-7">
                    <span
                      data-trust-icon
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink"
                    >
                      <Icon className="h-4.5 w-4.5" strokeWidth={1.65} aria-hidden="true" />
                    </span>
                    <h3
                      data-trust-row-text
                      className="pt-2 font-display text-[17px] font-semibold leading-snug tracking-[-0.02em] text-ink"
                    >
                      {title}
                    </h3>
                    <p
                      data-trust-row-text
                      className="col-start-2 text-[14px] leading-relaxed text-ink-muted sm:col-start-3 sm:pt-1.5"
                    >
                      {description}
                    </p>
                  </div>
                  <div
                    data-trust-row-rule
                    aria-hidden="true"
                    className="silo-rule h-px w-full bg-line-strong"
                  />
                </div>
              ))}
            </div>

            <div data-trust-stats className="mt-10 grid grid-cols-3 gap-4 sm:gap-8">
              {stats.map((stat, idx) => (
                <div key={stat.label} data-trust-stat>
                  <p className="font-display text-[clamp(2rem,1.4rem+1.8vw,3rem)] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    <span
                      ref={(node) => {
                        statValuesRef.current[idx] = node;
                      }}
                      data-count-target={stat.value}
                    >
                      {stat.value}
                    </span>
                  </p>
                  <p className="mt-2 text-[13px] leading-snug text-ink-muted">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
