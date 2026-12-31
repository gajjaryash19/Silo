/**
 * Bespoke isometric hairline SVG figures matching @lucasmarkes/hairline's 5:4 ratio,
 * hidden-line occlusion plate fill, and CSS token hierarchy (--hairline-plate/hi/edge/mid/lo).
 *
 * Every figure responds cleanly to both direct `:hover` and `data-active="true"` (triggered
 * when hovering or keyboard-focusing its paired label pill in ConstellationHero).
 */

export function SmartphoneHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-phone ${className}`}
    >
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="129"
        rx="46"
        ry="7"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Rear flagship chassis (back-right elevation showing triple-lens camera island) */}
      <g className="hl-phone-rear">
        {/* Side power button tick */}
        <line x1="133" y1="54" x2="133" y2="69" stroke="var(--hairline-hi)" strokeWidth="1.4" strokeLinecap="round" />
        <rect
          x="84"
          y="23"
          width="48"
          height="98"
          rx="11"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          className="hl-stroke-edge"
        />
        {/* Matte titanium back edge step */}
        <rect
          x="87"
          y="26"
          width="42"
          height="92"
          rx="9"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
        />
        {/* Raised precision camera plateau */}
        <rect
          x="91"
          y="30"
          width="23"
          height="24"
          rx="6"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.15"
        />
        {/* Triple sapphire camera lenses */}
        <circle cx="97.5" cy="36.5" r="4.1" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.1" />
        <circle cx="97.5" cy="36.5" r="1.9" stroke="var(--hairline-mid)" strokeWidth="0.9" />
        <circle cx="97.5" cy="47.5" r="4.1" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.1" />
        <circle cx="97.5" cy="47.5" r="1.9" stroke="var(--hairline-mid)" strokeWidth="0.9" />
        <circle cx="108" cy="42" r="4.1" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.1" />
        <circle cx="108" cy="42" r="1.9" stroke="var(--hairline-mid)" strokeWidth="0.9" />
        {/* Flash + LiDAR */}
        <circle cx="108" cy="33.5" r="1.3" stroke="var(--hairline-mid)" strokeWidth="0.9" />
        <circle cx="108" cy="50.5" r="1.2" fill="var(--hairline-mid)" />
        {/* Subtle rear magnetic ring whisper */}
        <circle cx="108" cy="76" r="10.5" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeDasharray="2 2.5" />
      </g>

      {/* Front OLED display slab (front-left hero elevation) */}
      <g className="hl-phone-front">
        {/* Action + Volume side keys */}
        <line x1="47" y1="44" x2="47" y2="50" stroke="var(--hairline-hi)" strokeWidth="1.35" strokeLinecap="round" />
        <line x1="47" y1="55" x2="47" y2="64" stroke="var(--hairline-hi)" strokeWidth="1.35" strokeLinecap="round" />
        <line x1="47" y1="68" x2="47" y2="77" stroke="var(--hairline-hi)" strokeWidth="1.35" strokeLinecap="round" />
        {/* Outer titanium rail */}
        <rect
          x="48"
          y="18"
          width="52"
          height="106"
          rx="11.5"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Uniform edge-to-edge display bezel */}
        <rect
          x="51.5"
          y="21.5"
          width="45"
          height="99"
          rx="8.5"
          stroke="var(--hairline-edge)"
          strokeWidth="1"
          className="hl-stroke-edge"
        />
        {/* Dynamic Island pill */}
        <rect
          x="65.5"
          y="25.5"
          width="17"
          height="4.4"
          rx="2.2"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.05"
        />
        <circle cx="79" cy="27.7" r="0.9" fill="var(--hairline-mid)" />
        {/* Subtle minimal display time/horizon rule */}
        <line x1="60" y1="47" x2="88" y2="47" stroke="var(--hairline-mid)" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="66" y1="53" x2="82" y2="53" stroke="var(--hairline-lo)" strokeWidth="0.95" strokeLinecap="round" />
        {/* Home gesture indicator */}
        <line x1="65" y1="115.5" x2="83" y2="115.5" stroke="var(--hairline-mid)" strokeWidth="1.15" strokeLinecap="round" />
        {/* Bottom speaker + USB-C port hints */}
        <line x1="70" y1="124" x2="78" y2="124" stroke="var(--hairline-hi)" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function WatchHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-watch ${className}`}
    >
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="134"
        rx="28"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      <g className="hl-watch-body">
        {/* Upper integrated fluoroelastomer band */}
        <path
          d="M73 39 L75 18 C75.5 13 79 10 90 10 C101 10 104.5 13 105 18 L107 39 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.1"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <line x1="75" y1="22" x2="105" y2="22" stroke="var(--hairline-lo)" strokeWidth="0.95" />
        <line x1="74" y1="30" x2="106" y2="30" stroke="var(--hairline-lo)" strokeWidth="0.95" />
        {/* Lug slot line */}
        <line x1="72" y1="39" x2="108" y2="39" stroke="var(--hairline-mid)" strokeWidth="1" />

        {/* Lower integrated band with crisp adjustment holes */}
        <path
          d="M73 105 L75 123 C75.5 128 79 131 90 131 C101 131 104.5 128 105 123 L107 105 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.1"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <line x1="72" y1="105" x2="108" y2="105" stroke="var(--hairline-mid)" strokeWidth="1" />
        <circle cx="90" cy="113" r="1.6" stroke="var(--hairline-mid)" strokeWidth="0.95" />
        <circle cx="90" cy="120" r="1.6" stroke="var(--hairline-mid)" strokeWidth="0.95" />
        <circle cx="90" cy="126.5" r="1.5" stroke="var(--hairline-mid)" strokeWidth="0.95" />

        {/* Left-edge Action Button (Ultra signature cue) */}
        <rect
          x="59"
          y="63"
          width="3.5"
          height="16"
          rx="1.5"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1"
        />

        {/* Digital Crown + guard shoulder + flat side button (right edge) */}
        <g className="hl-watch-crown">
          <rect
            x="117"
            y="52"
            width="6.5"
            height="14"
            rx="2.5"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.1"
          />
          <line x1="119" y1="55" x2="123" y2="55" stroke="var(--hairline-mid)" strokeWidth="0.85" />
          <line x1="119" y1="59" x2="123" y2="59" stroke="var(--hairline-mid)" strokeWidth="0.85" />
          <line x1="119" y1="63" x2="123" y2="63" stroke="var(--hairline-mid)" strokeWidth="0.85" />
        </g>
        <rect
          x="117.5"
          y="74"
          width="3.5"
          height="16"
          rx="1.5"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
        />

        {/* Precision machined rounded-rectangle titanium case */}
        <rect
          x="62"
          y="39"
          width="56"
          height="66"
          rx="14"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Uniform recessed OLED bezel */}
        <rect
          x="66.5"
          y="43.5"
          width="47"
          height="57"
          rx="10.5"
          stroke="var(--hairline-edge)"
          strokeWidth="1"
          className="hl-stroke-edge"
        />

        {/* Corner micro-complication arcs */}
        <circle cx="74" cy="51" r="2.2" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <circle cx="106" cy="51" r="2.2" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <circle cx="74" cy="93" r="2.2" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <circle cx="106" cy="93" r="2.2" stroke="var(--hairline-lo)" strokeWidth="0.9" />

        {/* Classic precision watch dial + animated 10:09 hands */}
        <g transform="translate(90 72)">
          <circle
            cx="0"
            cy="0"
            r="17"
            stroke="var(--hairline-lo)"
            strokeWidth="0.95"
            className="hl-watch-dial"
          />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={deg % 90 === 0 ? '-17' : '-16.5'}
              x2="0"
              y2={deg % 90 === 0 ? '-13.5' : '-14.8'}
              transform={`rotate(${deg})`}
              stroke={deg % 90 === 0 ? 'var(--hairline-hi)' : 'var(--hairline-mid)'}
              strokeWidth={deg % 90 === 0 ? '1.15' : '0.85'}
              strokeLinecap="round"
            />
          ))}
          {/* Hour & minute hands set at horology 10:09 */}
          <g className="hl-watch-hour">
            <line x1="0" y1="0" x2="-8" y2="-4.8" stroke="var(--hairline-hi)" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="0" y1="0" x2="9.5" y2="-5.5" stroke="var(--hairline-hi)" strokeWidth="1.25" strokeLinecap="round" />
          </g>
          {/* Second hand sweep */}
          <g className="hl-watch-second">
            <g className="watch-hand-sweep">
              <line x1="0" y1="3.5" x2="0" y2="-13.5" stroke="var(--hairline-hi)" strokeWidth="0.95" strokeLinecap="round" />
            </g>
          </g>
          <circle cx="0" cy="0" r="1.9" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.1" />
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
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="128"
        rx="48"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Open hinged pebble lid */}
      <g className="hl-earbuds-lid">
        <path
          d="M44 66 C44 40 58 26 90 26 C122 26 136 40 136 66 L136 70 L44 70 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <path
          d="M52 66 C52 46 64 34 90 34 C116 34 128 46 128 66"
          stroke="var(--hairline-lo)"
          strokeWidth="0.95"
        />
      </g>

      {/* Left AirPods Pro-style earbud floating above well */}
      <g className="hl-earbud-left">
        <g className="hero-earbud-float">
          {/* Silicone ear tip pointing left */}
          <ellipse cx="62" cy="52" rx="4.2" ry="6.2" transform="rotate(-12 62 52)" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="1" />
          {/* Acoustic chamber head */}
          <path
            d="M65 44 C73 41 82 44 82 52 C82 58 78 62 73 62 L73 83 C73 86 67 86 67 83 L67 61 C63 59 61 52 65 44 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Black acoustic vent slot + force-sensor stem line */}
          <rect x="70.5" y="47.5" width="4.5" height="2.4" rx="1.2" fill="var(--hairline-hi)" />
          <line x1="70" y1="68" x2="70" y2="79" stroke="var(--hairline-mid)" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      </g>

      {/* Right AirPods Pro-style earbud floating above well */}
      <g className="hl-earbud-right">
        <g className="hero-earbud-float">
          <ellipse cx="118" cy="52" rx="4.2" ry="6.2" transform="rotate(12 118 52)" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="1" />
          <path
            d="M115 44 C107 41 98 44 98 52 C98 58 102 62 107 62 L107 83 C107 86 113 86 113 83 L113 61 C117 59 119 52 115 44 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="105" y="47.5" width="4.5" height="2.4" rx="1.2" fill="var(--hairline-hi)" />
          <line x1="110" y1="68" x2="110" y2="79" stroke="var(--hairline-mid)" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      </g>

      {/* Hinge bar seam */}
      <rect x="74" y="66" width="32" height="5" rx="2" fill="var(--hairline-plate)" stroke="var(--hairline-mid)" strokeWidth="1" />

      {/* Pebble-shaped MagSafe charging case body */}
      <rect
        x="42"
        y="70"
        width="96"
        height="52"
        rx="22"
        fill="var(--hairline-plate)"
        stroke="var(--hairline-hi)"
        strokeWidth="1.25"
      />
      {/* Top lip bevel line */}
      <path d="M44 76 L136 76" stroke="var(--hairline-lo)" strokeWidth="0.95" />
      {/* Front thumb scoop indent */}
      <path d="M77 70 C77 73 103 73 103 70" stroke="var(--hairline-edge)" strokeWidth="1" />
      {/* Front status LED dot */}
      <circle
        cx="90"
        cy="95"
        r="2.1"
        fill="var(--hairline-plate)"
        stroke="var(--hairline-hi)"
        strokeWidth="1.1"
        className="hl-earbuds-led"
      />
      {/* Bottom USB-C port tick */}
      <line x1="85" y1="122" x2="95" y2="122" stroke="var(--hairline-hi)" strokeWidth="1.2" strokeLinecap="round" />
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
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="130"
        rx="54"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Acoustic wave arcs (gentle expansion on hover) */}
      <path
        d="M27 78 C21 86 21 98 27 106"
        stroke="var(--hairline-edge)"
        strokeWidth="1"
        strokeLinecap="round"
        className="hl-wave hl-wave-left"
      />
      <path
        d="M153 78 C159 86 159 98 153 106"
        stroke="var(--hairline-edge)"
        strokeWidth="1"
        strokeLinecap="round"
        className="hl-wave hl-wave-right"
      />

      {/* Knit-mesh canopy headband arch (AirPods Max silhouette) */}
      <g className="hl-hp-arch">
        {/* Outer stainless steel rail */}
        <path
          d="M44 74 C44 33 63 14 90 14 C117 14 136 33 136 74"
          fill="none"
          stroke="var(--hairline-hi)"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        {/* Inner rail defining arched frame */}
        <path
          d="M52 74 C52 40 67 23 90 23 C113 23 128 40 128 74"
          fill="none"
          stroke="var(--hairline-edge)"
          strokeWidth="1.05"
          strokeLinecap="round"
          className="hl-stroke-edge"
        />
        {/* Breathable mesh canopy fill curve */}
        <path
          d="M64 27 C76 21 104 21 116 27"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
          strokeDasharray="2.5 2.5"
        />
        <line x1="72" y1="20" x2="72" y2="25" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <line x1="90" y1="16" x2="90" y2="23" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <line x1="108" y1="20" x2="108" y2="25" stroke="var(--hairline-lo)" strokeWidth="0.9" />
      </g>

      {/* Left telescoping steel arm + anodized earcup */}
      <g className="hl-hp-cup-left">
        {/* Telescoping collar + rod */}
        <rect x="44" y="64" width="8" height="6" rx="2" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1" />
        <line x1="48" y1="70" x2="49" y2="80" stroke="var(--hairline-hi)" strokeWidth="1.4" strokeLinecap="round" />
        {/* Outer anodized aluminum shell */}
        <rect
          x="33"
          y="74"
          width="26"
          height="46"
          rx="12"
          transform="rotate(-7 46 97)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Plush memory-foam ear cushion (inward facing) */}
        <rect
          x="52"
          y="74"
          width="17"
          height="46"
          rx="8"
          transform="rotate(-7 60.5 97)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          className="hl-stroke-edge"
        />
        <line x1="59" y1="84" x2="61" y2="110" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* Right telescoping steel arm + anodized earcup w/ Digital Crown */}
      <g className="hl-hp-cup-right">
        <rect x="128" y="64" width="8" height="6" rx="2" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1" />
        <line x1="132" y1="70" x2="131" y2="80" stroke="var(--hairline-hi)" strokeWidth="1.4" strokeLinecap="round" />
        {/* Knurled Digital Crown & ANC control button */}
        <rect x="127" y="70.5" width="7" height="4.5" rx="2" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1" />
        <line x1="137" y1="73" x2="142" y2="74" stroke="var(--hairline-hi)" strokeWidth="1.35" strokeLinecap="round" />
        {/* Outer anodized aluminum shell */}
        <rect
          x="121"
          y="74"
          width="26"
          height="46"
          rx="12"
          transform="rotate(7 134 97)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Plush memory-foam ear cushion (inward facing) */}
        <rect
          x="111"
          y="74"
          width="17"
          height="46"
          rx="8"
          transform="rotate(7 119.5 97)"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          className="hl-stroke-edge"
        />
        <line x1="121" y1="84" x2="119" y2="110" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeLinecap="round" />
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
      <ellipse
        cx="90"
        cy="132"
        rx="62"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Sleek landscape pro tablet chassis (iPad Pro / Galaxy Tab elevation) */}
      <g className="hl-tablet-base">
        {/* Top magnetic charging pill hint */}
        <line x1="75" y1="24" x2="105" y2="24" stroke="var(--hairline-mid)" strokeWidth="1.3" strokeLinecap="round" />
        {/* Side lock & volume buttons */}
        <line x1="157" y1="36" x2="157" y2="48" stroke="var(--hairline-hi)" strokeWidth="1.3" strokeLinecap="round" />
        <line x1="143" y1="24" x2="150" y2="24" stroke="var(--hairline-hi)" strokeWidth="1.3" strokeLinecap="round" />
        {/* Unibody aluminum frame */}
        <rect
          x="23"
          y="25"
          width="134"
          height="88"
          rx="9"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
      </g>

      {/* Uniform razor-thin OLED display plane */}
      <g className="hl-tablet-glass">
        <rect
          x="28"
          y="30"
          width="124"
          height="78"
          rx="5.5"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1"
          className="hl-stroke-edge"
        />
        {/* Centered landscape TrueDepth / selfie camera dot + sensor */}
        <circle cx="90" cy="27.5" r="1.2" fill="var(--hairline-hi)" />
        <circle cx="94" cy="27.5" r="0.8" fill="var(--hairline-lo)" />
        {/* Clean pro layout skeleton inside display */}
        <line x1="60" y1="39" x2="60" y2="99" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeDasharray="2 3" />
        <rect x="69" y="42" width="72" height="32" rx="3" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <line x1="69" y1="83" x2="115" y2="83" stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round" />
        <line x1="69" y1="90" x2="132" y2="90" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeLinecap="round" />
        {/* Home bar */}
        <line x1="74" y1="103" x2="106" y2="103" stroke="var(--hairline-mid)" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Sleek horizontal magnetic stylus (Apple Pencil / S Pen) resting below slab */}
      <g className="hl-tablet-stylus">
        {/* Tapered precision nib (left) */}
        <path
          d="M27 123 L38 119.5 L38 126.5 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {/* Matte barrel body */}
        <path
          d="M38 119.5 L144 119.5 C147.5 119.5 150 121 150 123 C150 125 147.5 126.5 144 126.5 L38 126.5 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* Subtle nib seam + flat magnetic edge line */}
        <line x1="42" y1="119.5" x2="42" y2="126.5" stroke="var(--hairline-mid)" strokeWidth="0.9" />
        <line x1="68" y1="121.8" x2="124" y2="121.8" stroke="var(--hairline-lo)" strokeWidth="0.8" strokeLinecap="round" />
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
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="132"
        rx="36"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Dashed inner phone outline revealed slightly behind case */}
      <g className="hl-case-inner">
        <rect
          x="59"
          y="19"
          width="58"
          height="108"
          rx="14"
          stroke="var(--hairline-mid)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      </g>

      {/* Outer MagSafe silicone/leather case shell */}
      <g className="hl-case-shell">
        {/* Side button caps (left: Action/Volume, right: Power/Camera Control) */}
        <line x1="59" y1="40" x2="59" y2="46" stroke="var(--hairline-hi)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="59" y1="51" x2="59" y2="61" stroke="var(--hairline-hi)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="59" y1="65" x2="59" y2="75" stroke="var(--hairline-hi)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="121" y1="50" x2="121" y2="66" stroke="var(--hairline-hi)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="121" y1="82" x2="121" y2="94" stroke="var(--hairline-edge)" strokeWidth="1.3" strokeLinecap="round" />

        {/* Outer protective shell */}
        <rect
          x="60"
          y="16"
          width="60"
          height="112"
          rx="15"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Inner bumper lip */}
        <rect
          x="63.5"
          y="19.5"
          width="53"
          height="105"
          rx="12"
          stroke="var(--hairline-edge)"
          strokeWidth="0.95"
          className="hl-stroke-edge"
        />

        {/* Raised camera bezel cutout plateau */}
        <rect
          x="67.5"
          y="23.5"
          width="26"
          height="27"
          rx="7"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
        />
        {/* Subtle dashed lens ring outlines showing cutout depth */}
        <circle cx="74.5" cy="30.5" r="4" stroke="var(--hairline-mid)" strokeWidth="0.95" strokeDasharray="2 2" />
        <circle cx="74.5" cy="43" r="4" stroke="var(--hairline-mid)" strokeWidth="0.95" strokeDasharray="2 2" />
        <circle cx="86" cy="36.8" r="4" stroke="var(--hairline-mid)" strokeWidth="0.95" strokeDasharray="2 2" />

        {/* Centered MagSafe magnetic ring + orientation pill */}
        <g className="hl-case-magsafe">
          <circle
            cx="90"
            cy="77"
            r="16.5"
            stroke="var(--hairline-edge)"
            strokeWidth="2.2"
            className="hl-magsafe-ring"
          />
          <circle
            cx="90"
            cy="77"
            r="12"
            stroke="var(--hairline-lo)"
            strokeWidth="0.9"
          />
          <line
            x1="90"
            y1="99"
            x2="90"
            y2="111"
            stroke="var(--hairline-edge)"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="hl-magsafe-ring"
          />
        </g>
      </g>
    </svg>
  );
}

