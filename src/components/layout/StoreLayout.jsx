import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { Header } from '@/components/layout/SiteHeader';
import { Footer } from '@/components/layout/SiteFooter';
import { BackToTop } from '@/components/ui/BackToTopButton';
import { SiteScrollChoreography } from '@/components/layout/SiteScrollChoreography';

const FULL_BLEED_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/reset-password']);

function BackBar({ fallback = '/' }) {
  const navigate = useTransitionNavigate();
  const reduceMotion = useReducedMotion();

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <div className="no-print wrap grid h-18 grid-cols-3 items-center pt-2 sm:h-20">
      <div className="justify-self-start">
        <motion.button
          type="button"
          onClick={handleBack}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.94 }}
          transition={SPRING_GLASS_BOUNCE}
          className="liquid-pill inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-white/80"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Back</span>
        </motion.button>
      </div>

      <Link
        to="/"
        aria-label="Silo home"
        className="brand-mark-trigger btn-press inline-flex min-h-10 items-center gap-2 justify-self-center text-ink"
      >
        <BrandMark className="h-5.5 w-5.5" />
        <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">Silo</span>
      </Link>

      <span aria-hidden="true" />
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
      <SiteScrollChoreography />
      {showHeader && <Header />}
      {!showHeader && showBackBar && <BackBar fallback={backFallback} />}
      <main
        id="main-content"
        data-route-scene
        className={`flex-1 ${fullBleed ? '' : 'pt-4 sm:pt-20'} ${showFooter || FULL_BLEED_PATHS.has(pathname) ? '' : 'pb-12 sm:pb-14'}`}
      >
        <motion.div
          key={pathname === '/login' || pathname === '/register' ? '/auth' : pathname}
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
