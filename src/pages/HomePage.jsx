import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Truck,
  BadgeCheck,
  CreditCard,
  Smartphone,
  Watch,
  LayoutGrid,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  ChevronDown,
  PackageOpen,
  Star,
} from 'lucide-react';
import { api } from '../lib/api';
import { gsap, useGSAP, prefersReducedMotion, motionEase } from '../lib/animations';
import { ProductCard } from '../components/ui/ProductCard';

const FAQ_ITEMS = [
  {
    q: 'Are all products 100% genuine with official warranty?',
    a: 'Yes, absolutely. We source all smartphones, smartwatches, and accessories directly from authorized manufacturers. Every item is delivered brand new in original sealed packaging with full manufacturer warranty coverage.',
  },
  {
    q: 'What is your delivery timeframe?',
    a: 'Orders are dispatched within 24 hours. Express shipping typically takes 2–4 business days depending on your location, with tracking details sent automatically via email.',
  },
  {
    q: 'How does the 7-day replacement policy work?',
    a: 'If your device arrives damaged or has a manufacturing fault within 7 days of delivery, contact our support team. We will arrange a free doorstep return pick-up and issue an immediate replacement.',
  },
  {
    q: 'Do you support No-Cost EMI payment options?',
    a: 'Yes! We support 3, 6, 9, and 12-month No-Cost EMI options on major credit cards and partner financial services during checkout.',
  },
];

