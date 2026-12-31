import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  FileText,
  Headphones,
  Laptop as LaptopIcon,
  Percent,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  Speaker,
  Tablet,
  Tag,
  Truck,
  Watch,
  Zap,
} from 'lucide-react';
import { gsap, useGSAP } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useCraftSpec } from '@/contexts/CraftSpecContext';
import { BrandMark } from '@/components/ui/BrandMark';
import {
  CaseHairline,
  ChargerHairline,
  EarbudsHairline,
  HeadphonesHairline,
  LaptopHairline,
  SmartphoneHairline,
  SmartTagHairline,
  TabletHairline,
  WatchHairline,
} from '@/features/home/components/HeroVectorArt';

/** Optical logo sizing inside compact brand pills — Samsung.webp holds ~20.4% opaque height. */
function brandPillLogoClass(name = '') {
  return String(name).toLowerCase().includes('samsung')
    ? 'h-[29px] w-auto max-w-[76px] object-contain'
    : 'h-[15px] w-auto max-w-[56px] object-contain';
}

const HERO_ITEMS = [
  {
    id: 'smartphones',
    label: 'Smartphones',
    to: '/products?category=smartphones',
    icon: Smartphone,
    kind: 'custom',
    Component: SmartphoneHairline,
    floatClass: 'hero-float-a',
    baseScale: 1.06,
  },
  {
    id: 'watches',
    label: 'Smartwatches',
    to: '/products?category=smartwatches',
    icon: Watch,
    kind: 'custom',
    Component: WatchHairline,
    floatClass: 'hero-float-b',
    baseScale: 0.94,
  },
  {
    id: 'laptops',
    label: 'Laptops',
    to: '/products?category=laptops',
    icon: LaptopIcon,
    kind: 'custom',
    Component: LaptopHairline,
    floatClass: 'hero-float-d',
    baseScale: 1.08,
  },
  {
    id: 'cases',
    label: 'Cases',
    to: '/products?category=smart-tags-and-trackers',
    icon: Shield,
    kind: 'custom',
    Component: CaseHairline,
    floatClass: 'hero-float-c',
    baseScale: 0.92,
  },
  {
    id: 'headphones',
    label: 'Headphones',
    to: '/products?category=earbuds-and-headphones',
    icon: Headphones,
    kind: 'custom',
    Component: HeadphonesHairline,
    floatClass: 'hero-float-a',
    baseScale: 0.98,
  },
  {
    id: 'chargers',
    label: 'Chargers',
    to: '/products?category=smart-tags-and-trackers',
    icon: Zap,
    kind: 'custom',
    Component: ChargerHairline,
    floatClass: 'hero-float-b',
    baseScale: 1.0,
  },
  {
    id: 'tablets',
    label: 'Tablets',
    to: '/products?category=tablets',
    icon: Tablet,
    kind: 'custom',
    Component: TabletHairline,
    floatClass: 'hero-float-d',
    baseScale: 1.0,
  },
  {
    id: 'smarttags',
    label: 'Smart tags',
    to: '/products?category=smart-tags-and-trackers',
    icon: Tag,
    kind: 'custom',
    Component: SmartTagHairline,
    floatClass: 'hero-float-c',
    baseScale: 0.92,
  },
  {
    id: 'airpods',
    label: 'Earbuds',
    to: '/products?category=earbuds-and-headphones',
    icon: Speaker,
    kind: 'custom',
    Component: EarbudsHairline,
    floatClass: 'hero-float-a',
    baseScale: 0.96,
  },
];

// Clean Observatory: zero tiny cluttered trust pills floating over the drafting space.
const UTILITY_PILLS = [];

const EXTRA_PILLS = [];

const ICON_ORBS = [];

const PILL_OFFSETS = ['bottom'];
const LAYOUT_SEED = 20260721;

/** Deterministic PRNG (mulberry32) so positions look organically random yet stay consistent across reloads. */
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleArray(list, rng) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function rectsOverlap(a, b, pad = 0) {
  return (
    a.left < b.right + pad &&
    a.right + pad > b.left &&
    a.top < b.bottom + pad &&
    a.bottom + pad > b.top
  );
}

const PILL_ICON_GAP_PAD = 14 + 6 + 24 + 2 + 8; // icon(14) + gap(6) + px-3(24) + border(2) + safety(8)

let pillMeasureCtx = null;
function estimatePillWidth(label) {
  if (typeof document !== 'undefined') {
    if (!pillMeasureCtx) {
      pillMeasureCtx = document.createElement('canvas').getContext('2d');
    }
    if (pillMeasureCtx) {
      pillMeasureCtx.font =
        '500 12px "Geist", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      return Math.ceil(pillMeasureCtx.measureText(label).width + PILL_ICON_GAP_PAD);
    }
  }
  return Math.ceil(label.length * 7.2 + PILL_ICON_GAP_PAD);
}

function clusterRectFor(x, y, svgW, svgH, pillW, pillSide) {
  let left = x;
  let right = x + svgW;
  if (pillW > svgW) {
    if (pillSide === 'bottom-left') {
      right = x + pillW;
    } else if (pillSide === 'bottom-right') {
      left = x + svgW - pillW;
    } else {
      const overhang = (pillW - svgW) / 2;
      left = x - overhang;
      right = x + svgW + overhang;
    }
  }
  // Reserve headroom for ambient hero-bob float so clusters never graze mid-cycle
  return { left, top: y - 4, right, bottom: y + svgH + 4 };
}

/**
 * Deterministic collision-free random constellation across ALL four perimeter sides
 * (upper sky above the title, lower floor below the buttons, left flank, and right flank).
 * Places all 9 hardware hairline+label clusters AND all 7 standalone pills (Shop, Search,
 * Cart, Payment, and authorized brand logo pills) using true rendered pill widths (including
 * horizontal overhang) and actual header pill bounds without entering the middle safe rect.
 */
