import { useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  Laptop,
  Smartphone,
  Tablet,
  Tag,
  Watch,
} from 'lucide-react';
import { gsap, useGSAP } from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { SmartProductImage } from '@/components/ui/ProductImage';

const FALLBACK_CATEGORIES = [
  {
    slug: 'smartphones',
    category_name: 'Smartphones',
    description: 'Unlocked 5G flagship and everyday smartphones.',
  },
  {
    slug: 'laptops',
    category_name: 'Laptops',
    description: 'Thin-and-light ultrabooks and pro creator laptops.',
  },
  {
    slug: 'tablets',
    category_name: 'Tablets',
    description: 'Flagship OLED and AI-powered tablets.',
  },
  {
    slug: 'smartwatches',
    category_name: 'Smartwatches',
    description: 'Everyday and rugged adventure smartwatches.',
  },
  {
    slug: 'earbuds-and-headphones',
    category_name: 'Earbuds and Headphones',
    description: 'True wireless earbuds, noise-cancelling headphones, and spatial audio.',
  },
  {
    slug: 'smart-tags-and-trackers',
    category_name: 'Smart Tags and Trackers',
    description: 'Precision smart tags, item trackers, and connected essentials.',
  },
];

const CATEGORY_META = {
  smartphones: {
    title: 'Smartphones',
    icon: Smartphone,
    terms: ['smartphone', 'mobile'],
    preferredNames: ['iphone 18 pro', 'galaxy s26 ultra', 'pixel 11'],
  },
  laptops: {
    title: 'Laptops',
    icon: Laptop,
    terms: ['laptop'],
    preferredNames: ['macbook air', 'macbook pro', 'galaxy book'],
  },
  tablets: {
    title: 'Tablets',
    icon: Tablet,
    terms: ['tablet'],
    preferredNames: ['ipad pro', 'galaxy tab', 'pixel tablet'],
  },
  smartwatches: {
    title: 'Smartwatches',
    icon: Watch,
    terms: ['watch', 'wearable'],
    preferredNames: ['watch ultra 4', 'apple watch', 'galaxy watch'],
  },
  'earbuds-and-headphones': {
    title: 'Audio',
    icon: Headphones,
    terms: ['earbud', 'headphone', 'audio'],
    preferredNames: ['airpods max', 'airpods pro', 'galaxy buds'],
  },
  'smart-tags-and-trackers': {
    title: 'Accessories',
    icon: Tag,
    terms: ['tag', 'tracker', 'accessor'],
    preferredNames: ['airtag', 'nest audio'],
  },
};

function getCategoryProducts(products, slug) {
  const meta = CATEGORY_META[slug];
  if (!meta) return [];
  const exactBySlug = products.filter(
    (p) => String(p.category_slug || '').toLowerCase() === slug
  );
  if (exactBySlug.length > 0) return exactBySlug;
  return products.filter((p) => {
    const pName = String(p.category_name || '').toLowerCase();
    return meta.terms.some((term) => pName.includes(term));
  });
}

function pickHeroProduct(catProducts, slug) {
  const withImg = catProducts.filter((p) => p.image_src);
  if (withImg.length === 0) return null;
  const prefs = CATEGORY_META[slug]?.preferredNames || [];
  for (const term of prefs) {
    const hit = withImg.find((p) => String(p.product_name || '').toLowerCase().includes(term));
    if (hit) return hit;
  }
  return withImg[0];
}

function minPriceOf(catProducts) {
  let min = Infinity;
  for (const p of catProducts) {
    const val = Number(p.starting_price) || 0;
    if (val > 0 && val < min) min = val;
  }
  return Number.isFinite(min) ? min : 0;
}

function MetaLine({ count, fromPrice, dark = false }) {
  return (
    <p
      className={`flex flex-wrap items-center gap-2 text-[12px] font-medium tabular-nums ${
        dark ? 'text-white/62' : 'text-ink-subtle'
      }`}
    >
      {count > 0 && <span>{count} models</span>}
      {count > 0 && fromPrice > 0 && (
        <span
          aria-hidden="true"
          className={`h-1 w-1 rounded-full ${dark ? 'bg-white/30' : 'bg-ink/20'}`}
        />
      )}
      {fromPrice > 0 && <span>From {formatINRCompact(fromPrice)}</span>}
    </p>
  );
}

