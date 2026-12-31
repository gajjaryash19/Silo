import { useEffect, useRef, useState } from 'react';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';

/**
 * Side-elevation Silo CAD fulfillment rig rolling continuously right.
 * Matches HeroVectorArt.jsx's precision Apple/Braun CAD drafting style on #08080A obsidian.
 *
 * Physics match:
 *   - Wheel outer radius R = 19 -> circumference = 2 * pi * 19 = 119.38 px
 *   - Calibrated ruler ground track repeats every 120 px, translating -120 px in 0.9s linear
 *   - Wheel spins +360 deg clockwise in the exact same 0.9s linear
 *   => zero tire slip at every viewport width inside the shared SVG viewBox.
 *
 * Performance & Accessibility:
 *   - Compositor-only ambient transforms & opacity (zero layout/filter/dashoffset churn).
 *   - IntersectionObserver pauses animations whenever the footer is scrolled off-screen.
 *   - Interactive CAD leader-line callout links hover/focus between cart stacks and footer links.
 */

const WHEEL_R = 19;
const WHEEL_CY = 217; // tire bottom edge tangent to ground datum y = 236
const WHEEL_BACK_X = 232;
const WHEEL_FRONT_X = 408;
const GROUND_Y = 236;
const SPOKE_ANGLES = [0, 60, 120, 180, 240, 300];
const TREAD_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

// Precision CAD retail cartons descending smoothly from rear tall laptop stack to sloped front nose
const BOXES = [
  {
    id: 'laptop-16',
    group: 'laptops',
    x: 208,
    y: 48,
    w: 38,
    h: 124,
    lidH: 18,
    label: '16-inch laptop box',
    to: '/products?category=laptops',
    glyph: 'laptop-open',
  },
  {
    id: 'laptop-13',
    group: 'laptops',
    x: 250,
    y: 68,
    w: 24,
    h: 104,
    lidH: 14,
    label: '13-inch laptop box',
    to: '/products?category=laptops',
    glyph: 'laptop-edge',
  },
  {
    id: 'phone-a',
    group: 'phones',
    x: 280,
    y: 94,
    w: 31,
    h: 78,
    lidH: 14,
    label: 'Pro smartphone box',
    to: '/products?category=smartphones',
    glyph: 'phone-rear',
  },
  {
    id: 'phone-b',
    group: 'phones',
    x: 315,
    y: 94,
    w: 31,
    h: 78,
    lidH: 14,
    label: 'Smartphone box',
    to: '/products?category=smartphones',
    glyph: 'phone-front',
  },
  {
    id: 'phone-c',
    group: 'phones',
    x: 280,
    y: 72,
    w: 66,
    h: 20,
    lidH: 6,
    label: 'Flat flagship phone box',
    to: '/products?category=smartphones',
    glyph: 'phone-flat',
  },
  {
    id: 'audio-hp',
    group: 'audio',
    x: 352,
    y: 114,
    w: 34,
    h: 58,
    lidH: 11,
    label: 'Headphones box',
    to: '/products?category=earbuds-and-headphones',
    glyph: 'headphones',
  },
  {
    id: 'audio-buds',
    group: 'audio',
    x: 352,
    y: 81,
    w: 34,
    h: 31,
    lidH: 7,
    label: 'Earbuds case box',
    to: '/products?category=earbuds-and-headphones',
    glyph: 'earbuds',
  },
  {
    id: 'charger-brick',
    group: 'chargers',
    x: 391,
    y: 132,
    w: 30,
    h: 40,
    lidH: 9,
    label: 'GaN charger box',
    to: '/products?category=smart-tags-and-trackers',
    glyph: 'charger',
  },
  {
    id: 'charger-cable',
    group: 'chargers',
    x: 391,
    y: 103,
    w: 30,
    h: 27,
    lidH: 6,
    label: 'USB-C cable and tag box',
    to: '/products?category=smart-tags-and-trackers',
    glyph: 'tag',
  },
];

// CAD callout pin anchors matching the hero watchmaker leader-line visual grammar
const GROUP_CALLOUTS = {
  laptops: { x: 238, topY: 33, label: 'LAPTOPS', labelX: 238 },
  phones: { x: 313, topY: 57, label: 'SMARTPHONES', labelX: 313 },
  audio: { x: 369, topY: 66, label: 'AUDIO', labelX: 369 },
  chargers: { x: 406, topY: 88, label: 'ACCESSORIES', labelX: 406 },
};

// Repeating 120px ground ruler tiles spanning x = 0..840 for seamless -120px loop
const ROAD_TILE_OFFSETS = [0, 120, 240, 360, 480, 600, 720];

