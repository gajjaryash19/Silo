import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap } from '@/utils/animations';
import { BrandMark } from '@/components/ui/BrandMark';

const RouteTransitionContext = createContext({
  transitionTo: () => {},
  isTransitioning: () => false,
});

// Signature Silo architectural timing (single monolithic obsidian shutter — zero double edge)
const COVER_PLATE_DURATION = 0.4;
const MIN_HOLD_MS = 100;
const REVEAL_PLATE_DURATION = 0.46;
const POPSTATE_REVEAL_DURATION = 0.4;
const REDUCED_FADE_DURATION = 0.18;
const SUSPENSE_WAIT_CAP_MS = 520;

function getDestinationLabel(pathname = '/') {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'Silo';
  if (clean === '/products') return 'Catalog';
  if (/^\/products\/[^/]+$/.test(clean)) return 'Device';
  if (clean === '/cart') return 'Shopping bag';
  if (clean === '/checkout') return 'Checkout';
  if (/^\/checkout\/success\//.test(clean)) return 'Order confirmed';
  if (/^\/orders\/[^/]+\/invoice$/.test(clean)) return 'Invoice';
  if (clean === '/profile') return 'Account';
  if (clean === '/policies') return 'Policies';
  if (clean === '/login') return 'Sign in';
  if (clean === '/register') return 'Create account';
  if (clean === '/forgot-password') return 'Recover access';
  if (clean === '/reset-password') return 'Reset password';
  if (clean === '/admin') return 'Admin';
  if (clean.startsWith('/admin/products')) return 'Products';
  if (clean.startsWith('/admin/orders')) return 'Orders';
  if (clean.startsWith('/admin/returns')) return 'Returns';
  if (clean.startsWith('/admin/users')) return 'Users';
  if (clean.startsWith('/admin/brands')) return 'Brands';
  if (clean.startsWith('/admin/categories')) return 'Categories';
  if (clean.startsWith('/admin/reviews')) return 'Reviews';
  if (clean.startsWith('/admin/settings')) return 'Settings';
  return 'Silo';
}

function isReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function resolveTarget(to, currentLocation) {
  if (typeof to === 'number') return { isDelta: true, delta: to };
  if (typeof to === 'string') {
    const url = new URL(to, window.location.origin);
    return {
      isDelta: false,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      full: `${url.pathname}${url.search}${url.hash}`,
    };
  }
  const pathname = to?.pathname ?? currentLocation.pathname;
  const search = to?.search ?? '';
  const hash = to?.hash ?? '';
  return {
    isDelta: false,
    pathname,
    search,
    hash,
    full: `${pathname}${search}${hash}`,
  };
}

function getSceneEls() {
  return Array.from(document.querySelectorAll('[data-route-scene]'));
}

function scrollPageToTarget(hash) {
  const lenis = window.__siloLenis;
  if (hash) {
    const el = document.getElementById(hash.slice(1));
    if (el) {
      if (lenis) lenis.scrollTo(el, { offset: -80, immediate: true });
      else el.scrollIntoView({ behavior: 'auto' });
      return;
    }
  }
  if (lenis) lenis.scrollTo(0, { immediate: true });
  else window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
}

function waitForSuspenseSettlement(minHoldMs = MIN_HOLD_MS, capMs = SUSPENSE_WAIT_CAP_MS) {
  return new Promise((resolve) => {
    const start = performance.now();
    const check = () => {
      const elapsed = performance.now() - start;
      const loading = document.querySelector('[data-silo-route-loading]');
      if ((elapsed >= minHoldMs && !loading) || elapsed >= capMs) {
        resolve();
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(() => requestAnimationFrame(check));
  });
}

function announceAndFocus() {
  const h1 = document.querySelector('main h1');
  if (h1 instanceof HTMLElement) {
    const prevTabIndex = h1.getAttribute('tabindex');
    h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
    if (prevTabIndex === null) {
      h1.addEventListener('blur', () => h1.removeAttribute('tabindex'), { once: true });
    }
  }
  const announcer = document.getElementById('route-announcer');
  if (announcer) {
    announcer.textContent = h1?.textContent?.trim() || document.title;
  }
}

export function RouteTransitionProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const scrimRef = useRef(null);
  const curtainRef = useRef(null);
  const contentRef = useRef(null);
  const markRef = useRef(null);
  const titleRef = useRef(null);
  const railRef = useRef(null);
  const announcerRef = useRef(null);

  const busyRef = useRef(false);
  const phaseRef = useRef('idle');
  const internalNavRef = useRef(false);
  const pendingRef = useRef(null);
  const activeTlRef = useRef(null);
  const prevPathRef = useRef(location.pathname);
  const locationRef = useRef(location);
  locationRef.current = location;

  const setPhase = useCallback((phase) => {
    phaseRef.current = phase;
    if (curtainRef.current) {
      curtainRef.current.dataset.transitionPhase = phase;
    }
    if (typeof window !== 'undefined') {
      window.__siloTransitionActive = phase !== 'idle';
      window.__siloTransitionPhase = phase;
    }
  }, []);

  const setTitleText = useCallback((pathname) => {
    if (titleRef.current) {
      titleRef.current.textContent = getDestinationLabel(pathname);
    }
  }, []);

  const resetIdle = useCallback(() => {
    const scrim = scrimRef.current;
    const curtain = curtainRef.current;
    const content = contentRef.current;
    const mark = markRef.current;
    const title = titleRef.current;
    const rail = railRef.current;

    if (scrim) gsap.set(scrim, { opacity: 0, visibility: 'hidden', pointerEvents: 'none' });
    if (curtain) {
      gsap.set(curtain, {
        y: 0,
        yPercent: 100,
        opacity: 1,
        visibility: 'hidden',
        pointerEvents: 'none',
      });
    }
    if (content) gsap.set(content, { opacity: 1 });
    if (mark) gsap.set(mark, { opacity: 0, scale: 0.9, y: 10 });
    if (title) gsap.set(title, { yPercent: 112, rotateZ: 1.4, opacity: 1 });
    if (rail) gsap.set(rail, { scaleX: 0, transformOrigin: 'left center' });

    const scenes = getSceneEls();
    if (scenes.length > 0) {
      gsap.set(scenes, { clearProps: 'transform,transformOrigin,opacity' });
    }
    setPhase('idle');
  }, [setPhase]);

  useLayoutEffect(() => {
    resetIdle();
    return () => {
      activeTlRef.current?.kill();
      activeTlRef.current = null;
      if (typeof window !== 'undefined') {
        window.__siloTransitionActive = false;
      }
    };
  }, [resetIdle]);

  const runReveal = useCallback(
    (duration = REVEAL_PLATE_DURATION, reduced = isReducedMotion(), fromPopstate = false) =>
      new Promise((resolve) => {
        const scrim = scrimRef.current;
        const curtain = curtainRef.current;
        const mark = markRef.current;
        const title = titleRef.current;
        const rail = railRef.current;
        if (!curtain) {
          resolve();
          return;
        }
        setPhase('revealing');

        const incomingScenes = getSceneEls();
        const originY = `${Math.round(window.scrollY + window.innerHeight * 0.5)}px`;

        const tl = gsap.timeline({
          onComplete: () => {
            resetIdle();
            announceAndFocus();
            resolve();
          },
        });
        activeTlRef.current = tl;

        if (reduced) {
          if (scrim) gsap.set(scrim, { opacity: 0, visibility: 'hidden' });
          tl.to(curtain, { opacity: 0, duration: REDUCED_FADE_DURATION, ease: 'power2.out' });
          return;
        }

        // Release scrim behind the lifting monolithic obsidian shutter
        if (scrim) {
          tl.to(scrim, { opacity: 0, duration: duration * 0.65, ease: 'power2.out' }, 0.06);
        }

        // Title & mark exit FASTER than the shutter (multi-plane optical parallax)
        if (rail) {
          tl.to(rail, { scaleX: 1, duration: 0.14, ease: 'power2.out' }, 0);
        }
        if (title) {
          tl.to(
            title,
            { yPercent: -118, rotateZ: -1, duration: 0.26, ease: 'power3.in' },
            0
          );
        }
        if (mark) {
          tl.to(
            mark,
            { opacity: 0, scale: 0.92, y: -12, duration: 0.2, ease: 'power2.in' },
            0.02
          );
        }

        // Single clean obsidian plate lift (rounded bottom lip trails upward smoothly)
        tl.fromTo(
          curtain,
          { y: 0, yPercent: 0, visibility: 'visible' },
          { yPercent: -100, duration, ease: 'silo-curtain' },
          0.06
        );

        // Incoming scene glides smoothly forward into focus simultaneously underneath the lifting plate
        if (incomingScenes.length > 0) {
          tl.fromTo(
            incomingScenes,
            fromPopstate
              ? { scale: 0.976, y: -18, transformOrigin: `50% ${originY}` }
              : { scale: 1.03, y: 24, transformOrigin: `50% ${originY}` },
            {
              scale: 1,
              y: 0,
              duration: duration + 0.2,
              ease: 'silo-reveal',
              clearProps: 'transform,transformOrigin',
            },
            0.06
          );
        }
      }),
    [resetIdle, setPhase]
  );

  const transitionTo = useCallback(
    (to, options = {}) => {
      if (typeof window === 'undefined') return;
      const current = locationRef.current;
      const target = resolveTarget(to, current);

      // Same-pathname query/hash updates stay immediate with zero full-screen shutter
      if (!target.isDelta && target.pathname === current.pathname) {
        if (target.search !== current.search || target.hash !== current.hash || options.state) {
          navigate(target.full, options);
        }
        return;
      }

      // Chained guard redirect WHILE curtain is fully closed ('swapping') -> swap & re-title silently behind cover!
      if (busyRef.current && phaseRef.current === 'swapping') {
        if (target.isDelta) {
          navigate(target.delta);
        } else {
          setTitleText(target.pathname);
          navigate(target.full, options);
          prevPathRef.current = target.pathname;
        }
        return;
      }

      // Queue rapid clicks mid-cover or mid-reveal so nothing drops or snaps
      if (busyRef.current) {
        pendingRef.current = { to, options };
        return;
      }

      const scrim = scrimRef.current;
      const curtain = curtainRef.current;
      const mark = markRef.current;
      const title = titleRef.current;
      const rail = railRef.current;
      if (!curtain) {
        navigate(to, options);
        return;
      }

      busyRef.current = true;
      internalNavRef.current = true;
      const reduced = isReducedMotion();
      activeTlRef.current?.kill();
      setPhase('covering');

      if (!target.isDelta) {
        setTitleText(target.pathname);
      } else {
        if (titleRef.current) titleRef.current.textContent = 'Silo';
      }

      gsap.set(curtain, {
        visibility: 'visible',
        pointerEvents: 'auto',
      });

      const performSwapAndReveal = async () => {
        setPhase('swapping');
        if (target.isDelta) {
          navigate(target.delta);
        } else {
          navigate(target.full, options);
        }
        await waitForSuspenseSettlement(reduced ? 30 : MIN_HOLD_MS);
        if (!target.isDelta) {
          scrollPageToTarget(target.hash);
          await new Promise((r) => requestAnimationFrame(r));
          prevPathRef.current = target.pathname;
        }
        await runReveal(REVEAL_PLATE_DURATION, reduced, false);
        busyRef.current = false;
        internalNavRef.current = false;

        if (pendingRef.current) {
          const next = pendingRef.current;
          pendingRef.current = null;
          transitionTo(next.to, next.options);
        }
      };

      const tl = gsap.timeline({
        onComplete: () => {
          performSwapAndReveal();
        },
      });
      activeTlRef.current = tl;

      if (reduced) {
        if (scrim) gsap.set(scrim, { opacity: 0, visibility: 'hidden' });
        gsap.set(curtain, { y: 0, yPercent: 0, opacity: 0 });
        if (mark) gsap.set(mark, { opacity: 0 });
        if (title) gsap.set(title, { opacity: 0 });
        tl.to(curtain, { opacity: 1, duration: REDUCED_FADE_DURATION, ease: 'power2.out' });
        return;
      }

      const outgoingScenes = getSceneEls();
      const originY = `${Math.round(window.scrollY + window.innerHeight * 0.5)}px`;

      // Outgoing scene recedes into depth behind a dark optical scrim
      if (scrim) {
        gsap.set(scrim, { opacity: 0, visibility: 'visible', pointerEvents: 'auto' });
        tl.to(scrim, { opacity: 1, duration: COVER_PLATE_DURATION, ease: 'power2.inOut' }, 0);
      }
      if (outgoingScenes.length > 0) {
        tl.fromTo(
          outgoingScenes,
          { scale: 1, y: 0, transformOrigin: `50% ${originY}` },
          {
            scale: 0.96,
            y: -32,
            duration: COVER_PLATE_DURATION,
            ease: 'silo-curtain',
          },
          0
        );
      }

      // Single pure obsidian shutter rises smoothly from bottom on GPU translateY
      gsap.set(curtain, { y: 0, yPercent: 100, opacity: 1 });
      if (mark) gsap.set(mark, { opacity: 0, scale: 0.9, y: 10 });
      if (title) gsap.set(title, { yPercent: 112, rotateZ: 1.4, transformOrigin: '0% 100%', opacity: 1 });
      if (rail) gsap.set(rail, { scaleX: 0, transformOrigin: 'left center' });

      tl.to(
        curtain,
        { yPercent: 0, duration: COVER_PLATE_DURATION, ease: 'silo-curtain' },
        0
      );

      // Masked destination keynote typography & datum hairline settle inside the obsidian shutter
      if (mark) {
        tl.to(
          mark,
          { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: 'silo-reveal' },
          0.11
        );
      }
      if (title) {
        tl.to(
          title,
          { yPercent: 0, rotateZ: 0, duration: 0.38, ease: 'silo-reveal' },
          0.09
        );
      }
      if (rail) {
        tl.to(
          rail,
          { scaleX: 0.64, duration: COVER_PLATE_DURATION - 0.06, ease: 'power2.inOut' },
          0.04
        );
      }
    },
    [navigate, runReveal, setPhase, setTitleText]
  );

  // Browser Back / Forward (popstate) -> crisp multi-plane reveal wipe (no hard cut)
  useLayoutEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = location.pathname;
    if (prev === location.pathname) return;
    if (internalNavRef.current || busyRef.current) return;

    const curtain = curtainRef.current;
    if (!curtain) return;
    busyRef.current = true;
    const reduced = isReducedMotion();
    setTitleText(location.pathname);

    if (reduced) {
      gsap.set(curtain, {
        y: 0,
        yPercent: 0,
        opacity: 0.92,
        visibility: 'visible',
        pointerEvents: 'none',
      });
    } else {
      gsap.set(curtain, {
        y: 0,
        yPercent: 0,
        opacity: 1,
        visibility: 'visible',
        pointerEvents: 'none',
      });
      if (markRef.current) gsap.set(markRef.current, { opacity: 0 });
      if (titleRef.current) gsap.set(titleRef.current, { yPercent: 0, rotateZ: 0, opacity: 1 });
      if (railRef.current) gsap.set(railRef.current, { scaleX: 0.72, transformOrigin: 'left center' });
    }
    scrollPageToTarget(location.hash);

    requestAnimationFrame(() => {
      runReveal(POPSTATE_REVEAL_DURATION, reduced, true).then(() => {
        busyRef.current = false;
      });
    });
  }, [location.pathname, location.hash, runReveal, setTitleText]);

  // Capture-phase interceptor fires BEFORE React Router's #root-delegated <Link> handler
  useEffect(() => {
    const onDocumentClick = (e) => {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.hasAttribute('download') || anchor.hasAttribute('data-no-transition')) return;
      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      let url;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === locationRef.current.pathname) return;

      e.preventDefault();
      transitionTo(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener('click', onDocumentClick, true);
    return () => document.removeEventListener('click', onDocumentClick, true);
  }, [transitionTo]);

  const value = useMemo(
    () => ({
      transitionTo,
      isTransitioning: () => busyRef.current,
    }),
    [transitionTo]
  );

  return (
    <RouteTransitionContext.Provider value={value}>
      {children}

      {/* Optical depth dimming scrim behind the rising shutter plates */}
      <div
        ref={scrimRef}
        data-surface-sample-ignore
        aria-hidden="true"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        className="no-print fixed inset-0 z-[9490] bg-black/50"
      />

      {/* Single monolithic obsidian stage shutter carrying masked keynote destination typography */}
      <div
        id="transition-curtain"
        ref={curtainRef}
        data-transition-phase="idle"
        data-surface-sample-ignore
        aria-hidden="true"
        style={{
          visibility: 'hidden',
          pointerEvents: 'none',
        }}
        className="no-print fixed inset-x-0 -top-10 -bottom-10 z-[9500] overflow-hidden rounded-[36px] bg-obsidian text-white lg:rounded-[44px]"
      >
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 6%, rgba(255,255,255,0.34) 50%, transparent 94%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, transparent 8%, rgba(255,255,255,0.32) 50%, transparent 92%)',
          }}
        />

        {/* Viewport-matched inner stage (cancels -top-10 / -bottom-10 overhang) */}
        <div className="absolute inset-x-0 top-10 bottom-10 flex items-center justify-center">
          {/* Quiet architectural framing rules matching Silo hardware geometry */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-[max(1.5rem,6vw)] hidden w-px bg-white/[0.045] sm:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-[max(1.5rem,6vw)] hidden w-px bg-white/[0.045] sm:block"
          />

          <div ref={contentRef} className="relative flex flex-col items-center px-10 text-center">
            <div className="flex items-center gap-5 sm:gap-6">
              <div ref={markRef} className="flex items-center gap-5 opacity-0 sm:gap-6">
                <BrandMark className="h-6 w-6 text-white sm:h-7 sm:w-7" animate={false} />
                <span className="h-6 w-px bg-white/22 sm:h-8" />
              </div>

              <span className="silo-line-mask block">
                <span
                  ref={titleRef}
                  className="block pr-[0.06em] font-display text-[clamp(2.1rem,5.4vw,4.6rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-white"
                >
                  Silo
                </span>
              </span>
            </div>

            {/* Precision optical datum hairline synced to cover -> swap -> reveal */}
            <div className="mt-7 h-px w-[min(68vw,340px)] overflow-hidden bg-white/14">
              <div
                ref={railRef}
                className="h-full w-full origin-left bg-white"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Screen-reader live announcer for completed route transitions */}
      <div id="route-announcer" ref={announcerRef} aria-live="polite" className="sr-only" />
    </RouteTransitionContext.Provider>
  );
}

export function useRouteTransition() {
  return useContext(RouteTransitionContext);
}

/**
 * Drop-in animated replacement for React Router's useNavigate().
 */
export function useTransitionNavigate() {
  const { transitionTo } = useRouteTransition();
  return transitionTo;
}

/**
 * Drop-in animated replacement for React Router's <Navigate />.
 * Avoids hard instant redirects by routing through the multi-plane shutter transition.
 */
export function AnimatedRedirect({ to, replace = true, state }) {
  const { transitionTo } = useRouteTransition();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    transitionTo(to, { replace, state });
  }, [to, replace, state, transitionTo]);

  return (
    <div
      data-silo-route-loading
      aria-busy="true"
      className="min-h-dvh w-full bg-canvas"
    />
  );
}
