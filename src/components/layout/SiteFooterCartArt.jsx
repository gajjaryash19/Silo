import { useEffect, useRef, useState } from 'react';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';

/**
 * Side-elevation Silo fulfillment cart rolling continuously toward the right.
 *
 * Physics match:
 *   - Wheel outer radius R = 19 -> circumference = 2 * pi * 19 = 119.38 px
 *   - Road dash repeat period = 120 px, translating -120 px in 0.9s linear
 *   - Wheel spins +360 deg (clockwise = rolling right) in the exact same 0.9s linear
 *   => zero tire slip at every viewport width inside the shared SVG viewBox.
 *
 * Performance:
 *   - Only compositor properties animate (transform & opacity) — zero layout/filter/dashoffset churn.
 *   - IntersectionObserver pauses all ambient CSS animations whenever the footer is off-screen.
 *   - Respects prefers-reduced-motion cleanly (static grounded cart, interactive box lift kept minimal).
 */

const WHEEL_R = 19;
const WHEEL_CY = 217; // bottom edge sits squarely on ground line y = 236
const WHEEL_BACK_X = 232;
const WHEEL_FRONT_X = 408;
const GROUND_Y = 236;
const ROAD_PERIOD = 120;
const SPOKE_ANGLES = [0, 60, 120, 180, 240, 300];
const TREAD_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

// Varied retail hardware boxes packed in crisp side profile (solid #000000 fill for hidden-line occlusion)
const BOXES = [
  // Rear-left tall 16-inch laptop carton (rises above basket rim for unmistakable silhouette)
  {
    id: 'laptop-16',
    group: 'laptops',
    x: 206,
    y: 48,
    w: 38,
    h: 124,
    lidH: 18,
    label: '16-inch laptop box',
    to: '/products?category=laptops',
    detail: 'tall-seal',
  },
  // 13-inch laptop carton stepped slightly lower
  {
    id: 'laptop-13',
    group: 'laptops',
    x: 249,
    y: 66,
    w: 30,
    h: 106,
    lidH: 15,
    label: '13-inch laptop box',
    to: '/products?category=laptops',
    detail: 'band',
  },
  // Upright smartphone carton (left)
  {
    id: 'phone-a',
    group: 'phones',
    x: 285,
    y: 94,
    w: 32,
    h: 78,
    lidH: 14,
    label: 'Smartphone box',
    to: '/products?category=smartphones',
    detail: 'phone',
  },
  // Upright smartphone carton (right)
  {
    id: 'phone-b',
    group: 'phones',
    x: 321,
    y: 94,
    w: 31,
    h: 78,
    lidH: 14,
    label: 'Smartphone box',
    to: '/products?category=smartphones',
    detail: 'phone',
  },
  // Flat-laid flagship phone box stacked neatly across phone-a & phone-b
  {
    id: 'phone-c',
    group: 'phones',
    x: 287,
    y: 72,
    w: 63,
    h: 21,
    lidH: 7,
    label: 'Smartphone box',
    to: '/products?category=smartphones',
    detail: 'flat',
  },
  // Front lower charger / adapter cube cartons
  {
    id: 'charger-1',
    group: 'chargers',
    x: 358,
    y: 132,
    w: 34,
    h: 40,
    lidH: 9,
    label: 'Fast charger box',
    to: '/products?category=smart-tags-and-trackers',
    detail: 'barcode',
  },
  {
    id: 'charger-2',
    group: 'chargers',
    x: 396,
    y: 138,
    w: 28,
    h: 34,
    lidH: 8,
    label: 'Power adapter box',
    to: '/products?category=smart-tags-and-trackers',
    detail: 'band',
  },
  // Stacked compact charger / cable / earbuds cartons near the front nose
  {
    id: 'charger-3',
    group: 'chargers',
    x: 361,
    y: 102,
    w: 29,
    h: 29,
    lidH: 7,
    label: 'GaN charger box',
    to: '/products?category=smart-tags-and-trackers',
    detail: 'outline',
  },
  {
    id: 'charger-4',
    group: 'chargers',
    x: 397,
    y: 114,
    w: 25,
    h: 23,
    lidH: 6,
    label: 'Cable and adapter box',
    to: '/products?category=smart-tags-and-trackers',
    detail: 'barcode',
  },
];

// Repeating 120px ground segments spanning x = 0..840 so translating -120px loops seamlessly
const ROAD_TILE_OFFSETS = [0, 120, 240, 360, 480, 600, 720];

