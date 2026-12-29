import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const COS30 = Math.cos(Math.PI / 6);
const SIN30 = 0.5;
const SCALE = 0.84;
const OX = 228;
const OY = 160;

function iso(x, y, z) {
  return [
    Number((OX + (x - y) * COS30 * SCALE).toFixed(1)),
    Number((OY + (x + y) * SIN30 * SCALE - z * SCALE).toFixed(1)),
  ];
}

function pts(list) {
  return list.map(([u, v]) => `${u},${v}`).join(' ');
}

function segD(a, b) {
  return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
}

/**
 * Generates mathematically exact 3D isometric polygons for a closed retail box.
 * Returned top/right/left faces use solid `#000000` fill for hidden-line occlusion.
 */
function buildBox(x, y, z, w, d, h) {
  const p000 = iso(x, y, z);
  const p100 = iso(x + w, y, z);
  const p110 = iso(x + w, y + d, z);
  const p010 = iso(x, y + d, z);

  const p001 = iso(x, y, z + h);
  const p101 = iso(x + w, y, z + h);
  const p111 = iso(x + w, y + d, z + h);
  const p011 = iso(x, y + d, z + h);

  // Retail box lid seam offset ~14% below top edge
  const lidZ = z + h * 0.84;
  const l01 = iso(x, y + d, lidZ);
  const l11 = iso(x + w, y + d, lidZ);
  const l10 = iso(x + w, y, lidZ);

  // Subtle recessed inner hairline mark on top face
  const inset = Math.min(w, d) * 0.22;
  const topMarkA = iso(x + inset, y + inset, z + h);
  const topMarkB = iso(x + w - inset, y + inset, z + h);
  const topMarkC = iso(x + w - inset, y + d - inset, z + h);
  const topMarkD = iso(x + inset, y + d - inset, z + h);

  return {
    leftFace: pts([p010, p110, p111, p011]), // front-left (+Y visible face)
    rightFace: pts([p110, p100, p101, p111]), // front-right (+X visible face)
    topFace: pts([p001, p101, p111, p011]), // top (+Z visible face)
    lidSeam: `${segD(l01, l11)}${segD(l11, l10)}`,
    topMark: pts([topMarkA, topMarkB, topMarkC, topMarkD]),
  };
}

const BOXES = [
  // Back row — Laptop-size boxes (wide, slim slabs)
  {
    id: 'laptop-16',
    group: 'laptops',
    x: 16,
    y: 14,
    z: 0,
    w: 120,
    d: 18,
    h: 88,
    label: '16-inch laptop box',
    to: '/products?category=Laptops',
    markStyle: 'outline',
  },
  {
    id: 'laptop-13',
    group: 'laptops',
    x: 24,
    y: 38,
    z: 0,
    w: 106,
    d: 16,
    h: 74,
    label: '13-inch laptop box',
    to: '/products?category=Laptops',
    markStyle: 'line',
  },
  // Right-back upright phone box
  {
    id: 'phone-a',
    group: 'phones',
    x: 156,
    y: 16,
    z: 0,
    w: 28,
    d: 44,
    h: 72,
    label: 'Smartphone box',
    to: '/products?category=phones',
    markStyle: 'notch',
  },
  // Mid row — Phone-size boxes (tall, slim retail proportions)
  {
    id: 'phone-b',
    group: 'phones',
    x: 14,
    y: 64,
    z: 0,
    w: 40,
    d: 22,
    h: 62,
    label: 'Smartphone box',
    to: '/products?category=phones',
    markStyle: 'notch',
  },
  {
    id: 'phone-c',
    group: 'phones',
    x: 60,
    y: 64,
    z: 0,
    w: 38,
    d: 22,
    h: 57,
    label: 'Smartphone box',
    to: '/products?category=phones',
    markStyle: 'notch',
  },
  // Right-front phone box (clear horizontal gap from charger-4)
  {
    id: 'phone-d',
    group: 'phones',
    x: 158,
    y: 66,
    z: 0,
    w: 28,
    d: 42,
    h: 66,
    label: 'Smartphone box',
    to: '/products?category=phones',
    markStyle: 'notch',
  },
  // Front row — Charger-size boxes (compact cube adapter cartons + 1 stacked)
  {
    id: 'charger-1',
    group: 'chargers',
    x: 16,
    y: 92,
    z: 0,
    w: 26,
    d: 22,
    h: 26,
    label: 'Charger box',
    to: '/products?category=Accessories',
    markStyle: 'outline',
  },
  {
    id: 'charger-2',
    group: 'chargers',
    x: 48,
    y: 92,
    z: 0,
    w: 28,
    d: 22,
    h: 30,
    label: 'Fast charger box',
    to: '/products?category=Accessories',
    markStyle: 'outline',
  },
  {
    id: 'charger-5',
    group: 'chargers',
    x: 51,
    y: 94,
    z: 30,
    w: 22,
    d: 18,
    h: 21,
    label: 'Cable and adapter box',
    to: '/products?category=Accessories',
    markStyle: 'line',
  },
  {
    id: 'charger-3',
    group: 'chargers',
    x: 82,
    y: 92,
    z: 0,
    w: 28,
    d: 22,
    h: 27,
    label: 'GaN charger box',
    to: '/products?category=Accessories',
    markStyle: 'outline',
  },
  {
    id: 'charger-4',
    group: 'chargers',
    x: 116,
    y: 92,
    z: 0,
    w: 24,
    d: 22,
    h: 23,
    label: 'Power adapter box',
    to: '/products?category=Accessories',
    markStyle: 'line',
  },
];

