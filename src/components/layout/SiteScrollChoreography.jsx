import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, prefersReducedMotion, safeScrollReveal } from '@/utils/animations';

const REVEAL_SELECTOR = [
  'main section:not([data-no-scroll-reveal])',
  'main [data-scroll-reveal]',
].join(', ');

const PARALLAX_SELECTOR = 'main [data-scroll-parallax]';

/**
 * Site-wide, zero-leak scroll reveal & subtle scroll-linked parallax engine.
 * - Uses safeScrollReveal so elements never stay stranded at opacity: 0 on fast jumps or reloads.
 * - Observes async/API-mounted sections via rAF-debounced MutationObserver.
 * - Fully gated by prefers-reduced-motion: reduce.
 */
export function SiteScrollChoreography() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return undefined;

    const cleanups = [];
    const seenReveal = new WeakSet();
    const seenParallax = new WeakSet();
    let rafId = null;

    const scan = () => {
      const main = document.querySelector('main');
      if (!main) return;

      const revealEls = main.querySelectorAll(REVEAL_SELECTOR);
      const vh = window.innerHeight || 900;

      revealEls.forEach((el) => {
        if (seenReveal.has(el) || el.dataset.siloRevealed === 'true') return;
        // Skip tiny elements, nested elements inside an already queued section, or sections already in view
        const rect = el.getBoundingClientRect();
        if (rect.height < 40) return;
        if (el.matches('section') && el.parentElement?.closest('section:not([data-no-scroll-reveal])')) {
          return;
        }
        seenReveal.add(el);

        if (rect.top < vh * 0.9) {
          el.dataset.siloRevealed = 'true';
          return;
        }

        const cleanup = safeScrollReveal(
          el,
          { opacity: 0, y: 26, scale: 0.985 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.72,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity,visibility',
          },
          { trigger: el, start: 'top 88%' }
        );
        cleanups.push(cleanup);
      });

      const parallaxEls = main.querySelectorAll(PARALLAX_SELECTOR);
      parallaxEls.forEach((el) => {
        if (seenParallax.has(el)) return;
        seenParallax.add(el);
        const shift = Number(el.getAttribute('data-scroll-parallax')) || 28;
        const trigger = el.closest('[data-scroll-parallax-root]') || el.parentElement || el;
        const tween = gsap.fromTo(
          el,
          { y: -shift * 0.5 },
          {
            y: shift * 0.5,
            ease: 'none',
            scrollTrigger: {
              trigger,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
        cleanups.push(() => tween.kill());
      });
    };

    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        scan();
        ScrollTrigger.refresh();
      });
    };

    // Initial scan after route transition paints
    const initTimer = window.setTimeout(scheduleScan, 180);

    const main = document.querySelector('main');
    const mo =
      main && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(scheduleScan)
        : null;
    mo?.observe(main, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(initTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      mo?.disconnect();
      cleanups.forEach((fn) => fn?.());
    };
  }, [pathname, search]);

  return null;
}
