import { Basket, Hub, Phone, Riffle, Terrain } from '@lucasmarkes/hairline/react';

function parseCssColorLuminance(str) {
  if (!str || str === 'transparent') return null;

  // rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a)
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/i);
  if (rgbMatch) {
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    if (a < 0.45) return null;
    const [r, g, b] = [rgbMatch[1], rgbMatch[2], rgbMatch[3]].map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // oklab(L a b / alpha) or oklch(L C H / alpha) — emitted by Tailwind v4
  const okMatch = str.match(/ok(?:lab|lch)\(\s*([\d.]+)(%?)[^/)]*(?:\/\s*([\d.]+%?))?\s*\)/i);
  if (okMatch) {
    let a = 1;
    if (okMatch[3] !== undefined) {
      a = okMatch[3].endsWith('%') ? parseFloat(okMatch[3]) / 100 : parseFloat(okMatch[3]);
    }
    if (a < 0.45) return null;
    const L = okMatch[2] === '%' ? parseFloat(okMatch[1]) / 100 : parseFloat(okMatch[1]);
    return Math.pow(Math.max(0, Math.min(1, L)), 3);
  }

  return null;
}

export function samplePointIsDark(el) {
  if (!el || typeof document === 'undefined' || !document.elementsFromPoint) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  const cx = Math.max(1, Math.min(window.innerWidth - 1, r.left + r.width / 2));
  const cy = Math.max(1, Math.min(window.innerHeight - 1, r.top + r.height / 2));

  const stack = document.elementsFromPoint(cx, cy);
  for (const node of stack) {
    if (!(node instanceof Element)) continue;
    if (node.closest('[data-surface-sample-ignore]')) continue;
    if (node.tagName === 'IMG' || node.tagName === 'SVG' || node.closest('svg')) continue;
    const cs = getComputedStyle(node);
    const lum = parseCssColorLuminance(cs.backgroundColor);
    if (lum !== null) return lum < 0.24;
    if (node.hasAttribute('data-header-dark')) return true;
  }
  return false;
}

export const PRIMARY_NAV = [
  { to: '/', label: 'Home', desc: 'Featured showroom', match: 'home' },
  { to: '/products?category=smartphones', label: 'Smartphones', desc: 'Unlocked flagship smartphones', match: 'phones' },
  {
    to: '/products?category=smartwatches',
    label: 'Wearables & Trackers',
    desc: 'Smartwatches, audio, and smart tags',
    match: 'watches',
  },
  { to: '/products', label: 'All devices', desc: 'Full catalog with filters', match: 'all' },
  { to: '/cart', label: 'Shopping bag', desc: 'Review items and checkout', match: 'cart' },
];

export const MENU_FIGURES = {
  home: { Component: Terrain, intensity: 0.65, label: 'Interactive architectural pillar field' },
  phones: { Component: Phone, intensity: 0.85, label: 'Smartphone internal architecture' },
  watches: { Component: Hub, intensity: 0.65, label: 'Connected wearables and accessories hub' },
  all: { Component: Riffle, intensity: 0.6, label: 'Interactive device catalog cards' },
  cart: { Component: Basket, intensity: 0.65, label: 'Interactive shopping basket' },
};

export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function measureMenuOrigin(el) {
  if (!el || typeof window === 'undefined') {
    return { x: 'calc(100% - 74px)', y: '42px', r: 1800 };
  }
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxDist = Math.max(
    Math.hypot(cx, cy),
    Math.hypot(vw - cx, cy),
    Math.hypot(cx, vh - cy),
    Math.hypot(vw - cx, vh - cy)
  );
  return { x: `${cx.toFixed(1)}px`, y: `${cy.toFixed(1)}px`, r: Math.ceil(maxDist) + 24 };
}
