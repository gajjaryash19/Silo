import { useCallback, useMemo } from 'react';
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
    description: 'Thin-and-light ultrabooks and creator laptops.',
  },
  {
    slug: 'tablets',
    category_name: 'Tablets',
    description: 'Flagship OLED and pen-ready tablets.',
  },
  {
    slug: 'smartwatches',
    category_name: 'Smartwatches',
    description: 'Everyday and rugged adventure smartwatches.',
  },
  {
    slug: 'earbuds-and-headphones',
    category_name: 'Earbuds and Headphones',
    description: 'True wireless earbuds and over-ear headphones.',
  },
  {
    slug: 'smart-tags-and-trackers',
    category_name: 'Smart Tags and Trackers',
    description: 'Smart tags, trackers, and connected home audio.',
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
      className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] font-medium tabular-nums ${
        dark ? 'text-white/68' : 'text-ink-subtle'
      }`}
    >
      {count > 0 && <span>{count} models</span>}
      {fromPrice > 0 && <span>From {formatINRCompact(fromPrice)}</span>}
    </p>
  );
}

function ArrowChip({ dark = false }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,border-color] duration-200 ${
        dark
          ? 'bg-white text-ink'
          : 'border border-line bg-surface text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-white'
      }`}
    >
      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function HomeBentoCategories({
  categoriesRef,
  categories = [],
  products = [],
}) {
  const setSectionRef = useCallback(
    (node) => {
      if (categoriesRef) categoriesRef.current = node;
    },
    [categoriesRef]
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
      className="scroll-mt-20 border-t border-line bg-canvas py-14 sm:py-18 lg:py-22"
    >
      <div className="wrap">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="shop-categories-title"
              className="font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.038em] text-ink pb-[0.05em] sm:text-[2.65rem] lg:text-[3.1rem]"
            >
              Browse by device.
            </h2>
            <p className="mt-2 max-w-[46ch] text-[15px] text-ink-muted">
              Six focused hardware trays across Apple, Google, and Samsung.
            </p>
          </div>

          <Link
            to="/products"
            className="btn-press inline-flex min-h-11 items-center gap-2 self-start text-[14px] font-semibold text-ink transition-colors hover:text-brand sm:self-auto"
          >
            <span>Browse all devices</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* Flat asymmetric 6-bay unboxing tray (zero scroll cascade; hover zoom on pointer devices only) */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* 1. Smartphones — Quiet Obsidian Anchor (7 cols) */}
          <Link
            to={`/products?category=${encodeURIComponent(phones.query)}`}
            aria-label={`Shop ${phones.title}`}
            data-header-dark
            className="group relative flex min-h-[296px] flex-col justify-between overflow-hidden rounded-stage bg-obsidian p-6 text-white transition-colors duration-200 hover:bg-ink-hover sm:col-span-2 sm:min-h-[328px] sm:flex-row sm:items-stretch sm:p-8 lg:col-span-7 lg:min-h-[348px]"
          >
            <div className="flex max-w-[24ch] flex-col justify-between">
              <div>
                <MetaLine count={phones.count} fromPrice={phones.fromPrice} dark />
                <h3 className="mt-2 font-display text-[1.9rem] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-[2.25rem] lg:text-[2.55rem]">
                  {phones.title}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/70">
                  {phones.description}
                </p>
              </div>
              <span className="mt-6 text-[14px] font-medium text-white/90 transition-colors group-hover:text-white">
                Explore phones
              </span>
            </div>

            <div className="absolute right-6 top-6 z-10 sm:right-8 sm:top-8">
              <ArrowChip dark />
            </div>

            <div className="mt-4 flex flex-1 items-center justify-center sm:mt-0 sm:pl-4 sm:pr-6">
              {phones.primaryProduct?.image_src ? (
                <div className="h-[220px] w-full sm:h-[264px] lg:h-[296px]">
                  <img
                    src={phones.primaryProduct.image_src}
                    alt=""
                    aria-hidden="true"
                    width={360}
                    height={360}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>
              ) : (
                <phones.Icon className="h-24 w-24 text-white/25" strokeWidth={1} aria-hidden="true" />
              )}
            </div>
          </Link>

          {/* 2. Laptops (5 cols) */}
          <Link
            to={`/products?category=${encodeURIComponent(laptops.query)}`}
            aria-label={`Shop ${laptops.title}`}
            className="group flex min-h-[284px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-surface-sunk p-6 transition-colors duration-200 hover:border-line-strong sm:col-span-2 sm:p-7 lg:col-span-5 lg:min-h-[348px]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <MetaLine count={laptops.count} fromPrice={laptops.fromPrice} />
                <h3 className="mt-1.5 font-display text-[25px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">
                  {laptops.title}
                </h3>
              </div>
              <ArrowChip />
            </div>

            <div className="relative mt-3 h-[206px] w-full sm:h-[228px] lg:h-[248px]">
              {laptops.primaryProduct?.image_src ? (
                <SmartProductImage
                  src={laptops.primaryProduct.image_src}
                  alt=""
                  paddingClass="p-1"
                  blendStudio
                  className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <laptops.Icon className="h-20 w-20 text-ink/20" strokeWidth={1} aria-hidden="true" />
                </div>
              )}
            </div>
          </Link>

          {/* 3. Tablets (4 cols) */}
          {[tablets, watches, audio].map((cat, idx) => (
            <Link
              key={cat.slug}
              to={`/products?category=${encodeURIComponent(cat.query)}`}
              aria-label={`Shop ${cat.title}`}
              className={`group flex min-h-[264px] flex-col justify-between overflow-hidden rounded-stage border border-line bg-surface p-6 transition-colors duration-200 hover:border-line-strong lg:col-span-4 lg:min-h-[280px] ${
                idx === 2 ? 'sm:col-span-2 lg:col-span-4' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <MetaLine count={cat.count} fromPrice={cat.fromPrice} />
                  <h3 className="mt-1.5 font-display text-[22px] font-semibold leading-[1.1] tracking-[-0.028em] text-ink">
                    {cat.title}
                  </h3>
                </div>
                <ArrowChip />
              </div>

              <div className="relative mt-3 h-[182px] w-full sm:h-[196px]">
                {cat.primaryProduct?.image_src ? (
                  <SmartProductImage
                    src={cat.primaryProduct.image_src}
                    alt=""
                    paddingClass="p-1"
                    blendStudio
                    className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <cat.Icon className="h-16 w-16 text-ink/20" strokeWidth={1.1} aria-hidden="true" />
                  </div>
                )}
              </div>
            </Link>
          ))}

          {/* 6. Accessories — Horizontal Strip (12 cols) */}
          <Link
            to={`/products?category=${encodeURIComponent(trackers.query)}`}
            aria-label={`Shop ${trackers.title}`}
            className="group grid min-h-[144px] grid-cols-1 items-center gap-5 overflow-hidden rounded-stage border border-line bg-surface-sunk p-6 transition-colors duration-200 hover:border-line-strong sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-8 sm:py-5 lg:col-span-12 lg:grid-cols-[minmax(0,1.25fr)_auto_auto] lg:gap-10"
          >
            <div className="max-w-lg">
              <MetaLine count={trackers.count} fromPrice={trackers.fromPrice} />
              <h3 className="mt-1.5 font-display text-[23px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
                {trackers.title}
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                {trackers.description}
              </p>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              {trackers.primaryProduct?.image_src ? (
                <div className="relative h-24 w-24 overflow-hidden rounded-plinth border border-line bg-surface sm:h-28 sm:w-28">
                  <SmartProductImage
                    src={trackers.primaryProduct.image_src}
                    alt=""
                    paddingClass="p-2"
                    blendStudio
                    className="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-plinth border border-line bg-surface sm:h-28 sm:w-28">
                  <trackers.Icon className="h-9 w-9 text-ink/25" strokeWidth={1.25} aria-hidden="true" />
                </div>
              )}
              {trackers.secondaryProduct?.image_src && (
                <div className="relative h-24 w-24 overflow-hidden rounded-plinth border border-line bg-surface sm:h-28 sm:w-28">
                  <SmartProductImage
                    src={trackers.secondaryProduct.image_src}
                    alt=""
                    paddingClass="p-2"
                    blendStudio
                    className="transition-transform duration-300 ease-out group-hover:scale-[1.04]"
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
