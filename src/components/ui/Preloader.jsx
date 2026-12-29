import { useCallback, useEffect, useRef } from 'react';
import { gsap } from '../../lib/animations';
import { useLenisContext } from '../../context/LenisContext';
import { BrandMark } from './BrandMark';

const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function statusLabelFor(pct) {
  if (pct < 38) return 'Loading display type';
  if (pct < 78) return 'Preparing hardware field';
  if (pct < 100) return 'Syncing catalog';
  return 'Ready';
}

/**
 * Synced optical aperture curtain for Silo.
 * Aligns 1:1 with the Navbar Silo pill, Hero concentric drafting rings, and bottom wrap baseline.
 * At 100%, an SVG mask iris and a lockstep hairline aperture rim expand straight out from exact
 * viewport center while dispatching `silo:hero-reveal` so navbar, headline, and constellation
 * hairlines open as one continuous gesture.
 */
export function Preloader({ ready = true, onRevealStart, onComplete }) {
  const rootRef = useRef(null);
  const irisMaskRef = useRef(null);
  const irisMaskRectRef = useRef(null);
  const irisCoverRectRef = useRef(null);
  const irisHoleRef = useRef(null);
  const irisRimRef = useRef(null);
  const ringRef = useRef(null);
  const ringShellRef = useRef(null);
  const compassRef = useRef(null);
  const topBarRef = useRef(null);
  const bottomBarRef = useRef(null);
  const markWrapRef = useRef(null);
  const barRef = useRef(null);
  const countRef = useRef(null);
  const statusRef = useRef(null);
  const finishedRef = useRef(false);
  const revealingRef = useRef(false);
  const readyRef = useRef(ready);
  const proxyRef = useRef({ value: 0, hole: 0 });
  const tlRef = useRef(null);
  const holdRef = useRef(null);
  const { lockScroll } = useLenisContext();

  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  const finishImmediately = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    holdRef.current?.kill();
    tlRef.current?.kill();
    if (!revealingRef.current) {
      revealingRef.current = true;
      window.dispatchEvent(new Event('silo:hero-reveal'));
      onRevealStart?.();
    }
    onComplete?.();
  }, [onComplete, onRevealStart]);

  useEffect(() => {
    const unlock = lockScroll();
    return () => unlock();
  }, [lockScroll]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishImmediately();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishImmediately]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const syncCenter = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cx = (vw / 2).toFixed(1);
      const cy = (vh / 2).toFixed(1);
      const wStr = String(vw);
      const hStr = String(vh);
      if (irisMaskRef.current) {
        irisMaskRef.current.setAttribute('width', wStr);
        irisMaskRef.current.setAttribute('height', hStr);
      }
      if (irisMaskRectRef.current) {
        irisMaskRectRef.current.setAttribute('width', wStr);
        irisMaskRectRef.current.setAttribute('height', hStr);
      }
      if (irisCoverRectRef.current) {
        irisCoverRectRef.current.setAttribute('width', wStr);
        irisCoverRectRef.current.setAttribute('height', hStr);
      }
      if (irisHoleRef.current) {
        irisHoleRef.current.setAttribute('cx', cx);
        irisHoleRef.current.setAttribute('cy', cy);
      }
      if (irisRimRef.current) {
        irisRimRef.current.setAttribute('cx', cx);
        irisRimRef.current.setAttribute('cy', cy);
      }
    };

    syncCenter();
    window.addEventListener('resize', syncCenter, { passive: true });

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      if (countRef.current) countRef.current.textContent = '100';
      if (statusRef.current) statusRef.current.textContent = 'Ready';
      revealingRef.current = true;
      window.dispatchEvent(new Event('silo:hero-reveal'));
      onRevealStart?.();
      const tween = gsap.to(root, {
        autoAlpha: 0,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          if (!finishedRef.current) {
            finishedRef.current = true;
            onComplete?.();
          }
        },
      });
      return () => {
        window.removeEventListener('resize', syncCenter);
        tween.kill();
      };
    }

    if (ringRef.current) {
      gsap.set(ringRef.current, {
        strokeDasharray: RING_CIRCUMFERENCE,
        strokeDashoffset: RING_CIRCUMFERENCE,
      });
    }
    if (barRef.current) {
      gsap.set(barRef.current, { scaleX: 0, transformOrigin: 'left center' });
    }
    if (irisHoleRef.current) irisHoleRef.current.setAttribute('r', '0');
    if (irisRimRef.current) {
      irisRimRef.current.setAttribute('r', '0');
      irisRimRef.current.setAttribute('stroke-opacity', '0');
    }

    let cancelled = false;
    let lastInt = -1;
    let lastLabel = '';

    const applyProgress = (raw) => {
      const val = Math.max(0, Math.min(100, raw));
      const intVal = Math.round(val);
      if (intVal !== lastInt) {
        lastInt = intVal;
        if (countRef.current) {
          countRef.current.textContent = String(intVal).padStart(2, '0');
        }
      }
      const nextLabel = statusLabelFor(intVal);
      if (nextLabel !== lastLabel) {
        lastLabel = nextLabel;
        if (statusRef.current) {
          statusRef.current.textContent = nextLabel;
        }
      }
      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(
          RING_CIRCUMFERENCE * (1 - val / 100)
        );
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${val / 100})`;
      }
    };

    const runIrisExit = () => {
      if (cancelled || revealingRef.current) return;
      revealingRef.current = true;

      syncCenter();
      const maxR = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) * 0.56);
      const startR = RING_RADIUS * 0.72;
      proxyRef.current.hole = 0;

      const exitTl = gsap.timeline({
        onComplete: () => {
          if (!cancelled && !finishedRef.current) {
            finishedRef.current = true;
            onComplete?.();
          }
        },
      });
      tlRef.current = exitTl;

      // Step 1: Silo chamber settles cleanly and fades softly with micro blur (no ease-in lag)
      exitTl
        .to(
          markWrapRef.current,
          { scale: 1.04, duration: 0.1, ease: 'power2.out' },
          0
        )
        .to(
          markWrapRef.current,
          { scale: 0.92, autoAlpha: 0, filter: 'blur(2px)', duration: 0.24, ease: 'power2.out' },
          0.08
        )
        // Calibration dial ring hands off seamlessly into the lockstep SVG aperture rim
        .to(
          ringShellRef.current,
          { scale: 1.08, autoAlpha: 0, duration: 0.2, ease: 'power2.out' },
          0.08
        )
        // Spatially consistent chrome departure: top rises out, bottom drops out, compass expands
        .to(
          topBarRef.current,
          { autoAlpha: 0, y: -8, duration: 0.24, ease: 'power2.out' },
          0.06
        )
        .to(
          bottomBarRef.current,
          { autoAlpha: 0, y: 12, duration: 0.24, ease: 'power2.out' },
          0.06
        )
        .to(
          compassRef.current,
          { autoAlpha: 0, scale: 1.06, duration: 0.34, ease: 'power2.out' },
          0.06
        )
        // Step 2: Single lockstep iris + hairline rim wave outward
        .call(
          () => {
            if (!cancelled) {
              window.dispatchEvent(new Event('silo:hero-reveal'));
              onRevealStart?.();
            }
          },
          null,
          0.16
        )
        .to(
          proxyRef.current,
          {
            hole: maxR,
            duration: 0.76,
            ease: 'expo.inOut',
            onUpdate: () => {
              const r = proxyRef.current.hole;
              const p = Math.min(1, r / maxR);
              const easedR = r <= 0 ? 0 : Math.max(startR * Math.min(1, p * 4), r);
              const fadeIn = Math.min(1, p / 0.05);
              const fadeOut = Math.max(0, 1 - p * 1.04);
              const rimOpacity = 0.58 * fadeIn * fadeOut;
              if (irisHoleRef.current) {
                irisHoleRef.current.setAttribute('r', easedR.toFixed(1));
              }
              if (irisRimRef.current) {
                irisRimRef.current.setAttribute('r', easedR.toFixed(1));
                irisRimRef.current.setAttribute('stroke-opacity', rimOpacity.toFixed(3));
              }
            },
          },
          0.1
        );
    };

    const fontsGate = Promise.race([
      document.fonts?.ready || Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 480)),
    ]);

    // Crisp entrance for mark + counter
    gsap.fromTo(
      [markWrapRef.current, bottomBarRef.current],
      { y: 10, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.36,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform',
      }
    );

    const mainTl = gsap.timeline();
    tlRef.current = mainTl;

    // Fast, crisp initial roll 0 -> 82
    mainTl.to(proxyRef.current, {
      value: 82,
      duration: 0.72,
      ease: 'power2.out',
      onUpdate: () => applyProgress(proxyRef.current.value),
      onComplete: () => {
        if (cancelled) return;
        const finishRoll = () => {
          if (cancelled) return;
          const tailTween = gsap.to(proxyRef.current, {
            value: 100,
            duration: 0.22,
            ease: 'power3.out',
            onUpdate: () => applyProgress(proxyRef.current.value),
            onComplete: () => {
              if (cancelled) return;
              holdRef.current = gsap.delayedCall(0.09, runIrisExit);
            },
          });
          tlRef.current = tailTween;
        };

        const apiWait = readyRef.current
          ? Promise.resolve()
          : new Promise((resolve) => {
              let waited = 0;
              const check = () => {
                if (readyRef.current || waited >= 480 || cancelled) resolve();
                else {
                  waited += 40;
                  setTimeout(check, 40);
                }
              };
              check();
            });

        Promise.all([fontsGate, apiWait]).then(finishRoll);
      },
    });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', syncCenter);
      holdRef.current?.kill();
      tlRef.current?.kill();
    };
  }, [onComplete, onRevealStart]);

  return (
    <div
      ref={rootRef}
      data-surface-sample-ignore
      role="status"
      aria-live="polite"
      aria-label="Loading Silo"
      className="pointer-events-auto fixed inset-0 z-[260] flex flex-col justify-between text-white select-none"
    >
      {/* Pure-black shutter punched open by a lockstep SVG iris mask + hairline aperture rim */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          <mask id="silo-iris-mask" ref={irisMaskRef} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <rect ref={irisMaskRectRef} x="0" y="0" width="100%" height="100%" fill="#FFFFFF" />
            <circle ref={irisHoleRef} cx="50%" cy="50%" r="0" fill="#000000" />
          </mask>
        </defs>
        <rect
          ref={irisCoverRectRef}
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="#000000"
          mask="url(#silo-iris-mask)"
        />
        <circle
          ref={irisRimRef}
          cx="50%"
          cy="50%"
          r="0"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0"
          strokeWidth="1.25"
        />
      </svg>

      {/* Aligned concentric drafting compass rings — exact same geometry as ConstellationHero */}
      <div
        ref={compassRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 h-[min(78vw,720px)] w-[min(78vw,720px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="hero-compass-spin absolute left-1/2 top-1/2 h-[min(52vw,460px)] w-[min(52vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/[0.09]" />
      </div>

      {/* Top rail aligned 1:1 with the Navbar left Silo pill */}
      <div ref={topBarRef} className="relative z-10 wrap flex items-center justify-between pt-4">
        <div className="flex h-13 items-center gap-2 px-4.5 text-white/95">
          <BrandMark className="h-5 w-5" animate={false} />
          <span className="font-display text-[15.5px] font-semibold tracking-[-0.03em]">
            Silo
          </span>
        </div>

        <div className="flex h-13 items-center gap-3 px-2">
          <button
            type="button"
            onClick={finishImmediately}
            className="sr-only focus:not-sr-only focus:inline-flex focus:min-h-9 focus:items-center focus:rounded-full focus:border focus:border-white/30 focus:px-3.5 focus:text-[12px] focus:font-medium focus:text-white"
          >
            Skip intro
          </button>
        </div>
      </div>

      {/* Center optical calibration ring + live Silo mark (exact iris origin) */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6">
        <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
          <div ref={ringShellRef} className="pointer-events-none absolute inset-0">
            <svg
              viewBox="0 0 140 140"
              className="h-full w-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="70"
                cy="70"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
              />
              <circle
                ref={ringRef}
                cx="70"
                cy="70"
                r={RING_RADIUS}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <line x1="70" y1="2" x2="70" y2="7" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
              <line x1="70" y1="133" x2="70" y2="138" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
              <line x1="2" y1="70" x2="7" y2="70" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
              <line x1="133" y1="70" x2="138" y2="70" stroke="rgba(255,255,255,0.34)" strokeWidth="1" />
            </svg>
          </div>

          <div ref={markWrapRef} className="flex items-center justify-center">
            <BrandMark className="h-14 w-14 text-white sm:h-16 sm:w-16" animate />
          </div>
        </div>
      </div>

      {/* Bottom counter aligned to the exact same wrap baseline as ConstellationHero */}
      <div ref={bottomBarRef} className="relative z-10 pb-7 sm:pb-7 lg:pb-8">
        <div className="wrap flex items-end justify-between gap-6">
          <div className="overflow-hidden">
            <div className="flex items-baseline gap-1.5 font-display leading-[0.88] tracking-[-0.04em] tabular-nums">
              <span ref={countRef} className="text-[clamp(4rem,10.5vw,8rem)] font-semibold text-white">
                00
              </span>
              <span className="text-[clamp(1.25rem,2.4vw,2rem)] font-medium text-white/45">
                %
              </span>
            </div>
          </div>

          <div className="pb-2 text-right">
            <p ref={statusRef} className="text-[13px] font-medium text-white/65 sm:text-[14px]">
              Loading display type
            </p>
          </div>
        </div>

        {/* Edge-to-edge calibration hairline */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[1.5px] bg-white/12">
          <div ref={barRef} className="h-full w-full origin-left bg-white" />
        </div>
      </div>
    </div>
  );
}
