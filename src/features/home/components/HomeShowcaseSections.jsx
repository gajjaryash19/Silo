import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Headphones,
  Laptop,
  RefreshCw,
  Smartphone,
  Truck,
  Watch,
} from 'lucide-react';
import { ProductCard } from '@/components/ui/ProductCard';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import { FLAT_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD, formatINRCompact } from '@/utils/format';

const CATEGORIES = [
  {
    label: 'Smartphones',
    value: 'smartphones',
    terms: ['phone', 'smartphone'],
    icon: Smartphone,
  },
  {
    label: 'Laptops',
    value: 'Laptops',
    terms: ['laptop'],
    icon: Laptop,
  },
  {
    label: 'Earbuds & Audio',
    value: 'earbuds-and-headphones',
    terms: ['audio', 'earbud', 'headphone'],
    icon: Headphones,
  },
  {
    label: 'Smartwatches',
    value: 'Smartwatches',
    terms: ['watch', 'wearable'],
    icon: Watch,
  },
];

const STORE_DETAILS = [
  {
    icon: BadgeCheck,
    title: 'Warranty details up front',
    description: 'Product pages show the official manufacturer warranty. Every order includes a GST invoice.',
  },
  {
    icon: Truck,
    title: 'Delivery costs made clear',
    description: `Insured delivery is free from ${formatINRCompact(FREE_SHIPPING_THRESHOLD)}. Below that, it is ${formatINRCompact(FLAT_SHIPPING_FEE)}.`,
  },
  {
    icon: RefreshCw,
    title: 'A clear replacement process',
    description: 'Request a replacement within 7 days for transit damage or a manufacturing defect.',
  },
];

const sectionReveal = {
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: 0.68, ease: [0.23, 1, 0.32, 1] },
};