function computeRandomConstellation(
  heroRect,
  centerRect,
  headerRects,
  items,
  pillSides,
  standalonePills,
  measuredPillWidths = {},
  measuredStandaloneWidths = {}
) {
  const W = heroRect.width;
  const H = heroRect.height;
  if (W < 1024 || H < 540) return null;

  const isWide = W >= 1280;
  const marginX = 28;
  const topEdge = 46;
  const navClearY = 92;
  const bottomEdge = H - 36;

  // Middle exclusion zone: ONLY headline + copy + 2 main CTAs (+ comfortable air buffer)
  const padMiddleX = isWide ? 32 : 22;
  const padMiddleY = isWide ? 22 : 16;
  const middleBox = {
    left: Math.max(0, centerRect.left - heroRect.left - padMiddleX),
    top: Math.max(0, centerRect.top - heroRect.top - padMiddleY),
    right: Math.min(W, centerRect.right - heroRect.left + padMiddleX),
    bottom: Math.min(H, centerRect.bottom - heroRect.top + padMiddleY),
  };

  // Actual top floating navbar pills + subtle bottom scroll cue button
  const navBoxes =
    headerRects.length > 0
      ? headerRects.map((hr) => ({
          left: Math.max(0, hr.left - heroRect.left - 12),
          top: Math.max(0, hr.top - heroRect.top - 8),
          right: Math.min(W, hr.right - heroRect.left + 12),
          bottom: Math.min(H, hr.bottom - heroRect.top + 12),
        }))
      : [
          { left: 0, top: 0, right: Math.min(W * 0.3, 340), bottom: navClearY },
          { left: Math.max(W * 0.78, W - 240), top: 0, right: W, bottom: navClearY },
        ];
  const scrollCueBox = { left: W * 0.5 - 48, top: H - 92, right: W * 0.5 + 48, bottom: H };
  const forbidden = [middleBox, ...navBoxes, scrollCueBox];

  const baseMaxW = isWide ? Math.min(136, W * 0.095) : Math.min(108, W * 0.105);
  const figHFor = (w) => w * 0.8 + 38; // 5:4 SVG + gap-1 (4px) + min-h-8.5 pill (34px)

  const tryPlace = (scaleMul, minGap, minSvgW) => {
    const rng = createRng(LAYOUT_SEED);
    const placed = [];
    const nodePositions = {};
    const pillPositions = {};

    const stepX = 12;
    const stepY = 12;
    const upperMaxY = middleBox.top;
    const lowerMinY = middleBox.bottom;
    const leftMaxX = middleBox.left;
    const rightMinX = middleBox.right;

    // Deliberately distribute the 9 hairlines across ALL FOUR sides:
    // 2 upper (above title), 3 lower (below buttons), 2 left flank, 2 right flank
    const nodeZoneFns = shuffleArray([
      (r) => r.bottom <= upperMaxY + 4 && r.left + (r.right - r.left) / 2 < W * 0.52,
      (r) => r.bottom <= upperMaxY + 4 && r.left + (r.right - r.left) / 2 >= W * 0.48,
      (r) => r.top >= lowerMinY - 4 && r.left + (r.right - r.left) / 2 < W * 0.38,
      (r) => r.top >= lowerMinY - 4 && r.left + (r.right - r.left) / 2 >= W * 0.32 && r.left + (r.right - r.left) / 2 <= W * 0.68,
      (r) => r.top >= lowerMinY - 4 && r.left + (r.right - r.left) / 2 > W * 0.62,
      (r) => r.right <= leftMaxX + 4 && r.top < H * 0.55,
      (r) => r.right <= leftMaxX + 4 && r.bottom > H * 0.45,
      (r) => r.left >= rightMinX - 4 && r.top < H * 0.55,
      (r) => r.left >= rightMinX - 4 && r.bottom > H * 0.45,
    ], rng);

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const pillSide = pillSides[item.id];
      const w = Math.max(minSvgW, Math.round(baseMaxW * item.baseScale * scaleMul));
      const h = Math.round(figHFor(w));
      const pillW = Math.max(w, measuredPillWidths[item.id] || estimatePillWidth(item.label));

      const allValid = [];
      for (let y = topEdge; y + h <= bottomEdge; y += stepY) {
        for (let x = marginX; x + w <= W - marginX; x += stepX) {
          const cluster = clusterRectFor(x, y, w, h, pillW, pillSide);
          if (
            cluster.left < marginX ||
            cluster.right > W - marginX ||
            cluster.top < 36 ||
            cluster.bottom > bottomEdge
          ) {
            continue;
          }
          if (
            !forbidden.some((f) => rectsOverlap(cluster, f, 4)) &&
            !placed.some((p) => rectsOverlap(cluster, p, minGap))
          ) {
            allValid.push({ x, y, cluster });
          }
        }
      }
      if (allValid.length === 0) return null;

      const zoneMatch = allValid.filter(({ cluster }) => nodeZoneFns[i % nodeZoneFns.length](cluster));
      const pool = zoneMatch.length > 0 ? zoneMatch : allValid;
      const chosen = pool[Math.floor(rng() * pool.length)];

      placed.push(chosen.cluster);
      nodePositions[item.id] = {
        left: chosen.x,
        top: chosen.y,
        width: w,
        pillSide,
      };
    }

    // Scatter all standalone pills + micro icon orbs across ALL four open zones
    // (biasing heavily into upper sky, lower floor, and outer corners so zero areas feel empty!)
    const pillZoneFns = shuffleArray([
      (r) => r.bottom <= upperMaxY + 2 && r.left < W * 0.35,
      (r) => r.bottom <= upperMaxY + 2 && r.left >= W * 0.25 && r.right <= W * 0.75,
      (r) => r.bottom <= upperMaxY + 2 && r.right > W * 0.65,
      (r) => r.bottom <= upperMaxY + 2,
      (r) => r.bottom <= upperMaxY + 2,
      (r) => r.top >= lowerMinY - 2 && r.left < W * 0.32,
      (r) => r.top >= lowerMinY - 2 && r.left >= W * 0.25 && r.right <= W * 0.75,
      (r) => r.top >= lowerMinY - 2 && r.right > W * 0.68,
      (r) => r.top >= lowerMinY - 2,
      (r) => r.top >= lowerMinY - 2,
      (r) => r.right <= leftMaxX + 2 && r.top < H * 0.5,
      (r) => r.right <= leftMaxX + 2 && r.bottom > H * 0.5,
      (r) => r.left >= rightMinX - 2 && r.top < H * 0.5,
      (r) => r.left >= rightMinX - 2 && r.bottom > H * 0.5,
    ], rng);

    const shuffledPills = shuffleArray(standalonePills, rng);

    for (let i = 0; i < shuffledPills.length; i += 1) {
      const p = shuffledPills[i];
      const w = measuredStandaloneWidths[p.id] || p.estW;
      const pillH = p.kind === 'orb' ? 34 : (p.quiet ? 34 : 38);
      const padGap = p.kind === 'orb' ? Math.max(6, minGap - 4) : Math.max(8, minGap - 2);

      const allValid = [];
      for (let y = topEdge; y + pillH <= bottomEdge; y += 10) {
        for (let x = marginX; x + w <= W - marginX; x += 10) {
          const rect = { left: x, top: y - 4, right: x + w, bottom: y + pillH + 4 };
          if (
            rect.top < 36 ||
            rect.bottom > bottomEdge ||
            forbidden.some((f) => rectsOverlap(rect, f, 4)) ||
            placed.some((pl) => rectsOverlap(rect, pl, padGap))
          ) {
            continue;
          }
          allValid.push({ x, y, rect });
        }
      }
      if (allValid.length === 0) {
        if (p.quiet || p.kind === 'orb') continue;
        return null;
      }

      const zoneMatch = allValid.filter(({ rect }) => pillZoneFns[i % pillZoneFns.length](rect));
      const pool = zoneMatch.length > 0 ? zoneMatch : allValid;
      const chosen = pool[Math.floor(rng() * pool.length)];

      placed.push(chosen.rect);
      pillPositions[p.id] = {
        left: chosen.x,
        top: chosen.y,
      };
    }

    return { nodePositions, pillPositions };
  };

  const attempts = [
    [1.0, 12, 76],
    [0.9, 10, 72],
    [0.82, 8, 68],
    [0.74, 8, 64],
    [0.66, 6, 60],
    [0.58, 4, 56],
    [0.52, 4, 52],
    [0.46, 2, 50],
  ];
  for (const [scaleMul, minGap, minSvgW] of attempts) {
    const res = tryPlace(scaleMul, minGap, minSvgW);
    if (res) return res;
  }

  return tryPlace(0.44, 2, 48);
}

