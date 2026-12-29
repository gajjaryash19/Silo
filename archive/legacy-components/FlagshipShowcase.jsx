import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck, Smartphone, Watch } from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE, gsap, ScrollTrigger, useGSAP } from '../../lib/animations';
import { useLenisContext } from '../../context/LenisContext';
import { DraftingGridBg } from '../ui/LiquidBits';
import { SmartProductImage } from '../ui/SmartProductImage';

function pickChapterImage(featured, matcher, usedIds) {
  const match = featured.find((p) => p.image_src && matcher(p) && !usedIds.has(p.product_id));
  if (match) {
    usedIds.add(match.product_id);
    return { src: match.image_src, alt: match.product_name };
  }
  const any = featured.find((p) => p.image_src && !usedIds.has(p.product_id));
  if (any) {
    usedIds.add(any.product_id);
    return { src: any.image_src, alt: any.product_name };
  }
  return null;
}

export function FlagshipShowcase({ featured = [], excludeHeroIds = [] }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const { scrollTo } = useLenisContext();
  const [activeChapter, setActiveChapter] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const activeRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const excludeKey = excludeHeroIds.join(',');

  const chapters = useMemo(() => {
    const usedIds = new Set(excludeHeroIds.filter((id) => id !== null && id !== undefined));
    return [
      {
        num: '01',
        title: 'Smartphones',
        body: 'Camera optics, flagship silicon, and multi-year OS support across unlocked models built for Indian 5G bands.',
        cta: 'Shop phones',
        to: '/products?category=phones',
        icon: Smartphone,
        media: pickChapterImage(
          featured,
          (p) => String(p.category_name || '').toLowerCase().includes('phone'),
          usedIds
        ),
      },
      {
        num: '02',
        title: 'Watches & Trackers',
        body: 'Smart wearables, precision item trackers, and everyday audio matched directly to flagship hardware.',
        cta: 'Browse smartwatches',
        to: '/products?category=smartwatches',
        icon: Watch,
        media: pickChapterImage(
          featured,
          (p) => {
            const cat = String(p.category_name || '').toLowerCase();
            return cat.includes('watch') || cat.includes('tag') || cat.includes('tracker');
          },
          usedIds
        ),
      },
      {
        num: '03',
        title: 'Built to buy straight',
        body: 'Every box ships factory-sealed with an itemized GST invoice, insured delivery from ₹1,999, and 7-day replacement for faults.',
        cta: 'View full catalog',
        to: '/products',
        icon: ShieldCheck,
        media: pickChapterImage(
          featured,
          (p) => String(p.category_name || '').toLowerCase().includes('laptop') || Number(p.avg_rating) >= 4.5,
          usedIds
        ),
      },
    ];
  }, [featured, excludeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(min-width: 1024px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { desktop, reduceMotion } = context.conditions;
          if (!desktop || reduceMotion) {
            return;
          }

          const track = trackRef.current;
          if (!track) return;

          const plates = gsap.utils.toArray('[data-showcase-plate]', track);
          const progressBar = track.querySelector('[data-showcase-progress]');
          const totalSteps = chapters.length;

          if (plates.length < 3) return;

          gsap.set(plates[0], { autoAlpha: 1, scale: 1, y: 0 });
          plates.slice(1).forEach((plate) => {
            gsap.set(plate, { autoAlpha: 0, scale: 0.97, y: 18 });
          });
          if (progressBar) {
            gsap.set(progressBar, { scaleX: 1 / totalSteps });
          }

          // Normalized 0..1 timeline synced directly with activeChapter thresholds (0.33, 0.66)
          // onUpdate runs on the timeline (not scrollTrigger) so chapter copy tracks the scrubbed playhead
          const tl = gsap.timeline({
            onUpdate: () => {
              const p = tl.progress();
              const idx = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;
              if (idx !== activeRef.current) {
                activeRef.current = idx;
                setActiveChapter(idx);
              }
            },
            scrollTrigger: {
              trigger: track,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.4,
            },
          });

          // Hold Ch 1: 0.00 -> 0.27, sequential dip (out before in) centered at 0.33
          tl.fromTo(
            plates[0],
            { autoAlpha: 1, scale: 1, y: 0 },
            { autoAlpha: 0, scale: 0.97, y: -14, ease: 'power2.in', duration: 0.06, immediateRender: false },
            0.27
          )
            .fromTo(
              plates[1],
              { autoAlpha: 0, scale: 0.97, y: 18 },
              { autoAlpha: 1, scale: 1, y: 0, ease: 'power2.out', duration: 0.06, immediateRender: false },
              0.33
            )
            // Hold Ch 2: 0.39 -> 0.60, sequential dip (out before in) centered at 0.66
            .fromTo(
              plates[1],
              { autoAlpha: 1, scale: 1, y: 0 },
              { autoAlpha: 0, scale: 0.97, y: -14, ease: 'power2.in', duration: 0.06, immediateRender: false },
              0.60
            )
            .fromTo(
              plates[2],
              { autoAlpha: 0, scale: 0.97, y: 18 },
              { autoAlpha: 1, scale: 1, y: 0, ease: 'power2.out', duration: 0.06, immediateRender: false },
              0.66
            )
            // Hold Ch 3 through 1.00
            .to({}, { duration: 0.28 }, 0.72);

          if (progressBar) {
            tl.to(progressBar, { scaleX: 1, ease: 'none', duration: 1 }, 0);
          }
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [featured.length, reducedMotion, excludeKey] }
  );

  const jumpToChapter = (idx) => {
    const triggers = ScrollTrigger.getAll().filter((t) => t.trigger === trackRef.current);
    if (triggers[0]) {
      const targetScroll =
        triggers[0].start +
        ((idx + 0.5) / chapters.length) * (triggers[0].end - triggers[0].start);
      scrollTo(targetScroll, { duration: 0.7 });
    } else {
      activeRef.current = idx;
      setActiveChapter(idx);
    }
  };

  const current = chapters[activeChapter] || chapters[0];

  return (
    <section
      ref={sectionRef}
      data-header-dark
      className="relative w-full overflow-clip rounded-t-[32px] bg-obsidian text-white shadow-[0_-24px_60px_-28px_rgba(0,0,0,0.28)] lg:rounded-t-[40px]"
    >
      {/* Subtle architectural dark drafting grid + monochrome rim sheen */}
      <DraftingGridBg tone="dark" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-0 h-130 w-130 rounded-full opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Desktop CSS-sticky chapter track (disabled under prefers-reduced-motion) */}
      {!reducedMotion && (
        <div ref={trackRef} className="hidden lg:block lg:h-[260svh]">
          <div
            data-showcase-pin
            className="sticky top-0 flex h-svh items-center pt-16"
          >
            <div className="wrap relative grid grid-cols-12 items-center gap-12 py-12">
              <div className="col-span-5 flex flex-col justify-between">
                <div>
                  <p className="text-[13px] font-medium text-white/60 tabular-nums">
                    {current.num} / 03
                  </p>
                  <hr className="my-5 border-white/15" />

                  <div className="min-h-56">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={current.num}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: EASE_OUT }}
                      >
                        <h2 className="text-[clamp(2rem,3.2vw,2.75rem)] font-semibold leading-[1.06] tracking-tight text-white">
                          {current.title}
                        </h2>
                        <p className="mt-4 max-w-[40ch] text-[16px] leading-[1.58] text-white/75">
                          {current.body}
                        </p>
                        <Link
                          to={current.to}
                          className="btn-press mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-white px-6 text-[14px] font-semibold text-obsidian hover:bg-canvas"
                        >
                          {current.cta}
                        </Link>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="mt-12 space-y-1.5">
                  {chapters.map((ch, idx) => {
                    const isActive = idx === activeChapter;
                    return (
                      <button
                        key={ch.num}
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => jumpToChapter(idx)}
                        className={`btn-press relative flex min-h-12 w-full items-center gap-4 rounded-full px-4 text-left text-[14px] transition-colors ${
                          isActive
                            ? 'font-semibold text-white'
                            : 'text-white/60 hover:text-white/90'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="showcase-chapter-pill"
                            transition={SPRING_GLASS_BOUNCE}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full border border-white/18 bg-white/10 backdrop-blur-md"
                          />
                        )}
                        <span className="relative z-10 tabular-nums text-[12px] text-white/55">{ch.num}</span>
                        <span className="relative z-10">{ch.title}</span>
                      </button>
                    );
                  })}

                  <div className="px-4 pt-4">
                    <div className="h-0.5 w-full overflow-hidden rounded-full bg-white/15">
                      <div
                        data-showcase-progress
                        className="h-full w-full origin-left bg-white"
                        style={{ transform: 'scaleX(0.333)' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-span-7">
                <div className="relative aspect-4/3 w-full overflow-hidden rounded-stage bg-surface shadow-[0_32px_64px_-24px_rgba(0,0,0,0.55)] ring-1 ring-white/10">
                  {chapters.map((ch) => {
                    const Icon = ch.icon;
                    return (
                      <div
                        key={ch.num}
                        data-showcase-plate
                        className="absolute inset-0 overflow-hidden bg-surface will-change-[opacity,transform]"
                      >
                        {ch.media ? (
                          <SmartProductImage
                            src={ch.media.src}
                            alt={ch.media.alt}
                            paddingClass="p-10"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center text-center">
                            <Icon className="h-24 w-24 text-ink-muted/35" strokeWidth={1} />
                            <p className="mt-6 text-[28px] font-semibold tracking-tight text-ink">
                              {ch.title}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & reduced-motion unpinned editorial stack */}
      <div className={`wrap relative py-16 ${reducedMotion ? 'block' : 'lg:hidden'}`}>
        <div className="space-y-14">
          {chapters.map((ch) => {
            const Icon = ch.icon;
            return (
              <div key={ch.num} className="space-y-5">
                <div className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-[22px] bg-surface">
                  {ch.media ? (
                    <SmartProductImage
                      src={ch.media.src}
                      alt={ch.media.alt}
                      paddingClass="p-7"
                    />
                  ) : (
                    <Icon className="h-16 w-16 text-ink-muted/35" strokeWidth={1.1} />
                  )}
                </div>
                <div>
                  <p className="text-[12px] font-medium text-white/60 tabular-nums">
                    {ch.num} / 03
                  </p>
                  <h2 className="mt-1.5 text-[28px] font-semibold leading-[1.1] tracking-tight text-white">
                    {ch.title}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-white/75">{ch.body}</p>
                  <Link
                    to={ch.to}
                    className="btn-press mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 text-[14px] font-semibold text-obsidian"
                  >
                    {ch.cta}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
