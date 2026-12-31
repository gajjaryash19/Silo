/**
 * Silo geometric hairline mark — Hardware Prism edition.
 * A precision point-top isometric prism distilled into pure hairlines:
 *   - 6 chamfered corner bezel lugs on an outer tie-wire hexagon
 *   - Calibrated concentric micro-acoustic arcs between each lug
 *   - 3-fold interlocking folded hardware ribbon rails
 *   - Recessed central isometric silicon cube with Y-axis bevel seams
 *   - Subtle live perimeter trace sheen (disabled under reduced motion / print)
 */

const HEX_ANGLES = [0, 60, 120, 180, 240, 300];
const BAY_ANGLES = [30, 90, 150, 210, 270, 330];
const FOLD_ANGLES = [0, 120, 240];

const OUTER_HEX_PTS = '24,7 38.72,15.5 38.72,32.5 24,41 9.28,32.5 9.28,15.5';
const CORE_HEX_PTS = '24,17.2 29.89,20.6 29.89,27.4 24,30.8 18.11,27.4 18.11,20.6';
const INNER_CORE_PTS = '24,19.8 27.64,21.9 27.64,26.1 24,28.2 20.36,26.1 20.36,21.9';

export function BrandMark({ className = 'h-6 w-6', animate = true }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-animate={animate ? 'true' : 'false'}
      className={`brand-mark shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Whisper-quiet outer tie-wire hexagon */}
      <polygon
        points={OUTER_HEX_PTS}
        strokeWidth="1"
        className="brand-mark-base"
      />

      {/* Live tapered hairline sheen traveling smoothly around the prism perimeter */}
      {animate && (
        <>
          <polygon
            points={OUTER_HEX_PTS}
            pathLength="100"
            strokeWidth="1.4"
            className="silo-trace silo-trace-tail"
          />
          <polygon
            points={OUTER_HEX_PTS}
            pathLength="100"
            strokeWidth="1.5"
            className="silo-trace silo-trace-mid"
          />
          <polygon
            points={OUTER_HEX_PTS}
            pathLength="100"
            strokeWidth="1.65"
            className="silo-trace silo-trace-head"
          />
        </>
      )}

      {/* Concentric micro-acoustic calibration arcs tucked inside each bay */}
      <g className="silo-arcs" strokeWidth="0.95">
        {BAY_ANGLES.map((deg) => (
          <g key={`arc-${deg}`} transform={`rotate(${deg} 24 24)`}>
            <path d="M 20.47 11.7 A 12.8 12.8 0 0 1 27.53 11.7" />
            <path d="M 20.74 9.87 A 14.5 14.5 0 0 1 27.26 9.87" strokeOpacity="0.62" />
          </g>
        ))}
      </g>

      {/* Six CNC-chamfered corner hardware bezel lugs */}
      <g className="silo-lugs" strokeWidth="1.3">
        {HEX_ANGLES.map((deg) => (
          <g key={`lug-${deg}`} transform={`rotate(${deg} 24 24)`}>
            <path d="M 19.6 6.2 L 24 3.6 L 28.4 6.2 L 28.4 8.7 L 24 6.1 L 19.6 8.7 Z" />
            <line x1="24" y1="3.6" x2="24" y2="6.1" strokeWidth="1" strokeOpacity="0.72" />
          </g>
        ))}
      </g>

      {/* Three interlocking folded architectural ribbon rails */}
      <g className="silo-ribs" strokeWidth="1.35">
        {FOLD_ANGLES.map((deg) => (
          <g key={`rib-${deg}`} transform={`rotate(${deg} 24 24)`}>
            <path d="M 24 10.6 L 35.6 17.3 L 35.6 26.8 L 32.8 25.2 L 32.8 18.9 L 24 13.8 Z" />
            <line x1="24" y1="6.1" x2="24" y2="17.2" strokeWidth="0.9" strokeOpacity="0.4" />
          </g>
        ))}
      </g>

      {/* Recessed central isometric silicon cube + Y-axis bevel seams */}
      <g className="silo-core">
        <polygon points={CORE_HEX_PTS} strokeWidth="1.35" />
        <polygon points={INNER_CORE_PTS} strokeWidth="0.95" strokeOpacity="0.68" />
        <line x1="24" y1="24" x2="24" y2="17.2" strokeWidth="1.05" strokeOpacity="0.78" />
        <line x1="24" y1="24" x2="29.89" y2="27.4" strokeWidth="1.05" strokeOpacity="0.78" />
        <line x1="24" y1="24" x2="18.11" y2="27.4" strokeWidth="1.05" strokeOpacity="0.78" />
      </g>
    </svg>
  );
}