const getHeroBreakpoint = () => {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth >= 1024) return 'desktop';
  if (window.innerWidth >= 640) return 'tablet';
  return 'mobile';
};

const HeroNode = memo(function HeroNode({
  item,
  active,
  onEnter,
  onLeave,
  compact = false,
  pillSide = 'bottom',
}) {
  const Icon = item.icon;
  const Figure = item.Component;
  const pillFirst = pillSide === 'top';
  const pillAlignClass =
    pillSide === 'bottom-left'
      ? 'self-start'
      : pillSide === 'bottom-right'
        ? 'self-end'
        : 'self-center';

  const handleEnter = useCallback(() => onEnter(item.id), [onEnter, item.id]);
  const handleLeave = useCallback(() => onLeave(item.id), [onLeave, item.id]);

  const figureEl = (
    <Link
      to={item.to}
      tabIndex={-1}
      aria-hidden="true"
      className="hero-node-figure flex aspect-[5/4] w-full cursor-pointer items-center justify-center"
    >
      {item.kind === 'hairline' ? (
        <Figure
          className="hairline-on-canvas w-full"
          intensity={item.intensity}
          label={item.ariaLabel}
          play={active}
        />
      ) : (
        <Figure className="hairline-on-canvas w-full" isActive={active} />
      )}
    </Link>
  );

  const pillEl = (
    <Link
      to={item.to}
      onFocus={handleEnter}
      onBlur={handleLeave}
      className={`hero-node-pill hero-constellation-pill btn-press inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full font-medium text-ink transition-[background-color,border-color,color,transform] duration-200 ease-out ${pillAlignClass} ${
        compact
          ? 'min-h-11 px-3 text-[11px] sm:min-h-9 sm:gap-1.5 sm:px-3 sm:text-[11px]'
          : 'min-h-9 gap-1.5 px-3.5 text-[12px]'
      } ${active ? 'hero-node-pill-active' : ''}`}
    >
      <Icon
        className={`shrink-0 transition-colors duration-200 ${
          compact ? 'hidden h-3 w-3 sm:block' : 'h-3.5 w-3.5'
        } ${active ? 'text-brand' : 'text-ink-muted'}`}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span>{item.label}</span>
    </Link>
  );

  return (
    <div
      data-hero-node={item.id}
      data-pill-side={pillSide}
      data-active={active ? 'true' : 'false'}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className="hero-node pointer-events-auto flex w-full flex-col gap-1"
    >
      {pillFirst ? (
        <>
          {pillEl}
          {figureEl}
        </>
      ) : (
        <>
          {figureEl}
          {pillEl}
        </>
      )}
    </div>
  );
});

const StandalonePill = memo(function StandalonePill({ pill, cartCount, onSearch, compact = false }) {
  if (pill.kind === 'orb') {
    const OrbIcon = pill.icon;
    return (
      <Link
        to={pill.to}
        aria-label={pill.label}
        title={pill.label}
        className="hero-constellation-pill btn-press inline-flex h-8.5 w-8.5 items-center justify-center rounded-full text-ink-muted opacity-85 transition-[background-color,border-color,color,opacity,transform] duration-200 ease-out hover:bg-white/95 hover:text-ink hover:opacity-100"
      >
        <OrbIcon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
      </Link>
    );
  }

  const baseClass = pill.quiet
    ? `hero-constellation-pill btn-press inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium text-ink-muted opacity-90 transition-[background-color,border-color,color,opacity,transform] duration-200 ease-out hover:bg-white/95 hover:text-ink hover:opacity-100 ${
        compact ? 'min-h-7.5 gap-1 px-2.5 text-[11px]' : 'min-h-8 gap-1.5 px-3 text-[11.5px]'
      }`
    : `hero-constellation-pill btn-press inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium text-ink transition-[background-color,border-color,transform] duration-200 ease-out hover:bg-white/92 ${
        compact ? 'min-h-8 gap-1.5 px-3 text-[11.5px]' : 'min-h-8.5 gap-1.5 px-3.5 text-[12.5px]'
      }`;

  if (pill.kind === 'brand') {
    const isSamsung = String(pill.name).toLowerCase().includes('samsung');
    return (
      <Link
        to={`/products?brand=${encodeURIComponent(pill.name)}`}
        aria-label={`Browse ${pill.name} devices`}
        className={`${baseClass} min-h-11 overflow-hidden ${isSamsung ? 'min-w-[88px]' : 'min-w-[56px]'}`}
      >
        <img
          src={pill.src}
          alt={pill.name}
          width={469}
          height={313}
          fetchPriority="high"
          className={brandPillLogoClass(pill.name)}
        />
      </Link>
    );
  }

  const Icon = pill.icon;
  if (pill.action === 'search') {
    return (
      <button type="button" onClick={onSearch} className={baseClass}>
        <Icon className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.8} aria-hidden="true" />
        <span>{pill.label}</span>
      </button>
    );
  }

  return (
    <Link to={pill.to} className={baseClass}>
      <Icon
        className={`shrink-0 ${pill.quiet ? 'h-3 w-3 text-ink-subtle' : 'h-3.5 w-3.5 text-ink-muted'}`}
        strokeWidth={1.8}
        aria-hidden="true"
      />
      <span>{pill.label}</span>
      {pill.showCount && cartCount > 0 && (
        <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10.5px] font-semibold text-white tabular-nums">
          {cartCount}
        </span>
      )}
    </Link>
  );
});