// Restrained laminar wind-tunnel streamlines (low visual noise, pure drafting calm)
const AIR_STREAKS = [
  { id: 's1', x: 560, y: 34, len: 118, h: 0.9, op: 0.28, dur: '1.35s', delay: '-0.25s', lane: 'mid' },
  { id: 's2', x: 600, y: 74, len: 144, h: 1.0, op: 0.34, dur: '1.05s', delay: '-0.62s', lane: 'fast' },
  { id: 's3', x: 580, y: 124, len: 96, h: 0.85, op: 0.22, dur: '1.42s', delay: '-0.18s', lane: 'mid' },
  { id: 's4', x: 615, y: 168, len: 132, h: 0.95, op: 0.3, dur: '0.96s', delay: '-0.48s', lane: 'fast' },
  { id: 's5', x: 590, y: 204, len: 90, h: 0.85, op: 0.22, dur: '0.88s', delay: '-0.12s', lane: 'fast' },
];

// Side-wall basket vertical posts & horizontal tie rails
const BASKET_X_POSTS = [242, 277, 313, 349, 388];
const BASKET_Y_RAILS = [112, 143];

function SideCasterWheel({ cx }) {
  const forkTopX = cx + 6;
  const forkTopY = 194;

  return (
    <g>
      {/* Precision twin-plate swivel caster fork & ball-race collar */}
      <rect
        x={forkTopX - 7.5}
        y={forkTopY - 2.2}
        width="15"
        height="4.4"
        rx="1.2"
        fill="var(--fc-plate)"
        stroke="var(--fc-edge)"
        strokeWidth="1.15"
      />
      <rect
        x={forkTopX - 5.5}
        y={forkTopY + 2.2}
        width="11"
        height="2.4"
        rx="0.8"
        fill="var(--fc-plate)"
        stroke="var(--fc-mid)"
        strokeWidth="0.9"
      />
      <path
        d={`M ${forkTopX - 4.4} ${forkTopY + 4.6} L ${cx - 4.2} ${WHEEL_CY} L ${cx + 4.2} ${WHEEL_CY} L ${forkTopX + 5.2} ${forkTopY + 4.6} Z`}
        fill="var(--fc-plate)"
        stroke="var(--fc-edge)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <line
        x1={forkTopX}
        y1={forkTopY + 5.2}
        x2={cx}
        y2={WHEEL_CY - 4}
        stroke="var(--fc-lo)"
        strokeWidth="0.9"
      />
      <circle cx={forkTopX - 4.2} cy={forkTopY} r="0.8" fill="var(--fc-hi)" opacity="0.65" />
      <circle cx={forkTopX + 4.2} cy={forkTopY} r="0.8" fill="var(--fc-hi)" opacity="0.65" />

      {/* Ground contact reflection line directly underneath tire tangent */}
      <ellipse
        cx={cx}
        cy={GROUND_Y}
        rx="13.5"
        ry="1.7"
        fill="#F4F4F6"
        fillOpacity="0.2"
        aria-hidden="true"
      />

      {/* Spinning machined wheel strictly centered at local (0, 0) */}
      <g transform={`translate(${cx}, ${WHEEL_CY})`}>
        <g className="fc-wheel-spin">
          {/* Outer vulcanized rubber tire */}
          <circle
            cx="0"
            cy="0"
            r={WHEEL_R}
            fill="#040406"
            stroke="var(--fc-hi)"
            strokeWidth="1.65"
          />
          {/* Subtle inner sidewall rib */}
          <circle
            cx="0"
            cy="0"
            r="15.3"
            fill="none"
            stroke="var(--fc-lo)"
            strokeWidth="0.9"
          />
          {/* Balanced radial tread ticks */}
          {TREAD_ANGLES.map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-(WHEEL_R - 1.0)}
              x2="0"
              y2={-(WHEEL_R - 3.0)}
              transform={`rotate(${deg})`}
              stroke="var(--fc-mid)"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
          ))}
          {/* Machined alloy rim barrel */}
          <circle
            cx="0"
            cy="0"
            r="12.6"
            fill="var(--fc-plate)"
            stroke="var(--fc-edge)"
            strokeWidth="1.15"
          />
          {/* 6 precision split-spoke ribs (index 0 bright key spoke for crisp clockwise read) */}
          {SPOKE_ANGLES.map((deg, idx) => (
            <g key={deg} transform={`rotate(${deg})`}>
              <line
                x1="0"
                y1="-4.5"
                x2="0"
                y2="-12.1"
                stroke={idx === 0 ? 'var(--fc-hi)' : idx === 3 ? 'var(--fc-box-top)' : 'var(--fc-edge)'}
                strokeWidth={idx === 0 ? '1.5' : '0.95'}
                strokeLinecap="round"
              />
              {idx % 2 === 0 && (
                <circle cx="0" cy="-10.2" r="0.65" fill="var(--fc-mid)" />
              )}
            </g>
          ))}
          {/* Valve stem indicator */}
          <rect x="-0.85" y="-14.9" width="1.7" height="2.4" rx="0.6" fill="var(--fc-hi)" />
          {/* Machined bearing hub */}
          <circle
            cx="0"
            cy="0"
            r="4.5"
            fill="var(--fc-plate)"
            stroke="var(--fc-hi)"
            strokeWidth="1.2"
          />
        </g>

        {/* Stationary leading-edge specular rim glint */}
        <path
          d="M 8.2 -16.4 A 18.3 18.3 0 0 1 17.2 -6.2"
          fill="none"
          stroke="#F4F4F6"
          strokeOpacity="0.62"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Stationary hex axle bolt cap layered over spinning hub */}
        <circle cx="0" cy="0" r="1.7" fill="var(--fc-hi)" />
        <circle cx="0" cy="0" r="0.7" fill="var(--fc-plate)" />
      </g>
    </g>
  );
}