function ArrowChip({ dark = false, onLightSurface = false }) {
  const tone = dark
    ? 'bg-white text-ink'
    : onLightSurface
      ? 'bg-canvas text-ink group-hover:bg-ink group-hover:text-white'
      : 'bg-surface text-ink border border-line group-hover:bg-ink group-hover:text-white group-hover:border-ink';
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,border-color,transform] duration-200 ${tone}`}
    >
      <ArrowUpRight
        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </span>
  );
}

export function HomeBentoCategories({
  categoriesRef,
  categories = [],
  products = [],
}) {
  const sectionRef = useRef(null);

  const setSectionRef = useCallback(
    (node) => {
      sectionRef.current = node;
      if (categoriesRef) categoriesRef.current = node;
    },
    [categoriesRef]
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const cleanups = [];

        const headTl = gsap.timeline({
          scrollTrigger: {
            trigger: '[data-bento-head]',
            start: 'top 88%',
            toggleActions: 'play none none none',
            refreshPriority: 1,
          },
        });
        headTl
          .fromTo(
            '[data-bento-line]',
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
            '[data-bento-cta]',
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.64,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.14
          );
        cleanups.push(() => headTl.kill());

        const cardsTween = gsap.fromTo(
          '[data-bento-card]',
          { opacity: 0, y: 44, scale: 0.975 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.78,
            stagger: 0.075,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: '[data-bento-grid]',
              start: 'top 86%',
              toggleActions: 'play none none none',
              refreshPriority: 1,
            },
          }
        );
        cleanups.push(() => cardsTween.kill());

        gsap.utils.toArray('[data-bento-media]').forEach((mediaEl) => {
          const dist = Number(mediaEl.getAttribute('data-parallax-dist')) || 14;
          const cardEl = mediaEl.closest('[data-bento-card]') || mediaEl;
          const pTween = gsap.fromTo(
            mediaEl,
            { y: dist },
            {
              y: -dist,
              ease: 'none',
              scrollTrigger: {
                trigger: cardEl,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
                refreshPriority: 1,
              },
            }
          );
          cleanups.push(() => pTween.kill());
        });

        return () => cleanups.forEach((fn) => fn());
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );
  const resolved = useMemo(() => {
    const bySlug = new Map();
    const source = categories.length ? categories : FALLBACK_CATEGORIES;
    for (const c of source) {
      const s = String(c.slug || '').toLowerCase();
      if (s) bySlug.set(s, c);
    }

    const order = [
      'smartphones',
      'laptops',
      'tablets',
      'smartwatches',
      'earbuds-and-headphones',
      'smart-tags-and-trackers',
    ];

    return order.map((slug) => {
      const apiCat = bySlug.get(slug) || FALLBACK_CATEGORIES.find((f) => f.slug === slug);
      const meta = CATEGORY_META[slug];
      const catProducts = getCategoryProducts(products, slug);
      const primaryProduct = pickHeroProduct(catProducts, slug);
      const secondaryProduct =
        slug === 'smart-tags-and-trackers'
          ? catProducts.find(
              (p) => p.image_src && p.product_id !== primaryProduct?.product_id
            ) || null
          : null;
      const apiCount = Number(apiCat?.product_count);
      const count = Number.isFinite(apiCount) && apiCount > 0 ? apiCount : catProducts.length;
      const fromPrice = minPriceOf(catProducts);

      return {
        slug,
        title: meta.title,
        query: slug,
        description: apiCat?.description || '',
        count,
        fromPrice,
        primaryProduct,
        secondaryProduct,
        Icon: meta.icon,
      };
    });
  }, [categories, products]);

  const [phones, laptops, tablets, watches, audio, trackers] = resolved;

  return (
    <section
      ref={setSectionRef}
      id="shop-categories"
      aria-labelledby="shop-categories-title"
      className="relative z-10 -mt-5 scroll-mt-16 overflow-x-clip rounded-t-stage bg-surface py-14 sm:py-18 lg:py-22"
    >
      <div className="wrap">
        <div
          data-bento-head
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <h2
            id="shop-categories-title"
            className="max-w-[16ch] font-display text-[clamp(2rem,1.4rem+2.2vw,3.35rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink"
          >
            <span className="silo-line-mask">
              <span data-bento-line className="inline-block">
                All six categories.
              </span>
            </span>
          </h2>

          <Link
            to="/products"
            data-bento-cta
            className="btn-press inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-semibold text-ink transition-colors hover:text-brand sm:self-auto"
          >
            <span>Browse all devices</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* Pure Flat Minimal 12-Column Bento — uniform top-right arrows & optical-scaled studio hardware */}
        <div
          data-bento-grid
          className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-4"
        >
          {/* 1. Smartphones — Quiet Obsidian Anchor (7 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(phones.query)}`}
            aria-label={`Shop ${phones.title}`}
            className="group relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-stage bg-obsidian p-6 text-white transition-colors duration-200 hover:bg-ink-hover sm:col-span-2 sm:min-h-[328px] sm:flex-row sm:items-stretch sm:p-8 lg:col-span-7 lg:min-h-[348px]"
          >
            <div className="flex max-w-[24ch] flex-col justify-between">
              <div>
                <MetaLine count={phones.count} fromPrice={phones.fromPrice} dark />
                <h3 className="mt-2 font-display text-[clamp(1.9rem,1.35rem+1.5vw,2.6rem)] font-semibold leading-[1.03] tracking-[-0.038em] text-white">
                  {phones.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/68">
                  {phones.description}
                </p>
              </div>

              <span className="mt-6 text-[14px] font-medium text-white/88 transition-colors group-hover:text-white">
                Explore phones
              </span>
            </div>

            <div className="absolute right-6 top-6 z-10 sm:right-8 sm:top-8">
              <ArrowChip dark />
            </div>

            <div
              data-bento-media
              data-parallax-dist="18"
              className="mt-4 flex flex-1 items-center justify-center sm:mt-0 sm:pl-4 sm:pr-6"
            >
              {phones.primaryProduct?.image_src ? (
                <div className="h-[224px] w-full sm:h-[268px] lg:h-[300px]">
                  <img
                    src={phones.primaryProduct.image_src}
                    alt=""
                    aria-hidden="true"
                    width={360}
                    height={360}
                    loading="lazy"
                    className="h-full w-full scale-[1.08] object-contain"
                  />
                </div>
              ) : (
                <phones.Icon className="h-24 w-24 text-white/20" strokeWidth={1} aria-hidden="true" />
              )}
            </div>
          </Link>

          {/* 2. Laptops — Flat Canvas Card (5 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(laptops.query)}`}
            aria-label={`Shop ${laptops.title}`}
            className="group flex min-h-[290px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-[#E5E5EA] p-6 transition-colors duration-200 hover:border-line-strong sm:col-span-2 sm:p-7 lg:col-span-5 lg:min-h-[348px]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <MetaLine count={laptops.count} fromPrice={laptops.fromPrice} />
                <h3 className="mt-1.5 font-display text-[26px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
                  {laptops.title}
                </h3>
              </div>
              <ArrowChip />
            </div>

            <div
              data-bento-media
              data-parallax-dist="14"
              className="relative mt-2 h-[210px] w-full sm:h-[232px] lg:h-[252px]"
            >
              {laptops.primaryProduct?.image_src ? (
                <SmartProductImage
                  src={laptops.primaryProduct.image_src}
                  alt=""
                  paddingClass="p-0"
                  blendStudio
                  className="scale-[1.12]"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <laptops.Icon className="h-20 w-20 text-ink/15" strokeWidth={1} aria-hidden="true" />
                </div>
              )}
            </div>
          </Link>

          {/* 3. Tablets — Sculpted Neutral Pedestal (4 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(tablets.query)}`}
            aria-label={`Shop ${tablets.title}`}
            className="group flex min-h-[268px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-[#EAEAEF] p-6 transition-colors duration-200 hover:border-line-strong lg:col-span-4 lg:min-h-[280px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <MetaLine count={tablets.count} fromPrice={tablets.fromPrice} />
                <h3 className="mt-1.5 font-display text-[23px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
                  {tablets.title}
                </h3>
              </div>
              <ArrowChip onLightSurface />
            </div>

            <div
              data-bento-media
              data-parallax-dist="10"
              className="relative mt-2 h-[184px] w-full sm:h-[196px]"
            >
              {tablets.primaryProduct?.image_src ? (
                <SmartProductImage
                  src={tablets.primaryProduct.image_src}
                  alt=""
                  paddingClass="p-0"
                  blendStudio
                  className="scale-[1.08]"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <tablets.Icon className="h-16 w-16 text-ink/15" strokeWidth={1.1} aria-hidden="true" />
                </div>
              )}
            </div>
          </Link>

          {/* 4. Smartwatches — Sculpted Neutral Pedestal (4 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(watches.query)}`}
            aria-label={`Shop ${watches.title}`}
            className="group flex min-h-[268px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-[#EAEAEF] p-6 transition-colors duration-200 hover:border-line-strong lg:col-span-4 lg:min-h-[280px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <MetaLine count={watches.count} fromPrice={watches.fromPrice} />
                <h3 className="mt-1.5 font-display text-[23px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
                  {watches.title}
                </h3>
              </div>
              <ArrowChip onLightSurface />
            </div>

            <div
              data-bento-media
              data-parallax-dist="10"
              className="relative mt-2 h-[184px] w-full sm:h-[196px]"
            >
              {watches.primaryProduct?.image_src ? (
                <SmartProductImage
                  src={watches.primaryProduct.image_src}
                  alt=""
                  paddingClass="p-0"
                  blendStudio
                  className="scale-[1.1]"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <watches.Icon className="h-16 w-16 text-ink/15" strokeWidth={1.1} aria-hidden="true" />
                </div>
              )}
            </div>
          </Link>

          {/* 5. Audio — Sculpted Neutral Pedestal (4 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(audio.query)}`}
            aria-label={`Shop ${audio.title}`}
            className="group flex min-h-[268px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-[#EAEAEF] p-6 transition-colors duration-200 hover:border-line-strong sm:col-span-2 lg:col-span-4 lg:min-h-[280px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <MetaLine count={audio.count} fromPrice={audio.fromPrice} />
                <h3 className="mt-1.5 font-display text-[23px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
                  {audio.title}
                </h3>
              </div>
              <ArrowChip onLightSurface />
            </div>

            <div
              data-bento-media
              data-parallax-dist="10"
              className="relative mt-2 h-[184px] w-full sm:h-[196px]"
            >
              {audio.primaryProduct?.image_src ? (
                <SmartProductImage
                  src={audio.primaryProduct.image_src}
                  alt=""
                  paddingClass="p-0"
                  blendStudio
                  className="scale-[1.08]"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <audio.Icon className="h-16 w-16 text-ink/15" strokeWidth={1.1} aria-hidden="true" />
                </div>
              )}
            </div>
          </Link>

          {/* 6. Accessories — Flat Horizontal Strip (12 cols) */}
          <Link
            data-bento-card
            to={`/products?category=${encodeURIComponent(trackers.query)}`}
            aria-label={`Shop ${trackers.title}`}
            className="group grid min-h-[148px] grid-cols-1 items-center gap-6 overflow-hidden rounded-stage border border-line bg-[#E5E5EA] p-6 transition-colors duration-200 hover:border-line-strong sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-8 sm:py-5 lg:col-span-12 lg:grid-cols-[minmax(0,1.25fr)_auto_auto] lg:gap-10"
          >
            <div className="max-w-lg">
              <MetaLine count={trackers.count} fromPrice={trackers.fromPrice} />
              <h3 className="mt-1.5 font-display text-[24px] font-semibold leading-[1.08] tracking-[-0.032em] text-ink">
                {trackers.title}
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                {trackers.description}
              </p>
            </div>

            <div
              data-bento-media
              data-parallax-dist="8"
              className="flex items-center gap-3 sm:gap-4"
            >
              {trackers.primaryProduct?.image_src && (
                <div className="relative h-24 w-24 overflow-hidden rounded-plinth border border-line bg-surface sm:h-28 sm:w-28">
                  <SmartProductImage
                    src={trackers.primaryProduct.image_src}
                    alt=""
                    paddingClass="p-1"
                    blendStudio
                    className="scale-[1.14]"
                  />
                </div>
              )}
              {trackers.secondaryProduct?.image_src && (
                <div className="relative h-24 w-24 overflow-hidden rounded-plinth border border-line bg-surface sm:h-28 sm:w-28">
                  <SmartProductImage
                    src={trackers.secondaryProduct.image_src}
                    alt=""
                    paddingClass="p-1"
                    blendStudio
                    className="scale-[1.14]"
                  />
                </div>
              )}
            </div>

            <div className="justify-self-end">
              <ArrowChip />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