// Multi-depth aerodynamic air streaks flowing right -> left with the moving cart
const AIR_STREAKS = [
  // Far upper slipstream (above tall laptop box)
  { id: 'a1', x: 540, y: 20, len: 104, h: 1.0, op: 0.48, dur: '1.12s', delay: '-0.12s', lane: 'fast' },
  { id: 'a2', x: 610, y: 38, len: 138, h: 1.25, op: 0.68, dur: '0.92s', delay: '-0.48s', lane: 'mid' },
  // Over-crest wake lines peeling past laptop-16 & handle
  { id: 'a3', x: 500, y: 58, len: 96, h: 1.2, op: 0.62, dur: '0.84s', delay: '-0.24s', lane: 'fast' },
  // High-speed front intake / nose shear streaks compressing past sloped wall
  { id: 'a4', x: 605, y: 88, len: 122, h: 1.4, op: 0.78, dur: '0.72s', delay: '-0.6s', lane: 'fast' },
  { id: 'a5', x: 565, y: 118, len: 88, h: 1.1, op: 0.54, dur: '0.96s', delay: '-0.32s', lane: 'mid' },
  { id: 'a6', x: 620, y: 150, len: 132, h: 1.3, op: 0.7, dur: '0.76s', delay: '-0.16s', lane: 'fast' },
  { id: 'a7', x: 590, y: 178, len: 92, h: 1.05, op: 0.52, dur: '0.82s', delay: '-0.52s', lane: 'mid' },
  // Rear trailing wake ribbons streaming off the left back wall & handle
  { id: 'a8', x: 196, y: 66, len: 98, h: 1.35, op: 0.72, dur: '0.74s', delay: '-0.34s', lane: 'wake' },
  { id: 'a9', x: 190, y: 100, len: 134, h: 1.25, op: 0.68, dur: '0.88s', delay: '-0.66s', lane: 'wake' },
  { id: 'a10', x: 200, y: 136, len: 108, h: 1.15, op: 0.58, dur: '0.78s', delay: '-0.14s', lane: 'wake' },
  { id: 'a11', x: 204, y: 168, len: 82, h: 1.0, op: 0.46, dur: '0.82s', delay: '-0.48s', lane: 'wake' },
  // Lower chassis under-draft wind streaks + front & rear tire kick-up wisps
  { id: 'a12', x: 575, y: 202, len: 98, h: 1.1, op: 0.54, dur: '0.68s', delay: '-0.42s', lane: 'fast' },
  { id: 'a13', x: 392, y: 229, len: 54, h: 1.1, op: 0.54, dur: '0.58s', delay: '-0.18s', lane: 'dust' },
  { id: 'a14', x: 214, y: 224, len: 78, h: 1.2, op: 0.64, dur: '0.64s', delay: '-0.22s', lane: 'dust' },
  { id: 'a15', x: 188, y: 232, len: 64, h: 1.0, op: 0.52, dur: '0.56s', delay: '-0.46s', lane: 'dust' },
];

// Side-wall mesh line positions (orthographic side face)
const BASKET_X_POSTS = [238, 276, 314, 352, 390];
const BASKET_Y_RAILS = [110, 141];