const GROUPS = [
  { key: 'laptops', label: 'Laptops', note: '2 laptop boxes', to: '/products?category=Laptops' },
  { key: 'phones', label: 'Phones', note: '4 phone boxes', to: '/products?category=phones' },
  { key: 'chargers', label: 'Chargers', note: '5 charger boxes', to: '/products?category=Accessories' },
];

// Basket dimensions
const BW = 200; // X length
const BD = 124; // Y width
const BH = 78; // Z height (front rim slightly lower for open view)
const BH_BACK = 88;
const DECK_Z = -26;
const WHEEL_Z = -40;

const FLOOR_X_STEPS = [40, 80, 120, 160];
const FLOOR_Y_STEPS = [31, 62, 93];
const WALL_Z_STEPS = [26, 52];

function CasterWheel({ x, y, front = false }) {
  const [cx, cy] = iso(x, y, WHEEL_Z);
  const [topX, topY] = iso(x, y, DECK_Z);
  const stroke = front ? 'var(--fc-edge)' : 'var(--fc-mid)';
  const hub = front ? 'var(--fc-hi)' : 'var(--fc-edge)';
  return (
    <g className="fc-wheel">
      {/* Vertical caster fork */}
      <line x1={topX} y1={topY} x2={cx} y2={cy - 4} stroke={stroke} strokeWidth="1.4" />
      <line x1={topX + 3} y1={topY + 1} x2={cx + 3} y2={cy - 3} stroke={stroke} strokeWidth="0.95" />
      {/* Tire oval */}
      <ellipse
        cx={cx}
        cy={cy}
        rx="8"
        ry="10"
        transform={`rotate(-18 ${cx} ${cy})`}
        fill="#000000"
        stroke={stroke}
        strokeWidth={front ? '1.35' : '1.05'}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx="3.2"
        ry="4"
        transform={`rotate(-18 ${cx} ${cy})`}
        fill="none"
        stroke={hub}
        strokeWidth="1"
      />
      <circle cx={cx} cy={cy} r="1.1" fill={hub} />
    </g>
  );
}

