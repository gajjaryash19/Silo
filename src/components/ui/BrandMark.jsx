/**
 * Silo geometric hairline mark — a precision vertical capsule vault with
 * a live tapered sheen gliding around the outer perimeter and an inner
 * floating chamber that settles onto the datum floor on pointer hover.
 */
export function BrandMark({ className = 'h-6 w-6', animate = true }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-animate={animate ? 'true' : 'false'}
      className={`brand-mark shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Etched outer Silo vessel */}
      <rect
        x="5"
        y="2.25"
        width="14"
        height="19.5"
        rx="7"
        strokeWidth="1.2"
        className="brand-mark-base"
      />

      {/* Live tapered hairline sheen traveling smoothly around the vessel perimeter */}
      {animate && (
        <>
          <rect
            x="5"
            y="2.25"
            width="14"
            height="19.5"
            rx="7"
            pathLength="100"
            strokeWidth="1.25"
            className="silo-trace silo-trace-tail"
          />
          <rect
            x="5"
            y="2.25"
            width="14"
            height="19.5"
            rx="7"
            pathLength="100"
            strokeWidth="1.3"
            className="silo-trace silo-trace-mid"
          />
          <rect
            x="5"
            y="2.25"
            width="14"
            height="19.5"
            rx="7"
            pathLength="100"
            strokeWidth="1.4"
            className="silo-trace silo-trace-head"
          />
        </>
      )}

      {/* Inner floating chamber capsule — glides onto datum floor on hover */}
      <rect
        x="8.75"
        y="5.75"
        width="6.5"
        height="9"
        rx="3.25"
        strokeWidth="1.2"
        className="silo-chamber"
      />

      {/* Precision datum floor */}
      <line
        x1="9.25"
        y1="17.5"
        x2="14.75"
        y2="17.5"
        strokeWidth="1.25"
        className="silo-datum"
      />
    </svg>
  );
}
