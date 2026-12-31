import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Grid2X2, Pause, Play, X } from 'lucide-react';
import { EASE_OUT } from '@/utils/animations';
import { useLenisContext } from '@/contexts/SmoothScrollContext';

const TOKENS = [
  { name: 'Canvas', token: '--color-canvas', hex: '#EDEDEF' },
  { name: 'Surface', token: '--color-surface', hex: '#F6F6F8' },
  { name: 'Tray', token: '--color-surface-sunk', hex: '#E3E3E7' },
  { name: 'Obsidian', token: '--color-obsidian', hex: '#08080A' },
  { name: 'Ink', token: '--color-ink', hex: '#0C0C0E' },
  { name: 'Signal Blue', token: '--color-brand', hex: '#0066CC' },
];

const STACK = [
  { label: 'Frontend', value: 'React 19.3 · Vite 8.4 · Tailwind CSS v4' },
  { label: 'Motion', value: 'GSAP 3.15 · Lenis · Motion 15 · View Transitions' },
  { label: 'Backend', value: 'Core PHP 8.5 · PostgreSQL (42 tables)' },
  { label: 'Catalog', value: '29 unique SKUs · 83 studio WebP cutouts' },
];

export function CraftSpecDrawer({
  open,
  onClose,
  showGrid,
  onToggleGrid,
  forceReducedMotion,
  onToggleReducedMotion,
}) {
  const panelRef = useRef(null);
  const closeBtnRef = useRef(null);
  const sysReduce = useReducedMotion();
  const { lockScroll } = useLenisContext();
  const reduced = Boolean(sysReduce || forceReducedMotion);

  useEffect(() => {
    if (!open) return undefined;
    const releaseScroll = lockScroll();
    const raf = requestAnimationFrame(() => closeBtnRef.current?.focus());

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return e.preventDefault();
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !panelRef.current.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      releaseScroll();
    };
  }, [open, onClose, lockScroll]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="no-print fixed inset-0 z-[9400] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="craft-spec-title"
          data-surface-sample-ignore
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.08 : 0.2, ease: EASE_OUT }}
            onClick={onClose}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />

          <motion.aside
            ref={panelRef}
            data-lenis-prevent
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: reduced ? 0.08 : 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="relative flex h-full w-full max-w-[420px] flex-col overflow-y-auto border-l border-white/12 bg-obsidian text-white shadow-(--shadow-drawer)"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/12 p-6">
              <div>
                <p className="text-[12px] font-medium text-white/60">Portfolio inspection</p>
                <h2
                  id="craft-spec-title"
                  className="mt-1 font-display text-[22px] font-semibold tracking-[-0.03em] text-white"
                >
                  Craft spec
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close craft spec drawer"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/18 text-white/80 transition-colors hover:border-white/40 hover:text-white"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 p-5 sm:p-6">
              <section aria-labelledby="craft-controls-heading">
                <h3
                  id="craft-controls-heading"
                  className="text-[12px] font-semibold text-white/65"
                >
                  Live reviewer toggles
                </h3>
                <div className="mt-3 space-y-2.5">
                  <button
                    type="button"
                    aria-pressed={showGrid}
                    onClick={onToggleGrid}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-card border px-4 py-3 text-left text-[14px] transition-colors ${
                      showGrid
                        ? 'border-white bg-white text-ink'
                        : 'border-white/14 bg-white/[0.03] text-white hover:border-white/30'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      <Grid2X2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      12-column Swiss grid
                    </span>
                    <span className="text-[12px] tabular-nums opacity-75">
                      {showGrid ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={forceReducedMotion}
                    onClick={onToggleReducedMotion}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-card border px-4 py-3 text-left text-[14px] transition-colors ${
                      forceReducedMotion
                        ? 'border-white bg-white text-ink'
                        : 'border-white/14 bg-white/[0.03] text-white hover:border-white/30'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      {forceReducedMotion ? (
                        <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      )}
                      Preview reduced motion
                    </span>
                    <span className="text-[12px] tabular-nums opacity-75">
                      {forceReducedMotion ? 'Active' : sysReduce ? 'OS on' : 'Off'}
                    </span>
                  </button>
                </div>
              </section>

              <section aria-labelledby="craft-tokens-heading">
                <h3
                  id="craft-tokens-heading"
                  className="text-[12px] font-semibold text-white/65"
                >
                  Surface &amp; accent tokens
                </h3>
                <ul className="mt-3 grid grid-cols-2 gap-2.5">
                  {TOKENS.map((item) => (
                    <li
                      key={item.token}
                      className="flex items-center gap-3 rounded-card border border-white/10 bg-white/[0.025] p-3"
                    >
                      <span
                        className="h-7 w-7 shrink-0 rounded-full border border-white/20"
                        style={{ backgroundColor: item.hex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-white">{item.name}</p>
                        <p className="text-[11px] text-white/60 tabular-nums">{item.hex}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="craft-stack-heading">
                <h3
                  id="craft-stack-heading"
                  className="text-[12px] font-semibold text-white/65"
                >
                  Verified architecture
                </h3>
                <dl className="mt-3 divide-y divide-white/10 rounded-card border border-white/10 bg-white/[0.025] px-4 text-[13px]">
                  {STACK.map((row) => (
                    <div key={row.label} className="flex flex-col gap-0.5 py-3">
                      <dt className="text-[12px] text-white/60">{row.label}</dt>
                      <dd className="font-medium text-white">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-card border border-white/10 bg-white/[0.025] p-4 text-[13px] leading-relaxed text-white/70">
                <p className="font-semibold text-white">Typography</p>
                <p className="mt-1">
                  <span className="font-display text-white">General Sans</span> for display headings,{' '}
                  <span className="text-white tabular-nums">Geist</span> with{' '}
                  <code className="text-[12px] text-white/85">tabular-nums</code> for INR prices,
                  HSN codes, EMI math, and IMEI digits.
                </p>
                <p className="mt-3 text-[12px] text-white/60">
                  Demo storefront note: checkout, seller GSTIN, and EMI estimates are simulated for
                  portfolio demonstration. Scale comparator uses verified display diagonals only.
                </p>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
