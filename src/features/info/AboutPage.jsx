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
        <section className="relative overflow-hidden rounded-stage bg-obsidian p-7 text-white sm:p-10 lg:p-12">
          <div className="relative max-w-3xl">
            <p className="text-[13px] font-medium text-white/62">
              About Silo
            </p>
            <h1 className="mt-3 font-display text-[clamp(1.85rem,1.25rem+2.5vw,3.25rem)] font-semibold leading-[1.06] tracking-[-0.038em] text-white">
              Built for clear discovery, trustworthy purchasing, and real after-sales support.
            </h1>
            <p className="mt-5 max-w-[58ch] text-[15px] leading-relaxed text-white/70">
              Silo is a multi-category consumer electronics storefront spanning Smartphones, Laptops,
              Tablets, Smartwatches, Audio, and Accessories — delivered insured across India with itemized GST invoices.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                to="/products"
                className="btn-press inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-white px-6 text-[15px] font-semibold text-ink hover:bg-canvas sm:w-auto"
              >
                Explore catalog
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="btn-press inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/22 bg-white/[0.08] px-6 text-[15px] font-medium text-white hover:border-white/40 hover:bg-white/[0.14] sm:w-auto"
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
              whileHover={reduceMotion ? undefined : { y: -2 }}
              transition={SPRING_GLASS_BOUNCE}
              className="group flex flex-col rounded-plinth border border-line bg-surface p-6 shadow-(--shadow-card) transition-shadow hover:shadow-(--shadow-card-hover) sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-canvas text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                  <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="font-mono text-[12px] font-medium text-ink-subtle tabular-nums">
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

        {/* Category Quick-Browse Strip — balanced 6-up grid so no orphan pill wraps */}
        <section className="rounded-plinth border border-line bg-surface p-6 shadow-(--shadow-card)">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
              Hardware lineup
            </h2>
            <p className="text-[13px] text-ink-muted">
              Six curated categories, official warranty included.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.label}
                to={cat.to}
                className="btn-press inline-flex min-h-10 items-center justify-center rounded-full border border-line-strong bg-canvas px-4 text-[13px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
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