function SideCasterWheel({ cx, isFront = false }) {
  // Fork connects chassis deck (y = 194) down-left to axle center (rolling right -> trailing caster geometry)
  const forkTopX = cx + 6;
  const forkTopY = 194;

  return (
    <g>
      {/* Rearward motion blur arcs trailing left side of tire */}
      <g
        className={`fc-wheel-trail ${isFront ? 'fc-wheel-trail-front' : ''}`}
        transform={`translate(${cx}, ${WHEEL_CY})`}
      >
        <path
          d="M -22.5 -11.5 A 25 25 0 0 0 -22.5 11.5"
          fill="none"
          stroke="url(#fc-trail-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />
        <path
          d="M -28 -6.5 A 29 29 0 0 0 -28 6.5"
          fill="none"
          stroke="url(#fc-trail-grad)"
          strokeWidth="1.0"
          strokeLinecap="round"
          strokeOpacity="0.58"
        />
      </g>

      {/* Static caster fork plate & swivel collar anchored cleanly above tire */}
      <rect
        x={forkTopX - 6.5}
        y={forkTopY - 2.2}
        width="13"
        height="4.6"
        rx="1.2"
        fill="#070709"
        stroke="var(--fc-edge)"
        strokeWidth="1.15"
      />
      <path
        d={`M ${forkTopX - 4.2} ${forkTopY + 2.4} L ${cx - 3.8} ${WHEEL_CY} L ${cx + 3.8} ${WHEEL_CY} L ${forkTopX + 4.8} ${forkTopY + 2.4} Z`}
        fill="#050507"
        stroke="var(--fc-edge)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* tiny swivel rivet */}
      <circle cx={forkTopX} cy={forkTopY + 0.1} r="0.85" fill="var(--fc-hi)" opacity="0.6" />

      {/* Ground contact shadow directly underneath this individual tire */}
      <ellipse
        cx={cx - 1}
        cy={GROUND_Y}
        rx="15"
        ry="2.2"
        fill="#FFFFFF"
        fillOpacity="0.16"
        aria-hidden="true"
      />

      {/* Wheel positioned cleanly at local origin (0, 0) so rotation is strictly exact */}
      <g transform={`translate(${cx}, ${WHEEL_CY})`}>
        {/* Subtle fast harmonic rim blur ring (reads as effortless rolling speed) */}
        <circle
          cx="0"
          cy="0"
          r="16.1"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="0.9"
          strokeDasharray="16 14 7 18"
          strokeLinecap="round"
          className="fc-wheel-blur-ring"
        />

        <g className="fc-wheel-spin">
          {/* Outer rubber tire */}
          <circle
            cx="0"
            cy="0"
            r={WHEEL_R}
            fill="#020203"
            stroke="var(--fc-hi)"
            strokeWidth="1.85"
          />

          {/* Subtle tire tread ticks so speed reads immediately */}
          {TREAD_ANGLES.map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-(WHEEL_R - 1.2)}
              x2="0"
              y2={-(WHEEL_R - 3.7)}
              transform={`rotate(${deg})`}
              stroke="var(--fc-mid)"
              strokeWidth="1"
              strokeLinecap="round"
            />
          ))}

          {/* Inner alloy rim */}
          <circle
            cx="0"
            cy="0"
            r="12.5"
            fill="#000000"
            stroke="var(--fc-edge)"
            strokeWidth="1.15"
          />

          {/* 6 crisp radial spokes (index 0 bright white + valve notch for unmistakable clockwise rotation) */}
          {SPOKE_ANGLES.map((deg, idx) => (
            <line
              key={deg}
              x1="0"
              y1="-4.2"
              x2="0"
              y2="-12.2"
              transform={`rotate(${deg})`}
              stroke={idx === 0 ? 'var(--fc-hi)' : idx === 3 ? 'var(--fc-box-top)' : 'var(--fc-edge)'}
              strokeWidth={idx === 0 ? '1.65' : '1.05'}
              strokeLinecap="round"
            />
          ))}

          {/* Valve indicator tick */}
          <circle cx="0" cy="-14.6" r="1.3" fill="var(--fc-hi)" />

          {/* Central hub ring */}
          <circle
            cx="0"
            cy="0"
            r="4.3"
            fill="#000000"
            stroke="var(--fc-hi)"
            strokeWidth="1.3"
          />
          <circle cx="0" cy="0" r="1.45" fill="var(--fc-hi)" />
        </g>

        {/* Stationary specular glint hugging upper-right leading rim of spinning tire */}
        <path
          d="M 7.5 -16.8 A 18.4 18.4 0 0 1 17.4 -5.8"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Stationary axle bolt cap layered cleanly above spinning hub */}
        <circle cx="0" cy="0" r="0.95" fill="#000000" />
      </g>
    </g>
  );
}

