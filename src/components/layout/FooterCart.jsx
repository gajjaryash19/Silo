import { useEffect, useRef, useState } from 'react';
import { useTransitionNavigate } from '../../context/RouteTransitionContext';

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
  // Far upper slipstream (above boxes)
  { id: 'a1', x: 520, y: 24, len: 92, h: 1.0, op: 0.42, dur: '1.15s', delay: '-0.1s', lane: 'fast' },
  { id: 'a2', x: 600, y: 42, len: 128, h: 1.2, op: 0.56, dur: '0.96s', delay: '-0.52s', lane: 'mid' },
  // Over-crest wake lines peeling past laptop-16 & handle
  { id: 'a3', x: 470, y: 62, len: 86, h: 1.15, op: 0.52, dur: '0.88s', delay: '-0.28s', lane: 'fast' },
  // High-speed front intake / nose shear streaks
  { id: 'a4', x: 590, y: 94, len: 108, h: 1.35, op: 0.64, dur: '0.78s', delay: '-0.64s', lane: 'fast' },
  { id: 'a5', x: 550, y: 128, len: 76, h: 1.0, op: 0.44, dur: '1.05s', delay: '-0.35s', lane: 'mid' },
  { id: 'a6', x: 615, y: 162, len: 118, h: 1.25, op: 0.58, dur: '0.82s', delay: '-0.18s', lane: 'fast' },
  // Rear trailing wake ribbons streaming off the left back wall & handle
  { id: 'a7', x: 196, y: 80, len: 94, h: 1.35, op: 0.68, dur: '0.76s', delay: '-0.4s', lane: 'wake' },
  { id: 'a8', x: 188, y: 116, len: 124, h: 1.2, op: 0.58, dur: '0.9s', delay: '-0.7s', lane: 'wake' },
  { id: 'a9', x: 202, y: 152, len: 82, h: 1.05, op: 0.46, dur: '0.84s', delay: '-0.15s', lane: 'wake' },
  // Lower chassis under-draft wind streaks
  { id: 'a10', x: 560, y: 198, len: 88, h: 1.0, op: 0.4, dur: '0.72s', delay: '-0.45s', lane: 'fast' },
  { id: 'a11', x: 214, y: 222, len: 72, h: 1.15, op: 0.52, dur: '0.68s', delay: '-0.22s', lane: 'dust' },
  { id: 'a12', x: 186, y: 230, len: 56, h: 0.95, op: 0.42, dur: '0.64s', delay: '-0.5s', lane: 'dust' },
];

// Side-wall mesh line positions (orthographic side face)
const BASKET_X_POSTS = [238, 276, 314, 352, 390];
const BASKET_Y_RAILS = [110, 141];

