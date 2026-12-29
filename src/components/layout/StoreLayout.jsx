import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING_GLASS_CARD } from '@/utils/animations';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { Header } from '@/components/layout/SiteHeader';
import { Footer } from '@/components/layout/SiteFooter';
import { BackToTop } from '@/components/ui/BackToTopButton';
import { SiteScrollChoreography } from '@/components/layout/SiteScrollChoreography';

const FULL_BLEED_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

function BackBar({ fallback = '/' }) {
  const navigate = useTransitionNavigate();

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-black/[0.06] bg-canvas/85 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBack}
          className="btn-press inline-flex min-h-10 items-center gap-2 rounded-full border border-black/10 bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:border-black/25 hover:bg-surface"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Back</span>
        </button>

        <Link
          to="/"
          aria-label="Silo home"
          className="brand-mark-trigger btn-press inline-flex min-h-10 items-center gap-2 text-ink"
        >
          <BrandMark className="h-5.5 w-5.5" />
          <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>
      </div>
    </header>
  );
}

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

    let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    const update = () => {
      if (!barRef.current) return;
      const pct = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
      barRef.current.style.transform = `scaleX(${pct})`;
    };

    const measure = () => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      update();
    };

    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(document.documentElement);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', measure);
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

export function StoreLayout({
  showHeader = true,
  showBackBar = false,
  backFallback = '/',
  showFooter = true,
  allowMiniCart = false,
}) {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const fullBleed = FULL_BLEED_PATHS.has(pathname) || !showHeader || showBackBar;
  // Let "/" play its own instant hero opening choreography; animate subsequent route switches.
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
      <SiteScrollChoreography />
      {showHeader && <Header />}
      {!showHeader && showBackBar && <BackBar fallback={backFallback} />}
      <main
        id="main-content"
        data-route-scene
        className={`flex-1 ${fullBleed ? '' : 'pt-4 sm:pt-20'} ${showFooter ? '' : 'pb-12 sm:pb-14'}`}
      >
        <motion.div
          key={pathname}
          initial={animateEnter ? { opacity: 0, y: 18, scale: 0.99 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            reduceMotion
              ? { duration: 0.16 }
              : { ...SPRING_GLASS_CARD, delay: animateEnter ? 0.03 : 0 }
          }
          className="h-full"
        >
          <Outlet />
        </motion.div>
      </main>
      {showFooter && (
        <div data-route-scene>
          <Footer />
        </div>
      )}
      {showFooter && <BackToTop />}
    </div>
  );
}