function BoxDetails({ box }) {
  const { x, y, w, h, lidH, detail } = box;
  return (
    <>
      {/* Lid overlap seam */}
      <line
        x1={x}
        y1={y + lidH}
        x2={x + w}
        y2={y + lidH}
        stroke="var(--fc-box-seam)"
        strokeWidth="0.95"
      />
      {/* Top specular inner hairline */}
      <line
        x1={x + 4}
        y1={y + 3.2}
        x2={x + w - 4}
        y2={y + 3.2}
        stroke="var(--fc-box-top)"
        strokeWidth="0.65"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {detail === 'tall-seal' && (
        <>
          <rect
            x={x + 8}
            y={y + lidH + 14}
            width={w - 16}
            height="14"
            rx="1.5"
            fill="none"
            stroke="var(--fc-box-seam)"
            strokeWidth="0.75"
          />
          <line
            x1={x + 12}
            y1={y + h - 22}
            x2={x + 12}
            y2={y + h - 12}
            stroke="var(--fc-box-seam)"
            strokeWidth="1"
          />
          <line
            x1={x + 15.5}
            y1={y + h - 22}
            x2={x + 15.5}
            y2={y + h - 12}
            stroke="var(--fc-box-seam)"
            strokeWidth="0.6"
          />
          <line
            x1={x + 18.5}
            y1={y + h - 22}
            x2={x + 18.5}
            y2={y + h - 12}
            stroke="var(--fc-box-seam)"
            strokeWidth="1.1"
          />
          <line
            x1={x + 22.5}
            y1={y + h - 22}
            x2={x + 22.5}
            y2={y + h - 12}
            stroke="var(--fc-box-seam)"
            strokeWidth="0.7"
          />
        </>
      )}

      {detail === 'band' && (
        <>
          <line
            x1={x + 5}
            y1={y + lidH + 12}
            x2={x + w - 5}
            y2={y + lidH + 12}
            stroke="var(--fc-box-seam)"
            strokeWidth="0.75"
            strokeDasharray="3 2.5"
          />
          <line
            x1={x + w * 0.5}
            y1={y}
            x2={x + w * 0.5}
            y2={y + lidH}
            stroke="var(--fc-box-seam)"
            strokeWidth="0.85"
          />
        </>
      )}

      {detail === 'phone' && (
        <>
          <rect
            x={x + 7}
            y={y + lidH + 10}
            width={w - 14}
            height={h - lidH - 22}
            rx="2.5"
            fill="none"
            stroke="var(--fc-box-seam)"
            strokeWidth="0.75"
          />
          <circle
            cx={x + w * 0.5}
            cy={y + lidH + 14.5}
            r="1.1"
            fill="var(--fc-box-seam)"
          />
        </>
      )}

      {detail === 'flat' && (
        <>
          <line
            x1={x + 10}
            y1={y + lidH + 6.5}
            x2={x + 34}
            y2={y + lidH + 6.5}
            stroke="var(--fc-box-seam)"
            strokeWidth="0.85"
            strokeLinecap="round"
          />
          <circle
            cx={x + w - 10}
            cy={y + lidH + 6.5}
            r="1.6"
            fill="none"
            stroke="var(--fc-box-seam)"
            strokeWidth="0.75"
          />
        </>
      )}

      {detail === 'outline' && (
        <rect
          x={x + 6}
          y={y + lidH + 5}
          width={w - 12}
          height={h - lidH - 10}
          rx="1.5"
          fill="none"
          stroke="var(--fc-box-seam)"
          strokeWidth="0.75"
        />
      )}

      {detail === 'barcode' && (
        <g stroke="var(--fc-box-seam)" strokeLinecap="square">
          <line x1={x + 6} y1={y + h - 12} x2={x + 6} y2={y + h - 5} strokeWidth="0.9" />
          <line x1={x + 9} y1={y + h - 12} x2={x + 9} y2={y + h - 5} strokeWidth="0.55" />
          <line x1={x + 12} y1={y + h - 12} x2={x + 12} y2={y + h - 5} strokeWidth="1.05" />
          <line x1={x + 15.5} y1={y + h - 12} x2={x + 15.5} y2={y + h - 5} strokeWidth="0.6" />
          <line x1={x + 18.5} y1={y + h - 12} x2={x + 18.5} y2={y + h - 5} strokeWidth="0.9" />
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

  // Pause CSS animations automatically when the footer is outside the viewport (0% idle GPU cost)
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
          viewBox="0 0 640 270"
          fill="none"
          role="img"
          aria-label="Side view of a Silo fulfillment cart rolling right with laptop, phone, and charger boxes inside"
          className="h-auto w-full overflow-hidden"
        >
          <defs>
            <clipPath id="fc-stage-clip">
              <rect x="0" y="0" width="640" height="270" />
            </clipPath>

            {/* Tapered horizontal wind streak gradient (bright leading right tip -> invisible tail) */}
            <linearGradient id="fc-air-grad" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="14%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Directional studio carton fill (faint matte-obsidian sheen toward leading right edge) */}
            <linearGradient id="fc-box-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#040406" />
              <stop offset="58%" stopColor="#09090D" />
              <stop offset="100%" stopColor="#141419" />
            </linearGradient>

            <linearGradient id="fc-box-fill-hi" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0D0D12" />
              <stop offset="55%" stopColor="#1A1A22" />
              <stop offset="100%" stopColor="#262630" />
            </linearGradient>

            {/* Top tubular rim directional light gradient (rear silver -> forward crisp white) */}
            <linearGradient id="fc-rim-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B5B5BA" />
              <stop offset="68%" stopColor="#F5F5F7" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>

            {/* Wheel spin trail gradient */}
            <linearGradient id="fc-trail-grad" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Road edge fade mask so ground line vanishes smoothly at left/right sides */}
            <mask id="fc-road-mask">
              <rect x="0" y="220" width="640" height="48" fill="url(#fc-road-mask-grad)" />
            </mask>
            <linearGradient id="fc-road-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="10%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="90%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Ambient lane airflow edge fade mask */}
            <mask id="fc-air-mask">
              <rect x="0" y="0" width="640" height="270" fill="url(#fc-air-mask-grad)" />
            </mask>
            <linearGradient id="fc-air-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="6%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="94%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath="url(#fc-stage-clip)">
            {/* Back airflow slipstream layer (streaming right -> left past the cart) */}
            <g mask="url(#fc-air-mask)" aria-hidden="true">
              {AIR_STREAKS.slice(0, 7).map((s) => (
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

              {/* Curved boundary-layer airflow contours arching smoothly over front nose & boxes */}
              <path
                d="M 498 116 C 464 90 434 64 384 50 C 330 35 274 26 218 29 C 170 32 132 42 96 60"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.34"
                strokeWidth="1.15"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-a"
              />
              <path
                d="M 484 148 C 454 130 430 100 386 87 C 344 74 294 60 232 58"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.22"
                strokeWidth="0.95"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-b"
              />
              <path
                d="M 518 76 C 482 54 446 38 394 26 C 342 15 288 12 238 14"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.16"
                strokeWidth="0.85"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-c"
              />
            </g>

            {/* Continuous ground track synced 1:1 with wheel rolling speed + subtle faster foreground parallax lane */}
            <g mask="url(#fc-road-mask)" aria-hidden="true">
              {/* Crisp static datum ground plane */}
              <line
                x1="0"
                y1={GROUND_Y}
                x2="640"
                y2={GROUND_Y}
                stroke="var(--fc-lo)"
                strokeWidth="1"
              />
              {/* Scrolling primary road dashes (120px period matches 2*pi*19 = 119.4px circumference) */}
              <g className="fc-road-scroll">
                {ROAD_TILE_OFFSETS.map((ox) => (
                  <g key={ox} transform={`translate(${ox}, 0)`}>
                    <line
                      x1="0"
                      y1={GROUND_Y}
                      x2="20"
                      y2={GROUND_Y}
                      stroke="var(--fc-edge)"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                      strokeOpacity="0.72"
                    />
                    <line
                      x1="44"
                      y1={GROUND_Y}
                      x2="62"
                      y2={GROUND_Y}
                      stroke="var(--fc-mid)"
                      strokeWidth="1.15"
                      strokeLinecap="round"
                      strokeOpacity="0.75"
                    />
                    <line
                      x1="88"
                      y1={GROUND_Y}
                      x2="98"
                      y2={GROUND_Y}
                      stroke="var(--fc-mid)"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeOpacity="0.6"
                    />
                    <circle cx="110" cy={GROUND_Y + 5} r="0.95" fill="var(--fc-mid)" opacity="0.6" />
                    <circle cx="34" cy={GROUND_Y + 4.5} r="0.75" fill="var(--fc-lo)" opacity="0.9" />
                  </g>
                ))}
              </g>

              {/* Closer subtle foreground parallax track moving slightly faster (0.74s) for depth */}
              <g className="fc-road-scroll-fast">
                {ROAD_TILE_OFFSETS.map((ox) => (
                  <g key={`fg-${ox}`} transform={`translate(${ox}, 0)`}>
                    <line
                      x1="14"
                      y1={GROUND_Y + 11}
                      x2="40"
                      y2={GROUND_Y + 11}
                      stroke="var(--fc-lo)"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeOpacity="0.85"
                    />
                    <line
                      x1="76"
                      y1={GROUND_Y + 11}
                      x2="88"
                      y2={GROUND_Y + 11}
                      stroke="var(--fc-lo)"
                      strokeWidth="0.9"
                      strokeLinecap="round"
                      strokeOpacity="0.65"
                    />
                  </g>
                ))}
              </g>
            </g>

            {/* Broad under-deck contact sheen staying grounded underneath the cart */}
            <ellipse
              cx="320"
              cy={GROUND_Y}
              rx="124"
              ry="4"
              fill="#FFFFFF"
              fillOpacity="0.065"
              className="fc-ground-shadow"
            />

            {/* Main horizontal moving cart rig — wheels stay strictly tangent to ground y = 236! */}
            <g className="fc-cart-ride">
              {/* Sprung upper body: gentle suspension heave & micro-pitch over rolling deck */}
              <g className="fc-chassis-spring">
                {/* Trailing vortex curl wisps peeling off the handle & tall rear box */}
                <g aria-hidden="true" className="fc-wake-group">
                  <path
                    d="M 150 56 C 122 50 98 58 82 73 C 72 82 76 92 88 90"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.46"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    className="fc-wake-curl fc-wake-curl-a"
                  />
                  <path
                    d="M 192 94 C 156 92 128 100 98 103"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.4"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    className="fc-wake-curl fc-wake-curl-b"
                  />
                  <path
                    d="M 212 228 C 194 228 180 221 170 212"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.42"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                    className="fc-wake-curl fc-wake-curl-c"
                  />
                </g>

                {/* Subtle leading-edge air compression arc hugging the sloped front nose */}
                <path
                  d="M 454 80 C 464 102 460 132 448 164"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                  className="fc-bow-wave"
                  aria-hidden="true"
                />

                {/* Far-side subtle frame depth rim (pure side elevation with 3px steel thickness cue) */}
                <g stroke="var(--fc-lo)" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M 194 74 L 444 84 L 424 169 L 204 169 Z" fill="#020203" fillOpacity="0.7" />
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

                {/* Lower steel chassis deck & axle support frame */}
                <g stroke="var(--fc-edge)" strokeLinecap="round" strokeLinejoin="round">
                  {/* Main horizontal chassis rail */}
                  <line x1="208" y1="194" x2="424" y2="194" strokeWidth="2.5" />
                  <line x1="208" y1="194" x2="424" y2="194" stroke="#000000" strokeWidth="0.7" strokeOpacity="0.55" />
                  {/* Diagonal rear & front basket-to-deck struts */}
                  <path d="M 218 172 L 222 194 M 260 172 L 250 194 M 404 172 L 412 194" strokeWidth="1.5" stroke="var(--fc-mid)" />
                  {/* Slight lower cargo rack bar */}
                  <line x1="230" y1="184" x2="404" y2="184" stroke="var(--fc-lo)" strokeWidth="1.15" />
                  {/* Frame junction rivets */}
                  <circle cx="222" cy="194" r="1.2" fill="var(--fc-hi)" stroke="none" opacity="0.65" />
                  <circle cx="412" cy="194" r="1.2" fill="var(--fc-hi)" stroke="none" opacity="0.65" />
                  {/* Right-side front rubber nose bumper (unmistakably facing right!) */}
                  <path
                    d="M 442 86 L 448.5 87 C 451.5 88 452.5 91 451.5 94.5"
                    stroke="var(--fc-hi)"
                    strokeWidth="2.2"
                    fill="none"
                  />
                  <path
                    d="M 422 172 L 434 172 C 438.5 172 440.5 176 437.5 179 L 424 194"
                    stroke="var(--fc-edge)"
                    strokeWidth="1.65"
                    fill="none"
                  />
                </g>

                {/* Push handle sweeping UP & LEFT behind the cart (cart moves rightward!) */}
                <g className="fc-handle" strokeLinecap="round" strokeLinejoin="round">
                  <path
                    d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                    stroke="var(--fc-hi)"
                    strokeWidth="3.3"
                    fill="none"
                  />
                  <path
                    d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                    stroke="#000000"
                    strokeWidth="0.9"
                    strokeOpacity="0.4"
                    fill="none"
                  />
                  {/* Rear angled support strut + secondary mid-brace connecting lower frame to handle */}
                  <line x1="210" y1="194" x2="188" y2="66" stroke="var(--fc-edge)" strokeWidth="1.85" />
                  <line x1="196" y1="112" x2="198" y2="112" stroke="var(--fc-hi)" strokeWidth="2" />
                  {/* End-on cylindrical rubber push grip bar */}
                  <circle
                    cx="154"
                    cy="47.5"
                    r="5.3"
                    fill="#040406"
                    stroke="var(--fc-hi)"
                    strokeWidth="1.8"
                  />
                  <circle cx="154" cy="47.5" r="1.85" fill="var(--fc-hi)" />
                </g>

                {/* Packed retail hardware boxes inside the side-profile basket (with micro inertial sway wrapper) */}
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
                          rx="2"
                          fill={isHighlighted ? 'url(#fc-box-fill-hi)' : 'url(#fc-box-fill)'}
                          stroke="var(--fc-box-stroke)"
                          strokeWidth="1.25"
                        />
                        {/* Right leading edge slightly brighter (catching air / forward light) */}
                        <line
                          x1={box.x + box.w}
                          y1={box.y + 2}
                          x2={box.x + box.w}
                          y2={box.y + box.h - 2}
                          stroke="var(--fc-box-edge)"
                          strokeWidth="1.4"
                        />
                        {/* Top face edge */}
                        <line
                          x1={box.x + 2}
                          y1={box.y}
                          x2={box.x + box.w - 2}
                          y2={box.y}
                          stroke="var(--fc-box-top)"
                          strokeWidth="1.4"
                        />
                        {/* Micro top-right specular corner tick catching studio motion light */}
                        <path
                          d={`M ${box.x + box.w - 5} ${box.y} L ${box.x + box.w - 1.5} ${box.y} Q ${box.x + box.w} ${box.y} ${box.x + box.w} ${box.y + 1.5} L ${box.x + box.w} ${box.y + 5}`}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeOpacity={isHighlighted ? '0.95' : '0.45'}
                          strokeWidth="1.1"
                          strokeLinecap="round"
                        />
                        <BoxDetails box={box} />
                      </g>
                    );
                  })}
                </g>

                {/* Near-side wireframe basket ribs (layered IN FRONT of boxes for true inside-cart depth) */}
                <g className="pointer-events-none" strokeLinecap="round" strokeLinejoin="round">
                  {BASKET_Y_RAILS.map((by) => (
                    <line
                      key={`front-y-${by}`}
                      x1={196 + ((by - 76) / 96) * 8}
                      y1={by}
                      x2={442 - ((by - 86) / 86) * 18}
                      y2={by}
                      stroke="rgba(255,255,255,0.3)"
                      strokeWidth="0.95"
                    />
                  ))}
                  {BASKET_X_POSTS.map((bx) => (
                    <line
                      key={`front-x-${bx}`}
                      x1={bx}
                      y1={76 + ((bx - 196) / 246) * 10}
                      x2={bx}
                      y2="172"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="0.85"
                    />
                  ))}

                  {/* Crisp outer basket tubular frame */}
                  <path
                    d="M 196 76 L 204 172 L 424 172 L 442 86"
                    fill="none"
                    stroke="rgba(255,255,255,0.84)"
                    strokeWidth="1.7"
                  />
                  {/* Sloped top tubular rim lit brighter toward the leading right edge */}
                  <line
                    x1="196"
                    y1="76"
                    x2="442"
                    y2="86"
                    stroke="url(#fc-rim-grad)"
                    strokeWidth="2.2"
                  />
                  {/* Corner weld rivets */}
                  <circle cx="196" cy="76" r="1.4" fill="#FFFFFF" opacity="0.8" />
                  <circle cx="442" cy="86" r="1.4" fill="#FFFFFF" opacity="0.95" />
                  {/* Subtle angled forward speed ticks on front sloped wall */}
                  <line
                    x1="436"
                    y1="100"
                    x2="429"
                    y2="132"
                    stroke="#FFFFFF"
                    strokeOpacity="0.34"
                    strokeWidth="0.95"
                  />
                </g>
              </g>

              {/* Ground-planted spinning side-view caster wheels (clockwise rotation = rolling right!) */}
              <SideCasterWheel cx={WHEEL_BACK_X} />
              <SideCasterWheel cx={WHEEL_FRONT_X} isFront />
            </g>

            {/* Foreground wake & fast parallax wind streaks (skimming past the cart side) */}
            <g mask="url(#fc-air-mask)" className="pointer-events-none" aria-hidden="true">
              {AIR_STREAKS.slice(7).map((s) => (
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
          </g>
        </svg>
      </div>
    </div>
  );
}
