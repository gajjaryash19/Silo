import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { Phone, Query } from '@lucasmarkes/hairline/react';
import { api } from '../lib/api';
import { EASE_OUT, SPRING_TAB, ScrollTrigger, gsap, useGSAP } from '../lib/animations';
import { formatINRCompact } from '../lib/format';
import { ProductCard } from '../components/ui/ProductCard';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { SmartProductImage } from '../components/ui/SmartProductImage';
import { FlagshipShowcase } from '../components/home/FlagshipShowcase';

const STATIC_BRAND_LOGOS = [
  { name: 'Apple', src: '/media/logo/Apple.webp' },
  { name: 'Samsung', src: '/media/logo/Samsung.webp' },
  { name: 'Google', src: '/media/logo/Google.webp' },
];

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: 'Insured express delivery',
    desc: 'Free on orders of ₹1,999 or more (₹150 below); dispatched within 24 hours.',
  },
  {
    icon: ShieldCheck,
    title: 'Factory-sealed authenticity',
    desc: 'Direct from authorized distributors with an itemized GST invoice.',
  },
  {
    icon: RefreshCw,
    title: '7-day replacement',
    desc: 'Free doorstep pickup for transit damage or manufacturing faults.',
  },
  {
    icon: CreditCard,
    title: 'Flexible payment',
    desc: 'UPI, cards, Cash on Delivery, and up to 12 months no-cost EMI.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are all devices genuine with official manufacturer warranty?',
    a: 'Every smartphone, watch, and accessory ships factory-sealed from authorized distributors with full manufacturer warranty coverage inside India.',
  },
  {
    q: 'What is the delivery fee and timeframe?',
    a: 'Orders of ₹1,999 or more ship free; orders below ₹1,999 carry a flat ₹150 insured delivery fee. Dispatches leave within 24 hours and arrive in 2–4 business days.',
  },
  {
    q: 'How does the 7-day replacement policy work?',
    a: 'If a device arrives damaged or develops a manufacturing fault within 7 days of delivery, open a return request from your Orders tab for free pickup and replacement.',
  },
  {
    q: 'Are no-cost EMI plans available?',
    a: 'Yes. Indicative 3, 6, 9, and 12-month plans are shown on every product page; final bank eligibility is confirmed at payment.',
  },
];

/** Equalize optical logo weight — Samsung.webp holds ~20.4% opaque height vs Apple ~74% / Google ~62%. */
function brandLogoSizeClass(name = '', context = 'hero') {
  const n = String(name).toLowerCase();
  if (context === 'list') {
    if (n.includes('samsung')) return 'h-12 w-auto max-w-none object-contain';
    return 'h-5 w-auto max-w-full object-contain';
  }
  if (n.includes('samsung')) return 'h-[50px] w-auto max-w-none object-contain';
  return 'h-5 sm:h-[22px] w-auto max-w-[72px] object-contain';
}