export function ConstellationHero({
  logos = [],
  products = [],
  reveal = true,
  onScrollNext,
}) {
  const heroRef = useRef(null);
  const centerStageRef = useRef(null);
  const ringOuterRef = useRef(null);
  const dialScrollRef = useRef(null);
  const ringInnerRef = useRef(null);
  const innerScrollRef = useRef(null);
  const needleRef = useRef(null);
  const azimuthRef = useRef(null);
  const { cartCount } = useAuth();
  const { forceReducedMotion } = useCraftSpec();
  const [hoveredId, setHoveredId] = useState(null);
  const [leaderLine, setLeaderLine] = useState(null);
  const [desktopLayout, setDesktopLayout] = useState(null);
  const [layoutReady, setLayoutReady] = useState(false);
  const [heroInView, setHeroInView] = useState(true);
  const [breakpoint, setBreakpoint] = useState(getHeroBreakpoint);

  // Live cursor-azimuth needle, degree readout & subtle magnetic pull on nearby figures.
  // Outer and inner dial rings stay strictly locked at exact center (zero shift/drift on hover).
  useEffect(() => {
    if (breakpoint !== 'desktop' || forceReducedMotion) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const hero = heroRef.current;
    if (!hero) return undefined;

    let raf = 0;
    let pointerClientX = -9999;
    let pointerClientY = -9999;
    let lastDeg = null;

    const update = () => {
      raf = 0;
      if (lastDeg !== null) {
        if (azimuthRef.current) {
          azimuthRef.current.textContent = `AZ ${String(lastDeg).padStart(3, '0')}°`;
        }
        if (needleRef.current) {
          needleRef.current.style.transform = `rotate(${lastDeg}deg)`;
        }
      }

      // Gentle magnetic micro-pull (±5px) on nearby schematic figures
      const figures = hero.querySelectorAll('[data-hero-float][data-hero-kind="figure"]');
      figures.forEach((el) => {
        const inner = el.querySelector('.hero-node');
        if (!inner) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = pointerClientX - cx;
        const dy = pointerClientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 170 && dist > 1) {
          const strength = (1 - dist / 170) * 5;
          inner.style.transform = `translate3d(${((dx / dist) * strength).toFixed(2)}px, ${((dy / dist) * strength).toFixed(2)}px, 0)`;
        } else if (inner.style.transform) {
          inner.style.transform = '';
        }
      });
    };

    const onMove = (e) => {
      const r = hero.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      lastDeg = Math.round(((Math.atan2(ny, nx) * 180) / Math.PI + 450) % 360);
      if (!raf) raf = requestAnimationFrame(update);
    };

    const onLeave = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      pointerClientX = -9999;
      pointerClientY = -9999;
      lastDeg = null;
      hero.querySelectorAll('.hero-node').forEach((node) => {
        node.style.transform = '';
      });
    };

    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, [breakpoint, forceReducedMotion]);

  // Compute dashed CAD leader line from outer bezel perimeter straight to hovered/focused node
  useEffect(() => {
    if (breakpoint !== 'desktop' || !hoveredId) {
      setLeaderLine(null);
      return;
    }
    const hero = heroRef.current;
    const node = hero?.querySelector(`[data-hero-node="${hoveredId}"] .hero-node-figure`);
    const ring = ringOuterRef.current;
    if (!hero || !node || !ring) {
      setLeaderLine(null);
      return;
    }
    const hr = hero.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    const rr = ring.getBoundingClientRect();
    const cx = hr.width / 2;
    const cy = hr.height / 2;
    const nx = nr.left - hr.left + nr.width / 2;
    const ny = nr.top - hr.top + nr.height / 2;
    const dx = nx - cx;
    const dy = ny - cy;
    const dist = Math.hypot(dx, dy);
    const radius = rr.width / 2;
    if (dist < 40) {
      setLeaderLine(null);
      return;
    }
    const ux = dx / dist;
    const uy = dy / dist;
    const startR = Math.min(radius, dist - 28);
    setLeaderLine({
      w: hr.width,
      h: hr.height,
      x1: cx + ux * startR,
      y1: cy + uy * startR,
      x2: nx,
      y2: ny,
      deg: Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 450) % 360),
    });
  }, [hoveredId, breakpoint, desktopLayout]);

  // Scroll-scrubbed counter-rotating bezel rings (+18° outer, -28° inner)
  useGSAP(
    () => {
      if (forceReducedMotion) return undefined;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const cleanups = [];
        if (dialScrollRef.current) {
          const outer = gsap.to(dialScrollRef.current, {
            rotate: 18,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              refreshPriority: 0,
            },
          });
          cleanups.push(() => outer.kill());
        }
        if (innerScrollRef.current) {
          const inner = gsap.to(innerScrollRef.current, {
            rotate: -28,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              refreshPriority: 0,
            },
          });
          cleanups.push(() => inner.kill());
        }
        return () => cleanups.forEach((fn) => fn());
      });
      return () => mm.revert();
    },
    { scope: heroRef, dependencies: [forceReducedMotion] }
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqTablet = window.matchMedia('(min-width: 640px)');
    const sync = () => {
      setBreakpoint(mqDesktop.matches ? 'desktop' : mqTablet.matches ? 'tablet' : 'mobile');
    };
    sync();
    mqDesktop.addEventListener('change', sync);
    mqTablet.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqTablet.removeEventListener('change', sync);
    };
  }, []);

  const handleNodeEnter = useCallback((id) => setHoveredId(id), []);
  const handleNodeLeave = useCallback(
    (id) => setHoveredId((curr) => (curr === id ? null : curr)),
    []
  );

  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setHeroInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const openSearchOverlay = useCallback(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
  }, []);

  // Stable key so parent re-renders with identical brand logos never trigger a re-layout.
  const logosKey = useMemo(
    () =>
      logos
        .slice(0, 4)
        .map((b) => `${b.name}:${b.src}`)
        .sort()
        .join('|'),
    [logos]
  );

  // Combine utility pills + brand logo pills + quiet trust/nav pills + compact icon orbs (NO price pill)
  const { corePills, standalonePills } = useMemo(() => {
    const brandPills = logos
      .slice(0, 4)
      .slice()
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map((b) => ({
        id: `brand-${String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        kind: 'brand',
        name: b.name,
        src: b.src,
        estW: String(b.name).toLowerCase().includes('samsung') ? 102 : 66,
      }));
    const orbNodes = ICON_ORBS.map((o) => ({ ...o, kind: 'orb' }));
    return {
      corePills: [...UTILITY_PILLS, ...brandPills],
      standalonePills: [...UTILITY_PILLS, ...brandPills, ...EXTRA_PILLS, ...orbNodes],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logosKey]);

  // Seeded organic order, pill anchor side, and tablet jitter (stays identical every reload)
  const { shuffledItems, pillSides, mobileJitter } = useMemo(() => {
    const rng = createRng(LAYOUT_SEED);
    const order = shuffleArray(HERO_ITEMS, rng);
    const sides = {};
    const jitter = {};
    order.forEach((item) => {
      sides[item.id] = PILL_OFFSETS[Math.floor(rng() * PILL_OFFSETS.length)];
      jitter[item.id] = Math.round((rng() - 0.5) * 14);
    });
    return { shuffledItems: order, pillSides: sides, mobileJitter: jitter };
  }, []);

  // Measure real middle-section bounds synchronously before first paint so desktop
  // icons and pills mount in time for frame-0 opening choreography (zero pop-in).
  useLayoutEffect(() => {
    const hero = heroRef.current;
    const center = centerStageRef.current;
    if (!hero || !center) return undefined;

    let lastWidth = 0;
    let lastHeight = 0;

    const layout = (force = false) => {
      const heroRect = hero.getBoundingClientRect();
      if (heroRect.width < 1024) {
        setDesktopLayout(null);
        setLayoutReady(true);
        lastWidth = heroRect.width;
        lastHeight = heroRect.height;
        return;
      }
      if (!force && Math.abs(heroRect.width - lastWidth) < 24 && Math.abs(heroRect.height - lastHeight) < 24) {
        return;
      }
      lastWidth = heroRect.width;
      lastHeight = heroRect.height;
      const centerRect = center.getBoundingClientRect();
      const headerRects = Array.from(document.querySelectorAll('header nav > a, header nav > div'))
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0);
      const measuredPillWidths = {};
      hero.querySelectorAll('[data-hero-node]').forEach((node) => {
        const pillEl = node.querySelector('.hero-node-pill');
        if (pillEl && pillEl.offsetWidth > 0 && heroRect.width >= 1024) {
          const id = node.dataset.heroNode;
          if (id) measuredPillWidths[id] = Math.ceil(pillEl.offsetWidth) + 4;
        }
      });
      const measuredStandaloneWidths = {};
      hero.querySelectorAll('[data-hero-pill]').forEach((node) => {
        if (node.offsetWidth > 0 && heroRect.width >= 1024) {
          const id = node.dataset.heroPill;
          if (id) measuredStandaloneWidths[id] = Math.ceil(node.offsetWidth) + 4;
        }
      });
      setDesktopLayout(
        computeRandomConstellation(
          heroRect,
          centerRect,
          headerRects,
          shuffledItems,
          pillSides,
          standalonePills,
          measuredPillWidths,
          measuredStandaloneWidths
        )
      );
      setLayoutReady(true);
    };

    layout(true);
    const onResize = () => layout(false);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [breakpoint, shuffledItems, pillSides, standalonePills]);

  // Unified no-preloader opening choreography (~1.05s, compositor-safe):
  // compass locks in -> descender-safe masked headline rises -> subcopy & buttons settle
  // with studio light sheen -> icons, paired pills, glass pills, and orbs bloom radially.
  useGSAP(
    () => {
      if (!reveal || !layoutReady) return;
      const hero = heroRef.current;
      const center = centerStageRef.current;
      if (!hero || !center) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const heroRect = hero.getBoundingClientRect();
        const centerRect = center.getBoundingClientRect();
        const originX = centerRect.left - heroRect.left + centerRect.width / 2;
        const originY = centerRect.top - heroRect.top + centerRect.height / 2;

        const isVisible = (el) => el.getClientRects().length > 0;
        const floats = Array.from(hero.querySelectorAll('[data-hero-float]')).filter(isVisible);

        hero.dataset.heroAnimating = 'true';
        const tl = gsap.timeline({
          onComplete: () => {
            delete hero.dataset.heroAnimating;
          },
        });

        // 1. Optical drafting compass aperture (keep outer positioning wrappers strictly centered)
        tl.fromTo(
          '[data-hero-ring-outer]',
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: 0.94,
            ease: 'silo-reveal',
            clearProps: 'opacity,visibility',
          },
          0
        )
          .fromTo(
            '[data-hero-dial-art]',
            { scale: 0.92 },
            {
              scale: 1,
              duration: 0.94,
              ease: 'silo-reveal',
              clearProps: 'transform',
            },
            0
          )
          .fromTo(
            '[data-hero-ring-inner]',
            { autoAlpha: 0 },
            {
              autoAlpha: 1,
              duration: 0.98,
              ease: 'silo-reveal',
              clearProps: 'opacity,visibility',
            },
            0.02
          )
          .fromTo(
            '[data-hero-ring-bead]',
            { scale: 0.72, autoAlpha: 0 },
            {
              scale: 1,
              autoAlpha: 1,
              duration: 0.68,
              ease: 'silo-snap',
              clearProps: 'transform,opacity,visibility',
            },
            0.28
          );

        // 2. Descender-safe masked display headline
        tl.fromTo(
          '[data-hero-line]',
          {
            yPercent: 112,
            rotateZ: 1.2,
            transformOrigin: '0% 100%',
            autoAlpha: 0.001,
          },
          {
            yPercent: 0,
            rotateZ: 0,
            autoAlpha: 1,
            duration: 0.82,
            stagger: 0.085,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity,visibility',
          },
          0.04
        );

        // 3. Subcopy & individual pill action buttons
        tl.fromTo(
          '[data-hero-copy]',
          { y: 16, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.62,
            ease: 'silo-reveal',
            clearProps: 'transform,opacity,visibility',
          },
          0.18
        ).fromTo(
          '[data-hero-btn]',
          { y: 14, scale: 0.92, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.56,
            stagger: 0.075,
            ease: 'silo-snap',
            clearProps: 'transform,opacity,visibility',
          },
          0.25
        );

        // 4. Radial bloom for icons, paired label pills, glass pills & circular orbs
        const meta = floats.map((el) => {
          const r = el.getBoundingClientRect();
          const cx = r.left - heroRect.left + r.width / 2;
          const cy = r.top - heroRect.top + r.height / 2;
          const dx = cx - originX;
          const dy = cy - originY;
          const dist = Math.hypot(dx, dy);
          return { el, dx, dy, dist, kind: el.dataset.heroKind || 'pill' };
        });
        const maxDist = Math.max(1, ...meta.map((m) => m.dist));

        meta.forEach(({ el, dx, dy, dist, kind }) => {
          const norm = dist / maxDist;
          const ux = dist > 1 ? dx / dist : 0;
          const uy = dist > 1 ? dy / dist : -1;
          const delay = 0.14 + norm * 0.3;

          if (kind === 'figure') {
            const drift = 26 + norm * 14;
            tl.fromTo(
              el,
              {
                x: -ux * drift,
                y: -uy * drift * 0.85,
                scale: 0.85,
                autoAlpha: 0,
              },
              {
                x: 0,
                y: 0,
                scale: 1,
                autoAlpha: 1,
                duration: 0.72,
                ease: 'silo-reveal',
                clearProps: 'transform,opacity,visibility',
              },
              delay
            );

            // Paired label pill locks onto its hairline figure right after arrival
            const labelPill = el.querySelector('.hero-node-pill');
            if (labelPill) {
              const pillSide = el.querySelector('[data-hero-node]')?.dataset.pillSide || 'bottom';
              tl.fromTo(
                labelPill,
                {
                  y: pillSide === 'top' ? -7 : 7,
                  scale: 0.88,
                  autoAlpha: 0,
                },
                {
                  y: 0,
                  scale: 1,
                  autoAlpha: 1,
                  duration: 0.46,
                  ease: 'silo-snap',
                  overwrite: 'auto',
                  clearProps: 'transform,opacity,visibility',
                },
                delay + 0.085
              );
            }
          } else if (kind === 'orb') {
            const drift = 16 + norm * 10;
            tl.fromTo(
              el,
              {
                x: -ux * drift,
                y: -uy * drift,
                scale: 0.62,
                autoAlpha: 0,
              },
              {
                x: 0,
                y: 0,
                scale: 1,
                autoAlpha: 1,
                duration: 0.52,
                ease: 'back.out(1.45)',
                clearProps: 'transform,opacity,visibility',
              },
              delay + 0.03
            );
          } else {
            const drift = 20 + norm * 12;
            tl.fromTo(
              el,
              {
                x: -ux * drift,
                y: -uy * drift * 0.85,
                scale: 0.86,
                autoAlpha: 0,
              },
              {
                x: 0,
                y: 0,
                scale: 1,
                autoAlpha: 1,
                duration: 0.56,
                ease: 'silo-snap',
                clearProps: 'transform,opacity,visibility',
              },
              delay
            );
          }
        });

        // 5. Scroll cue rises smoothly into its resting seat
        const cue = hero.querySelector('[data-hero-cue]');
        if (cue && isVisible(cue)) {
          tl.fromTo(
            cue,
            { y: 12, scale: 0.88, autoAlpha: 0 },
            {
              y: 0,
              scale: 1,
              autoAlpha: 1,
              duration: 0.46,
              ease: 'silo-snap',
              clearProps: 'transform,opacity,visibility',
            },
            0.56
          );
        }

        return () => {
          delete hero.dataset.heroAnimating;
        };
      });

      return () => mm.revert();
    },
    { dependencies: [reveal, layoutReady], scope: heroRef }
  );

  const tabletTop = shuffledItems.slice(0, 4);
  const tabletBottom = shuffledItems.slice(4);
  const mobileOrbitalTop = [
    {
      item: HERO_ITEMS.find((i) => i.id === 'smartphones'),
      posClass: 'left-0 top-[36px] w-[clamp(84px,25vw,106px)]',
      pillSide: 'bottom',
    },
    {
      item: HERO_ITEMS.find((i) => i.id === 'airpods'),
      posClass: 'left-[39%] top-0 w-[clamp(66px,19vw,78px)]',
      pillSide: 'bottom',
    },
    {
      item: HERO_ITEMS.find((i) => i.id === 'watches'),
      posClass: 'right-0 top-[26px] w-[clamp(76px,22vw,92px)]',
      pillSide: 'bottom',
    },
  ].filter((entry) => entry.item);
  const mobileOrbitalBottom = [
    {
      item: HERO_ITEMS.find((i) => i.id === 'laptops'),
      posClass: 'left-0 top-[6px] w-[clamp(88px,26vw,112px)]',
      pillSide: 'bottom',
    },
    {
      item: HERO_ITEMS.find((i) => i.id === 'headphones'),
      posClass: 'left-[38%] bottom-[2px] w-[clamp(72px,21vw,86px)]',
      pillSide: 'bottom',
    },
    {
      item: HERO_ITEMS.find((i) => i.id === 'tablets'),
      posClass: 'right-0 top-[20px] w-[clamp(76px,22vw,94px)]',
      pillSide: 'bottom',
    },
  ].filter((entry) => entry.item);
  const brandPillsOnly = corePills;
  const tabletTrustPills = EXTRA_PILLS.slice(0, 5);

  return (
    <section
      ref={heroRef}
      data-hero-in-view={heroInView ? 'true' : 'false'}
      aria-label="Silo showroom introduction"
      className="relative flex min-h-svh flex-col justify-between overflow-x-clip bg-canvas"
    >
      {/* Architectural watchmaker degree dial & CAD leader line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Outer degree bezel with 5° minor / 15° major ticks + cursor needle */}
        <div
          ref={ringOuterRef}
          data-hero-ring-outer
          className="absolute left-1/2 top-1/2 h-[min(78vw,740px)] w-[min(78vw,740px)] -translate-x-1/2 -translate-y-1/2"
        >
          <div ref={dialScrollRef} className="h-full w-full will-change-transform">
            <svg data-hero-dial-art viewBox="0 0 740 740" className="h-full w-full overflow-visible" fill="none">
              <circle cx="370" cy="370" r="356" stroke="rgba(23,23,26,0.08)" strokeWidth="1" />
              {Array.from({ length: 72 }).map((_, i) => {
                const deg = i * 5;
                const isMajor = deg % 15 === 0;
                const isCardinal = deg % 90 === 0;
                const y2 = isCardinal ? 28 : isMajor ? 24 : 19;
                return (
                  <line
                    key={deg}
                    x1="370"
                    y1="14"
                    x2="370"
                    y2={y2}
                    transform={`rotate(${deg} 370 370)`}
                    stroke={
                      isCardinal
                        ? 'rgba(23,23,26,0.34)'
                        : isMajor
                          ? 'rgba(23,23,26,0.18)'
                          : 'rgba(23,23,26,0.09)'
                    }
                    strokeWidth={isCardinal ? '1.25' : '1'}
                  />
                );
              })}
              {/* Whisper-quiet watchmaker cardinal bearings */}
              <text x="370" y="6" textAnchor="middle" fill="rgba(23,23,26,0.36)" fontSize="9.5" fontFamily="ui-monospace,monospace" letterSpacing="0.08em">000°</text>
              <text x="734" y="373" textAnchor="start" fill="rgba(23,23,26,0.36)" fontSize="9.5" fontFamily="ui-monospace,monospace" letterSpacing="0.08em">090°</text>
              <text x="370" y="741" textAnchor="middle" fill="rgba(23,23,26,0.36)" fontSize="9.5" fontFamily="ui-monospace,monospace" letterSpacing="0.08em">180°</text>
              <text x="6" y="373" textAnchor="end" fill="rgba(23,23,26,0.36)" fontSize="9.5" fontFamily="ui-monospace,monospace" letterSpacing="0.08em">270°</text>
            </svg>
          </div>

          {/* Live cursor-azimuth hairline needle riding outer perimeter */}
          <div
            ref={needleRef}
            className="absolute inset-0 will-change-transform"
            style={{ transform: 'rotate(0deg)' }}
          >
            <span className="absolute left-1/2 top-[2px] h-3.5 w-[1.5px] -translate-x-1/2 rounded-full bg-brand" />
          </div>
        </div>

        <div
          ref={ringInnerRef}
          data-hero-ring-inner
          className="absolute left-1/2 top-1/2 h-[min(52vw,470px)] w-[min(52vw,470px)] -translate-x-1/2 -translate-y-1/2"
        >
          <div ref={innerScrollRef} className="h-full w-full will-change-transform">
            <div className="hero-compass-spin h-full w-full rounded-full border border-dashed border-black/[0.09]" />
          </div>
        </div>

        {/* Active CAD leader line connecting compass bezel to hovered/focused schematic */}
        {leaderLine && (
          <svg
            viewBox={`0 0 ${leaderLine.w} ${leaderLine.h}`}
            className="absolute inset-0 h-full w-full"
            fill="none"
            data-hero-leader-line
          >
            <line
              x1={leaderLine.x1}
              y1={leaderLine.y1}
              x2={leaderLine.x2}
              y2={leaderLine.y2}
              stroke="rgba(0, 102, 204, 0.5)"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <circle cx={leaderLine.x1} cy={leaderLine.y1} r="2.5" fill="var(--color-brand)" />
            <circle
              cx={leaderLine.x2}
              cy={leaderLine.y2}
              r="5"
              stroke="rgba(0, 102, 204, 0.65)"
              strokeWidth="1"
            />
          </svg>
        )}

        <div
          data-hero-ring-bead
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Desktop (lg+) Seeded-Random Hover-Interactive Constellation across ALL four sides */}
      {breakpoint === 'desktop' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {desktopLayout &&
            shuffledItems.map((item) => {
              const pos = desktopLayout.nodePositions[item.id];
              if (!pos) return null;
              return (
                <div
                  key={item.id}
                  data-hero-float
                  data-hero-kind="figure"
                  style={{
                    left: `${pos.left}px`,
                    top: `${pos.top}px`,
                    width: `${pos.width}px`,
                  }}
                  className="absolute"
                >
                  <div className={item.floatClass}>
                    <HeroNode
                      item={item}
                      pillSide={pos.pillSide}
                      active={hoveredId === item.id}
                      onEnter={handleNodeEnter}
                      onLeave={handleNodeLeave}
                    />
                  </div>
                </div>
              );
            })}

          {desktopLayout &&
            standalonePills.map((pill, idx) => {
              const pos = desktopLayout.pillPositions[pill.id];
              if (!pos) return null;
              const floats = ['hero-float-b', 'hero-float-c', 'hero-float-d', 'hero-float-a'];
              return (
                <div
                  key={pill.id}
                  data-hero-float
                  data-hero-kind={pill.kind === 'orb' ? 'orb' : 'pill'}
                  data-hero-pill={pill.id}
                  style={{
                    left: `${pos.left}px`,
                    top: `${pos.top}px`,
                  }}
                  className="pointer-events-auto absolute"
                >
                  <div className={floats[idx % floats.length]}>
                    <StandalonePill
                      pill={pill}
                      cartCount={cartCount}
                      onSearch={openSearchOverlay}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Center Architectural Safe Stage */}
      <div className="pointer-events-none relative z-10 flex flex-1 flex-col items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24 text-center sm:px-8 sm:pt-24 sm:pb-12 lg:justify-center lg:px-10 lg:py-16">
        {/* Tablet (sm..md) top randomized hairlines + pills */}
        {breakpoint === 'tablet' && (
          <div className="pointer-events-auto mb-6 flex w-full max-w-[700px] flex-col items-center gap-4">
            <div className="grid w-full grid-cols-4 items-end justify-items-center gap-4">
              {tabletTop.map((item) => (
                <div key={item.id} data-hero-float data-hero-kind="figure" className="w-full max-w-[116px]">
                  <div style={{ transform: `translateY(${mobileJitter[item.id]}px)` }}>
                    <div className={item.floatClass}>
                      <HeroNode
                        item={item}
                        compact
                        pillSide={pillSides[item.id] === 'top' ? 'top' : 'bottom'}
                        active={hoveredId === item.id}
                        onEnter={handleNodeEnter}
                        onLeave={handleNodeLeave}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {tabletTrustPills.map((pill) => (
                <div key={pill.id} data-hero-float data-hero-kind="pill">
                  <StandalonePill pill={pill} cartCount={cartCount} onSearch={openSearchOverlay} compact />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile (<sm) top Silo wordmark + organic asymmetric upper constellation */}
        {breakpoint === 'mobile' && (
          <div className="pointer-events-auto flex w-full max-w-[440px] flex-col items-center gap-2">
            <Link
              to="/"
              aria-label="Silo home"
              className="brand-mark-trigger btn-press inline-flex min-h-9 items-center gap-2 text-ink"
            >
              <BrandMark className="h-5 w-5" />
              <span className="font-display text-[17px] font-semibold tracking-[-0.03em]">Silo</span>
            </Link>
            <div className="relative h-[148px] w-full min-[375px]:h-[160px]">
              {mobileOrbitalTop.map(({ item, posClass, pillSide }) => (
                <div
                  key={item.id}
                  data-hero-float
                  data-hero-kind="figure"
                  className={`absolute ${posClass}`}
                >
                  <div className={item.floatClass}>
                    <HeroNode
                      item={item}
                      compact
                      pillSide={pillSide}
                      active={hoveredId === item.id}
                      onEnter={handleNodeEnter}
                      onLeave={handleNodeLeave}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pure Middle Safe Zone — Monumental headline, concise demo copy, 1 primary CTA */}
        <div
          ref={centerStageRef}
          className="hero-center-copy pointer-events-auto relative mx-auto my-auto flex w-full max-w-[44rem] flex-col items-center justify-center py-2 sm:py-4 lg:py-0 xl:max-w-[50rem]"
        >
          <h1 className="font-display text-[2.2rem] font-semibold leading-[0.98] tracking-[-0.045em] text-ink pb-[0.12em] [text-wrap:balance] sm:text-[3.4rem] lg:text-[4.35rem] xl:text-[5rem]">
            <span className="silo-line-mask block pb-[0.1em] -mb-[0.1em]">
              <span data-hero-line className="block">
                Precision hardware,
              </span>
            </span>
            <span className="silo-line-mask block pb-[0.1em] -mb-[0.1em]">
              <span data-hero-line className="block">
                drafted in the open.
              </span>
            </span>
          </h1>

          <p
            data-hero-copy
            className="mx-auto mt-3 max-w-[44ch] text-[14px] leading-[1.5] tracking-[-0.005em] text-ink-muted sm:mt-5 sm:text-[16.5px] sm:leading-[1.55]"
          >
            Apple, Google, and Samsung hardware — portfolio demo featuring interactive scale
            comparison, GST invoice <span className="whitespace-nowrap">X-ray</span>, EMI split
            math, and IMEI verification.
          </p>

          <div className="mt-4 flex flex-row flex-wrap items-center justify-center gap-4 sm:mt-7">
            <Link
              to="/products"
              data-hero-btn
              data-sheen="true"
              className="hero-cta-sheen btn-press inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-7 text-[14.5px] font-semibold text-white hover:bg-brand-hover sm:px-8 sm:text-[15px]"
            >
              Shop catalog
            </Link>
            <button
              type="button"
              data-hero-btn
              onClick={onScrollNext}
              className="link-underline inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <span>Explore showroom</span>
              <ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {breakpoint === 'mobile' && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {brandPillsOnly.map((pill) => (
                <div key={pill.id} data-hero-float data-hero-kind="pill" className="flex items-center">
                  <StandalonePill pill={pill} cartCount={cartCount} onSearch={openSearchOverlay} compact />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tablet (sm..md) brand pills + 5 randomized hairlines */}
        {breakpoint === 'tablet' && (
          <div className="pointer-events-auto mt-6 flex w-full max-w-[740px] flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {brandPillsOnly.map((pill) => (
                <div key={pill.id} data-hero-float data-hero-kind="pill">
                  <StandalonePill pill={pill} cartCount={cartCount} onSearch={openSearchOverlay} compact />
                </div>
              ))}
            </div>
            <div className="grid w-full grid-cols-5 items-end justify-items-center gap-3">
              {tabletBottom.map((item) => (
                <div key={item.id} data-hero-float data-hero-kind="figure" className="w-full max-w-[114px]">
                  <div style={{ transform: `translateY(${mobileJitter[item.id]}px)` }}>
                    <div className={item.floatClass}>
                      <HeroNode
                        item={item}
                        compact
                        pillSide={pillSides[item.id] === 'top' ? 'top' : 'bottom'}
                        active={hoveredId === item.id}
                        onEnter={handleNodeEnter}
                        onLeave={handleNodeLeave}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mobile (<sm) organic asymmetric lower constellation */}
        {breakpoint === 'mobile' && (
          <div className="pointer-events-auto relative h-[158px] w-full max-w-[440px] min-[375px]:h-[172px]">
            {mobileOrbitalBottom.map(({ item, posClass, pillSide }) => (
              <div
                key={item.id}
                data-hero-float
                data-hero-kind="figure"
                className={`absolute ${posClass}`}
              >
                <div className={item.floatClass}>
                  <HeroNode
                    item={item}
                    compact
                    pillSide={pillSide}
                    active={hoveredId === item.id}
                    onEnter={handleNodeEnter}
                    onLeave={handleNodeLeave}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Corner-pinned observatory drafting telemetry + scroll cue on desktop */}
      {breakpoint === 'desktop' && (
        <>
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-7 left-12 z-20 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-subtle tabular-nums"
          >
            [ {products.length || 29} Models &middot; INR ]
          </p>
          <p
            ref={azimuthRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-7 right-12 z-20 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-subtle tabular-nums"
          >
            AZ 000&deg;
          </p>
          <button
            type="button"
            data-hero-cue
            onClick={onScrollNext}
            aria-label="Scroll to hardware showroom"
            className="btn-press absolute bottom-6 left-1/2 z-20 inline-flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-line-strong bg-surface/90 text-ink hover:bg-surface"
          >
            <ArrowDown className="scroll-cue-bob h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  );
}