export function HomePage() {
  const containerRef = useRef(null);
  const [brands, setBrands] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/api/home.php')
      .then((res) => {
        if (!active) return;
        setBrands(res.brands || []);
        setFeatured(res.featured_products || []);
        setReviews(res.reviews || []);
        setWishlistIds(res.wishlist_ids || []);
      })
      .catch(() => {
        if (!active) return;
        setBrands([]);
        setFeatured([]);
        setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo('.hero-badge', { y: -12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, clearProps: 'transform,opacity' })
        .fromTo('.hero-title', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, clearProps: 'transform,opacity' }, '-=0.25')
        .fromTo('.hero-desc', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, clearProps: 'transform,opacity' }, '-=0.35')
        .fromTo('.hero-action', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.35')
        .fromTo('.hero-pill', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.07, clearProps: 'transform,opacity' }, '-=0.28')
        .fromTo('.hero-visual', { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.75, clearProps: 'transform,opacity' }, '-=0.55');

      const reveal = (trigger, targets, y = 24, stagger = 0.08) => {
        const el = containerRef.current?.querySelector(trigger);
        if (!el) return;
        gsap.fromTo(
          targets,
          { y, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          }
        );
      };

      reveal('.categories-grid', '.categories-grid > a');
      reveal('.brands-grid', '.brands-grid > a', 18, 0.05);
      reveal('.promo-card', '.promo-card', 28, 0);
      reveal('.trust-grid', '.trust-grid > div', 22, 0.08);
      reveal('.faq-list', '.faq-list > div', 14, 0.06);
      reveal('.newsletter-box', '.newsletter-box', 24, 0);
    },
    { scope: containerRef }
  );

  useGSAP(
    () => {
      if (loading || prefersReducedMotion()) return;
      if (featured.length > 0) {
        gsap.fromTo(
          '.featured-grid .product-item-card',
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.featured-grid',
              start: 'top 88%',
              once: true,
            },
          }
        );
      }
      if (reviews.length > 0) {
        gsap.fromTo(
          '.reviews-grid > div',
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '.reviews-grid',
              start: 'top 88%',
              once: true,
            },
          }
        );
      }
    },
    { scope: containerRef, dependencies: [loading, featured.length, reviews.length] }
  );

  const handleWishlistChange = (productId, added) => {
    setWishlistIds((prev) =>
      added ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
    );
  };

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterMsg('Thanks for subscribing! Exclusive mobile deals will hit your inbox soon.');
    setNewsletterEmail('');
  };

  return (
    <div ref={containerRef}>
      {/* Hero */}
      <section className="overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <div className="hero-badge inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600 shadow-xs">
              Google &middot; Samsung &middot; Apple
            </div>

            <h1 className="hero-title mt-6 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem]">
              Experience the future of{' '}
              <span className="text-brand">Mobile Tech</span>
            </h1>

            <p className="hero-desc mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Discover next-generation flagship smartphones, smartwatches, and premium accessories.
              Enjoy up to 12 months no-cost EMI, free express delivery, and official warranty.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/products?category=phones"
                className="hero-action inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover active:scale-[0.98]"
              >
                Shop Flagships
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?category=watches"
                className="hero-action inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-900 hover:bg-slate-50"
              >
                Explore Accessories
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                { icon: Truck, label: 'Free Express Shipping' },
                { icon: BadgeCheck, label: 'Official Brand Warranty' },
                { icon: CreditCard, label: 'No-Cost EMI Options' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="hero-pill inline-flex items-center gap-2 rounded-full bg-slate-100/80 px-3.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <Icon className="h-3.5 w-3.5 text-brand" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-visual relative flex items-center justify-center lg:col-span-6">
            <div className="absolute inset-6 -z-10 rounded-full bg-brand/10 blur-3xl" />
            <img
              src="/media/svg/hero.svg"
              alt="Flagship Devices"
              className="w-full max-w-lg drop-shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand">
            Explore Categories
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Shop by Category
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Find the perfect device tailored to your lifestyle and needs
          </p>
        </div>

        <div className="categories-grid grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              to: '/products?category=phones',
              icon: Smartphone,
              title: 'Smartphones',
              desc: 'Next-generation camera systems and lightning-fast processors.',
              cta: 'Browse Phones',
            },
            {
              to: '/products?category=watches',
              icon: Watch,
              title: 'Smart Wearables',
              desc: 'Track your health, workouts, and stay connected seamlessly.',
              cta: 'Browse Watches',
            },
            {
              to: '/products',
              icon: LayoutGrid,
              title: 'All Accessories',
              desc: 'Ultra-fast chargers, magnetic stands, and protective cases.',
              cta: 'Explore All',
            },
          ].map(({ to, icon: Icon, title, desc, cta }) => (
            <Link
              key={title}
              to={to}
              className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-xl hover:shadow-slate-900/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">{desc}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                {cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Brands */}
      {brands.length > 0 && (
        <section className="bg-slate-50/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 text-center">
              <span className="text-xs font-semibold uppercase tracking-widest text-brand">
                Top Manufacturers
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Shop by Brand
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Discover smartphones and accessories from world-leading brands
              </p>
            </div>

            <div className="brands-grid grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {brands.map((brand) => (
                <Link
                  key={brand.brand_id}
                  to={`/products?brand=${encodeURIComponent(brand.brand_name)}`}
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-6 text-center transition duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-lg hover:shadow-slate-900/5"
                >
                  {brand.logo_src ? (
                    <img
                      src={brand.logo_src}
                      alt={brand.brand_name}
                      loading="lazy"
                      className="h-10 w-24 object-contain"
                    />
                  ) : (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand">
                      {brand.brand_name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="text-sm font-medium text-slate-700">{brand.brand_name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-brand">
              Curated Selection
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Featured Products
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Our top recommendations and latest arrival flagships
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
          >
            View All Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="featured-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-16 text-center">
            <PackageOpen className="h-12 w-12 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-600">
              No featured products available right now. Connect PostgreSQL and add products in Admin.
            </p>
          </div>
        )}
      </section>

      {/* Promo Banner */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="promo-card grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[32px] bg-slate-900 px-8 py-12 text-white lg:grid-cols-12 lg:px-14">
          <div className="lg:col-span-7">
            <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
              Special Promotion
            </span>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Upgrade to Next-Gen Mobile Technology
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
              Trade in your eligible smartphone and unlock instant exchange discounts up to ₹15,000
              plus no-cost EMI on flagship devices.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-200">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Up to 12 Months No-Cost EMI
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Instant Bank Cashback
              </span>
            </div>
            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-blue-50"
            >
              Explore Flagships
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="flex justify-center lg:col-span-5">
            <img
              src="/media/svg/hero.svg"
              alt="Promotional Flagship"
              className="w-full max-w-sm opacity-95 drop-shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand">
            Why Choose Us
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            The Mobile Store Promise
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            An uncompromised mobile buying experience backed by official support
          </p>
        </div>
        <div className="trust-grid grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Truck,
              title: 'Free Express Shipping',
              desc: 'Free, insured shipping on all orders above ₹1,999 delivered straight to your doorstep.',
            },
            {
              icon: ShieldCheck,
              title: '100% Genuine Guarantee',
              desc: 'Directly sourced from authorized brand manufacturers with official seal intact.',
            },
            {
              icon: RefreshCw,
              title: '7-Day Easy Replacement',
              desc: 'Hassle-free 7-day replacement policy for manufacturing defects or damage.',
            },
            {
              icon: CreditCard,
              title: 'Flexible Payment Plans',
              desc: 'Convenient EMI schemes, credit card cashback, UPI, and secure COD options.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="bg-slate-50/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 text-center">
              <span className="text-xs font-semibold uppercase tracking-widest text-brand">
                Customer Reviews
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                What Our Customers Say
              </h2>
            </div>
            <div className="reviews-grid grid grid-cols-1 gap-6 md:grid-cols-3">
              {reviews.map((rev) => (
                <div
                  key={rev.review_id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      &ldquo;{rev.comment.slice(0, 160)}
                      {rev.comment.length > 160 ? '...' : ''}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand">
                      {rev.full_name.slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{rev.full_name}</p>
                      <p className="text-xs text-slate-500">
                        Purchased <strong className="text-slate-700">{rev.product_name}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand">
            Got Questions?
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="faq-list space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-slate-900 transition hover:bg-slate-50"
                >
                  <span>{item.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.22, ease: motionEase }}
                    className="shrink-0 text-slate-400"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: motionEase }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-5xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="newsletter-box rounded-[32px] border border-brand/15 bg-gradient-to-br from-brand-soft via-white to-slate-50 px-6 py-12 text-center sm:px-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-brand">
            Stay Updated
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Subscribe to Exclusive Mobile Deals
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Be the first to hear about flagship product launches, price drops, and member-only
            discounts.
          </p>
          <form
            onSubmit={handleNewsletter}
            className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="h-11 flex-1 rounded-full border border-slate-300 bg-white px-5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              className="h-11 rounded-full bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover active:scale-[0.98]"
            >
              Subscribe
            </button>
          </form>
          {newsletterMsg && (
            <p className="mt-3 text-sm font-medium text-emerald-700" role="status">
              {newsletterMsg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
