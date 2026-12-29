import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { gsap, prefersReducedMotion } from '@/utils/animations';

const MiniCartContext = createContext({
  isOpen: false,
  refreshKey: 0,
  bagPulseKey: 0,
  openCart: () => {},
  closeCart: () => {},
  notifyCartChanged: () => {},
  flyToBag: ({ onArrive } = {}) => {
    onArrive?.();
  },
});

function pickVisibleBagTarget(preferNearEl) {
  const candidates = Array.from(document.querySelectorAll('[data-bag-target]')).filter((el) => {
    if (!(el instanceof HTMLElement)) return false;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) return false;
    return (
      r.bottom > 0 &&
      r.top < window.innerHeight &&
      r.right > 0 &&
      r.left < window.innerWidth
    );
  });
  if (candidates.length === 0) return null;
  if (candidates.length === 1 || !preferNearEl) return candidates[0];

  // Prefer the visible Bag icon closest to the source button (e.g. capsule bag when scrolled)
  const sr = preferNearEl.getBoundingClientRect();
  const sx = sr.left + sr.width / 2;
  const sy = sr.top + sr.height / 2;
  return candidates.reduce((best, cur) => {
    const br = best.getBoundingClientRect();
    const cr = cur.getBoundingClientRect();
    const bd = Math.hypot(br.left + br.width / 2 - sx, br.top + br.height / 2 - sy);
    const cd = Math.hypot(cr.left + cr.width / 2 - sx, cr.top + cr.height / 2 - sy);
    return cd < bd ? cur : best;
  });
}