/**
 * Engraved hardware CAD silhouettes printed cleanly on each retail carton,
 * sharing the exact front-elevation drafting grammar of HeroVectorArt.jsx.
 */
function BoxCadArtwork({ box }) {
  const { x, y, w, h, lidH, glyph } = box;
  const cx = x + w / 2;
  const bodyTop = y + lidH;
  const bodyMidY = bodyTop + (h - lidH) / 2;

  return (
    <>
      {/* Precision lid overlap seam */}
      <line
        x1={x}
        y1={bodyTop}
        x2={x + w}
        y2={bodyTop}
        stroke="var(--fc-box-seam)"
        strokeWidth="0.9"
      />
      {/* Top inner hairline bevel */}
      <line
        x1={x + 4}
        y1={y + 3}
        x2={x + w - 4}
        y2={y + 3}
        stroke="var(--fc-box-top)"
        strokeWidth="0.65"
        strokeOpacity="0.4"
        strokeLinecap="round"
      />

      {glyph === 'laptop-open' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Miniature open MacBook front-elevation CAD mark */}
          <rect x={cx - 10} y={bodyTop + 26} width="20" height="13" rx="1.4" strokeWidth="1" />
          <line x1={cx - 2} y1={bodyTop + 27.2} x2={cx + 2} y2={bodyTop + 27.2} strokeWidth="0.9" />
          <path d={`M ${cx - 10} ${bodyTop + 39.5} L ${cx + 10} ${bodyTop + 39.5} L ${cx + 13} ${bodyTop + 44} L ${cx - 13} ${bodyTop + 44} Z`} strokeWidth="0.95" />
          {/* Tear-strip spec rule & clean barcode block */}
          <line x1={x + 8} y1={y + h - 34} x2={x + w - 8} y2={y + h - 34} strokeWidth="0.7" stroke="var(--fc-box-seam)" strokeDasharray="2.5 2.5" />
          <line x1={x + 11} y1={y + h - 19} x2={x + 11} y2={y + h - 11} strokeWidth="0.95" stroke="var(--fc-box-seam)" />
          <line x1={x + 14.5} y1={y + h - 19} x2={x + 14.5} y2={y + h - 11} strokeWidth="0.6" stroke="var(--fc-box-seam)" />
          <line x1={x + 17.5} y1={y + h - 19} x2={x + 17.5} y2={y + h - 11} strokeWidth="1.05" stroke="var(--fc-box-seam)" />
          <line x1={x + 21.5} y1={y + h - 19} x2={x + 21.5} y2={y + h - 11} strokeWidth="0.7" stroke="var(--fc-box-seam)" />
          <line x1={x + 25} y1={y + h - 19} x2={x + 25} y2={y + h - 11} strokeWidth="0.9" stroke="var(--fc-box-seam)" />
        </g>
      )}

      {glyph === 'laptop-edge' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round">
          {/* Sleek closed clamshell side-edge profile */}
          <line x1={cx - 1.4} y1={bodyTop + 18} x2={cx - 1.4} y2={bodyTop + 56} strokeWidth="0.9" />
          <line x1={cx + 1.4} y1={bodyTop + 18} x2={cx + 1.4} y2={bodyTop + 56} strokeWidth="0.9" />
          <line x1={cx - 1.4} y1={bodyTop + 18} x2={cx + 1.4} y2={bodyTop + 18} strokeWidth="0.9" />
          <line x1={cx - 1.4} y1={bodyTop + 56} x2={cx + 1.4} y2={bodyTop + 56} strokeWidth="0.9" />
          <line x1={cx} y1={y + 4} x2={cx} y2={bodyTop - 2} stroke="var(--fc-box-seam)" strokeWidth="0.8" />
          <line x1={x + 6} y1={y + h - 12} x2={x + w - 6} y2={y + h - 12} stroke="var(--fc-box-seam)" strokeWidth="0.75" />
        </g>
      )}

      {glyph === 'phone-rear' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Flagship rear titanium silhouette w/ triple sapphire camera island */}
          <rect x={cx - 8.5} y={bodyTop + 10} width="17" height="36" rx="4" strokeWidth="1" />
          <rect x={cx - 6.3} y={bodyTop + 12.2} width="7.8" height="8.4" rx="2.2" strokeWidth="0.85" />
          <circle cx={cx - 4.1} cy={bodyTop + 14.5} r="1.2" strokeWidth="0.75" />
          <circle cx={cx - 4.1} cy={bodyTop + 18.2} r="1.2" strokeWidth="0.75" />
          <circle cx={cx - 0.6} cy={bodyTop + 16.3} r="1.2" strokeWidth="0.75" />
        </g>
      )}

      {glyph === 'phone-front' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Flagship front display silhouette w/ Dynamic Island & home bar */}
          <rect x={cx - 8.5} y={bodyTop + 10} width="17" height="36" rx="4" strokeWidth="1" />
          <line x1={cx - 2.6} y1={bodyTop + 13.5} x2={cx + 2.6} y2={bodyTop + 13.5} strokeWidth="1.15" />
          <line x1={cx - 3.6} y1={bodyTop + 42.5} x2={cx + 3.6} y2={bodyTop + 42.5} strokeWidth="0.85" stroke="var(--fc-box-seam)" />
        </g>
      )}

      {glyph === 'phone-flat' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round">
          <line x1={x + 10} y1={bodyMidY} x2={x + 36} y2={bodyMidY} strokeWidth="0.9" />
          <rect x={x + w - 18} y={bodyMidY - 2.2} width="9" height="4.4" rx="2" strokeWidth="0.85" />
        </g>
      )}

      {glyph === 'headphones' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* AirPods Max front-elevation silhouette */}
          <path d={`M ${cx - 8} ${bodyMidY + 2} C ${cx - 8} ${bodyMidY - 12} ${cx + 8} ${bodyMidY - 12} ${cx + 8} ${bodyMidY + 2}`} strokeWidth="1.05" />
          <rect x={cx - 10.5} y={bodyMidY + 0.5} width="5" height="10" rx="2.5" strokeWidth="0.95" />
          <rect x={cx + 5.5} y={bodyMidY + 0.5} width="5" height="10" rx="2.5" strokeWidth="0.95" />
        </g>
      )}

      {glyph === 'earbuds' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round">
          {/* Pebble charging case contour */}
          <rect x={cx - 9} y={bodyMidY - 5.2} width="18" height="10.4" rx="4.8" strokeWidth="0.95" />
          <line x1={cx - 8.5} y1={bodyMidY - 1.2} x2={cx + 8.5} y2={bodyMidY - 1.2} strokeWidth="0.7" stroke="var(--fc-box-seam)" />
          <circle cx={cx} cy={bodyMidY + 1.8} r="0.8" fill="var(--fc-box-glyph)" stroke="none" />
        </g>
      )}

      {glyph === 'charger' && (
        <g stroke="var(--fc-box-glyph)" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* GaN power adapter brick w/ twin prongs */}
          <rect x={cx - 4.5} y={bodyMidY - 6} width="11" height="12" rx="2.5" strokeWidth="0.95" />
          <line x1={cx - 8.5} y1={bodyMidY - 2.6} x2={cx - 4.5} y2={bodyMidY - 2.6} strokeWidth="1" />
          <line x1={cx - 8.5} y1={bodyMidY + 2.6} x2={cx - 4.5} y2={bodyMidY + 2.6} strokeWidth="1" />
          <line x1={cx + 6.5} y1={bodyMidY} x2={cx + 9.5} y2={bodyMidY} strokeWidth="0.9" stroke="var(--fc-box-seam)" />
        </g>
      )}

      {glyph === 'tag' && (
        <g stroke="var(--fc-box-glyph)" fill="none">
          {/* Circular AirTag locator disc mark */}
          <circle cx={cx} cy={bodyMidY} r="5.5" strokeWidth="0.95" />
          <circle cx={cx} cy={bodyMidY} r="2.2" strokeWidth="0.75" stroke="var(--fc-box-seam)" />
          <circle cx={cx} cy={bodyMidY} r="0.75" fill="var(--fc-box-glyph)" stroke="none" />
        </g>
      )}
    </>
  );
}