function SideCasterWheel({ cx }) {
  // Fork connects chassis deck (y = 194) down-left to axle center (rolling right -> trailing caster geometry)
  const forkTopX = cx + 6;
  const forkTopY = 194;

  return (
    <g>
      {/* Rearward motion blur arc trailing left side of tire */}
      <g className="fc-wheel-trail" transform={`translate(${cx}, ${WHEEL_CY})`}>
        <path
          d="M -22 -11 A 24.5 24.5 0 0 0 -22 11"
          fill="none"
          stroke="url(#fc-trail-grad)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.9"
        />
        <path
          d="M -27 -6 A 28 28 0 0 0 -27 6"
          fill="none"
          stroke="url(#fc-trail-grad)"
          strokeWidth="1.0"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </g>

      {/* Static caster fork plate & swivel collar */}
      <rect
        x={forkTopX - 6}
        y={forkTopY - 2}
        width="12"
        height="4"
        rx="1.2"
        fill="#000000"
        stroke="var(--fc-edge)"
        strokeWidth="1.1"
      />
      <path
        d={`M ${forkTopX - 4} ${forkTopY + 2} L ${cx - 3.5} ${WHEEL_CY} L ${cx + 3.5} ${WHEEL_CY} L ${forkTopX + 4.5} ${forkTopY + 2} Z`}
        fill="#000000"
        stroke="var(--fc-edge)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Wheel positioned cleanly at local origin (0, 0) so rotation is strictly exact */}
      <g transform={`translate(${cx}, ${WHEEL_CY})`}>
        <g className="fc-wheel-spin">
          {/* Outer rubber tire */}
          <circle
            cx="0"
            cy="0"
            r={WHEEL_R}
            fill="#000000"
            stroke="var(--fc-hi)"
            strokeWidth="1.8"
          />

          {/* Subtle tire tread ticks so speed reads immediately */}
          {TREAD_ANGLES.map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={-(WHEEL_R - 1.2)}
              x2="0"
              y2={-(WHEEL_R - 3.5)}
              transform={`rotate(${deg})`}
              stroke="var(--fc-mid)"
              strokeWidth="0.95"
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
            strokeWidth="1.1"
          />

          {/* 6 crisp radial spokes (index 0 bright white + valve notch for unmistakable clockwise rotation) */}
          {SPOKE_ANGLES.map((deg, idx) => (
            <line
              key={deg}
              x1="0"
              y1="-4"
              x2="0"
              y2="-12.2"
              transform={`rotate(${deg})`}
              stroke={idx === 0 ? 'var(--fc-hi)' : 'var(--fc-edge)'}
              strokeWidth={idx === 0 ? '1.6' : '1.05'}
              strokeLinecap="round"
            />
          ))}

          {/* Valve indicator tick */}
          <circle cx="0" cy="-14.6" r="1.25" fill="var(--fc-hi)" />

          {/* Central hub ring */}
          <circle
            cx="0"
            cy="0"
            r="4.2"
            fill="#000000"
            stroke="var(--fc-hi)"
            strokeWidth="1.25"
          />
          <circle cx="0" cy="0" r="1.35" fill="var(--fc-hi)" />
        </g>

        {/* Stationary axle bolt cap layered cleanly above spinning hub */}
        <circle cx="0" cy="0" r="0.9" fill="#000000" />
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
              <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Wheel spin trail gradient */}
            <linearGradient id="fc-trail-grad" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Road edge fade mask so ground line vanishes smoothly at left/right sides */}
            <mask id="fc-road-mask">
              <rect x="0" y="220" width="640" height="44" fill="url(#fc-road-mask-grad)" />
            </mask>
            <linearGradient id="fc-road-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="12%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="88%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Ambient lane airflow edge fade mask */}
            <mask id="fc-air-mask">
              <rect x="0" y="0" width="640" height="270" fill="url(#fc-air-mask-grad)" />
            </mask>
            <linearGradient id="fc-air-mask-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="10%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="90%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath="url(#fc-stage-clip)">
            {/* Back airflow slipstream layer (streaming right -> left past the cart) */}
            <g mask="url(#fc-air-mask)" aria-hidden="true">
              {AIR_STREAKS.slice(0, 6).map((s) => (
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

              {/* Subtle curved boundary-layer airflow contours arching over front nose & boxes */}
              <path
                d="M 484 114 C 452 92 426 68 380 54 C 330 39 278 30 226 32 C 180 34 142 40 108 56"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.28"
                strokeWidth="1.1"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-a"
              />
              <path
                d="M 472 146 C 446 130 426 102 384 90 C 344 78 294 64 236 62"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.18"
                strokeWidth="0.9"
                strokeLinecap="round"
                className="fc-slip-contour fc-slip-contour-b"
              />
            </g>

            {/* Continuous ground track synced 1:1 with wheel rolling speed (zero tire slip) */}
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
                      x2="18"
                      y2={GROUND_Y}
                      stroke="var(--fc-edge)"
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeOpacity="0.65"
                    />
                    <line
                      x1="46"
                      y1={GROUND_Y}
                      x2="62"
                      y2={GROUND_Y}
                      stroke="var(--fc-mid)"
                      strokeWidth="1.15"
                      strokeLinecap="round"
                      strokeOpacity="0.7"
                    />
                    <line
                      x1="88"
                      y1={GROUND_Y}
                      x2="96"
                      y2={GROUND_Y}
                      stroke="var(--fc-mid)"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeOpacity="0.55"
                    />
                    {/* Secondary subtle depth rail below ground */}
                    <line
                      x1="14"
                      y1={GROUND_Y + 9}
                      x2="38"
                      y2={GROUND_Y + 9}
                      stroke="var(--fc-lo)"
                      strokeWidth="0.95"
                      strokeLinecap="round"
                    />
                    <line
                      x1="74"
                      y1={GROUND_Y + 9}
                      x2="86"
                      y2={GROUND_Y + 9}
                      stroke="var(--fc-lo)"
                      strokeWidth="0.85"
                      strokeLinecap="round"
                    />
                    <circle cx="108" cy={GROUND_Y + 5.5} r="0.9" fill="var(--fc-mid)" opacity="0.55" />
                  </g>
                ))}
              </g>
            </g>

            {/* Rightward contact shadow ellipse sitting directly under the moving cart */}
            <ellipse
              cx="320"
              cy={GROUND_Y}
              rx="126"
              ry="4.2"
              fill="#FFFFFF"
              fillOpacity="0.06"
              className="fc-ground-shadow"
            />

            {/* Main moving cart rig (subtle rightward surge + suspension bounce + slight forward pitch) */}
            <g className="fc-cart-ride">
              {/* Trailing vortex curl wisps peeling off the handle & tall rear box */}
              <g aria-hidden="true" className="fc-wake-group">
                <path
                  d="M 150 56 C 122 50 100 58 84 72 C 74 80 78 90 90 88"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.38"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                  className="fc-wake-curl fc-wake-curl-a"
                />
                <path
                  d="M 192 94 C 158 92 132 100 104 102"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.34"
                  strokeWidth="1.0"
                  strokeLinecap="round"
                  className="fc-wake-curl fc-wake-curl-b"
                />
                <path
                  d="M 212 228 C 194 228 182 222 172 214"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.34"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                  className="fc-wake-curl fc-wake-curl-c"
                />
              </g>

              {/* Far-side subtle frame depth rim (pure side elevation with 3px steel thickness cue) */}
              <g stroke="var(--fc-lo)" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 194 74 L 444 84 L 424 169 L 204 169 Z" fill="#000000" fillOpacity="0.55" />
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
                <line x1="208" y1="194" x2="424" y2="194" strokeWidth="2.4" />
                <line x1="208" y1="194" x2="424" y2="194" stroke="#000000" strokeWidth="0.65" strokeOpacity="0.5" />
                {/* Diagonal rear & front basket-to-deck struts */}
                <path d="M 218 172 L 222 194 M 260 172 L 250 194 M 404 172 L 412 194" strokeWidth="1.5" stroke="var(--fc-mid)" />
                {/* Slight lower cargo rack bar */}
                <line x1="230" y1="184" x2="404" y2="184" stroke="var(--fc-lo)" strokeWidth="1.1" />
                {/* Right-side front rubber nose bumper (unmistakably facing right!) */}
                <path
                  d="M 442 86 L 448 87 C 451 88 452 91 451 94"
                  stroke="var(--fc-hi)"
                  strokeWidth="2.1"
                  fill="none"
                />
                <path
                  d="M 422 172 L 434 172 C 438 172 440 176 437 179 L 424 194"
                  stroke="var(--fc-edge)"
                  strokeWidth="1.6"
                  fill="none"
                />
              </g>

              {/* Push handle sweeping UP & LEFT behind the cart (cart moves rightward!) */}
              <g className="fc-handle" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                  stroke="var(--fc-hi)"
                  strokeWidth="3.2"
                  fill="none"
                />
                <path
                  d="M 196 76 L 180 54 C 175 47 168 46 158 47"
                  stroke="#000000"
                  strokeWidth="0.9"
                  strokeOpacity="0.4"
                  fill="none"
                />
                {/* Rear angled support strut connecting lower rear frame up to handle */}
                <line x1="210" y1="194" x2="188" y2="66" stroke="var(--fc-edge)" strokeWidth="1.8" />
                {/* End-on cylindrical rubber push grip bar */}
                <circle
                  cx="154"
                  cy="47.5"
                  r="5.2"
                  fill="#000000"
                  stroke="var(--fc-hi)"
                  strokeWidth="1.75"
                />
                <circle cx="154" cy="47.5" r="1.8" fill="var(--fc-hi)" />
              </g>

              {/* Packed retail hardware boxes inside the side-profile basket */}
              <g>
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
                        fill="#000000"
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
                        strokeWidth="1.35"
                      />
                      {/* Top face edge */}
                      <line
                        x1={box.x + 2}
                        y1={box.y}
                        x2={box.x + box.w - 2}
                        y2={box.y}
                        stroke="var(--fc-box-top)"
                        strokeWidth="1.35"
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
                    stroke="rgba(255,255,255,0.28)"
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
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="0.85"
                  />
                ))}

                {/* Crisp outer basket tubular frame */}
                <path
                  d="M 196 76 L 204 172 L 424 172 L 442 86"
                  fill="none"
                  stroke="rgba(255,255,255,0.82)"
                  strokeWidth="1.65"
                />
                {/* Sloped top tubular rim */}
                <line
                  x1="196"
                  y1="76"
                  x2="442"
                  y2="86"
                  stroke="#FFFFFF"
                  strokeWidth="2.1"
                />
                {/* Subtle angled forward speed tick on front vertical wall */}
                <line
                  x1="436"
                  y1="100"
                  x2="429"
                  y2="132"
                  stroke="#FFFFFF"
                  strokeOpacity="0.3"
                  strokeWidth="0.9"
                />
              </g>

              {/* Spinning side-view caster wheels (clockwise rotation = moving right!) */}
              <SideCasterWheel cx={WHEEL_BACK_X} />
              <SideCasterWheel cx={WHEEL_FRONT_X} />
            </g>

            {/* Foreground wake & fast parallax wind streaks (skimming past the cart side) */}
            <g mask="url(#fc-air-mask)" className="pointer-events-none" aria-hidden="true">
              {AIR_STREAKS.slice(6).map((s) => (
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
