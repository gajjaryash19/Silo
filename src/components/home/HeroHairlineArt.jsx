/**
 * Bespoke isometric hairline SVG figures matching @lucasmarkes/hairline's 5:4 ratio,
 * hidden-line occlusion plate fill, and CSS token hierarchy (--hairline-plate/hi/edge/mid/lo).
 *
 * Every figure responds cleanly to both direct `:hover` and `data-active="true"` (triggered
 * when hovering or keyboard-focusing its paired label pill in ConstellationHero).
 */

export function WatchHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-watch ${className}`}
    >
      {/* Ground projection */}
      <ellipse
        cx="90"
        cy="127"
        rx="42"
        ry="9.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      <g className="hl-watch-body">
        {/* Upper curved band strap */}
        <path
          d="M72 44 C70 28 76 16 90 14 C104 12 114 22 118 36 L98 44 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-mid)"
          strokeWidth="1.05"
          strokeLinejoin="round"
          className="hl-stroke-mid"
        />
        <path
          d="M81 24 C87 21 97 22 103 28"
          stroke="var(--hairline-lo)"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Lower curved band strap */}
        <path
          d="M66 96 L94 108 C98 118 92 127 78 128 C64 129 54 122 52 110 L66 96 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-mid)"
          strokeWidth="1.05"
          strokeLinejoin="round"
          className="hl-stroke-mid"
        />
        <ellipse
          cx="74"
          cy="118"
          rx="3"
          ry="1.6"
          stroke="var(--hairline-lo)"
          strokeWidth="1"
        />

        {/* Titanium case body */}
        <path
          d="M59 54 C59 46 66 40 76 38 L100 34 C112 32 122 39 124 50 L127 78 C128 89 121 98 109 101 L85 106 C73 108 62 101 60 90 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />

        {/* Inner chamfered bezel step */}
        <path
          d="M64 56 C64 49 70 44 79 42 L99 39 C109 37 117 43 119 52 L122 76 C123 85 117 92 107 95 L87 99 C77 101 68 95 66 86 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Digital crown (depresses slightly on hover) */}
        <g className="hl-watch-crown">
          <path
            d="M124 57 L132 55 C135 55 137 59 136 64 C135 67 133 69 130 69 L125 70"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M130 56 C133 57 133 67 130 69"
            stroke="var(--hairline-mid)"
            strokeWidth="0.9"
          />
        </g>

        {/* Flat side button */}
        <path
          d="M126 77 L130 76 L131 86 L126 88"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
          strokeLinejoin="round"
        />

        {/* Minimalist dial indices + animated hands */}
        <g transform="translate(93 69) rotate(-10) scale(0.92 1)">
          <circle
            cx="0"
            cy="0"
            r="19"
            stroke="var(--hairline-lo)"
            strokeWidth="1"
            className="hl-watch-dial"
          />
          <line x1="0" y1="-19" x2="0" y2="-15" stroke="var(--hairline-hi)" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="0" y1="15" x2="0" y2="19" stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round" />
          <line x1="15" y1="0" x2="19" y2="0" stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round" />
          <line x1="-19" y1="0" x2="-15" y2="0" stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round" />

          {/* Hour hand */}
          <g className="hl-watch-hour">
            <line x1="0" y1="0" x2="-7" y2="-6" stroke="var(--hairline-hi)" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          {/* Second hand (ambient sweep + interactive advance on hover) */}
          <g className="hl-watch-second">
            <g className="watch-hand-sweep">
              <line x1="0" y1="4" x2="0" y2="-15" stroke="var(--hairline-hi)" strokeWidth="1.05" strokeLinecap="round" />
            </g>
          </g>
          <circle cx="0" cy="0" r="1.8" fill="var(--hairline-hi)" />
        </g>
      </g>
    </svg>
  );
}

export function EarbudsHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-earbuds ${className}`}
    >
      {/* Floor shadow guide */}
      <ellipse
        cx="90"
        cy="122"
        rx="48"
        ry="12"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Open hinged lid tilted back (swings wider on hover) */}
      <g className="hl-earbuds-lid">
        <path
          d="M54 56 C52 38 68 22 92 20 C116 18 134 32 132 50 L126 62 L58 68 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.1"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <path
          d="M61 54 C61 40 74 29 92 28 C110 27 124 37 123 50"
          stroke="var(--hairline-mid)"
          strokeWidth="1"
        />
      </g>

      {/* Left & right AirPods hovering above open charging wells */}
      <g className="hl-earbud-left">
        <g className="hero-earbud-float">
          <path
            d="M73 48 C68 48 64 52 65 57 C66 61 70 63 73 63 L76 78 C77 80 80 80 81 78 L80 61 C83 58 83 51 78 49 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <circle cx="71" cy="54" r="1.4" fill="var(--hairline-hi)" />
        </g>
      </g>

      <g className="hl-earbud-right">
        <g className="hero-earbud-float">
          <path
            d="M107 45 C112 45 116 49 115 54 C114 58 110 60 107 60 L104 75 C103 77 100 77 99 75 L100 58 C97 55 97 48 102 46 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <circle cx="109" cy="51" r="1.4" fill="var(--hairline-hi)" />
        </g>
      </g>

      {/* Case base body */}
      <path
        d="M46 78 C46 66 65 58 90 58 C115 58 134 66 134 78 L131 102 C129 114 112 122 90 122 C68 122 51 114 49 102 Z"
        fill="var(--hairline-plate)"
        stroke="var(--hairline-hi)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Top deck recessed ellipse */}
      <ellipse
        cx="90"
        cy="78"
        rx="44"
        ry="15"
        fill="var(--hairline-plate)"
        stroke="var(--hairline-edge)"
        strokeWidth="1.1"
      />
      {/* Charging wells */}
      <ellipse cx="74" cy="79" rx="10" ry="4.5" stroke="var(--hairline-mid)" strokeWidth="1" />
      <ellipse cx="106" cy="79" rx="10" ry="4.5" stroke="var(--hairline-mid)" strokeWidth="1" />
      {/* Front status pinhole LED */}
      <circle
        cx="90"
        cy="103"
        r="2"
        fill="transparent"
        stroke="var(--hairline-hi)"
        strokeWidth="1.05"
        className="hl-earbuds-led"
      />
    </svg>
  );
}