export function FooterCart({ activeGroup: controlledGroup, onActiveGroupChange }) {
  const [internalGroup, setInternalGroup] = useState(null);
  const [inView, setInView] = useState(true);
  const rootRef = useRef(null);
  const navigate = useTransitionNavigate();

  const activeGroup = controlledGroup !== undefined ? controlledGroup : internalGroup;
  const setActiveGroup = (next) => {
    if (onActiveGroupChange) onActiveGroupChange(next);
    else setInternalGroup(next);
  };

  // Pause CSS animations automatically when the footer is off-screen (0% idle GPU cost)
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const activeCallout = activeGroup ? GROUP_CALLOUTS[activeGroup] : null;

  return (
    <div
      ref={rootRef}
      data-in-view={inView ? 'true' : 'false'}
      data-active-group={activeGroup || ''}
      onMouseLeave={() => setActiveGroup(null)}
      className="fc-root relative flex w-full flex-col items-center"
    >
      <div className="relative w-full max-w-[700px]">
        <svg
          viewBox="0 0 640 272"
          fill="none"
          role="img"
          aria-label="Side elevation CAD illustration of a Silo fulfillment cart rolling right carrying laptop, smartphone, audio, and accessory boxes"
          className="h-auto w-full overflow-hidden"
        >
          <defs>
            <clipPath id="fc-stage-clip">
              <rect x="0" y="0" width="640" height="272" />
            </clipPath>

            {/* Tapered horizontal wind streamline gradient */}
            <linearGradient id="fc-air-grad" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#F4F4F6" stopOpacity="0" />
              <stop offset="16%" stopColor="#F4F4F6" stopOpacity="0.9" />
              <stop offset="56%" stopColor="#F4F4F6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#F4F4F6" stopOpacity="0" />
            </linearGradient>

            {/* Matte near-true-black studio carton fill with whisper-subtle right directional light */}
            <linearGradient id="fc-box-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#08080A" />
              <stop offset="60%" stopColor="#0E0E12" />
              <stop offset="100%" stopColor="#16161B" />
            </linearGradient>

            <linearGradient id="fc-box-fill-hi" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D0D12" />
              <stop offset="55%" stopColor="#15151C" />
              <stop offset="100%" stopColor="#1E1E28" />
            </linearGradient>

            {/* Top tubular steel rim directional gradient */}
            <linearGradient id="fc-rim-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9A9AA3" />
              <stop offset="66%" stopColor="#E4E4EA" />
              <stop offset="100%" stopColor="#F4F4F6" />
            </linearGradient>

            {/* Horizontal edge fade masks */}
            <mask id="fc-road-mask">
              <rect x="0" y="220" width="640" height="50" fill="url(#fc-road-mask-grad)" />
            </mask>
            <linearGradient id="fc-road-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="10%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="90%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <mask id="fc-air-mask">
              <rect x="0" y="0" width="640" height="272" fill="url(#fc-air-mask-grad)" />
            </mask>
            <linearGradient id="fc-air-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="8%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="92%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath="url(#fc-stage-clip)">
            {/* Subtle Swiss drafting registration ticks in upper corners (links to hero observatory) */}
            <g aria-hidden="true" stroke="rgba(244,244,246,0.16)" strokeWidth="0.9">
              <path d="M 36 22 L 36 14 L 44 14" fill="none" />
              <path d="M 604 22 L 604 14 L 596 14" fill="none" />
            </g>

            {/* Restrained laminar airflow streamlines (background layer) */}
            <g mask="url(#fc-air-mask)" aria-hidden="true">
              {AIR_STREAKS.slice(0, 3).map((s) => (
                <g
                  key={s.id}
                  className={`fc-air fc-air-${s.lane}`}
                  style={{ '--fc-air-dur': s.dur, '--fc-air-delay': s.delay }}
                >
                  <rect
                    x={s.x - s.len}
                    y={s.y - s.h / 2}
                    width={s.len}
                    height={s.h}
                    rx={s.h / 2}
                    fill="url(#fc-air-grad)"
                    fillOpacity={s.op}
                  />
                </g>
              ))}

              {/* Dual architectural wind-tunnel contour curves */}
              <path
                d="M 498 112 C 462 84 426 56 376 44 C 322 30 264 24 210 27 C 166 30 132 40 100 54"
                fill="none"
                stroke="#F4F4F6"
                strokeOpacity="0.22"
                strokeWidth="0.95"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-a"
              />
              <path
                d="M 476 116 C 452 94 420 74 378 64 C 336 54 288 46 238 46"
                fill="none"
                stroke="#F4F4F6"
                strokeOpacity="0.14"
                strokeWidth="0.85"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-b"
              />
            </g>

            {/* Calibrated 120px precision ground ruler datum (1:1 synced with R=19 wheel circumference) */}
            <g mask="url(#fc-road-mask)" aria-hidden="true">
              <line
                x1="0"
                y1={GROUND_Y}
                x2="640"
                y2={GROUND_Y}
                stroke="rgba(244,244,246,0.22)"
                strokeWidth="1"
              />

              <g className="fc-road-scroll">
                {ROAD_TILE_OFFSETS.map((ox) => (
                  <g key={ox} transform={`translate(${ox}, 0)`}>
                    {/* Major 120px calibration notch */}
                    <line
                      x1="0"
                      y1={GROUND_Y}
                      x2="0"
                      y2={GROUND_Y + 7}
                      stroke="var(--fc-edge)"
                      strokeWidth="1.05"
                      strokeOpacity="0.65"
                    />
                    <line
                      x1="0"
                      y1={GROUND_Y}
                      x2="18"
                      y2={GROUND_Y}
                      stroke="var(--fc-edge)"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                      strokeOpacity="0.58"
                    />
                    {/* Minor ruler ticks (20px increments) */}
                    <line x1="20" y1={GROUND_Y} x2="20" y2={GROUND_Y + 3.2} stroke="var(--fc-mid)" strokeWidth="0.8" />
                    <line x1="40" y1={GROUND_Y} x2="40" y2={GROUND_Y + 3.2} stroke="var(--fc-mid)" strokeWidth="0.8" />
                    {/* Half-period 60px tick */}
                    <line
                      x1="60"
                      y1={GROUND_Y}
                      x2="60"
                      y2={GROUND_Y + 5.5}
                      stroke="var(--fc-mid)"
                      strokeWidth="0.95"
                      strokeOpacity="0.85"
                    />
                    <line x1="80" y1={GROUND_Y} x2="80" y2={GROUND_Y + 3.2} stroke="var(--fc-mid)" strokeWidth="0.8" />
                    <line x1="100" y1={GROUND_Y} x2="100" y2={GROUND_Y + 3.2} stroke="var(--fc-mid)" strokeWidth="0.8" />
                  </g>
                ))}
              </g>

              {/* Sparse foreground parallax hairline dashes */}
              <g className="fc-road-scroll-fast">
                {ROAD_TILE_OFFSETS.map((ox) => (
                  <g key={`fg-${ox}`} transform={`translate(${ox}, 0)`}>
                    <line
                      x1="12"
                      y1={GROUND_Y + 12}
                      x2="34"
                      y2={GROUND_Y + 12}
                      stroke="rgba(244,244,246,0.12)"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                    />
                    <line
                      x1="78"
                      y1={GROUND_Y + 12}
                      x2="88"
                      y2={GROUND_Y + 12}
                      stroke="rgba(244,244,246,0.09)"
                      strokeWidth="0.85"
                      strokeLinecap="round"
                    />
                  </g>
                ))}
              </g>
            </g>

            {/* Grounded under-chassis contact reflection */}
            <ellipse
              cx="320"
              cy={GROUND_Y}
              rx="118"
              ry="3.2"
              fill="#F4F4F6"
              fillOpacity="0.06"
              className="fc-ground-shadow"
            />

            {/* Main horizontal rolling cart rig — wheel bottoms stay tangent to y = 236 */}
            <g className="fc-cart-ride">
              {/* Interactive CAD leader-line callout riding above active cargo group */}
              {activeCallout && (
                <g
                  aria-hidden="true"
                  className="fc-callout pointer-events-none"
                >
                  <line
                    x1={activeCallout.x}
                    y1={activeCallout.topY}
                    x2={activeCallout.x}
                    y2="18"
                    stroke="rgba(124,184,255,0.65)"
                    strokeWidth="0.95"
                    strokeDasharray="3 2.5"
                  />
                  <circle
                    cx={activeCallout.x}
                    cy={activeCallout.topY}
                    r="2.4"
                    fill="#7CB8FF"
                  />
                  <circle
                    cx={activeCallout.x}
                    cy={activeCallout.topY}
                    r="4.8"
                    stroke="rgba(124,184,255,0.45)"
                    strokeWidth="0.9"
                  />
                  <text
                    x={activeCallout.labelX}
                    y="12"
                    textAnchor="middle"
                    fill="#7CB8FF"
                    fontSize="8.5"
                    fontFamily="ui-monospace, monospace"
                    letterSpacing="0.14em"
                  >
                    {activeCallout.label}
                  </text>
                </g>
              )}

              {/* Sprung upper body: calm damped suspension heave & micro-pitch */}
              <g className="fc-chassis-spring">
                {/* Subtle far-side steel frame depth */}
                <g stroke="var(--fc-lo)" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 194 74 L 444 84 L 424 169 L 204 169 Z" fill="#040406" fillOpacity="0.82" />
                  {BASKET_X_POSTS.map((bx) => (
                    <line
                      key={`back-x-${bx}`}
                      x1={bx}
                      y1={75 + ((bx - 194) / 250) * 10}
                      x2={bx + 2}
                      y2="169"
                    />
                  ))}
                  {BASKET_Y_RAILS.map((by) => (
                    <line key={`back-y-${by}`} x1="199" y1={by} x2="434" y2={by} />
                  ))}
                </g>

                {/* Double-rail industrial chassis deck & front nose fairing */}
                <g stroke="var(--fc-edge)" strokeLinecap="round" strokeLinejoin="round">
                  {/* Primary structural bed tube */}
                  <line x1="208" y1="194" x2="425" y2="194" strokeWidth="3.2" stroke="var(--fc-edge)" />
                  <line x1="208" y1="194" x2="425" y2="194" stroke="var(--fc-plate)" strokeWidth="1.2" />
                  {/* Lower stiffener rail */}
                  <line x1="226" y1="184" x2="404" y2="184" stroke="var(--fc-mid)" strokeWidth="1.15" />
                  {/* Truss struts connecting basket floor to main bed */}
                  <path
                    d="M 218 172 L 222 194 M 262 172 L 250 194 M 332 172 L 332 184 M 404 172 L 412 194"
                    strokeWidth="1.35"
                    stroke="var(--fc-mid)"
                  />
                  {/* Rivet pins */}
                  <circle cx="222" cy="194" r="1.1" fill="var(--fc-hi)" stroke="none" opacity="0.7" />
                  <circle cx="250" cy="194" r="1.0" fill="var(--fc-edge)" stroke="none" opacity="0.6" />
                  <circle cx="412" cy="194" r="1.1" fill="var(--fc-hi)" stroke="none" opacity="0.7" />
                  {/* Front elastomer corner bumper & swept nose skid */}
                  <rect
                    x="443"
                    y="83"
                    width="8"
                    height="12"
                    rx="3.2"
                    fill="var(--fc-plate)"
                    stroke="var(--fc-hi)"
                    strokeWidth="1.35"
                  />
                  <line x1="447" y1="86" x2="447" y2="92" stroke="var(--fc-mid)" strokeWidth="0.9" />
                  <path
                    d="M 422 172 L 435 172 C 440 172 442 176.5 438.5 180 L 424 194"
                    stroke="var(--fc-edge)"
                    strokeWidth="1.55"
                    fill="none"
                  />
                  {/* Subtle Silo capsule mark plate on the side deck */}
                  <g transform="translate(306, 177)" opacity="0.72">
                    <rect x="0" y="0" width="28" height="11" rx="3" fill="var(--fc-plate)" stroke="var(--fc-mid)" strokeWidth="0.85" />
                    <line x1="6" y1="5.5" x2="22" y2="5.5" stroke="var(--fc-hi)" strokeWidth="0.9" strokeDasharray="3 2.5" />
                  </g>
                </g>

                {/* Tubular steel push handle w/ structural gusset & knurled cylindrical grip */}
                <g className="fc-handle" strokeLinecap="round" strokeLinejoin="round">
                  {/* Rear support tube from chassis to handle bend */}
                  <line x1="210" y1="194" x2="188" y2="66" stroke="var(--fc-edge)" strokeWidth="2.1" />
                  <line x1="210" y1="194" x2="188" y2="66" stroke="var(--fc-plate)" strokeWidth="0.75" />
                  {/* Small gusset brace */}
                  <path d="M 190 79 L 201 89" stroke="var(--fc-mid)" strokeWidth="1" />
                  {/* Dual-stroke upper push arc */}
                  <path
                    d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                    stroke="var(--fc-hi)"
                    strokeWidth="3.5"
                    fill="none"
                  />
                  <path
                    d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                    stroke="var(--fc-plate)"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  {/* End-on anodized grip bar */}
                  <circle
                    cx="154"
                    cy="47.5"
                    r="5.6"
                    fill="var(--fc-plate)"
                    stroke="var(--fc-hi)"
                    strokeWidth="1.65"
                  />
                  <circle cx="154" cy="47.5" r="2.8" fill="none" stroke="var(--fc-mid)" strokeWidth="0.85" />
                  <circle cx="154" cy="47.5" r="1.2" fill="var(--fc-hi)" />
                </g>

                {/* Interactive hardware CAD retail cartons with inertial micro-sway */}
                <g className="fc-cargo-sway">
                  {BOXES.map((box, idx) => {
                    const isHighlighted = activeGroup === box.group;
                    const isDimmed = activeGroup !== null && activeGroup !== box.group;

                    return (
                      <g
                        key={box.id}
                        role="link"
                        tabIndex={0}
                        aria-label={`${box.label} — view category`}
                        data-group={box.group}
                        data-highlighted={isHighlighted ? 'true' : 'false'}
                        data-dimmed={isDimmed ? 'true' : 'false'}
                        style={{ '--fc-lift-delay': `${(idx % 3) * 18}ms` }}
                        className="fc-box cursor-pointer outline-none"
                        onMouseEnter={() => setActiveGroup(box.group)}
                        onFocus={() => setActiveGroup(box.group)}
                        onBlur={() => setActiveGroup(null)}
                        onClick={() => navigate(box.to)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(box.to);
                          }
                        }}
                      >
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.w}
                          height={box.h}
                          rx="2.4"
                          fill={isHighlighted ? 'url(#fc-box-fill-hi)' : 'url(#fc-box-fill)'}
                          stroke="var(--fc-box-stroke)"
                          strokeWidth="1.2"
                          className="fc-box-shell"
                        />
                        {/* Leading right edge catches forward drafting light */}
                        <line
                          x1={box.x + box.w}
                          y1={box.y + 2.5}
                          x2={box.x + box.w}
                          y2={box.y + box.h - 2.5}
                          stroke="var(--fc-box-edge)"
                          strokeWidth="1.3"
                        />
                        {/* Top rim line */}
                        <line
                          x1={box.x + 2.5}
                          y1={box.y}
                          x2={box.x + box.w - 2.5}
                          y2={box.y}
                          stroke="var(--fc-box-top)"
                          strokeWidth="1.35"
                        />
                        {/* Micro top-right specular corner tick */}
                        <path
                          d={`M ${box.x + box.w - 5.5} ${box.y} L ${box.x + box.w - 2} ${box.y} Q ${box.x + box.w} ${box.y} ${box.x + box.w} ${box.y + 2} L ${box.x + box.w} ${box.y + 5.5}`}
                          fill="none"
                          stroke={isHighlighted ? '#7CB8FF' : '#F4F4F6'}
                          strokeOpacity={isHighlighted ? '1' : '0.42'}
                          strokeWidth="1.1"
                          strokeLinecap="round"
                        />
                        <BoxCadArtwork box={box} />
                      </g>
                    );
                  })}
                </g>

                {/* Near-side lightweight wireframe basket cage (translucent so CAD box artwork shines through) */}
                <g className="pointer-events-none" strokeLinecap="round" strokeLinejoin="round">
                  {BASKET_Y_RAILS.map((by) => (
                    <line
                      key={`front-y-${by}`}
                      x1={196 + ((by - 76) / 96) * 8}
                      y1={by}
                      x2={442 - ((by - 86) / 86) * 18}
                      y2={by}
                      stroke="rgba(244,244,246,0.22)"
                      strokeWidth="0.85"
                    />
                  ))}
                  {BASKET_X_POSTS.map((bx) => (
                    <line
                      key={`front-x-${bx}`}
                      x1={bx}
                      y1={76 + ((bx - 196) / 246) * 10}
                      x2={bx}
                      y2="172"
                      stroke="rgba(244,244,246,0.16)"
                      strokeWidth="0.8"
                    />
                  ))}

                  {/* Outer tubular basket contour */}
                  <path
                    d="M 196 76 L 204 172 L 424 172 L 442 86"
                    fill="none"
                    stroke="rgba(244,244,246,0.86)"
                    strokeWidth="1.65"
                  />
                  {/* Sloped top tubular rim */}
                  <line
                    x1="196"
                    y1="76"
                    x2="442"
                    y2="86"
                    stroke="url(#fc-rim-grad)"
                    strokeWidth="2.1"
                  />
                  <circle cx="196" cy="76" r="1.4" fill="#F4F4F6" opacity="0.85" />
                  <circle cx="442" cy="86" r="1.4" fill="#F4F4F6" opacity="0.95" />
                </g>
              </g>

              {/* Ground-planted spinning machined caster wheels (clockwise = rolling right) */}
              <SideCasterWheel cx={WHEEL_BACK_X} />
              <SideCasterWheel cx={WHEEL_FRONT_X} />
            </g>

            {/* Quiet foreground laminar speed streaks */}
            <g mask="url(#fc-air-mask)" className="pointer-events-none" aria-hidden="true">
              {AIR_STREAKS.slice(3).map((s) => (
                <g
                  key={s.id}
                  className={`fc-air fc-air-${s.lane}`}
                  style={{ '--fc-air-dur': s.dur, '--fc-air-delay': s.delay }}
                >
                  <rect
                    x={s.x - s.len}
                    y={s.y - s.h / 2}
                    width={s.len}
                    height={s.h}
                    rx={s.h / 2}
                    fill="url(#fc-air-grad)"
                    fillOpacity={s.op}
                  />
                </g>
              ))}
            </g>

            {/* Whisper-quiet drafting datum readout matching hero observatory telemetry */}
            <text
              x="36"
              y="262"
              fill="rgba(244,244,246,0.28)"
              fontSize="8.5"
              fontFamily="ui-monospace, monospace"
              letterSpacing="0.14em"
              aria-hidden="true"
            >
              REV 1:1 &middot; 120 PX/TURN
            </text>
            <text
              x="604"
              y="262"
              textAnchor="end"
              fill="rgba(244,244,246,0.28)"
              fontSize="8.5"
              fontFamily="ui-monospace, monospace"
              letterSpacing="0.14em"
              aria-hidden="true"
            >
              SILO FULFILLMENT RIG
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