export function FooterCart({ activeGroup: controlledGroup, onActiveGroupChange }) {
  const [internalGroup, setInternalGroup] = useState(null);
  const navigate = useNavigate();

  const activeGroup = controlledGroup !== undefined ? controlledGroup : internalGroup;
  const setActiveGroup = (next) => {
    if (onActiveGroupChange) onActiveGroupChange(next);
    else setInternalGroup(next);
  };

  // Key cart frame corners
  const b000 = iso(0, 0, 0);
  const b100 = iso(BW, 0, 0);
  const b110 = iso(BW, BD, 0);
  const b010 = iso(0, BD, 0);

  const t00 = iso(0, 0, BH_BACK);
  const t10 = iso(BW, 0, BH);
  const t11 = iso(BW, BD, BH);
  const t01 = iso(0, BD, BH_BACK);

  // Push handle sweeping upward from rear X = 0 posts
  const hLeftMid = iso(-24, 6, BH_BACK + 18);
  const hLeftTop = iso(-36, 6, BH_BACK + 42);
  const hRightMid = iso(-24, BD - 6, BH_BACK + 18);
  const hRightTop = iso(-36, BD - 6, BH_BACK + 42);

  // Lower chassis deck
  const d00 = iso(-6, 8, DECK_Z);
  const d10 = iso(BW - 12, 8, DECK_Z);
  const d11 = iso(BW - 12, BD - 8, DECK_Z);
  const d01 = iso(-6, BD - 8, DECK_Z);

  // Rear axle legs connecting rear rim down to chassis
  const legLeftTop = iso(0, 8, 0);
  const legRightTop = iso(0, BD - 8, 0);
  const legFrontLeft = iso(BW - 16, BD - 8, 0);
  const legFrontRight = iso(BW - 16, 8, 0);

  const activeMeta = GROUPS.find((g) => g.key === activeGroup) || null;

  return (
    <div className="fc-root flex w-full flex-col items-center">
      <div
        className="relative w-full max-w-[520px]"
        data-active-group={activeGroup || ''}
        onMouseLeave={() => setActiveGroup(null)}
      >
        <svg
          viewBox="0 0 490 360"
          fill="none"
          role="img"
          aria-label="Silo fulfillment cart containing laptop, phone, and charger sized boxes"
          className="h-auto w-full overflow-visible"
        >
          {/* Elliptical datum ground shadow */}
          <ellipse
            cx="248"
            cy="308"
            rx="168"
            ry="32"
            stroke="var(--fc-lo)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <line x1="68" y1="308" x2="428" y2="308" stroke="var(--fc-lo)" strokeWidth="0.75" strokeOpacity="0.6" />

          {/* Rear caster wheels */}
          <CasterWheel x={6} y={18} />
          <CasterWheel x={BW - 20} y={18} />

          {/* Lower chassis tubular frame */}
          <polygon
            points={pts([d00, d10, d11, d01])}
            fill="none"
            stroke="var(--fc-mid)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d={`${segD(legLeftTop, d00)}${segD(legRightTop, d01)}${segD(legFrontLeft, d11)}${segD(legFrontRight, d10)}`}
            stroke="var(--fc-mid)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />

          {/* Handle tubular arms sweeping up from back corner posts */}
          <g className="fc-handle">
            <path
              d={`M${t00[0]} ${t00[1]}L${hLeftMid[0]} ${hLeftMid[1]}L${hLeftTop[0]} ${hLeftTop[1]}`}
              stroke="var(--fc-edge)"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={`M${t01[0]} ${t01[1]}L${hRightMid[0]} ${hRightMid[1]}L${hRightTop[0]} ${hRightTop[1]}`}
              stroke="var(--fc-hi)"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Cylindrical handle grip bar */}
            <line
              x1={hLeftTop[0]}
              y1={hLeftTop[1]}
              x2={hRightTop[0]}
              y2={hRightTop[1]}
              stroke="var(--fc-hi)"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <line
              x1={hLeftTop[0]}
              y1={hLeftTop[1]}
              x2={hRightTop[0]}
              y2={hRightTop[1]}
              stroke="#000000"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeOpacity="0.45"
            />
          </g>

          {/* Back & far-side wireframe basket ribs (drawn BEHIND boxes for true depth) */}
          <g stroke="var(--fc-lo)" strokeWidth="0.95" strokeLinecap="round">
            {/* Floor mesh */}
            <polygon points={pts([b000, b100, b110, b010])} fill="#000000" stroke="var(--fc-mid)" />
            {FLOOR_X_STEPS.map((fx) => (
              <path key={`fx-${fx}`} d={segD(iso(fx, 0, 0), iso(fx, BD, 0))} />
            ))}
            {FLOOR_Y_STEPS.map((fy) => (
              <path key={`fy-${fy}`} d={segD(iso(0, fy, 0), iso(BW, fy, 0))} />
            ))}

            {/* Rear wall (y = 0) */}
            {FLOOR_X_STEPS.map((fx) => (
              <path key={`ry-${fx}`} d={segD(iso(fx, 0, 0), iso(fx, 0, BH_BACK - (fx / BW) * (BH_BACK - BH)))} />
            ))}
            {WALL_Z_STEPS.map((fz) => (
              <path key={`rz-${fz}`} d={segD(iso(0, 0, fz), iso(BW, 0, fz))} />
            ))}

            {/* Back-left wall (x = 0) */}
            {FLOOR_Y_STEPS.map((fy) => (
              <path key={`lx-${fy}`} d={segD(iso(0, fy, 0), iso(0, fy, BH_BACK))} />
            ))}
            {WALL_Z_STEPS.map((fz) => (
              <path key={`lz-${fz}`} d={segD(iso(0, 0, fz), iso(0, BD, fz))} />
            ))}

            {/* Back upright corner posts */}
            <path d={segD(b000, t00)} stroke="var(--fc-mid)" strokeWidth="1.2" />
            <path d={segD(b010, t01)} stroke="var(--fc-edge)" strokeWidth="1.2" />
            <path d={segD(b100, t10)} stroke="var(--fc-mid)" strokeWidth="1.2" />

            {/* Back top rim */}
            <path d={`${segD(t01, t00)}${segD(t00, t10)}`} stroke="var(--fc-edge)" strokeWidth="1.5" />
          </g>

          {/* Packed Retail Hardware Boxes (Laptop-size, Phone-size, Charger-size) */}
          <g>
            {BOXES.map((box, index) => {
              const geo = buildBox(box.x, box.y, box.z, box.w, box.d, box.h);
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
                  style={{ '--fc-lift-delay': `${(index % 3) * 20}ms` }}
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
                  {/* Side faces */}
                  <polygon
                    points={geo.leftFace}
                    fill="#000000"
                    stroke="var(--fc-box-stroke)"
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points={geo.rightFace}
                    fill="#000000"
                    stroke="var(--fc-box-edge)"
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                  {/* Top lid face */}
                  <polygon
                    points={geo.topFace}
                    fill="#000000"
                    stroke="var(--fc-box-top)"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                  {/* Lid separation seam */}
                  <path
                    d={geo.lidSeam}
                    stroke="var(--fc-box-seam)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  {/* Subtle category proportion engraving on top face */}
                  {box.markStyle === 'outline' && (
                    <polygon
                      points={geo.topMark}
                      fill="none"
                      stroke="var(--fc-box-seam)"
                      strokeWidth="0.75"
                      strokeLinejoin="round"
                    />
                  )}
                  {box.markStyle === 'notch' && (
                    <line
                      x1={iso(box.x + box.w * 0.25, box.y + box.d * 0.5, box.z + box.h)[0]}
                      y1={iso(box.x + box.w * 0.25, box.y + box.d * 0.5, box.z + box.h)[1]}
                      x2={iso(box.x + box.w * 0.75, box.y + box.d * 0.5, box.z + box.h)[0]}
                      y2={iso(box.x + box.w * 0.75, box.y + box.d * 0.5, box.z + box.h)[1]}
                      stroke="var(--fc-box-seam)"
                      strokeWidth="0.85"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Front & near-side open wireframe ribs (drawn IN FRONT of boxes for unmistakable inside-cart depth!) */}
          <g className="pointer-events-none" strokeLinecap="round" strokeLinejoin="round">
            {/* Front-left wall horizontal wires (y = BD) */}
            {WALL_Z_STEPS.map((fz) => (
              <path
                key={`flz-${fz}`}
                d={segD(iso(0, BD, fz), iso(BW, BD, fz))}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.9"
              />
            ))}
            {FLOOR_X_STEPS.map((fx) => (
              <path
                key={`flx-${fx}`}
                d={segD(iso(fx, BD, 0), iso(fx, BD, BH_BACK - (fx / BW) * (BH_BACK - BH)))}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="0.8"
              />
            ))}

            {/* Front-right wall wires (x = BW) */}
            {WALL_Z_STEPS.map((fz) => (
              <path
                key={`frz-${fz}`}
                d={segD(iso(BW, 0, fz), iso(BW, BD, fz))}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.9"
              />
            ))}
            {FLOOR_Y_STEPS.map((fy) => (
              <path
                key={`fry-${fy}`}
                d={segD(iso(BW, fy, 0), iso(BW, fy, BH))}
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="0.8"
              />
            ))}

            {/* Crisp lower basket front sill */}
            <path
              d={`${segD(b010, b110)}${segD(b110, b100)}`}
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="1.25"
            />
            {/* Front corner post */}
            <path d={segD(b110, t11)} stroke="rgba(255,255,255,0.72)" strokeWidth="1.35" />
            {/* Front top tubular rim */}
            <path
              d={`${segD(t01, t11)}${segD(t11, t10)}`}
              stroke="#FFFFFF"
              strokeWidth="1.9"
            />
          </g>

          {/* Front caster wheels */}
          <CasterWheel x={6} y={BD - 18} front />
          <CasterWheel x={BW - 20} y={BD - 18} front />
        </svg>
      </div>

      {/* Interactive Box Size Selector Pills (paired with boxes inside the cart!) */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {GROUPS.map((g) => {
          const isActive = activeGroup === g.key;
          return (
            <button
              key={g.key}
              type="button"
              onMouseEnter={() => setActiveGroup(g.key)}
              onMouseLeave={() => setActiveGroup(null)}
              onFocus={() => setActiveGroup(g.key)}
              onBlur={() => setActiveGroup(null)}
              onClick={() => navigate(g.to)}
              className={`btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-medium transition-[background-color,border-color,color] duration-200 ease-out sm:min-h-9.5 sm:px-3.5 ${
                isActive
                  ? 'border-white bg-white text-obsidian'
                  : 'border-white/20 bg-white/[0.04] text-white/80 hover:border-white/45 hover:text-white'
              }`}
            >
              <span>{g.label}</span>
            </button>
          );
        })}
      </div>

      <p
        aria-live="polite"
        className="mt-3 min-h-5 text-center text-[13px] text-white/60"
      >
        {activeMeta
          ? `${activeMeta.note} inside this cart`
          : 'Laptop, phone, and charger sized boxes packed for dispatch'}
      </p>
    </div>
  );
}
