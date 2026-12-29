import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING_PAGE } from '../../lib/animations';
import { Header } from './Header';
import { Footer } from './Footer';
import { BackToTop } from '../ui/BackToTop';
import { MiniCartDrawer } from './MiniCartDrawer';

const FULL_BLEED_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

function ScrollProgressRail() {
  const barRef = useRef(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      (window.CSS && typeof CSS.supports === 'function' && CSS.supports('animation-timeline', 'scroll()')) ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const update = () => {
      if (!barRef.current) return;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
      barRef.current.style.transform = `scaleX(${pct})`;
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      data-surface-sample-ignore
      className="no-print pointer-events-none fixed inset-x-0 top-0 z-145 h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="scroll-progress-bar h-full w-full origin-left bg-brand/75"
      />
    </div>
  );
}

export function StoreLayout() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const fullBleed = FULL_BLEED_PATHS.has(pathname);
  // Keep initial "/" load instant for the synced Preloader iris reveal; animate subsequent route switches.
  const isInitialHomeRef = useRef(pathname === '/');
  const animateEnter = !reduceMotion && !(isInitialHomeRef.current && pathname === '/');

  useEffect(() => {
    if (pathname !== '/') {
      isInitialHomeRef.current = false;
    }
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <ScrollProgressRail />
      <Header />
      <main id="main-content" className={`flex-1 ${fullBleed ? '' : 'pt-4 sm:pt-20'}`}>
        <motion.div
          key={pathname}
          initial={animateEnter ? { opacity: 0, y: 12, scale: 0.994 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={reduceMotion ? { duration: 0.14 } : SPRING_PAGE}
          className="h-full"
        >
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <MiniCartDrawer />
      <BackToTop />
    </div>
  );
}
