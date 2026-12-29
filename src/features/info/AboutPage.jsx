import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BadgeCheck,
  FileText,
  Percent,
  ShieldCheck,
} from 'lucide-react';
import { SPRING_GLASS_BOUNCE } from '@/utils/animations';

const PILLARS = [
  {
    num: '01',
    icon: BadgeCheck,
    title: 'Authenticity & condition clarity',
    body: 'Every listing clearly states condition (New, Open-Box, or Refurbished), variant specs, SKU, and manufacturer warranty.',
    to: '/products',
    cta: 'Browse catalog',
  },
  {
    num: '02',
    icon: FileText,
    title: 'Structured GST invoicing',
    body: 'Capture buyer GSTIN and registered entity details at checkout and download print-ready CGST/SGST or IGST tax invoices.',
    to: '/faq',
    cta: 'Billing FAQ',
  },
  {
    num: '03',
    icon: Percent,
    title: 'Transparent EMI comparisons',
    body: 'Compare No-Cost and Standard EMI options across tenures with monthly instalments, interest, processing fees, and total payable upfront.',
    to: '/emi',
    cta: 'Open EMI planner',
  },
  {
    num: '04',
    icon: ShieldCheck,
    title: 'IMEI & Serial verification',
    body: 'Validate 15-digit IMEIs with Luhn checks, verify Silo-registered hardware, and reach official manufacturer portals in one click.',
    to: '/imei-checker',
    cta: 'Check a device',
  },
];

const CATEGORIES = [
  { label: 'Smartphones', to: '/products?category=smartphones' },
  { label: 'Laptops', to: '/products?category=laptops' },
  { label: 'Tablets', to: '/products?category=tablets' },
  { label: 'Smartwatches', to: '/products?category=smartwatches' },
  { label: 'Audio', to: '/products?category=earbuds-and-headphones' },
  { label: 'Accessories', to: '/products?category=smart-tags-and-trackers' },
];

export function AboutPage() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="bg-canvas py-6 sm:py-10 lg:py-12">
      <div className="wrap max-w-5xl space-y-8 sm:space-y-10">
        {/* Monolithic Obsidian Manifesto Hero */}
        <section className="relative overflow-hidden rounded-[28px] bg-obsidian p-7 text-white shadow-[0_28px_72px_-36px_rgba(0,0,0,0.45)] sm:p-10 lg:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.09)_0%,transparent_68%)]"
          />

          <div className="relative max-w-3xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-white/50">
              About Silo
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.1rem,4.6vw,3.55rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white">
              Built for clear discovery, trustworthy purchasing, and real after-sales support.
            </h1>
            <p className="mt-5 max-w-[58ch] text-[15.5px] leading-relaxed text-white/68">
              Silo is a multi-category consumer electronics storefront spanning Smartphones, Laptops,
              Tablets, Smartwatches, Audio, and Accessories — delivered insured across India with itemized GST invoices.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/products"
                className="btn-press inline-flex min-h-12 items-center gap-1.5 rounded-full bg-white px-6 text-[14px] font-semibold text-ink hover:bg-canvas"
              >
                Explore catalog
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="btn-press inline-flex min-h-12 items-center rounded-full border border-white/20 bg-white/[0.06] px-6 text-[14px] font-medium text-white hover:border-white/40 hover:bg-white/[0.12]"
              >
                Contact support
              </Link>
            </div>
          </div>
        </section>

        {/* 4-Pillar Bento Grid */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PILLARS.map(({ num, icon: Icon, title, body, to, cta }) => (
            <motion.article
              key={title}
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={SPRING_GLASS_BOUNCE}
              className="group flex flex-col rounded-[26px] border border-black/[0.06] bg-surface p-6 transition-shadow hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.16)] sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-canvas text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-ink-subtle">
                  {num}
                </span>
              </div>

              <h2 className="mt-5 font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">
                {title}
              </h2>
              <p className="mt-2 flex-1 text-[14px] leading-relaxed text-ink-muted">{body}</p>

              <Link
                to={to}
                className="mt-5 inline-flex w-fit items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
              >
                {cta}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </motion.article>
          ))}
        </section>

        {/* Category Quick-Browse Strip */}
        <section className="rounded-[24px] border border-black/[0.06] bg-surface p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div className="mb-4 sm:mb-0">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
              Hardware lineup
            </p>
            <p className="mt-0.5 text-[14px] text-ink-muted">
              Six curated categories, official warranty included.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.label}
                to={cat.to}
                className="btn-press inline-flex min-h-9.5 items-center rounded-full border border-black/10 bg-canvas px-4 text-[13px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
