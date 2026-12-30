import { useRef } from 'react';
import { gsap, useGSAP } from '@/utils/animations';

/**
 * Architectural isometric hairline animation for Order Confirmation.
 * Draws a precision Silo hardware box, folds the top flaps sealed, applies a
 * tamper-evident tape band, and strokes a Signal Blue / emerald check mark inside a circular seal.
 * Respects prefers-reduced-motion cleanly (final sealed state shown immediately).
 */
export function OrderConfirmedHairline() {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const drawEls = gsap.utils.toArray('[data-draw]', rootRef.current);
        drawEls.forEach((el) => {
          const len = el.getTotalLength?.() || 120;
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        });

        const sealRing = rootRef.current?.querySelector('[data-seal-pulse]');
        const sealBadge = rootRef.current?.querySelector('[data-seal-badge]');
        const checkPath = rootRef.current?.querySelector('[data-seal-check]');
        const shadow = rootRef.current?.querySelector('[data-box-shadow]');
        const tape = rootRef.current?.querySelector('[data-box-tape]');

        const tl = gsap.timeline();

        if (shadow) {
          tl.fromTo(
            shadow,
            { opacity: 0 },
            { opacity: 1, duration: 0.55, ease: 'silo-reveal' },
            0
          );
        }

        // 1. Isometric box wireframe draws itself cleanly
        tl.to(
          drawEls,
          {
            strokeDashoffset: 0,
            duration: 0.72,
            stagger: 0.045,
            ease: 'silo-reveal',
          },
          0.05
        );

        // 2. Tamper-evident top seal tape fades & draws smoothly in exact isometric position
        if (tape) {
          tl.fromTo(
            tape,
            { opacity: 0 },
            { opacity: 1, duration: 0.36, ease: 'power2.out' },
            0.5
          );
        }

        // 3. Circular confirmation seal badge settles above the sealed box
        if (sealBadge) {
          tl.fromTo(
            sealBadge,
            { scale: 0.6, opacity: 0, y: 10 },
            {
              scale: 1,
              opacity: 1,
              y: 0,
              duration: 0.44,
              ease: 'silo-reveal',
              svgOrigin: '140 34',
            },
            0.62
          );
        }

        // 4. Precision checkmark strokes inside the seal
        if (checkPath) {
          const checkLen = checkPath.getTotalLength?.() || 28;
          gsap.set(checkPath, { strokeDasharray: checkLen, strokeDashoffset: checkLen });
          tl.to(
            checkPath,
            {
              strokeDashoffset: 0,
              duration: 0.4,
              ease: 'power2.out',
            },
            0.76
          );
        }

        // 5. Single understated confirmation halo ring (centered on exact SVG seal center)
        if (sealRing) {
          tl.fromTo(
            sealRing,
            { scale: 0.85, opacity: 0.65 },
            {
              scale: 1.55,
              opacity: 0,
              duration: 0.85,
              ease: 'power2.out',
              svgOrigin: '140 34',
            },
            0.72
          );
        }

        // Gentle box float settle after confirmation
        const floatTween = gsap.to('[data-box-body]', {
          y: -3,
          duration: 2.6,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          delay: 1.15,
        });

        return () => {
          tl.kill();
          floatTween.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="hairline-on-canvas flex items-center justify-center">
      <svg
        viewBox="0 0 280 186"
        fill="none"
        role="img"
        aria-label="Animated hairline illustration of a sealed Silo hardware parcel with confirmation check"
        className="h-auto w-full max-w-[272px]"
      >
        {/* Subtle ground datum */}
        <line
          x1="38"
          y1="170"
          x2="242"
          y2="170"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
          strokeDasharray="2 4"
        />

        {/* Elliptical contact shadow */}
        <ellipse
          data-box-shadow
          cx="140"
          cy="162"
          rx="62"
          ry="10"
          fill="rgba(0, 0, 0, 0.038)"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
          strokeDasharray="3 3"
        />

        {/* Isometric Sealed Hardware Box */}
        <g data-box-body>
          {/* Solid occlusion fills behind drawn strokes */}
          <path
            d="M78 86 L140 58 L202 86 L202 134 L140 160 L78 134 Z"
            fill="var(--hairline-plate)"
          />

          {/* Top diamond face */}
          <path
            data-draw
            d="M78 86 L140 58 L202 86 L140 112 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />

          {/* Center seam crease */}
          <line
            data-draw
            x1="109"
            y1="72"
            x2="171"
            y2="99"
            stroke="var(--hairline-mid)"
            strokeWidth="0.95"
            strokeDasharray="3 2.5"
          />

          {/* Tamper-evident seal tape centered strictly across the top diamond seam */}
          <g data-box-tape opacity="1">
            <path
              d="M162 68 L180 76 L118 103 L100 95 Z"
              fill="rgba(0, 102, 204, 0.1)"
              stroke="#0066CC"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M100 95 L118 103 L118 117 L100 109 Z"
              fill="rgba(0, 102, 204, 0.12)"
              stroke="#0066CC"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>

          {/* Left front face */}
          <path
            data-draw
            d="M78 86 L140 112 L140 160 L78 134 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />

          {/* Right side face */}
          <path
            data-draw
            d="M140 112 L202 86 L202 134 L140 160 Z"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-edge)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          {/* Crisp isometric shipping barcode ticks on right side face */}
          <g data-draw stroke="var(--hairline-mid)" strokeWidth="1" strokeLinecap="round">
            <line x1="164" y1="126" x2="188" y2="116" />
            <line x1="164" y1="132" x2="180" y2="125" />
            <line x1="164" y1="138" x2="184" y2="130" />
          </g>

          {/* Subtle geometric Silo capsule mark on left front face */}
          <g transform="translate(109 123) skewY(23)">
            <rect
              data-draw
              x="-7"
              y="-10"
              width="14"
              height="20"
              rx="7"
              stroke="var(--hairline-hi)"
              strokeWidth="1.1"
              fill="none"
            />
            <line
              data-draw
              x1="-3.5"
              y1="4"
              x2="3.5"
              y2="4"
              stroke="var(--hairline-hi)"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Floating Confirmation Seal Badge above box */}
        <g data-seal-badge>
          <circle
            data-seal-pulse
            cx="140"
            cy="34"
            r="18"
            stroke="#0B6B3A"
            strokeWidth="1.2"
            opacity="0"
          />
          <circle
            cx="140"
            cy="34"
            r="18"
            fill="#ECFDF3"
            stroke="#0B6B3A"
            strokeWidth="1.4"
          />
          <path
            data-seal-check
            d="M132.5 34.5 L137.5 39.5 L148 28.5"
            stroke="#0B6B3A"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
