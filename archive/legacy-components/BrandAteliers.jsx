import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { Phone } from '@lucasmarkes/hairline/react';
import { SPRING_GLASS_BOUNCE } from '../../lib/animations';
import {
  CountUpNumber,
  DraftingGridBg,
  MagneticButton,
  SplitTextReveal,
  SpotlightCard,
} from '../ui/LiquidBits';
import { SmartProductImage } from '../ui/SmartProductImage';

function brandTagline(name = '') {
  const n = name.toLowerCase();
  if (n.includes('apple')) return 'iPhone, Mac, Watch, iPad, and AirPods';
  if (n.includes('samsung')) return 'Galaxy S, Fold, Flip, Book, Watch, and Tab';
  if (n.includes('google')) return 'Pixel phones, Fold, Watch, Tablet, and Buds';
  return 'Authorized factory-sealed lineup';
}

function logoClass(name = '') {
  const n = name.toLowerCase();
  if (n.includes('samsung')) return 'h-12 w-auto max-w-none object-contain brightness-0 invert';
  if (n.includes('apple')) return 'h-6 w-auto object-contain brightness-0 invert';
  return 'h-6 w-auto object-contain';
}

/**
 * Full-width #000000 Brand Index Table replacing the old 7/5 Trade-In & Brands split.
 * Hovering or clicking any brand row expands its live studio lineup fan, followed by an
 * inverted pure-white ₹15,000 Trade-In ticket strip.
 */
