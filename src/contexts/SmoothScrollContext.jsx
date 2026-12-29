import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/utils/animations';

const LenisContext = createContext({
  lenis: null,
  scrollTo: () => {},
  lockScroll: () => () => {},
});

export function LenisProvider({ children }) {
  const lenisRef = useRef(null);
  const [lenisInstance, setLenisInstance] = useState(null);
  const lockCountRef = useRef(0);
  const prevOverflowRef = useRef('');
  const location = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia('(pointer: fine)');

    let rafFn = null;

    const destroyLenis = () => {
      if (rafFn) {
        gsap.ticker.remove(rafFn);
        rafFn = null;
      }
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
        if (window.__siloLenis) delete window.__siloLenis;
        setLenisInstance(null);
      }
    };

    const syncLenis = () => {
      const shouldEnable = !motionMq.matches && pointerMq.matches;
      if (!shouldEnable) {
        destroyLenis();
        if (lockCountRef.current > 0) {
          document.body.style.overflow = 'hidden';
        }
        return;
      }
      if (lenisRef.current) return;

      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
      });
      lenisRef.current = lenis;
      window.__siloLenis = lenis;
      setLenisInstance(lenis);

      lenis.on('scroll', ScrollTrigger.update);
      rafFn = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(rafFn);
      gsap.ticker.lagSmoothing(0);

      if (lockCountRef.current > 0) {
        lenis.stop();
      } else {
        document.body.style.overflow = prevOverflowRef.current;
      }
    };

    syncLenis();
    motionMq.addEventListener('change', syncLenis);
    pointerMq.addEventListener('change', syncLenis);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      motionMq.removeEventListener('change', syncLenis);
      pointerMq.removeEventListener('change', syncLenis);
      destroyLenis();
      if (lockCountRef.current > 0) {
        document.body.style.overflow = prevOverflowRef.current;
      }
    };
  }, []);

  // Scroll to hash anchor or top on route change (skip when curtain transition handles reset while covered)
  useEffect(() => {
    if (window.__siloTransitionActive) {
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
      return;
    }
    const hash = location.hash ? location.hash.slice(1) : '';
    if (hash) {
      requestAnimationFrame(() => {
        const target = document.getElementById(hash);
        if (target) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(target, { offset: -80, immediate: true });
          } else {
            target.scrollIntoView({ behavior: 'auto' });
          }
        }
      });
    } else if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, [location.pathname, location.hash]);

  const scrollTo = useCallback((target, options = {}) => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, reduceMotion ? { ...options, immediate: true } : options);
      return;
    }
    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: 'auto' });
    } else if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'auto' });
    }
  }, []);

  // Ref-counted scroll lock safe for nested overlays
  const lockScroll = useCallback(() => {
    if (lockCountRef.current === 0) {
      prevOverflowRef.current = document.body.style.overflow;
      if (lenisRef.current) {
        lenisRef.current.stop();
      } else {
        document.body.style.overflow = 'hidden';
      }
    }
    lockCountRef.current += 1;

    let released = false;
    return () => {
      if (released) return;
      released = true;
      lockCountRef.current = Math.max(0, lockCountRef.current - 1);
      if (lockCountRef.current === 0) {
        if (lenisRef.current) {
          lenisRef.current.start();
        }
        document.body.style.overflow = prevOverflowRef.current;
      }
    };
  }, []);

  const value = useMemo(
    () => ({ lenis: lenisInstance, scrollTo, lockScroll }),
    [lenisInstance, scrollTo, lockScroll]
  );

  return <LenisContext.Provider value={value}>{children}</LenisContext.Provider>;
}

export function useLenisContext() {
  return useContext(LenisContext);
}