function triggerBagCatchImpact(targetEl) {
  if (!targetEl || !(targetEl instanceof HTMLElement)) return;
  gsap.fromTo(
    targetEl,
    { scale: 1 },
    {
      keyframes: [
        { scale: 1.24, rotate: -6, duration: 0.11, ease: 'power2.out' },
        { scale: 0.92, rotate: 4, duration: 0.12, ease: 'power2.inOut' },
        { scale: 1.07, rotate: -1.5, duration: 0.13, ease: 'power2.out' },
        { scale: 1, rotate: 0, duration: 0.22, ease: 'elastic.out(1, 0.5)' },
      ],
      clearProps: 'transform',
    }
  );

  // Expanding Liquid Glass catch ring centered on the bag icon
  const r = targetEl.getBoundingClientRect();
  const ring = document.createElement('div');
  ring.setAttribute('aria-hidden', 'true');
  const size = Math.max(r.width, r.height);
  Object.assign(ring.style, {
    position: 'fixed',
    left: `${r.left + r.width / 2 - size / 2}px`,
    top: `${r.top + r.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    border: '2px solid rgba(0, 102, 204, 0.72)',
    boxShadow: '0 0 0 1px rgba(255,255,255,0.75) inset',
    pointerEvents: 'none',
    zIndex: '9590',
    transformOrigin: 'center center',
    willChange: 'transform, opacity',
  });
  document.body.appendChild(ring);
  gsap.fromTo(
    ring,
    { scale: 0.75, opacity: 0.9 },
    {
      scale: 1.85,
      opacity: 0,
      duration: 0.52,
      ease: 'power3.out',
      onComplete: () => ring.remove(),
    }
  );
}

export function MiniCartProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [bagPulseKey, setBagPulseKey] = useState(0);
  const activeTweensRef = useRef(new Set());

  const openCart = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => setIsOpen(false), []);

  const notifyCartChanged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const flyToBag = useCallback(({ sourceEl, quantity = 1, onArrive } = {}) => {
    const finish = () => {
      onArrive?.();
      setBagPulseKey((k) => k + 1);
      setRefreshKey((k) => k + 1);
    };

    if (typeof window === 'undefined' || prefersReducedMotion() || !sourceEl) {
      finish();
      return;
    }

    const targetEl = pickVisibleBagTarget(sourceEl);
    if (!targetEl) {
      finish();
      return;
    }

    const sr = sourceEl.getBoundingClientRect();
    const tr = targetEl.getBoundingClientRect();
    const p0x = sr.left + sr.width / 2;
    const p0y = sr.top + sr.height / 2;
    const p2x = tr.left + tr.width / 2;
    const p2y = tr.top + tr.height / 2;
    const dist = Math.hypot(p2x - p0x, p2y - p0y);

    // Graceful high arc peaking above whichever endpoint is higher
    const lift = Math.min(185, Math.max(76, dist * 0.28));
    const p1x = p0x + (p2x - p0x) * 0.52;
    const p1y = Math.min(p0y, p2y) - lift;

    const label = `+${Math.max(1, Number(quantity) || 1)}`;
    const orbSize = 34;

    const createOrb = (isTrail = false) => {
      const el = document.createElement('div');
      el.setAttribute('aria-hidden', 'true');
      el.textContent = isTrail ? '' : label;
      Object.assign(el.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${isTrail ? 22 : orbSize}px`,
        height: `${isTrail ? 22 : orbSize}px`,
        borderRadius: '9999px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-sans)',
        fontSize: '12.5px',
        fontWeight: '700',
        fontVariantNumeric: 'tabular-nums',
        letterSpacing: '-0.02em',
        color: '#FFFFFF',
        background: isTrail
          ? 'rgba(0, 102, 204, 0.34)'
          : 'linear-gradient(145deg, #0A7CFF 0%, #0066CC 55%, #004FA3 100%)',
        border: isTrail ? 'none' : '1.5px solid rgba(255, 255, 255, 0.9)',
        boxShadow: isTrail
          ? 'none'
          : '0 14px 30px -6px rgba(0, 102, 204, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.6)',
        pointerEvents: 'none',
        zIndex: isTrail ? '9598' : '9600',
        willChange: 'transform, opacity',
        transform: `translate3d(${p0x - (isTrail ? 11 : orbSize / 2)}px, ${p0y - (isTrail ? 11 : orbSize / 2)}px, 0) scale(0.6)`,
      });
      document.body.appendChild(el);
      return el;
    };

    const orb = createOrb(false);
    const trail = createOrb(true);

    const placeAlongArc = (el, t, half, scale, rot, opacity) => {
      const u = 1 - t;
      const x = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
      const y = u * u * p0y + 2 * u * t * p1y + t * t * p2y;
      el.style.transform = `translate3d(${x - half}px, ${y - half}px, 0) scale(${scale}) rotate(${rot}deg)`;
      el.style.opacity = String(opacity);
    };

    const duration = Math.min(0.76, Math.max(0.56, dist / 1450));
    const state = { t: 0 };

    const tween = gsap.to(state, {
      t: 1,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = state.t;
        // Scale pops up cleanly mid-arc then tucks neatly into the bag icon opening
        const scale = t < 0.35 ? 0.65 + (t / 0.35) * 0.52 : 1.17 - ((t - 0.35) / 0.65) * 0.72;
        const rot = Math.sin(t * Math.PI) * (p2x >= p0x ? 14 : -14);
        const opacity = t > 0.9 ? 1 - (t - 0.9) / 0.12 : 1;
        placeAlongArc(orb, t, orbSize / 2, scale, rot, Math.max(0, opacity));

        const tt = Math.max(0, t - 0.085);
        const trailScale = tt < 0.35 ? 0.5 + (tt / 0.35) * 0.45 : 0.95 - ((tt - 0.35) / 0.65) * 0.65;
        placeAlongArc(trail, tt, 11, trailScale, 0, Math.max(0, 0.55 * (1 - tt * 0.7)));
      },
      onComplete: () => {
        activeTweensRef.current.delete(tween);
        orb.remove();
        trail.remove();
        triggerBagCatchImpact(targetEl);
        finish();
      },
    });
    activeTweensRef.current.add(tween);
  }, []);

  const value = useMemo(
    () => ({ isOpen, refreshKey, bagPulseKey, openCart, closeCart, notifyCartChanged, flyToBag }),
    [isOpen, refreshKey, bagPulseKey, openCart, closeCart, notifyCartChanged, flyToBag]
  );

  return <MiniCartContext.Provider value={value}>{children}</MiniCartContext.Provider>;
}

export function useMiniCart() {
  return useContext(MiniCartContext);
}