export function BrandAteliers({ brands = [], catalog = [] }) {
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState(null);

  const enriched = useMemo(() => {
    return brands.map((b) => {
      const n = String(b.brand_name || '').toLowerCase();
      const samples = catalog
        .filter((p) => p?.image_src && String(p.brand_name || '').toLowerCase() === n)
        .slice(0, 3);
      return { ...b, samples };
    });
  }, [brands, catalog]);

  const activeBrandId = activeId ?? enriched[0]?.brand_id ?? null;

  return (
    <section
      data-header-dark
      aria-label="Authorized brands and trade-in"
      className="relative overflow-x-clip rounded-[36px] bg-obsidian py-16 text-white md:py-24 lg:rounded-[44px] lg:py-28"
    >
      <DraftingGridBg tone="dark" />
      <div className="wrap relative z-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SplitTextReveal
              text="Three houses. Zero grey market."
              className="max-w-[16ch] font-display text-[clamp(2.2rem,4.6vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-white"
            />
          </div>
          <p className="max-w-[38ch] text-[15px] leading-relaxed text-white/65">
            Select a manufacturer to preview current sealed stock with official India warranty.
          </p>
        </div>

        {/* Full-width interactive brand atelier ledger */}
        <div className="mt-12 divide-y divide-white/12 border-y border-white/12">
          {enriched.map((brand, idx) => {
            const open = brand.brand_id === activeBrandId;
            return (
              <div
                key={brand.brand_id}
                onMouseEnter={() => setActiveId(brand.brand_id)}
                className="group"
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setActiveId(brand.brand_id)}
                  className="flex min-h-22 w-full items-center justify-between gap-6 py-6 text-left transition-colors hover:bg-white/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-5 sm:gap-8">
                    <span className="hidden text-[13px] font-medium text-white/40 tabular-nums sm:inline">
                      0{idx + 1}
                    </span>
                    {brand.logo_src ? (
                      <div className="flex h-10 w-20 shrink-0 items-center justify-start overflow-hidden">
                        <img
                          src={brand.logo_src}
                          alt={brand.brand_name}
                          loading="lazy"
                          className={logoClass(brand.brand_name)}
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <span className="block font-display text-[clamp(1.6rem,3vw,2.6rem)] font-semibold leading-none tracking-[-0.035em] text-white transition-transform duration-300 group-hover:translate-x-1">
                        {brand.brand_name}
                      </span>
                      <span className="mt-1.5 hidden text-[14px] text-white/55 sm:block">
                        {brandTagline(brand.brand_name)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                    {brand.product_count !== null && brand.product_count !== undefined && (
                      <span className="hidden text-[14px] font-medium text-white/60 tabular-nums sm:inline">
                        <CountUpNumber value={Number(brand.product_count)} durationMs={700} /> devices
                      </span>
                    )}
                    <motion.span
                      animate={{
                        backgroundColor: open ? '#FFFFFF' : 'rgba(255,255,255,0.08)',
                        color: open ? '#000000' : '#FFFFFF',
                        rotate: open ? 45 : 0,
                      }}
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      className="flex h-11 w-11 items-center justify-center rounded-full"
                      aria-hidden="true"
                    >
                      <ArrowUpRight className="h-4.5 w-4.5" strokeWidth={1.9} />
                    </motion.span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.12 }
                          : {
                              height: { type: 'spring', stiffness: 300, damping: 28 },
                              opacity: { duration: 0.22 },
                            }
                      }
                      className="overflow-hidden"
                    >
                      <div className="flex flex-col gap-6 pb-8 pt-1 sm:pl-14 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid flex-1 grid-cols-3 gap-3 sm:max-w-[560px] sm:gap-4">
                          {brand.samples.map((p) => (
                            <Link
                              key={p.product_id}
                              to={`/products/${p.product_id}`}
                              className="group/card relative aspect-4/5 overflow-hidden rounded-[20px] bg-surface p-2 transition-transform duration-300 ease-out hover:-translate-y-1.5"
                            >
                              <SmartProductImage
                                src={p.image_src}
                                alt={p.product_name}
                                paddingClass="p-2"
                                className="transition-transform duration-400 group-hover/card:scale-105"
                              />
                            </Link>
                          ))}
                        </div>

                        <div className="flex flex-col items-start gap-3 lg:items-end lg:text-right">
                          <p className="max-w-[30ch] text-[14px] leading-relaxed text-white/65">
                            {brandTagline(brand.brand_name)} — delivered sealed with official GST
                            invoice.
                          </p>
                          <MagneticButton>
                            <Link
                              to={`/products?brand=${encodeURIComponent(brand.brand_name)}`}
                              className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-[14px] font-semibold text-obsidian hover:bg-canvas"
                            >
                              <span>Explore {brand.brand_name}</span>
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                          </MagneticButton>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* Inverted pure-white Trade-In Ticket strip */}
        <SpotlightCard
          hoverLift={false}
          className="mt-14 rounded-[30px] bg-surface p-7 text-ink sm:p-10 lg:mt-16 lg:p-12"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-[13px] font-medium text-ink-muted">Exchange &amp; upgrade</p>
              <p className="mt-2 font-display text-[clamp(3rem,5.4vw,4.8rem)] font-semibold leading-none tracking-[-0.045em] text-ink">
                <CountUpNumber value={15000} prefix="₹" />
              </p>
            </div>

            <div className="lg:col-span-5">
              <h3 className="font-display text-[clamp(1.35rem,2.2vw,1.8rem)] font-semibold leading-[1.16] tracking-[-0.025em] text-ink">
                Trade in your current phone toward any flagship
              </h3>
              <p className="mt-2.5 max-w-[44ch] text-[14.5px] leading-relaxed text-ink-muted">
                Instant valuation plus bank cashback and up to 12 months no-cost EMI confirmed at
                checkout.
              </p>
              <div className="mt-6">
                <MagneticButton>
                  <Link
                    to="/products?category=phones"
                    className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
                  >
                    <span>Explore eligible phones</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </MagneticButton>
              </div>
            </div>

            <div className="hidden justify-end lg:col-span-3 lg:flex">
              <motion.div
                whileHover={reduceMotion ? undefined : { y: -6, rotate: -2, transition: SPRING_GLASS_BOUNCE }}
                className="w-40"
              >
                <Phone
                  className="hairline-on-surface w-full"
                  intensity={0.7}
                  label="Smartphone trade-in diagram"
                />
              </motion.div>
            </div>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
