import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, FileText, RefreshCw, Truck } from 'lucide-react';
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, formatINRCompact } from '@/utils/format';
import { GstInvoiceXRay } from '@/features/home/components/GstInvoiceXRay';

const STANDARDS = [
  {
    icon: BadgeCheck,
    title: 'Condition clearly stated',
    description:
      'Every demo SKU labels sealed-box, open-box, or refurbished status and links to brand warranty lookup.',
  },
  {
    icon: FileText,
    title: 'Itemized GST invoicing',
    description:
      'Automatic CGST/SGST or IGST tax breakdown with HSN codes per line item and optional buyer GSTIN capture.',
  },
  {
    icon: Truck,
    title: 'Insured shipping rules',
    description: `Free shipping on orders of ${formatINRCompact(FREE_SHIPPING_THRESHOLD)} or more, and a flat ${formatINRCompact(FLAT_SHIPPING_FEE)} fee below that.`,
  },
  {
    icon: RefreshCw,
    title: '7-day replacement flow',
    description:
      'Submit doorstep replacement requests within 7 days for transit damage or manufacturing defects in your account.',
  },
];

function brandLogoClass(name = '') {
  return String(name).toLowerCase().includes('samsung')
    ? 'h-10 w-auto max-w-[120px] object-contain'
    : 'h-6 w-auto max-w-[84px] object-contain';
}

export function HomeTrustSection({
  brands = [],
  productCount = 0,
  categoryCount = 0,
}) {
  const displayBrands = brands.length
    ? brands
    : [
        { name: 'Apple', src: '/media/logo/Apple.webp' },
        { name: 'Google', src: '/media/logo/Google.webp' },
        { name: 'Samsung', src: '/media/logo/Samsung.webp' },
      ];

  const stats = [
    { value: productCount || 29, label: 'Catalog models' },
    { value: displayBrands.length, label: 'Hardware brands' },
    { value: categoryCount || 6, label: 'Device categories' },
  ];

  return (
    <section
      aria-labelledby="trust-section-title"
      className="scroll-mt-20 border-t border-line bg-surface py-14 sm:py-18 lg:py-22"
    >
      <div className="wrap">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* Left — Doubt-resolving statement, brand marks, live tallies & printed-slip rules */}
          <div className="lg:col-span-7">
            <h2
              id="trust-section-title"
              className="max-w-[16ch] font-display text-[clamp(1.95rem,1.35rem+2vw,3.1rem)] font-semibold leading-[1.05] tracking-[-0.038em] text-ink pb-[0.05em]"
            >
              Clear rules before you pay.
            </h2>
            <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
              Every invoice split, shipping fee, and stock-hold limit is shown upfront before
              checkout. Portfolio demo storefront — no live payments are collected.
            </p>

            {/* Instant live tallies — zero count-up delay */}
            <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-6 sm:gap-8">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dd className="font-display text-[clamp(1.85rem,1.3rem+1.6vw,2.65rem)] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {stat.value}
                  </dd>
                  <dt className="mt-1.5 text-[12px] leading-snug text-ink-muted sm:text-[13px]">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>

            {/* Hairline standards ledger */}
            <div className="divide-y divide-line">
              {STANDARDS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="grid grid-cols-[2.5rem_1fr] items-start gap-x-4 gap-y-1.5 py-5 sm:grid-cols-[2.75rem_12.5rem_1fr] sm:py-5.5"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-canvas text-ink">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.65} aria-hidden="true" />
                  </span>
                  <h3 className="pt-2 font-display text-[16px] font-semibold leading-snug tracking-[-0.018em] text-ink">
                    {title}
                  </h3>
                  <p className="col-start-2 text-[14px] leading-relaxed text-ink-muted sm:col-start-3 sm:pt-1.5">
                    {description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-6">
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
                {displayBrands.map((brand) => {
                  const name = brand.name || brand.brand_name;
                  const src = brand.src || brand.logo_src;
                  if (!src) return null;
                  return (
                    <Link
                      key={name}
                      to={`/products?brand=${encodeURIComponent(name)}`}
                      aria-label={`Browse ${name} devices`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center opacity-80 transition-opacity hover:opacity-100"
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

              <Link to="/policies#returns" className="btn-secondary min-h-11 px-5 text-[14px]">
                <span>Read store policies</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Right — F3 Interactive GST Tax Invoice X-Ray Specimen */}
          <div className="lg:col-span-5 lg:pt-2">
            <GstInvoiceXRay />
          </div>
        </div>
      </div>
    </section>
  );
}