export function HeadphonesHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-headphones ${className}`}
    >
      {/* Ground projection */}
      <ellipse
        cx="90"
        cy="126"
        rx="50"
        ry="9.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Acoustic wave arcs (expand softly outward on hover) */}
      <path
        d="M36 74 C29 82 29 96 36 104"
        stroke="var(--hairline-edge)"
        strokeWidth="1"
        strokeLinecap="round"
        className="hl-wave hl-wave-left"
      />
      <path
        d="M144 74 C151 82 151 96 144 104"
        stroke="var(--hairline-edge)"
        strokeWidth="1"
        strokeLinecap="round"
        className="hl-wave hl-wave-right"
      />

      {/* Sculpted headband canopy arch */}
      <g className="hl-hp-arch">
        <path
          d="M48 68 C48 34 66 16 90 16 C114 16 132 34 132 68"
          fill="none"
          stroke="var(--hairline-hi)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M55 69 C55 41 70 25 90 25 C110 25 125 41 125 69"
          fill="none"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
          strokeLinecap="round"
          className="hl-stroke-edge"
        />
        {/* Breathable mesh crown curve */}
        <path
          d="M65 28 C78 21 102 21 115 28"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
          strokeDasharray="2.5 2.5"
        />
      </g>

      {/* Left telescoping stem + anodized earcup */}
      <g className="hl-hp-cup-left">
        <line x1="51" y1="64" x2="54" y2="79" stroke="var(--hairline-hi)" strokeWidth="1.2" strokeLinecap="round" />
        {/* Outer aluminum shell */}
        <path
          d="M40 82 C40 73 48 69 57 71 L63 73 C70 76 72 86 70 98 C68 109 61 116 52 115 L46 114 C39 112 39 98 40 82 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Inner cushion ellipse */}
        <ellipse
          cx="58"
          cy="94"
          rx="9.5"
          ry="17"
          transform="rotate(9 58 94)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
          className="hl-stroke-edge"
        />
        <ellipse
          cx="59"
          cy="94"
          rx="5"
          ry="10.5"
          transform="rotate(9 59 94)"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
        />
      </g>

      {/* Right telescoping stem + anodized earcup */}
      <g className="hl-hp-cup-right">
        <line x1="129" y1="64" x2="126" y2="79" stroke="var(--hairline-hi)" strokeWidth="1.2" strokeLinecap="round" />
        {/* Digital crown micro-dial on right cup */}
        <rect
          x="130"
          y="72"
          width="5"
          height="7"
          rx="2"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1"
        />
        {/* Outer aluminum shell */}
        <path
          d="M140 82 C140 73 132 69 123 71 L117 73 C110 76 108 86 110 98 C112 109 119 116 128 115 L134 114 C141 112 141 98 140 82 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Inner cushion ellipse */}
        <ellipse
          cx="122"
          cy="94"
          rx="9.5"
          ry="17"
          transform="rotate(-9 122 94)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
          className="hl-stroke-edge"
        />
        <ellipse
          cx="121"
          cy="94"
          rx="5"
          ry="10.5"
          transform="rotate(-9 121 94)"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
        />
      </g>
    </svg>
  );
}

export function TabletHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-tablet ${className}`}
    >
      {/* Ground projection */}
      <polygon
        points="92,130 156,96 88,62 24,96"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        strokeLinejoin="round"
        className="hl-shadow"
      />

      {/* Base unibody aluminum tablet chassis */}
      <g className="hl-tablet-base">
        <polygon
          points="90,118 150,86 90,54 30,86"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <polyline
          points="30,86 30,92 90,124 150,92 150,86"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <line x1="90" y1="118" x2="90" y2="124" stroke="var(--hairline-mid)" strokeWidth="1" />
        {/* USB-C port tick */}
        <line x1="117" y1="107" x2="123" y2="104" stroke="var(--hairline-hi)" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Floating OLED display sheet (lifts upward on hover) */}
      <g className="hl-tablet-glass">
        <polygon
          points="90,106 146,76 90,46 34,76"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Active OLED bezel frame */}
        <polygon
          points="90,99 136,74.5 90,52 44,74.5"
          stroke="var(--hairline-mid)"
          strokeWidth="1"
          strokeLinejoin="round"
          className="hl-stroke-mid"
        />
        {/* Subtle ruled canvas grid line on OLED face */}
        <line x1="66" y1="64" x2="112" y2="87" stroke="var(--hairline-lo)" strokeWidth="0.95" />
        <line x1="114" y1="64" x2="68" y2="87" stroke="var(--hairline-lo)" strokeWidth="0.95" />
        {/* Front camera dot */}
        <circle cx="62" cy="61" r="1.4" fill="var(--hairline-hi)" />
      </g>

      {/* Magnetic stylus pencil hovering over tablet (glides toward screen on hover) */}
      <g className="hl-tablet-stylus">
        <path
          d="M114 25 L147 41 C149 42 149 45 147 46 L144 47 L111 31 L107 26 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <line x1="113" y1="26" x2="110" y2="30" stroke="var(--hairline-edge)" strokeWidth="1" />
        <line x1="142" y1="40" x2="139" y2="44" stroke="var(--hairline-mid)" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