export function HomePage() {
  const containerRef = useRef(null);
  const [brands, setBrands] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [showcasePhones, setShowcasePhones] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroIdx, setHeroIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/api/home.php')
      .then((res) => {
        if (!active) return;
        setBrands(res.brands || []);
        setFeatured(res.featured_products || []);
        setShowcasePhones(res.showcase_phones || []);
        setReviews(res.reviews || []);
        setWishlistIds(res.wishlist_ids || []);
      })
      .catch(() => {
        if (!active) return;
        setBrands([]);
        setFeatured([]);
        setShowcasePhones([]);
        setReviews([]);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          requestAnimationFrame(() => ScrollTrigger.refresh());
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          if (context.conditions.reduceMotion) {
            gsap.set('[data-hero-headline], [data-hero-meta], [data-hero-stage], [data-hero-item]', {
              clearProps: 'transform,opacity,visibility',
            });
            return;
          }

          // Single mount timeline <= 0.76s total
          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
          tl.from(
            '[data-hero-headline]',
            { y: 18, autoAlpha: 0, duration: 0.5, clearProps: 'transform,opacity,visibility' },
            0
          )
            .from(
              '[data-hero-meta]',
              {
                y: 10,
                autoAlpha: 0,
                duration: 0.38,
                stagger: 0.05,
                clearProps: 'transform,opacity,visibility',
              },
              0.14
            )
            .from(
              '[data-hero-stage]',
              { scale: 0.96, autoAlpha: 0, duration: 0.58, clearProps: 'transform,opacity,visibility' },
              0.18
            );
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  // Curate up to 3 flagship slides for the interactive Hero Stage
  const heroSlides = useMemo(() => {
    const withMedia = featured.filter((p) => Boolean(p.image_src));
    if (withMedia.length === 0) return [];
    const phones = withMedia.filter((p) =>
      String(p.category_name || '').toLowerCase().includes('phone')
    );
    // Prefer Samsung transparent flagship first (cool cobalt-slate tone harmonizes with Sapphire Cobalt),
    // then Apple burgundy macro, then Google Pixel full-bleed macro.
    const ranked = [...phones].sort((a, b) => {
      const order = (name) => {
        const l = String(name || '').toLowerCase();
        if (l.includes('samsung')) return 0;
        if (l.includes('apple')) return 1;
        if (l.includes('google')) return 2;
        return 3;
      };
      return order(a.brand_name) - order(b.brand_name);
    });
    const picks = ranked.length > 0 ? ranked.slice(0, 3) : withMedia.slice(0, 3);
    return picks;
  }, [featured]);

  const activeHero = heroSlides[heroIdx] || heroSlides[0] || null;
  const heroIds = useMemo(() => heroSlides.map((s) => s.product_id), [heroSlides]);
  const showcasePool = useMemo(() => {
    const seen = new Set();
    return [...featured, ...showcasePhones].filter((p) => {
      if (!p || seen.has(p.product_id)) return false;
      seen.add(p.product_id);
      return true;
    });
  }, [featured, showcasePhones]);

  const lowestStartingPrice = useMemo(() => {
    const prices = featured
      .map((p) => Number(p.starting_price))
      .filter((n) => Number.isFinite(n) && n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [featured]);

  const handleWishlistChange = (productId, added) => {
    setWishlistIds((prev) =>
      added ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
    );
  };

  const heroLogos =
    brands.filter((b) => b.logo_src).length > 0
      ? brands.filter((b) => b.logo_src).slice(0, 4).map((b) => ({ name: b.brand_name, src: b.logo_src }))
      : STATIC_BRAND_LOGOS;

  const brandRows =
    brands.length > 0
      ? brands
      : STATIC_BRAND_LOGOS.map((b, i) => ({
          brand_id: i,
          brand_name: b.name,
          logo_src: b.src,
          product_count: null,
        }));

  const hasReviews = reviews.length > 0;

  return (
    <div ref={containerRef}>
      {/* Screen 1 — Hero (full 100svh flowing cleanly beneath zero-bg floating pills) */}
      <section className="bg-canvas">
        <div className="wrap flex min-h-[100svh] flex-col justify-between pb-5 pt-[80px] sm:pb-10 sm:pt-28 lg:pb-12">
          <div className="grid flex-1 grid-cols-1 items-center gap-5 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h1
                data-hero-headline
                data-hero-item
                className="text-[clamp(2.1rem,5.2vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink [text-wrap:balance]"
              >
                Unlocked flagship phones, watches, and essentials.
              </h1>

              <p
                data-hero-meta
                data-hero-item
                className="mt-3 max-w-[48ch] text-[14.5px] leading-[1.48] tracking-[-0.005em] text-ink-muted sm:mt-5 sm:text-[17px] sm:leading-[1.55]"
              >
                Factory-sealed devices from authorized distributors. Insured express shipping on
                orders of ₹1,999 or more, GST invoices, and up to 12 months no-cost EMI.
              </p>

              <div data-hero-meta data-hero-item className="mt-4 flex flex-col gap-2 sm:mt-8 sm:flex-row sm:items-center sm:gap-3">
                <Link
                  to="/products?category=phones"
                  className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-full bg-brand px-7 text-[15px] font-semibold text-white hover:bg-brand-hover"
                >
                  Shop phones
                </Link>
                <Link
                  to="/products?category=watches"
                  className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-full border border-line-strong bg-surface px-7 text-[15px] font-medium text-ink hover:bg-surface-sunk"
                >
                  Browse accessories
                </Link>
              </div>
            </div>

            {/* Interactive Flagship Stage */}
            <div data-hero-stage data-hero-item className="lg:col-span-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-surface shadow-[0_24px_48px_-28px_rgba(0,0,0,0.16)] ring-1 ring-black/[0.06]">
                {activeHero ? (
                  <>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeHero.product_id}
                        initial={{ opacity: 0.25, scale: 0.985 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.25, scale: 1.015 }}
                        transition={{ duration: 0.28, ease: EASE_OUT }}
                        className="relative h-full w-full"
                      >
                        <SmartProductImage
                          src={activeHero.image_src}
                          alt={activeHero.product_name}
                          loading="eager"
                          fetchPriority="high"
                          paddingClass="p-5 pb-20 sm:p-10 sm:pb-24"
                        />
                      </motion.div>
                    </AnimatePresence>

                    {/* Frosted Hardware Plaque */}
                    <Link
                      to={`/products/${activeHero.product_id}`}
                      className="btn-press absolute bottom-4 left-4 right-4 z-10 flex min-h-[56px] items-center justify-between gap-4 rounded-[16px] border border-black/[0.07] bg-white/88 px-4 py-2.5 text-ink shadow-[0_10px_28px_-10px_rgba(0,0,0,0.16)] backdrop-blur-[16px] backdrop-saturate-[180%] transition-colors hover:bg-white sm:bottom-5 sm:left-5 sm:right-5 sm:px-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold tracking-[-0.01em] text-ink">
                          {activeHero.product_name}
                        </p>
                        <p className="text-[12px] font-medium text-ink-muted tabular-nums">
                          From {formatINRCompact(activeHero.starting_price)}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-brand">
                        Inspect
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  </>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <Phone className="hairline-on-surface w-52 max-w-full" intensity={0.6} label="Exploded smartphone layers" />
                    <p className="mt-2 text-[15px] font-medium text-ink-muted">
                      Authorized flagship hardware showroom
                    </p>
                  </div>
                )}
              </div>

              {heroSlides.length > 1 && (
                <div
                  className="mt-3 flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Featured flagship preview"
                >
                  {heroSlides.map((slide, idx) => {
                    const active = idx === heroIdx;
                    return (
                      <button
                        key={slide.product_id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setHeroIdx(idx)}
                        className={`btn-press relative inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                          active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="hero-slide-pill"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full bg-surface ring-1 ring-black/[0.08]"
                          />
                        )}
                        <span className="relative z-10 tabular-nums text-[11px] text-ink-subtle">
                          0{idx + 1}
                        </span>
                        <span className="relative z-10">{slide.brand_name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div
            data-hero-meta
            data-hero-item
            className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 sm:mt-8 sm:gap-6 sm:pt-5"
          >
            <div className="flex flex-wrap items-center gap-6 sm:gap-8">
              <span className="text-[13px] font-medium text-ink-muted">Authorized seller</span>
              <div className="flex flex-wrap items-center gap-6 sm:gap-7">
                {heroLogos.map((b) => (
                  <span key={b.name} className="inline-flex h-6 items-center overflow-hidden">
                    <img
                      src={b.src}
                      alt={b.name}
                      className={`${brandLogoSizeClass(b.name, 'hero')} opacity-85 transition-opacity hover:opacity-100`}
                    />
                  </span>
                ))}
              </div>
            </div>

            {lowestStartingPrice !== null && (
              <p className="text-[14px] font-medium text-ink-muted tabular-nums">
                Devices from <strong className="font-semibold text-ink">{formatINRCompact(lowestStartingPrice)}</strong>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Screen 2 — Signature Awwwards Moment: Pinned Flagship Showcase */}
      <FlagshipShowcase featured={showcasePool} excludeHeroIds={heroIds} />

      {/* Screen 3 — Latest Arrivals */}
      <section className="bg-canvas py-16 md:py-24 lg:py-28">
        <div className="wrap">
          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
              Latest arrivals
            </h2>
            <Link
              to="/products"
              className="link-underline link-underline-visible inline-flex min-h-[44px] w-fit items-center text-[15px] font-medium text-ink"
            >
              View full catalog
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <SkeletonCard key={n} />
              ))}
            </div>
          ) : featured.length > 0 ? (
            <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-6">
              {featured.map((prod) => (
                <ProductCard
                  key={prod.product_id}
                  product={prod}
                  isWishlisted={wishlistIds.includes(prod.product_id)}
                  onWishlistChange={handleWishlistChange}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[18px] bg-surface-sunk px-6 py-14 text-center">
              <Phone className="hairline-on-sunk w-40 max-w-full" intensity={0.5} label="Smartphone hardware layers" />
              <p className="mt-2 text-[15px] font-medium text-ink-muted">
                No active devices yet. Add products and variants in the admin panel.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Screen 4 — Trade-In & Brand Authority Split */}
      <section className="bg-surface py-16 md:py-24 lg:py-28">
        <div className="wrap grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
          <div data-header-dark className="relative flex flex-col justify-between overflow-hidden rounded-[28px] bg-obsidian p-8 text-white sm:p-12 lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full opacity-25"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.24) 0%, rgba(0,0,0,0) 70%)',
              }}
            />
            <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-[34rem]">
                <p className="font-display text-[clamp(3rem,6vw,5.25rem)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
                  ₹15,000
                </p>
                <h2 className="mt-4 max-w-[18ch] text-[clamp(1.6rem,2.6vw,2.25rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
                  Save up to ₹15,000 when you trade in your current phone
                </h2>
                <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-white/75">
                  Instant exchange valuation plus bank cashback and up to 12 months no-cost EMI on
                  eligible flagship devices.
                </p>
              </div>
              <div className="hidden shrink-0 md:block md:w-44 lg:w-48">
                <Phone
                  theme="dark"
                  className="hairline-on-black w-full"
                  intensity={0.65}
                  label="Smartphone internal layers diagram"
                />
              </div>
            </div>

            <div className="relative mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/products?category=phones"
                className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-full bg-white px-7 text-[15px] font-semibold text-obsidian hover:bg-canvas"
              >
                Explore eligible phones
              </Link>
              <span className="text-[13px] text-white/60">Final eligibility shown at checkout.</span>
            </div>
          </div>

          <div className="flex flex-col rounded-[28px] bg-canvas p-8 sm:p-10 lg:col-span-5">
            <div>
              <h2 className="text-[clamp(1.5rem,2.2vw,1.875rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-ink">
                Authorized brands
              </h2>
              <p className="mt-2 text-[14px] text-ink-muted">
                Browse factory-sealed devices directly by manufacturer.
              </p>
            </div>

            <ul className="mt-7 divide-y divide-line border-y border-line">
              {brandRows.map((brand) => (
                <li key={brand.brand_id}>
                  <Link
                    to={`/products?brand=${encodeURIComponent(brand.brand_name)}`}
                    className="group flex min-h-[68px] items-center justify-between gap-4 py-3 text-ink transition-colors hover:text-brand"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      {brand.logo_src ? (
                        <div className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden">
                          <img
                            src={brand.logo_src}
                            alt={brand.brand_name}
                            loading="lazy"
                            className={`${brandLogoSizeClass(brand.brand_name, 'list')} opacity-90 transition-opacity group-hover:opacity-100`}
                          />
                        </div>
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-semibold text-ink ring-1 ring-black/[0.06]">
                          {brand.brand_name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <span className="block truncate text-[16px] font-semibold">
                          {brand.brand_name}
                        </span>
                        {brand.product_count !== null && brand.product_count !== undefined && (
                          <span className="text-[12px] font-medium text-ink-muted tabular-nums">
                            {brand.product_count} device{Number(brand.product_count) === 1 ? '' : 's'}
                          </span>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-brand" />
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              to="/products"
              className="link-underline link-underline-visible mt-auto inline-flex min-h-[44px] w-fit items-center pt-5 text-[14px] font-medium text-ink"
            >
              See all brands in catalog
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 5 — Included With Every Order */}
      <section className="bg-canvas py-16 md:py-24 lg:py-28">
        <div className="wrap">
          <h2 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
            Included with every order
          </h2>

          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_ITEMS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="border-t border-line-strong pt-6">
                <Icon className="h-5 w-5 text-ink" strokeWidth={1.6} />
                <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.015em] text-ink">
                  {title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Screen 6 — Customer Reviews (conditional, zero fake quotes, zero unverified badge) */}
      {hasReviews && (
        <section className="bg-surface py-16 md:py-24 lg:py-28">
          <div className="wrap">
            <h2 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
              From buyers
            </h2>
            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {reviews.map((rev) => (
                <article
                  key={rev.review_id}
                  className="flex flex-col justify-between border-t border-line-strong pt-6"
                >
                  <div>
                    <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${
                            n <= rev.rating ? 'fill-star text-star' : 'text-line-strong'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-4 text-[15px] leading-[1.6] text-ink">
                      &ldquo;{rev.comment.slice(0, 180)}
                      {rev.comment.length > 180 ? '...' : ''}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6">
                    <p className="text-[14px] font-semibold text-ink">{rev.full_name}</p>
                    <p className="text-[13px] text-ink-muted">{rev.product_name}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Screen 7 — FAQ & Honest Alerts (flips to surface when reviews hidden) */}
      <section className={`${hasReviews ? 'bg-canvas' : 'bg-surface'} py-16 md:py-24 lg:py-28`}>
        <div className="wrap grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <h2 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
                Before you order
              </h2>
              <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-ink-muted">
                Warranty, delivery timelines, replacement coverage, and EMI terms.
              </p>

              <div className="mt-6 hidden w-36 lg:block">
                <Query
                  className={hasReviews ? 'hairline-on-canvas w-full' : 'hairline-on-surface w-full'}
                  intensity={0.6}
                  label="Interactive question mark figure"
                />
              </div>

              <div className="mt-8 border-t border-line pt-6">
                <p className="text-[14px] font-semibold text-ink">Restock email alerts</p>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Coming soon. Newsletter subscriptions are not active yet.
                </p>
                <div className="mt-4 flex gap-2">
                  <input
                    type="email"
                    disabled
                    placeholder="Alerts launching soon"
                    aria-label="Restock email alerts (coming soon)"
                    className="h-11 flex-1 cursor-not-allowed rounded-[4px] border border-line bg-surface-sunk px-3.5 text-[14px] text-ink-muted placeholder:text-ink-muted"
                  />
                  <button
                    type="button"
                    disabled
                    className="h-11 cursor-not-allowed rounded-[10px] bg-surface-sunk px-4 text-[14px] font-medium text-ink-muted"
                  >
                    Notify me
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-line border-y border-line">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                const buttonId = `faq-btn-${idx}`;
                const panelId = `faq-panel-${idx}`;
                return (
                  <div key={item.q}>
                    <button
                      id={buttonId}
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="flex min-h-[60px] w-full items-center justify-between gap-6 py-4 text-left text-[16px] font-semibold text-ink transition-colors hover:text-brand"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ease-[var(--ease-out)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="accordion-body"
                      data-open={isOpen}
                    >
                      <div className="accordion-inner">
                        <p className="pb-5 pr-8 text-[15px] leading-relaxed text-ink-muted">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
