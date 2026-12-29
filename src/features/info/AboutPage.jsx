import { Link } from 'react-router-dom';
import { BadgeCheck, FileText, Percent, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap max-w-4xl space-y-10">
        <header>
          <p className="text-[13px] font-medium text-brand">About Silo</p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Built for clear discovery, trustworthy purchasing, and real after-sales support.
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-muted">
            Silo is a multi-category consumer electronics storefront spanning Smartphones,
            Smartwatches, Tablets, Laptops, Smart Tags and Trackers, and Earbuds and Headphones.
          </p>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { icon: BadgeCheck, title: 'Authenticity & condition clarity', body: 'Every product clearly states condition (New, Open-Box, or Refurbished), variant specs, SKU, and manufacturer warranty.' },
            { icon: FileText, title: 'Structured GST invoicing', body: 'Capture buyer GSTIN and registered entity details at checkout and download print-ready CGST/SGST or IGST tax invoices.' },
            { icon: Percent, title: 'Transparent EMI comparisons', body: 'Compare No-Cost and Standard EMI options across tenures with monthly instalments, interest, processing fees, and total payable upfront.' },
            { icon: ShieldCheck, title: 'IMEI & Serial verification', body: 'Validate 15-digit IMEIs with Luhn checks, verify Silo-registered hardware, and reach official manufacturer portals in one click.' },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-plinth bg-surface p-6">
              <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
              <h2 className="mt-3 text-[16px] font-semibold text-ink">{title}</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">{body}</p>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap gap-3">
          <Link to="/products" className="btn-press inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white">
            Explore catalog
          </Link>
          <Link to="/contact" className="btn-press inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-6 text-[14px] font-medium text-ink">
            Contact support
          </Link>
        </div>
      </div>
    </div>
  );
}