export function CaseHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-case ${className}`}
    >
      {/* Ground projection */}
      <ellipse
        cx="90"
        cy="127"
        rx="44"
        ry="9.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Inner phone outline resting back-left (revealed as case slides off on hover) */}
      <g className="hl-case-inner">
        <path
          d="M64 34 C64 26 70 22 78 22 L106 24 C114 25 119 30 119 38 L115 104 C114 112 108 117 100 116 L72 114 C64 113 59 107 60 99 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-mid)"
          strokeWidth="1.05"
          strokeDasharray="3 2.5"
          strokeLinejoin="round"
        />
      </g>

      {/* Outer protective MagSafe case shell (slides forward-right on hover) */}
      <g className="hl-case-shell">
        {/* Extruded side bumper */}
        <path
          d="M62 32 C62 23 69 17 78 18 L110 21 C119 22 125 29 124 38 L119 106 C118 115 111 121 102 120 L70 117 C61 116 55 109 56 100 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        {/* Crisp front case perimeter */}
        <path
          d="M67 32 C67 25 73 20 80 21 L108 24 C115 25 120 30 119 37 L115 103 C114 110 108 115 101 114 L73 111 C66 110 61 105 62 98 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Raised camera bumper plateau */}
        <rect
          x="70"
          y="29"
          width="24"
          height="24"
          rx="6"
          transform="rotate(4 82 41)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.15"
        />
        <circle cx="77" cy="36" r="3.4" stroke="var(--hairline-edge)" strokeWidth="1" />
        <circle cx="76" cy="46" r="3.4" stroke="var(--hairline-edge)" strokeWidth="1" />
        <circle cx="87" cy="41.5" r="3.4" stroke="var(--hairline-edge)" strokeWidth="1" />

        {/* MagSafe magnetic ring + alignment bar */}
        <g className="hl-case-magsafe">
          <circle
            cx="90"
            cy="74"
            r="16.5"
            stroke="var(--hairline-edge)"
            strokeWidth="1.8"
            className="hl-magsafe-ring"
          />
          <circle
            cx="90"
            cy="74"
            r="12.5"
            stroke="var(--hairline-mid)"
            strokeWidth="0.9"
          />
          <line
            x1="89"
            y1="95"
            x2="88.5"
            y2="104"
            stroke="var(--hairline-edge)"
            strokeWidth="2"
            strokeLinecap="round"
            className="hl-magsafe-ring"
          />
        </g>
      </g>
    </svg>
  );
}

export function SmartTagHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-tag ${className}`}
    >
      {/* UWB Precision Finder concentric waves */}
      <ellipse
        cx="90"
        cy="98"
        rx="44"
        ry="18"
        stroke="var(--hairline-edge)"
        strokeWidth="1"
        strokeDasharray="4 3"
        className="hl-tag-wave hl-tag-wave-1"
      />
      <ellipse
        cx="90"
        cy="98"
        rx="58"
        ry="24"
        stroke="var(--hairline-mid)"
        strokeWidth="0.95"
        strokeDasharray="2 4"
        className="hl-tag-wave hl-tag-wave-2"
      />

      {/* Base shadow ellipse */}
      <ellipse
        cx="90"
        cy="98"
        rx="30"
        ry="12"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Brushed stainless keyring loop (swings smoothly on hover) */}
      <g className="hl-tag-ring">
        <path
          d="M112 52 C121 41 136 39 144 48 C151 56 149 71 139 78 C131 83 121 82 114 76"
          fill="none"
          stroke="var(--hairline-edge)"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="hl-stroke-edge"
        />
        <path
          d="M115 55 C122 46 133 45 139 51 C144 57 142 68 135 73"
          fill="none"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </g>

      {/* Main tracker disc body (floats up on hover) */}
      <g className="hl-tag-disc">
        {/* Leather loop eyelet tab */}
        <path
          d="M108 66 L120 62 C123 61 125 65 123 68 L113 73"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {/* Metallic side rim cylinder */}
        <path
          d="M52 72 L52 80 C52 94 69 104 90 104 C111 104 128 94 128 80 L128 72 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        {/* Ceramic top dome */}
        <ellipse
          cx="90"
          cy="72"
          rx="38"
          ry="21"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
        />
        {/* Concave steel inner ring */}
        <ellipse
          cx="90"
          cy="71"
          rx="27"
          ry="14.5"
          stroke="var(--hairline-edge)"
          strokeWidth="1"
          className="hl-stroke-edge"
        />
        {/* Center precision beacon dot + faint crosshairs */}
        <line x1="90" y1="62" x2="90" y2="80" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <line x1="76" y1="71" x2="104" y2="71" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <circle cx="90" cy="71" r="3" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.15" />
      </g>
    </svg>
  );
}
