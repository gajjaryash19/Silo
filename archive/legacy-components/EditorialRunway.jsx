import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE, gsap, ScrollTrigger, useGSAP } from '../../lib/animations';
import { useLenisContext } from '../../context/LenisContext';
import { formatINRCompact } from '../../lib/format';
import { DraftingGridBg, MagneticButton } from '../ui/LiquidBits';
import { SmartProductImage } from '../ui/SmartProductImage';

function pickRunwayItem(catalog, predicate, usedIds) {
  const hit = catalog.find((p) => p?.image_src && !usedIds.has(p.product_id) && predicate(p));
  if (hit) {
    usedIds.add(hit.product_id);
    return hit;
  }
  const any = catalog.find((p) => p?.image_src && !usedIds.has(p.product_id));
  if (any) {
    usedIds.add(any.product_id);
    return any;
  }
  return null;
}

/**
 * Full-viewport #000000 keynote runway replacing the old 5/7 FlagshipShowcase split.
 * Monumental display typography backdrop + centered floating product plate + dark Liquid Glass pill dock.
 */
export function EditorialRunway({ catalog = [] }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const activeRef = useRef(0);
  const { scrollTo } = useLenisContext();
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const slides = useMemo(() => {
    const usedIds = new Set();
    const phone = pickRunwayItem(
      catalog,
      (p) => String(p.product_name || '').toLowerCase().includes('iphone 18 pro'),
      usedIds
    ) || pickRunwayItem(
      catalog,
      (p) => String(p.category_name || '').toLowerCase().includes('phone'),
      usedIds
    );
    const android = pickRunwayItem(
      catalog,
      (p) => String(p.product_name || '').toLowerCase().includes('s26 ultra'),
      usedIds
    ) || pickRunwayItem(
      catalog,
      (p) => String(p.brand_name || '').toLowerCase().includes('samsung'),
      usedIds
    );
    const laptop = pickRunwayItem(
      catalog,
      (p) => String(p.product_name || '').toLowerCase().includes('macbook air'),
      usedIds
    ) || pickRunwayItem(
      catalog,
      (p) => String(p.category_name || '').toLowerCase().includes('laptop'),
      usedIds
    );

    return [
      {
        num: '01',
        word: 'Optics',
        eyebrow: 'Flagship smartphones',
        fallbackTitle: 'Smartphones',
        product: phone,
        to: phone ? `/products/${phone.product_id}` : '/products?category=phones',
        glow: 'rgba(255,255,255,0.2)',
      },
      {
        num: '02',
        word: 'Titanium',
        eyebrow: 'Unlocked 5G power',
        fallbackTitle: 'Flagship Ultra',
        product: android,
        to: android ? `/products/${android.product_id}` : '/products?category=phones',
        glow: 'rgba(0,102,204,0.26)',
      },
      {
        num: '03',
        word: 'Silicon',
        eyebrow: 'Pro compute lineup',
        fallbackTitle: 'Laptops',
        product: laptop,
        to: laptop ? `/products/${laptop.product_id}` : '/products?category=Laptops',
        glow: 'rgba(255,255,255,0.18)',
      },
    ];
  }, [catalog]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          desktop: '(min-width: 1024px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          if (!context.conditions.desktop || context.conditions.reduceMotion) return;
          const track = trackRef.current;
          if (!track) return;

          const plates = gsap.utils.toArray('[data-runway-plate]', track);
          const progress = track.querySelector('[data-runway-progress]');
          if (plates.length < 3) return;

          gsap.set(plates[0], { autoAlpha: 1, scale: 1, y: 0, rotate: 0 });
          plates.slice(1).forEach((el) =>
            gsap.set(el, { autoAlpha: 0, scale: 0.9, y: 40, rotate: 2 })
          );

          const tl = gsap.timeline({
            onUpdate: () => {
              const p = tl.progress();
              const next = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
              if (next !== activeRef.current) {
                activeRef.current = next;
                setActiveIdx(next);
              }
            },
            scrollTrigger: {
              trigger: track,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.45,
            },
          });

          // Slide 1 subtle breathe -> Slide 2 -> Slide 3
          tl.to(plates[0], { scale: 1.035, y: -12, duration: 0.25, ease: 'none' }, 0.02)
            .to(plates[0], { autoAlpha: 0, scale: 0.9, y: -44, rotate: -2, duration: 0.08, ease: 'power2.in' }, 0.27)
            .fromTo(
              plates[1],
              { autoAlpha: 0, scale: 0.9, y: 40, rotate: 2 },
              { autoAlpha: 1, scale: 1, y: 0, rotate: 0, duration: 0.09, ease: 'power2.out', immediateRender: false },
              0.33
            )
            .to(plates[1], { scale: 1.035, y: -12, duration: 0.2, ease: 'none' }, 0.42)
            .to(plates[1], { autoAlpha: 0, scale: 0.9, y: -44, rotate: -2, duration: 0.08, ease: 'power2.in' }, 0.60)
            .fromTo(
              plates[2],
              { autoAlpha: 0, scale: 0.9, y: 40, rotate: 2 },
              { autoAlpha: 1, scale: 1, y: 0, rotate: 0, duration: 0.09, ease: 'power2.out', immediateRender: false },
              0.66
            )
            .to(plates[2], { scale: 1.035, y: -10, duration: 0.24, ease: 'none' }, 0.75);

          if (progress) {
            gsap.set(progress, { scaleX: 1 / 3 });
            tl.to(progress, { scaleX: 1, ease: 'none', duration: 1 }, 0);
          }
        }
      );
      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [catalog.length, reducedMotion] }
  );

  const jumpTo = (idx) => {
    const trig = ScrollTrigger.getAll().find((t) => t.trigger === trackRef.current);
    if (trig) {
      const target = trig.start + ((idx + 0.48) / slides.length) * (trig.end - trig.start);
      scrollTo(target, { duration: 0.7 });
    } else {
      activeRef.current = idx;
      setActiveIdx(idx);
    }
  };

  const current = slides[activeIdx] || slides[0];

  return (
    <section
      ref={sectionRef}
      data-header-dark
      aria-label="Featured flagship runway"
      className="relative w-full overflow-clip rounded-t-[36px] bg-obsidian text-white shadow-[0_-28px_72px_-28px_rgba(0,0,0,0.34)] lg:rounded-t-[44px]"
    >
      <DraftingGridBg tone="dark" />

      {/* Desktop pinned monumental center-stage runway */}
      {!reducedMotion && (
        <div ref={trackRef} className="hidden lg:block lg:h-[280svh]">
          <div className="sticky top-0 flex h-svh flex-col justify-between pt-20 pb-8">
            {/* Soft dynamic radial backlight behind the active device */}
            <motion.div
              aria-hidden="true"
              animate={{
                background: `radial-gradient(circle, ${current.glow} 0%, rgba(0,0,0,0) 68%)`,
              }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="pointer-events-none absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
            />

            {/* Top quiet metadata row */}
            <div className="wrap relative z-10 flex items-center justify-between text-[13px] text-white/60">
              <span className="font-medium">{current.eyebrow}</span>
              <span className="tabular-nums font-medium">{current.num} / 03</span>
            </div>

            {/* Center monumental word + floating product stage */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden px-8">
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={current.word}
                    initial={{ opacity: 0, y: 48, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -44, scale: 1.03 }}
                    transition={{ duration: 0.42, ease: EASE_OUT }}
                    className="font-display text-[clamp(7rem,18vw,17rem)] font-semibold leading-none tracking-[-0.06em] text-white/[0.14]"
                  >
                    {current.word}
                  </motion.span>
                </AnimatePresence>
              </div>

              <div className="relative z-10 h-[min(60svh,540px)] w-[min(64vw,720px)]">
                {slides.map((s) => (
                  <div
                    key={s.num}
                    data-runway-plate
                    className="absolute inset-0 flex items-center justify-center will-change-[opacity,transform]"
                  >
                    <Link
                      to={s.to}
                      aria-label={s.product ? `Inspect ${s.product.product_name}` : s.fallbackTitle}
                      className="group relative flex h-full w-full items-center justify-center"
                    >
                      {s.product?.image_src ? (
                        <SmartProductImage
                          src={s.product.image_src}
                          alt={s.product.product_name}
                          paddingClass="p-4 xl:p-6"
                          className="drop-shadow-[0_42px_68px_rgba(0,0,0,0.88)] transition-transform duration-500 ease-out group-hover:scale-[1.045]"
                        />
                      ) : (
                        <span className="font-display text-[32px] font-semibold text-white">
                          {s.fallbackTitle}
                        </span>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom floating Liquid Glass control dock */}
            <div className="wrap relative z-10 flex items-center justify-between gap-6">
              <div className="min-w-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.num}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: EASE_OUT }}
                  >
                    <h2 className="truncate font-display text-[clamp(1.6rem,2.4vw,2.15rem)] font-semibold tracking-[-0.03em] text-white">
                      {current.product?.product_name || current.fallbackTitle}
                    </h2>
                    {current.product?.starting_price ? (
                      <p className="mt-0.5 text-[14px] font-medium text-white/65 tabular-nums">
                        From {formatINRCompact(current.product.starting_price)}
                      </p>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Centered chapter dock */}
              <div
                role="tablist"
                aria-label="Runway chapters"
                className="liquid-pill-dark flex items-center gap-1 rounded-full p-1"
              >
                {slides.map((s, i) => {
                  const active = i === activeIdx;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => jumpTo(i)}
                      className={`btn-press relative inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors ${
                        active ? 'text-obsidian' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="runway-active-pill"
                          transition={SPRING_GLASS_BOUNCE}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-white"
                        />
                      )}
                      <span className="relative z-10 tabular-nums text-[11px] opacity-65">{s.num}</span>
                      <span className="relative z-10">{s.word}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden h-0.5 w-20 overflow-hidden rounded-full bg-white/15 xl:block">
                  <div
                    data-runway-progress
                    className="h-full w-full origin-left bg-white"
                    style={{ transform: 'scaleX(0.333)' }}
                  />
                </div>
                <MagneticButton>
                  <Link
                    to={current.to}
                    className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-semibold text-obsidian hover:bg-canvas"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & reduced-motion editorial snap cards */}
      <div className={`wrap relative z-10 py-16 ${reducedMotion ? 'block' : 'lg:hidden'}`}>
        <p className="text-[13px] font-medium text-white/55">Keynote picks</p>
        <h2 className="mt-2 font-display text-[clamp(2rem,6vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-white">
          Flagships in focus
        </h2>
        <div className="mt-8 space-y-6">
          {slides.map((s) => (
            <Link
              key={s.num}
              to={s.to}
              className="group block overflow-hidden rounded-[26px] border border-white/12 bg-white/[0.04] p-4"
            >
              <div
                className="relative aspect-4/3 w-full overflow-hidden rounded-[18px]"
                style={{ background: `radial-gradient(circle, ${s.glow} 0%, rgba(255,255,255,0.03) 72%)` }}
              >
                {s.product?.image_src && (
                  <SmartProductImage
                    src={s.product.image_src}
                    alt={s.product.product_name}
                    paddingClass="p-4"
                    className="drop-shadow-[0_28px_42px_rgba(0,0,0,0.75)]"
                  />
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4 px-1 pb-1">
                <div>
                  <p className="text-[12px] text-white/55 tabular-nums">{s.num} / {s.word}</p>
                  <p className="mt-0.5 text-[19px] font-semibold tracking-tight text-white">
                    {s.product?.product_name || s.fallbackTitle}
                  </p>
                  {s.product?.starting_price ? (
                    <p className="mt-0.5 text-[13.5px] text-white/65 tabular-nums">
                      From {formatINRCompact(s.product.starting_price)}
                    </p>
                  ) : null}
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-obsidian">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
