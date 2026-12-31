import { Basket, Riffle, Terrain } from '@lucasmarkes/hairline/react';
import {
  LaptopHairline,
  SmartphoneHairline,
  WatchHairline,
} from '@/features/home/components/HeroVectorArt';

const colorLumCache = new Map();

function parseCssColorLuminance(str) {
  if (!str || str === 'transparent' || str === 'rgba(0, 0, 0, 0)') return null;
  if (colorLumCache.has(str)) return colorLumCache.get(str);

  let result = null;
  // rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a)
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/i);
  if (rgbMatch) {
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    if (a >= 0.45) {
      const [r, g, b] = [rgbMatch[1], rgbMatch[2], rgbMatch[3]].map((v) => {
        const c = Number(v) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      result = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
  } else {
    // oklab(L a b / alpha) or oklch(L C H / alpha) — emitted by Tailwind v4
    const okMatch = str.match(/ok(?:lab|lch)\(\s*([\d.]+)(%?)[^/)]*(?:\/\s*([\d.]+%?))?\s*\)/i);
    if (okMatch) {
      let a = 1;
      if (okMatch[3] !== undefined) {
        a = okMatch[3].endsWith('%') ? parseFloat(okMatch[3]) / 100 : parseFloat(okMatch[3]);
      }
      if (a >= 0.45) {
        const L = okMatch[2] === '%' ? parseFloat(okMatch[1]) / 100 : parseFloat(okMatch[1]);
        result = Math.pow(Math.max(0, Math.min(1, L)), 3);
      }
    }
  }

  if (colorLumCache.size < 128) colorLumCache.set(str, result);
  return result;
}

export function measureElementSamplePoint(el) {
  if (!el || typeof window === 'undefined') return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  return {
    cx: Math.max(1, Math.min(window.innerWidth - 1, r.left + r.width / 2)),
    cy: Math.max(1, Math.min(window.innerHeight - 1, r.top + r.height / 2)),
  };
}

export function samplePointIsDark(el, cachedPoint = null) {
  if (typeof document === 'undefined' || !document.elementsFromPoint) return false;
  const pt = cachedPoint || measureElementSamplePoint(el);
  if (!pt) return false;

  const stack = document.elementsFromPoint(pt.cx, pt.cy);
  for (const node of stack) {
    if (!(node instanceof Element)) continue;
    if (node.closest('[data-surface-sample-ignore]')) continue;
    const tag = node.tagName;
    if (tag === 'IMG' || tag === 'SVG' || node.closest('svg')) continue;
    const lum = parseCssColorLuminance(getComputedStyle(node).backgroundColor);
    if (lum !== null) return lum < 0.24;
    if (node.hasAttribute('data-header-dark')) return true;
  }
  return false;
}

export const PRIMARY_NAV = [
  { to: '/', label: 'Home', desc: 'Featured showroom', match: 'home' },
  { to: '/products?category=smartphones', label: 'Smartphones', desc: 'Unlocked flagship smartphones', match: 'phones' },
  { to: '/products?category=laptops', label: 'Laptops', desc: 'Ultrabooks and creator laptops', match: 'laptops' },
  { to: '/products?category=smartwatches', label: 'Smartwatches', desc: 'Everyday and rugged smartwatches', match: 'watches' },
  { to: '/products', label: 'All devices', desc: 'Full catalog with filters', match: 'all' },
  { to: '/cart', label: 'Shopping bag', desc: 'Review items and checkout', match: 'cart' },
];

export const MENU_TOOLS = [
  { to: '/compare', label: 'Compare' },
  { to: '/emi', label: 'EMI plans' },
  { to: '/imei-checker', label: 'IMEI checker' },
  { to: '/track-order', label: 'Track order' },
];

export const MENU_FIGURES = {
  home: { Component: Terrain, kind: 'hairline', intensity: 0.65, label: 'Interactive architectural pillar field' },
  phones: { Component: SmartphoneHairline, kind: 'custom', label: 'Flagship smartphone CAD elevation' },
  laptops: { Component: LaptopHairline, kind: 'custom', label: 'Pro laptop CAD elevation' },
  watches: { Component: WatchHairline, kind: 'custom', label: 'Smartwatch CAD elevation' },
  all: { Component: Riffle, kind: 'hairline', intensity: 0.6, label: 'Interactive device catalog cards' },
  cart: { Component: Basket, kind: 'hairline', intensity: 0.65, label: 'Interactive shopping basket' },
};

export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');
