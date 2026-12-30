import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, prefersReducedMotion, safeScrollReveal } from '@/utils/animations';

const REVEAL_SELECTOR = 'main [data-scroll-reveal]';

const PARALLAX_SELECTOR = 'main [data-scroll-parallax]';

/**
 * Site-wide, zero-leak scroll reveal & subtle scroll-linked parallax engine.
 * - Uses safeScrollReveal so elements never stay stranded at opacity: 0 on fast jumps or reloads.
 * - Observes async/API-mounted sections via rAF-debounced MutationObserver.
 * - Fully gated by prefers-reduced-motion: reduce.
 */
export function SiteScrollChoreography() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return undefined;

    const cleanups = [];
    const seenReveal = new WeakSet();
    const seenParallax = new WeakSet();
    let rafId = null;

    const hasChoreographyNode = (node) => {
      if (!(node instanceof Element)) return false;
      return (
        node.matches('[data-scroll-reveal], [data-scroll-parallax]') ||
        Boolean(node.querySelector('[data-scroll-reveal], [data-scroll-parallax]'))
      );
    };

    const scan = () => {
      const main = document.querySelector('main');
      if (!main) return 0;

      let added = 0;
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
        added += 1;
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
        added += 1;
      });

      return added;
    };

    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (scan() > 0) {
          ScrollTrigger.refresh();
        }
      });
    };

    // Initial scan after route transition paints
    const initTimer = window.setTimeout(scheduleScan, 180);

    const main = document.querySelector('main');
    const mo =
      main && typeof MutationObserver !== 'undefined'
        ? new MutationObserver((records) => {
            for (const record of records) {
              for (const node of record.addedNodes) {
                if (hasChoreographyNode(node)) {
                  scheduleScan();
                  return;
                }
              }
            }
          })
        : null;
    mo?.observe(main, { childList: true, subtree: true });

    return () => {
      window.clearTimeout(initTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
      mo?.disconnect();
      cleanups.forEach((fn) => fn?.());
    };
  }, [pathname]);

  return null;
}
