import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Pause, Play, Star } from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE } from '../../lib/animations';
import { SplitTextReveal } from '../ui/LiquidBits';

const AUTO_INTERVAL_MS = 6000;

/**
 * Auto-advancing single-stage verified buyer quote spotlight.
 * Automatically rotates every 6s with a live progress hairline, pauses on hover/focus,
 * and exposes an accessible Play/Pause toggle (WCAG 2.2.2 compliant).
 */
export function BuyerEditorial({ reviews = [], catalog = [] }) {
  const reduceMotion = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [pausedByHover, setPausedByHover] = useState(false);

  const count = reviews.length;
  const isAutoActive = count > 1 && !pausedByUser && !pausedByHover && !reduceMotion;

  useEffect(() => {
    if (!isAutoActive) return undefined;
    const timer = window.setTimeout(() => {
      setIdx((prev) => (prev + 1) % count);
    }, AUTO_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isAutoActive, idx, count]);

  if (count === 0) return null;
  const safeIdx = idx % count;
  const active = reviews[safeIdx] || reviews[0];
  const matched = catalog.find(
    (p) =>
      String(p.product_name || '').toLowerCase() ===
      String(active.product_name || '').toLowerCase()
  );

  return (
    <section
      aria-label="Customer reviews"
      onFocusCapture={() => setPausedByHover(true)}
      onBlurCapture={() => setPausedByHover(false)}
      className="relative overflow-x-clip bg-surface py-16 md:py-24"
    >
      <div className="wrap">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SplitTextReveal
            text="From verified buyers"
            className="font-display text-[clamp(1.85rem,3.2vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink"
          />

          {count > 1 && (
            <div
              onMouseEnter={() => setPausedByHover(true)}
              onMouseLeave={() => setPausedByHover(false)}
              className="flex items-center gap-2.5"
            >
              <div
                role="tablist"
                aria-label="Select buyer review"
                className="liquid-pill inline-flex w-fit items-center gap-1 rounded-full p-1"
              >
                {reviews.map((rev, i) => {
                  const selected = i === safeIdx;
                  return (
                    <button
                      key={rev.review_id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setIdx(i)}
                      className={`btn-press relative inline-flex min-h-9.5 items-center rounded-full px-3.5 text-[13px] font-medium tabular-nums transition-colors ${
                        selected ? 'text-white' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="buyer-editorial-pill"
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-obsidian"
                        />
                      )}
                      <span className="relative z-10">0{i + 1}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setPausedByUser((p) => !p)}
                aria-label={pausedByUser ? 'Resume auto-rotating reviews' : 'Pause auto-rotating reviews'}
                aria-pressed={pausedByUser}
                className="btn-press flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-canvas text-ink hover:bg-surface-sunk"
              >
                {pausedByUser ? (
                  <Play className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                ) : (
                  <Pause className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* Hairline progress rail synced to the 6s rotation */}
        <div className="relative mt-10 h-px w-full overflow-hidden bg-black/12 sm:mt-12">
          {isAutoActive && (
            <motion.div
              key={`${safeIdx}-progress`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: AUTO_INTERVAL_MS / 1000, ease: 'linear' }}
              className="h-full w-full origin-left bg-obsidian"
            />
          )}
        </div>

        <div className="relative min-h-[240px] pt-10 sm:min-h-[260px] sm:pt-12">
          <AnimatePresence mode="popLayout">
            <motion.blockquote
              key={active.review_id}
              onMouseEnter={() => setPausedByHover(true)}
              onMouseLeave={() => setPausedByHover(false)}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="max-w-5xl"
            >
              <div
                className="flex items-center gap-1"
                aria-label={`${active.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4.5 w-4.5 ${
                      n <= active.rating ? 'fill-star text-star' : 'text-line-strong'
                    }`}
                  />
                ))}
              </div>

              <p className="mt-6 font-display text-[clamp(1.5rem,3.3vw,2.75rem)] font-medium leading-[1.2] tracking-[-0.03em] text-ink">
                &ldquo;{active.comment}&rdquo;
              </p>

              <footer className="mt-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-[16px] font-semibold text-ink">{active.full_name}</p>
                  <p className="text-[14px] text-ink-muted">{active.product_name}</p>
                </div>

                {matched && (
                  <Link
                    to={`/products/${matched.product_id}`}
                    className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-canvas px-5 text-[14px] font-medium text-ink hover:bg-obsidian hover:text-white"
                  >
                    <span>Inspect device</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
