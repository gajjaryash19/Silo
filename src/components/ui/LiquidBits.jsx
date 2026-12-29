import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD, SPRING_GLASS_MAGNET } from '../../lib/animations';

/**
 * Architectural dot-matrix / drafting-grid backdrop (React-Bits-inspired, pure monochrome).
 * Fades softly around edges via radial mask so sections feel machined without visual noise.
 */
export function DraftingGridBg({ tone = 'light', className = '' }) {
  const isDark = tone === 'dark';
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(circle, rgba(255,255,255,0.14) 1px, transparent 1px)'
            : 'radial-gradient(circle, rgba(0,0,0,0.085) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 72% 68% at 50% 50%, #000 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 72% 68% at 50% 50%, #000 0%, transparent 100%)',
          opacity: isDark ? 0.55 : 0.72,
        }}
      />
    </div>
  );
}

/**
 * React-Bits-style pointer-tracked specular Liquid Glass spotlight card.
 * Updates CSS variables directly on pointermove (zero React re-renders, compositor-safe).
 */
export function SpotlightCard({
  children,
  className = '',
  tone = 'light',
  hoverLift = true,
  ...rest
}) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();

  const handleMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      whileHover={
        hoverLift && !reduceMotion
          ? { y: -3, transition: SPRING_GLASS_BOUNCE }
          : undefined
      }
      className={`spotlight-card relative overflow-hidden ${
        tone === 'dark' ? 'spotlight-card-dark' : 'spotlight-card-light'
      } ${className}`}
      {...rest}
    >
      <div aria-hidden="true" className="spotlight-sheen pointer-events-none absolute inset-0" />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Bouncy Liquid Glass magnetic wrapper for primary section buttons and links.
 * Disabled automatically on touch pointers and prefers-reduced-motion.
 */
export function MagneticButton({ children, strength = 0.22, className = '' }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING_GLASS_MAGNET);
  const sy = useSpring(y, SPRING_GLASS_MAGNET);

  const handleMove = (e) => {
    if (reduceMotion || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * strength;
    const dy = (e.clientY - (r.top + r.height / 2)) * strength;
    x.set(Math.max(-9, Math.min(9, dx)));
    y.set(Math.max(-7, Math.min(7, dy)));
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={reduceMotion ? undefined : { x: sx, y: sy }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Clipped baseline word-by-word heading reveal with Apple Liquid Glass spring overshoot.
 * Reserves full line height immediately so CLS is strictly zero.
 */
export function SplitTextReveal({
  text,
  as = 'h2',
  className = '',
  delay = 0,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const reduceMotion = useReducedMotion();
  const Tag = as;
  const words = String(text || '').split(' ');

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          className="inline-block overflow-hidden pb-[0.08em] -mb-[0.08em] align-bottom"
        >
          <motion.span
            className="inline-block"
            initial={reduceMotion ? false : { y: '108%', opacity: 0 }}
            animate={
              reduceMotion || inView
                ? { y: '0%', opacity: 1 }
                : { y: '108%', opacity: 0 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { ...SPRING_GLASS_BOUNCE, delay: delay + idx * 0.045 }
            }
          >
            {word}
            {idx < words.length - 1 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/**
 * Scroll-triggered bouncy card reveal wrapper used across sections for cohesive rhythm.
 */
export function RevealCard({ children, index = 0, className = '', y = 22 }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y, scale: 0.965 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { ...SPRING_GLASS_CARD, delay: Math.min(index * 0.055, 0.32) }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Tabular-nums counter that rolls smoothly once scrolled into view (zero horizontal jitter).
 */
export function CountUpNumber({
  value,
  prefix = '',
  suffix = '',
  durationMs = 950,
  locale = 'en-IN',
  className = '',
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(() => (reduceMotion ? value : 0));

  useEffect(() => {
    if (!inView) return undefined;
    if (reduceMotion) {
      setDisplay(value);
      return undefined;
    }

    let rafId = 0;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / durationMs);
      // Crisp exponential ease-out for luxury hardware readout
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      setDisplay(Math.round(value * eased));
      if (p < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, durationMs, reduceMotion]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {Number(display).toLocaleString(locale)}
      {suffix}
    </span>
  );
}

/**
 * Scroll-linked dual-track typographic specification band.
 * Moves strictly with scroll progress (no auto-play loop — zero WCAG 2.2.2 distraction).
 */
const BAND_ITEMS_TOP = [
  'Factory-sealed hardware',
  'Authorized Apple, Samsung & Google',
  'Itemized GST invoice',
  'Insured delivery ₹1,999+',
  '7-day replacement',
];

const BAND_ITEMS_BOTTOM = [
  'Up to 12 months no-cost EMI',
  'Official India warranty',
  'Dispatched within 24 hours',
  'UPI, cards & cash on delivery',
  'Verified IMEI seal',
];

export function ScrollSpecBand() {
  const sectionRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const xTop = useTransform(scrollYProgress, [0, 1], ['0%', '-12%']);
  const xBottom = useTransform(scrollYProgress, [0, 1], ['-10%', '2%']);

  return (
    <section
      ref={sectionRef}
      aria-label="Storefront guarantees"
      className="relative overflow-hidden border-y border-line bg-surface py-8 sm:py-10"
    >
      <div className="space-y-3 sm:space-y-3.5 select-none">
        <motion.div
          style={reduceMotion ? undefined : { x: xTop }}
          className="flex w-max items-center gap-8 px-6 sm:gap-12"
        >
          {[...BAND_ITEMS_TOP, ...BAND_ITEMS_TOP].map((label, i) => (
            <span
              key={`top-${i}`}
              className="flex shrink-0 items-center gap-8 font-display text-[clamp(1.25rem,2.4vw,2rem)] font-semibold tracking-[-0.03em] text-ink sm:gap-12"
            >
              <span>{label}</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-brand"
              />
            </span>
          ))}
        </motion.div>

        <motion.div
          style={reduceMotion ? undefined : { x: xBottom }}
          className="flex w-max items-center gap-8 px-6 sm:gap-12"
        >
          {[...BAND_ITEMS_BOTTOM, ...BAND_ITEMS_BOTTOM].map((label, i) => (
            <span
              key={`bot-${i}`}
              className="flex shrink-0 items-center gap-8 font-display text-[clamp(1.1rem,2vw,1.65rem)] font-medium tracking-[-0.025em] text-ink-subtle sm:gap-12"
            >
              <span>{label}</span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-ink/20"
              />
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
