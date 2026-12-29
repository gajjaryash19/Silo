import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, CustomEase, useGSAP);
gsap.defaults({ duration: 0.55, ease: 'power3.out' });

// Signature Silo motion curves (architectural release, weighted settle)
if (typeof window !== 'undefined') {
  CustomEase.create('silo-reveal', 'M0,0 C0.14,0.82 0.2,1 1,1');
  CustomEase.create('silo-curtain', 'M0,0 C0.76,0 0.24,1 1,1');
  CustomEase.create('silo-snap', 'M0,0 C0.22,1 0.36,1 1,1');
}

export { gsap, ScrollTrigger, CustomEase, useGSAP };

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll-reveal helper that plays smoothly on entry and guarantees elements
 * never remain stuck at opacity: 0 when users jump past a section or reload mid-page.
 */
export function safeScrollReveal(targets, fromVars, toVars, triggerOpts = {}) {
  const els = gsap.utils.toArray(targets).filter((el) => el.dataset?.siloRevealed !== 'true');
  if (els.length === 0) return () => {};
  const triggerEl =
    typeof triggerOpts.trigger === 'string'
      ? document.querySelector(triggerOpts.trigger)
      : triggerOpts.trigger || els[0];
  if (!triggerEl) return () => {};

  const markRevealed = () => {
    els.forEach((el) => {
      if (el.dataset) el.dataset.siloRevealed = 'true';
    });
  };

  const { start = 'top 82%' } = triggerOpts;
  const rect = triggerEl.getBoundingClientRect();
  const vh = window.innerHeight || 900;

  // Already scrolled past or well inside the viewport on creation -> show immediately
  if (rect.top < vh * 0.88) {
    markRevealed();
    gsap.set(els, { clearProps: 'transform,opacity,visibility' });
    return () => {};
  }

  let played = false;
  let settled = false;

  const tween = gsap.fromTo(els, fromVars, {
    ...toVars,
    paused: true,
    onComplete: () => {
      settled = true;
      markRevealed();
      toVars.onComplete?.();
    },
  });

  const play = () => {
    if (played || settled) return;
    played = true;
    markRevealed();
    tween.play();
  };

  const settle = () => {
    if (settled) return;
    played = true;
    settled = true;
    markRevealed();
    tween.progress(1);
    gsap.set(els, { clearProps: 'transform,opacity,visibility' });
  };

  const st = ScrollTrigger.create({
    trigger: triggerEl,
    start,
    onEnter: play,
    onEnterBack: settle,
    onLeave: settle,
    onRefresh: (self) => {
      if (self.progress > 0 || self.scroll() >= self.start) settle();
    },
  });

  // Fail-safe IntersectionObserver so instant jumps, Lenis momentum, or pin refreshes can never strand opacity: 0
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            play();
            io?.disconnect();
            break;
          }
          if (entry.boundingClientRect.bottom < 0) {
            settle();
            io?.disconnect();
            break;
          }
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px -6% 0px' }
    );
    io.observe(triggerEl);
  }

  if (st.progress >= 1 || st.scroll() >= st.start + 40) {
    settle();
  } else if (st.progress > 0 || st.scroll() >= st.start) {
    play();
  }

  return () => {
    io?.disconnect();
    st.kill();
    tween.kill();
  };
}

// CSS-mirrored cubic-beziers (matches @theme in src/index.css)
export const EASE_OUT = [0.23, 1, 0.32, 1];
export const EASE_IN_OUT = [0.77, 0, 0.175, 1];
export const EASE_DRAWER = [0.32, 0.72, 0, 1];

// Apple-style springs
export const SPRING_UI = { type: 'spring', duration: 0.36, bounce: 0 };
export const SPRING_SHEET = { type: 'spring', duration: 0.34, bounce: 0.15 };
export const SPRING_TAB = { type: 'spring', duration: 0.32, bounce: 0 };
export const SPRING_LIQUID = { type: 'spring', stiffness: 300, damping: 23, mass: 0.9 };
export const SPRING_LIQUID_CLOSE = { type: 'spring', stiffness: 390, damping: 34, mass: 0.85 };
export const SPRING_LIQUID_POP = { type: 'spring', stiffness: 350, damping: 26, mass: 0.88 };
export const SPRING_ICON_MORPH = { type: 'spring', stiffness: 420, damping: 28, mass: 0.75 };
// Mobile Liquid Glass dock & detached search orb springs (expressive Apple bounce on expand, crisp settle on close)
export const SPRING_DOCK_EXPAND = { type: 'spring', stiffness: 290, damping: 20, mass: 0.88 };
export const SPRING_DOCK_ORB = { type: 'spring', stiffness: 320, damping: 19, mass: 0.82 };
export const SPRING_DOCK_CLOSE = { type: 'spring', stiffness: 400, damping: 33, mass: 0.84 };
// Apple Liquid Glass bouncy springs for sections, spotlight cards, filter pills, accordions, and page transitions
export const SPRING_GLASS_BOUNCE = { type: 'spring', stiffness: 320, damping: 19, mass: 0.84 };
export const SPRING_GLASS_CARD = { type: 'spring', stiffness: 280, damping: 21, mass: 0.9 };
export const SPRING_GLASS_MAGNET = { stiffness: 260, damping: 17, mass: 0.6 };
export const SPRING_PAGE = { type: 'spring', stiffness: 330, damping: 30, mass: 0.86 };

// Fluid Interfaces helpers for drag sheets/drawers
export function projectMomentum(velocityPxPerSec, decelerationRate = 0.99) {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function rubberband(overshoot, dimension, constant = 0.55) {
  if (!dimension) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

// Modal variants (fast EASE_OUT exit, no scale(0))
export const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } },
};

export const modalPanelVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 8 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.24, ease: EASE_OUT } },
  exit: { opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.16, ease: EASE_OUT } },
};

export const popoverVariants = {
  hidden: { opacity: 0, scale: 0.96, y: -4 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.16, ease: EASE_OUT } },
  exit: { opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.12, ease: EASE_OUT } },
};
