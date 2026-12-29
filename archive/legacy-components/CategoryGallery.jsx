import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Plug } from '@lucasmarkes/hairline/react';
import { SmartProductImage } from '../ui/SmartProductImage';

function findByCat(catalog, name, limit = 1) {
  const n = name.toLowerCase();
  return catalog
    .filter((p) => p?.image_src && String(p.category_name || '').toLowerCase() === n)
    .slice(0, limit);
}

function countByCat(catalog, name) {
  const n = name.toLowerCase();
  return catalog.filter((p) => String(p.category_name || '').toLowerCase() === n).length;
}

/**
 * Quiet, static editorial department bento using live studio cutouts.
 * Zero hover lift, zero hover zoom, zero hover rotation, zero spotlight sheen — instant tactile click only.
 */
export function CategoryGallery({ catalog = [] }) {
  const tiles = useMemo(() => {
    const phones = findByCat(catalog, 'Smartphones', 2);
    const laptops = findByCat(catalog, 'Laptops', 1);
    const audio = findByCat(catalog, 'Earbuds and Headphones', 1);
    const watches = findByCat(catalog, 'Smartwatches', 1);
    const tablets = findByCat(catalog, 'Tablets', 1);
    const trackers = findByCat(catalog, 'Smart Tags and Trackers', 2);

    return {
      phones: { imgs: phones, count: countByCat(catalog, 'Smartphones') },
      laptops: { imgs: laptops, count: countByCat(catalog, 'Laptops') },
      audio: { imgs: audio, count: countByCat(catalog, 'Earbuds and Headphones') },
      watches: { imgs: watches, count: countByCat(catalog, 'Smartwatches') },
      tablets: { imgs: tablets, count: countByCat(catalog, 'Tablets') },
      trackers: { imgs: trackers, count: countByCat(catalog, 'Smart Tags and Trackers') },
    };
  }, [catalog]);

  return (
    <section
      aria-label="Browse by category"
      className="relative overflow-x-clip bg-surface py-16 md:py-24"
    >
      <div className="wrap">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink">
              Shop by department
            </h2>
            <p className="mt-2.5 max-w-[44ch] text-[15px] leading-relaxed text-ink-muted">
              Jump directly to factory-sealed stock in any of our six hardware categories.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex min-h-11 w-fit items-center gap-1 border-b border-ink text-[15px] font-medium text-ink"
          >
            All {catalog.length > 0 ? `${catalog.length} ` : ''}devices
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          {/* Row 1 Left: Smartphones hero tile (7 cols) */}
          <Link
            to="/products?category=smartphones"
            className="block rounded-[28px] bg-canvas p-7 ring-1 ring-black/[0.06] active:scale-[0.99] sm:min-h-[380px] sm:p-9 lg:col-span-7"
          >
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-[clamp(1.6rem,2.4vw,2.1rem)] font-semibold tracking-[-0.03em] text-ink">
                    Smartphones
                  </h3>
                  <p className="mt-1 text-[13.5px] font-medium text-ink-muted tabular-nums">
                    {tiles.phones.count > 0 ? `${tiles.phones.count} models` : 'Unlocked 5G flagships'}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/[0.09] bg-surface text-ink">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="relative mt-6 flex h-[220px] items-end justify-center sm:h-[245px]">
                {tiles.phones.imgs[1] && (
                  <div className="relative -mr-10 h-[92%] w-[44%] max-w-[260px] sm:-mr-12">
                    <SmartProductImage
                      src={tiles.phones.imgs[1].image_src}
                      alt={tiles.phones.imgs[1].product_name}
                      paddingClass="p-1"
                    />
                  </div>
                )}
                {tiles.phones.imgs[0] && (
                  <div className="relative z-10 h-full w-[48%] max-w-[280px]">
                    <SmartProductImage
                      src={tiles.phones.imgs[0].image_src}
                      alt={tiles.phones.imgs[0].product_name}
                      paddingClass="p-1"
                    />
                  </div>
                )}
              </div>
            </div>
          </Link>

          {/* Row 1 Right: Laptops (5 cols) */}
          <Link
            to="/products?category=laptops"
            className="block rounded-[28px] bg-obsidian p-7 text-white ring-1 ring-white/10 active:scale-[0.99] sm:min-h-[380px] sm:p-9 lg:col-span-5"
          >
            <div className="flex h-full flex-col justify-between">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-[clamp(1.6rem,2.4vw,2.1rem)] font-semibold tracking-[-0.03em] text-white">
                    Laptops
                  </h3>
                  <p className="mt-1 text-[13.5px] font-medium text-white/60 tabular-nums">
                    {tiles.laptops.count > 0 ? `${tiles.laptops.count} models` : 'Apple & Samsung silicon'}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="relative mt-6 h-[220px] sm:h-[245px]">
                {tiles.laptops.imgs[0] && (
                  <SmartProductImage
                    src={tiles.laptops.imgs[0].image_src}
                    alt={tiles.laptops.imgs[0].product_name}
                    paddingClass="p-3"
                  />
                )}
              </div>
            </div>
          </Link>

          {/* Row 2: Audio, Smartwatches, Tablets (4 cols each) */}
          {[
            {
              key: 'audio',
              title: 'Earbuds and Headphones',
              to: '/products?category=earbuds-and-headphones',
              data: tiles.audio,
              sub: 'AirPods, Buds & over-ear',
            },
            {
              key: 'watches',
              title: 'Smartwatches',
              to: '/products?category=smartwatches',
              data: tiles.watches,
              sub: 'Titanium & health wearables',
            },
            {
              key: 'tablets',
              title: 'Tablets',
              to: '/products?category=tablets',
              data: tiles.tablets,
              sub: 'Pro displays & stylus kits',
            },
          ].map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className="block rounded-[28px] bg-canvas p-7 ring-1 ring-black/[0.06] active:scale-[0.99] sm:min-h-[300px] sm:p-8 lg:col-span-4"
            >
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[13px] font-medium text-ink-muted tabular-nums">
                      {item.data.count > 0 ? `${item.data.count} models` : item.sub}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/[0.09] bg-surface text-ink">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative mt-6 h-[180px] w-full">
                  {item.data.imgs[0] && (
                    <SmartProductImage
                      src={item.data.imgs[0].image_src}
                      alt={item.data.imgs[0].product_name}
                      paddingClass="p-2"
                    />
                  )}
                </div>
              </div>
            </Link>
          ))}

          {/* Row 3: Wide Smart Tags and Trackers strip (12 cols) */}
          <Link
            to="/products?category=smart-tags-and-trackers"
            className="block rounded-[28px] bg-surface-sunk p-7 ring-1 ring-black/[0.06] active:scale-[0.995] sm:px-10 sm:py-8 lg:col-span-12"
          >
            <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
              <div className="md:col-span-5">
                <h3 className="font-display text-[clamp(1.45rem,2.2vw,1.9rem)] font-semibold tracking-[-0.03em] text-ink">
                  Smart Tags and Trackers
                </h3>
                <p className="mt-1.5 max-w-[40ch] text-[14.5px] leading-relaxed text-ink-muted">
                  Precision item trackers and connected home essentials matched to your devices.
                </p>
                <span className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-obsidian px-5 text-[13.5px] font-semibold text-white">
                  Browse trackers
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="flex items-center justify-start gap-6 md:col-span-7 md:justify-end">
                {tiles.trackers.imgs.map((acc) => (
                  <div
                    key={acc.product_id}
                    className="relative h-28 w-28 shrink-0 rounded-[20px] bg-surface p-2 ring-1 ring-black/[0.05] sm:h-32 sm:w-32"
                  >
                    <SmartProductImage src={acc.image_src} alt={acc.product_name} paddingClass="p-2" />
                  </div>
                ))}
                <div className="hidden w-32 shrink-0 sm:block">
                  <Plug
                    className="hairline-on-sunk w-full"
                    intensity={0.6}
                    label="Charger plug accessory"
                  />
                </div>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