function Reveal({ children, className = '', delay = 0, reduceMotion }) {
  return (
    <motion.div
      initial={reduceMotion ? false : sectionReveal.initial}
      whileInView={reduceMotion ? undefined : sectionReveal.whileInView}
      viewport={sectionReveal.viewport}
      transition={{ ...sectionReveal.transition, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function categoryProduct(products, terms) {
  const matches = products.filter((product) => {
    const category = String(product.category_name || '').toLowerCase();
    return terms.some((term) => category.includes(term));
  });
  return matches.find((product) => product.image_src) || matches[0];
}

export function HomeShoppingSections({
  categoriesRef,
  products = [],
  loading = false,
  wishlistIds = [],
  onWishlistChange,
}) {
  const reduceMotion = useReducedMotion();

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const arrivals = useMemo(() => {
    const available = products.filter(
      (product) =>
        product &&
        String(product.status || '').toLowerCase() !== 'inactive' &&
        Number(product.total_stock ?? 1) > 0 &&
        Number(product.starting_price) > 0
    );
    return (available.length ? available : products).slice(0, 4);
  }, [products]);

  return (
    <>
      <motion.section
        ref={categoriesRef}
        id="shop-categories"
        aria-labelledby="shop-categories-title"
        className="relative z-10 -mt-5 rounded-t-[28px] bg-surface py-16 sm:py-20 lg:py-24"
      >
        <div className="wrap">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <Reveal reduceMotion={reduceMotion}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                Shop by category
              </p>
              <h2
                id="shop-categories-title"
                className="mt-3 max-w-[15ch] font-display text-[clamp(2rem,4.2vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink"
              >
                Find the right device for your day.
              </h2>
            </Reveal>
            <Reveal reduceMotion={reduceMotion} delay={0.08}>
              <Link
                to="/products"
                className="btn-press inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-semibold text-ink transition-colors hover:text-brand sm:self-auto"
              >
                Browse every product
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-4 lg:grid-cols-4">
            {CATEGORIES.map((category, index) => {
              const product = categoryProduct(products, category.terms);
              const Icon = category.icon;
              return (
                <Reveal key={category.value} reduceMotion={reduceMotion} delay={index * 0.055}>
                  <Link
                    to={`/products?category=${encodeURIComponent(category.value)}`}
                    aria-label={`Shop ${category.label}`}
                    className="group relative block aspect-[0.88] overflow-hidden rounded-[20px] border border-black/[0.07] bg-[#F6F6F7] transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-black/20 sm:aspect-[0.95] lg:aspect-[0.82]"
                  >
                    <div className="absolute inset-x-3 top-3 flex items-center justify-between sm:inset-x-4 sm:top-4">
                      <span className="text-[11px] font-medium tabular-nums text-ink-subtle">
                        0{index + 1}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="absolute inset-x-3 bottom-14 top-10 flex items-center justify-center sm:inset-x-5 sm:bottom-16 sm:top-12">
                      {product?.image_src ? (
                        <img
                          src={product.image_src}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                        />
                      ) : (
                        <Icon
                          className="h-14 w-14 text-ink/15 sm:h-16 sm:w-16"
                          strokeWidth={1.1}
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 flex min-h-12 items-center justify-between border-t border-black/[0.06] bg-surface/90 px-3.5 sm:min-h-14 sm:px-4">
                      <span className="font-display text-[14px] font-semibold tracking-[-0.02em] text-ink sm:text-[16px]">
                        {category.label}
                      </span>
                      <span className="text-[11px] font-medium text-ink-subtle">Explore</span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </motion.section>

      <section
        aria-labelledby="new-arrivals-title"
        className="bg-canvas py-16 sm:py-20 lg:py-24"
      >
        <div className="wrap">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <Reveal reduceMotion={reduceMotion}>
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
                Recently added
              </p>
              <h2
                id="new-arrivals-title"
                className="mt-3 font-display text-[clamp(2rem,4.2vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-ink"
              >
                New to the shelves.
              </h2>
            </Reveal>
            <Reveal reduceMotion={reduceMotion} delay={0.08}>
              <Link
                to="/products?sort=newest"
                className="btn-press inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-ink transition-colors hover:text-brand"
              >
                See the latest arrivals
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-8 sm:mt-12 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
            {loading
              ? Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />)
              : arrivals.map((product, index) => (
                  <Reveal key={product.product_id} reduceMotion={reduceMotion} delay={index * 0.05}>
                    <ProductCard
                      product={product}
                      isWishlisted={wishlistSet.has(product.product_id)}
                      onWishlistChange={onWishlistChange}
                    />
                  </Reveal>
                ))}
          </div>

          {!loading && arrivals.length === 0 && (
            <div className="mt-12 border-y border-line py-8 text-[15px] text-ink-muted">
              The catalog is updating. Browse all products to see what is available now.
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="store-details-title"
        className="relative overflow-hidden bg-obsidian py-16 text-white sm:py-20 lg:py-24"
      >
        <div className="wrap">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <Reveal reduceMotion={reduceMotion} className="lg:col-span-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/55">
                The useful details
              </p>
              <h2
                id="store-details-title"
                className="mt-3 max-w-[12ch] font-display text-[clamp(2rem,4vw,3.45rem)] font-semibold leading-[1.02] tracking-[-0.045em]"
              >
                Clear terms. No guesswork.
              </h2>
              <p className="mt-4 max-w-[38ch] text-[15px] leading-relaxed text-white/68">
                Check the details that matter before you choose. They stay easy to find after checkout, too.
              </p>
              <Link
                to="/policies#returns"
                className="btn-press mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-ink transition-colors hover:bg-white/85"
              >
                Read store policies
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="lg:col-span-8">
              {STORE_DETAILS.map(({ icon: Icon, title, description }, index) => (
                <Reveal key={title} reduceMotion={reduceMotion} delay={index * 0.07}>
                  <div className="grid gap-3 border-t border-white/20 py-5 sm:grid-cols-[3.5rem_1fr_1.15fr] sm:items-start sm:gap-5 sm:py-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white/85">
                      <Icon className="h-[17px] w-[17px]" strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    <h3 className="pt-1 text-[16px] font-semibold tracking-[-0.015em]">
                      {title}
                    </h3>
                    <p className="text-[14px] leading-relaxed text-white/68">{description}</p>
                  </div>
                </Reveal>
              ))}
              <div className="border-t border-white/20" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