export function LaptopHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-laptop ${className}`}
    >
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="130"
        rx="70"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Open MacBook Pro / Air display lid */}
      <g className="hl-laptop-lid">
        <rect
          x="32"
          y="22"
          width="116"
          height="74"
          rx="6"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Uniform edge-to-edge display bezel */}
        <rect
          x="36"
          y="26"
          width="108"
          height="66"
          rx="3.5"
          stroke="var(--hairline-edge)"
          strokeWidth="1"
          className="hl-stroke-edge"
        />
        {/* Precision top camera notch */}
        <path
          d="M80 26 L100 26 L99 30 C99 30.8 98.2 31.2 97.4 31.2 L82.6 31.2 C81.8 31.2 81 30.8 81 30 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1"
        />
        <circle cx="90" cy="28.6" r="0.9" fill="var(--hairline-mid)" />
        {/* Clean minimal window layout ticks on OLED/Retina */}
        <rect x="48" y="38" width="84" height="34" rx="2.5" stroke="var(--hairline-lo)" strokeWidth="0.9" />
        <line x1="68" y1="38" x2="68" y2="72" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeDasharray="2 2.5" />
        <line x1="76" y1="48" x2="118" y2="48" stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round" />
        <line x1="76" y1="55" x2="108" y2="55" stroke="var(--hairline-lo)" strokeWidth="0.9" strokeLinecap="round" />
      </g>

      {/* Precision recessed hinge bar */}
      <rect x="46" y="95" width="88" height="3" rx="1" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="1" />

      {/* Sloped unibody keyboard deck + front aluminum lip */}
      <g className="hl-laptop-deck">
        <path
          d="M32 97 L148 97 L166 119 L14 119 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Crisp front aluminum edge + thumb scoop notch */}
        <path
          d="M14 119 L166 119 L166 121.5 C166 123 164.5 124 162.5 124 L17.5 124 C15.5 124 14 123 14 121.5 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M80 119 L100 119 L98.5 121.5 L81.5 121.5 Z" stroke="var(--hairline-edge)" strokeWidth="0.95" />

        {/* Subtle keyboard row strokes */}
        <line x1="39" y1="102" x2="141" y2="102" stroke="var(--hairline-mid)" strokeWidth="1.15" strokeDasharray="7 2.5" strokeLinecap="round" />
        <line x1="35" y1="106" x2="145" y2="106" stroke="var(--hairline-mid)" strokeWidth="1.15" strokeDasharray="7.5 2.5" strokeLinecap="round" />
        <line x1="31" y1="110" x2="149" y2="110" stroke="var(--hairline-mid)" strokeWidth="1.15" strokeDasharray="8 2.5" strokeLinecap="round" />
        {/* Force-Touch glass trackpad */}
        <path
          d="M73 113 L107 113 L110 117 L70 117 Z"
          stroke="var(--hairline-edge)"
          strokeWidth="0.95"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function ChargerHairline({ className = '', isActive = false }) {
  return (
    <svg
      viewBox="0 0 180 144"
      fill="none"
      aria-hidden="true"
      data-active={isActive ? 'true' : 'false'}
      className={`hero-hairline-custom hl-charger ${className}`}
    >
      {/* Subtle ground projection */}
      <ellipse
        cx="90"
        cy="126"
        rx="62"
        ry="5.5"
        stroke="var(--hairline-lo)"
        strokeWidth="1"
        strokeDasharray="3 3"
        className="hl-shadow"
      />

      {/* Steel prongs extending cleanly from left face */}
      <g className="hl-charger-prongs">
        <path
          d="M36 56 L18 56 C15 56 14 58 14 60 C14 62 15 64 18 64 L36 64"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M36 78 L18 78 C15 78 14 80 14 82 C14 84 15 86 18 86 L36 86"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>

      {/* Compact GaN USB-C power adapter brick */}
      <g className="hl-charger-brick">
        <rect
          x="36"
          y="36"
          width="54"
          height="70"
          rx="10"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Crisp matte-housing chamfer line */}
        <rect
          x="41"
          y="41"
          width="44"
          height="60"
          rx="7"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
        />
        {/* Subtle wattage tick & USB-C port rim */}
        <line x1="48" y1="53" x2="62" y2="53" stroke="var(--hairline-mid)" strokeWidth="1.1" strokeLinecap="round" />
        <line x1="48" y1="59" x2="57" y2="59" stroke="var(--hairline-lo)" strokeWidth="0.95" strokeLinecap="round" />
        {/* Side USB-C port collar */}
        <rect
          x="87"
          y="63"
          width="5"
          height="16"
          rx="2.5"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.1"
        />
      </g>

      {/* Smooth braided charging cable curving right to USB-C connector */}
      <path
        d="M92 71 C116 71 114 102 132 102 C146 102 146 84 146 76"
        stroke="var(--hairline-edge)"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        className="hl-stroke-edge"
      />

      {/* Machined USB-C connector head pointing upright */}
      <g className="hl-charger-tip">
        {/* Strain relief boot */}
        <rect x="142.5" y="69" width="7" height="7" rx="1.5" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="1.05" />
        <line x1="143" y1="72.5" x2="149" y2="72.5" stroke="var(--hairline-lo)" strokeWidth="0.85" />
        {/* Connector shell */}
        <rect x="139" y="51" width="14" height="19" rx="3.5" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.2" />
        {/* Metallic USB-C plug tip */}
        <rect x="141.5" y="40" width="9" height="11" rx="2" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1.15" />
        <line x1="146" y1="43" x2="146" y2="48" stroke="var(--hairline-mid)" strokeWidth="0.95" strokeLinecap="round" />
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
      {/* UWB Precision Finder gentle concentric ping arcs */}
      <circle
        cx="78"
        cy="82"
        r="46"
        stroke="var(--hairline-edge)"
        strokeWidth="0.95"
        strokeDasharray="3 4"
        className="hl-tag-wave hl-tag-wave-1"
      />
      <circle
        cx="78"
        cy="82"
        r="55"
        stroke="var(--hairline-lo)"
        strokeWidth="0.85"
        strokeDasharray="2 5"
        className="hl-tag-wave hl-tag-wave-2"
      />

      {/* Precision split stainless steel keyring (top-right) */}
      <g className="hl-tag-ring">
        <circle
          cx="128"
          cy="34"
          r="15"
          fill="none"
          stroke="var(--hairline-hi)"
          strokeWidth="1.3"
        />
        <circle
          cx="128"
          cy="34"
          r="11.5"
          fill="none"
          stroke="var(--hairline-mid)"
          strokeWidth="0.9"
        />
        {/* Leather loop teardrop strap linking ring to AirTag housing */}
        <path
          d="M116 43 C111 47 104 51 98 54 C104 60 107 65 110 68 C113 61 118 53 123 48 Z"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          className="hl-stroke-edge"
        />
        <circle cx="115" cy="49" r="2.2" fill="var(--hairline-plate)" stroke="var(--hairline-hi)" strokeWidth="1" />
      </g>

      {/* Authentic circular AirTag disc in crisp front elevation */}
      <g className="hl-tag-disc">
        {/* Outer precision collar cradle */}
        <circle
          cx="78"
          cy="82"
          r="38"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-edge)"
          strokeWidth="1.15"
          className="hl-stroke-edge"
        />
        {/* Inner polished stainless steel bezel rim */}
        <circle
          cx="78"
          cy="82"
          r="32"
          fill="var(--hairline-plate)"
          stroke="var(--hairline-hi)"
          strokeWidth="1.25"
        />
        {/* Smooth domed brushed steel center cap */}
        <circle
          cx="78"
          cy="82"
          r="25"
          stroke="var(--hairline-mid)"
          strokeWidth="0.95"
        />
        {/* Specular dome reflection arc */}
        <path
          d="M60 72 C64 62 75 58 86 60"
          stroke="var(--hairline-lo)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        {/* Subtle engraved circular locator mark */}
        <circle cx="78" cy="82" r="4.5" stroke="var(--hairline-edge)" strokeWidth="1" />
        <circle cx="78" cy="82" r="1.4" fill="var(--hairline-hi)" />
      </g>
    </svg>
  );
}
