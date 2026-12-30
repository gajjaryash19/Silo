import { useRef } from 'react';
import { gsap, useGSAP } from '@/utils/animations';

/**
 * Bespoke architectural hairline SVG scene depicting a courier hand gripping
 * and handing over a sealed Silo retail bag to an open cupped receiving hand.
 *
 * Strict physical Z-order (back → front):
 *  1. Ground datum + centered elliptical contact shadow
 *  2. Rear cord handle & rear bag rim
 *  3. Bag body, gusset fold, eyelets, Silo emblem & courier thumb (behind handle grip)
 *  4. Symmetric front cord handle (passes UNDER gripping fingers below)
 *  5. Courier forearm, cuff, wrist & 4 articulated fingers (in front of handle)
 *  6. Receiving hand cupped gracefully beneath the bag base from the right
 */
export function PaymentPreviewCod() {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline();

        tl.fromTo(
          '.cod-courier-group',
          { x: -24, y: -3, opacity: 0.5 },
          { x: 0, y: 0, opacity: 1, duration: 0.8, ease: 'silo-reveal' },
          0
        )
          .fromTo(
            '.cod-bag-swing',
            { rotation: -4 },
            { rotation: 0, duration: 1.05, ease: 'power3.out', svgOrigin: '182 59' },
            0
          )
          .fromTo(
            '.cod-receiver-arm',
            { x: 22, y: 3, opacity: 0.5 },
            { x: 0, y: 0, opacity: 1, duration: 0.8, ease: 'silo-reveal' },
            0.08
          )
          .fromTo(
            '.cod-bag-shadow',
            { x: -10, scaleX: 0.86, opacity: 0.45 },
            {
              x: 0,
              scaleX: 1,
              opacity: 1,
              duration: 0.8,
              ease: 'silo-reveal',
              transformOrigin: 'center center',
            },
            0
          );

        const idleLoop = gsap.timeline({ repeat: -1, yoyo: true, delay: 0.95 });
        idleLoop
          .to('.cod-courier-group', { x: 3, y: 1.5, duration: 2.4, ease: 'sine.inOut' }, 0)
          .to(
            '.cod-bag-swing',
            { rotation: 1.1, duration: 2.4, ease: 'sine.inOut', svgOrigin: '182 59' },
            0
          )
          .to('.cod-receiver-arm', { x: -3, y: -1, duration: 2.4, ease: 'sine.inOut' }, 0)
          .to(
            '.cod-bag-shadow',
            { x: 3, scaleX: 1.025, duration: 2.4, ease: 'sine.inOut', transformOrigin: 'center center' },
            0
          );

        return () => {
          tl.kill();
          idleLoop.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="hairline-on-canvas flex items-center justify-center">
      <svg
        viewBox="0 0 380 218"
        fill="none"
        role="img"
        aria-label="Hairline illustration of a courier hand handing over a sealed Silo retail bag to a receiving hand"
        className="h-auto w-full max-w-[372px]"
      >
        {/* 1. Ground datum hairline & centered elliptical contact shadow */}
        <line
          x1="54"
          y1="196"
          x2="326"
          y2="196"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
          strokeDasharray="2 4"
        />
        <ellipse
          cx="192"
          cy="189"
          rx="54"
          ry="7.5"
          fill="rgba(0, 0, 0, 0.032)"
          stroke="var(--hairline-lo)"
          strokeWidth="0.9"
          strokeDasharray="3 3"
          className="cod-bag-shadow"
        />

        {/* 2–5. Courier hand + suspended retail bag */}
        <g className="cod-courier-group">
          {/* Bag assembly pivoting cleanly around handle apex (182, 59) */}
          <g className="cod-bag-swing">
            {/* Back cord handle (strictly symmetric over back panel) */}
            <path
              d="M180 79 C180 57 212 57 212 79"
              stroke="var(--hairline-mid)"
              strokeWidth="1.2"
              strokeLinecap="round"
              fill="none"
            />

            {/* Top open interior depth */}
            <path
              d="M148 86 L170 78 L234 78 L212 86 Z"
              fill="var(--hairline-plate)"
              stroke="var(--hairline-edge)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <line
              x1="170"
              y1="78"
              x2="170"
              y2="86"
              stroke="var(--hairline-lo)"
              strokeWidth="0.85"
            />

            {/* Right gusset side panel */}
            <path
              d="M212 86 L234 78 L239 150 L217 160 Z"
              fill="var(--hairline-plate)"
              stroke="var(--hairline-edge)"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <line
              x1="223.5"
              y1="82"
              x2="228.5"
              y2="155"
              stroke="var(--hairline-mid)"
              strokeWidth="0.9"
              strokeDasharray="2.5 2.5"
            />
            <path
              d="M217 160 L228 145 L239 150"
              stroke="var(--hairline-lo)"
              strokeWidth="0.85"
              strokeLinejoin="round"
              fill="none"
            />

            {/* Front face */}
            <path
              d="M148 86 L212 86 L217 160 L143 160 Z"
              fill="var(--hairline-plate)"
              stroke="var(--hairline-hi)"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />

            {/* Folded top turnover seam + subtle bottom fold line */}
            <line
              x1="147.4"
              y1="95"
              x2="212.6"
              y2="95"
              stroke="var(--hairline-lo)"
              strokeWidth="0.85"
            />
            <line
              x1="143.6"
              y1="154"
              x2="216.4"
              y2="154"
              stroke="var(--hairline-lo)"
              strokeWidth="0.85"
            />

            {/* Delicate hairline tamper-evident seal tab */}
            <rect
              x="176"
              y="82.5"
              width="12"
              height="6.5"
              rx="3.25"
              fill="var(--hairline-plate)"
              stroke="var(--hairline-hi)"
              strokeWidth="1"
            />
            <circle cx="182" cy="85.75" r="1.6" fill="#0066CC" />

            {/* Symmetric grommet eyelets centered around x=182 (164 & 200) */}
            <circle cx="164" cy="90" r="1.75" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="0.95" />
            <circle cx="200" cy="90" r="1.75" fill="var(--hairline-plate)" stroke="var(--hairline-edge)" strokeWidth="0.95" />

            {/* Minimal Silo geometric capsule emblem centered on front face */}
            <rect
              x="172"
              y="112"
              width="16"
              height="24"
              rx="8"
              stroke="var(--hairline-hi)"
              strokeWidth="1.15"
              fill="none"
            />
            <rect
              x="177"
              y="116.5"
              width="6"
              height="8"
              rx="3"
              stroke="var(--hairline-mid)"
              strokeWidth="0.9"
              fill="none"
            />
            <line
              x1="176.5"
              y1="128.5"
              x2="183.5"
              y2="128.5"
              stroke="var(--hairline-hi)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />

            {/* Courier thumb pad peeking slightly BEHIND the front cord handle */}
            <path
              d="M159 57 C163 60 166 64 166 67 C166 70 162 71 158 68"
              fill="var(--hairline-plate)"
              stroke="var(--hairline-edge)"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Front woven cord handle (strictly symmetric over eyelets 164 & 200 — passes UNDER gripping fingers below!) */}
            <path
              d="M164 90 C164 52 200 52 200 90"
              stroke="var(--hairline-hi)"
              strokeWidth="1.35"
              strokeLinecap="round"
              fill="none"
            />
          </g>

          {/* Courier forearm + tailored shirt cuff (upper-left) */}
          <path
            d="M10 16 L84 31 C88 32 90 35 89 39 L84 56 C83 60 79 62 75 61 L10 48"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-edge)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <line x1="80" y1="30.5" x2="74.5" y2="60.5" stroke="var(--hairline-mid)" strokeWidth="0.9" />
          <circle cx="67.5" cy="52" r="1.6" stroke="var(--hairline-mid)" strokeWidth="0.9" />

          {/* Courier wrist & back of hand leading cleanly to knuckles */}
          <path
            d="M89 35 C107 37 126 39 144 40 C159 41 174 42 187 46 C194 48 199 52 199 57 L193 64 C187 63 172 62 158 58 C147 55 135 55 123 55 C110 55 98 56 85 55"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 4 articulated slim fingers wrapping IN FRONT OF & OVER the cord handle apex */}
          <path
            d="M190 48 C196 50 199 55 198 61 C197.5 64 194.5 65.5 192.5 63.5 C191.5 62 192 59 191 56"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M181 47 C187 49.5 190 55 189 62.5 C188.5 65.5 185 66.5 183 64.5 C181.5 63 182 59.5 181.5 56"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M172 47 C177.5 49.5 180.5 55 179.5 62 C179 65 175.8 66 174 64 C172.5 62.5 173 59 172.5 56"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M163 48 C168 50 170.5 54.5 170 60 C169.6 62.6 167 63.5 165.4 61.8"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Delicate knuckle contour ticks */}
          <path
            d="M148 45 C156 44.5 165 45 173 46.5"
            stroke="var(--hairline-lo)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>

        {/* 6. Receiving hand cupped gracefully from right beneath the bag base */}
        <g className="cod-receiver-arm">
          {/* Forearm & tailored cuff */}
          <path
            d="M370 144 L314 152 C310 152.5 308 155.5 308.5 159.5 L311 175 C311.5 178.5 314.5 181 318.5 180.5 L370 174"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-edge)"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <line x1="318" y1="151.5" x2="321" y2="180" stroke="var(--hairline-mid)" strokeWidth="0.9" />
          <circle cx="328" cy="172.5" r="1.6" stroke="var(--hairline-mid)" strokeWidth="0.9" />

          {/* Slender cupped palm reaching smoothly underneath the bag base */}
          <path
            d="M309 156 L276 161 C267 162 259 160 252 156 C246 152 241 146 236 146 C233 146 232 149 235 153 C239 158 244 162 250 165 L230 167 C221 168 206 168 197 166 C192 165 189 167.5 192 170.5 C195 173 203 173.5 212 173.5 L204 174.5 C200 175 199 177.5 202 179 C206 180.5 215 179.5 224 178.5 L218 180 C215 180.5 215 182.5 218.5 183 C226 184 242 182.5 256 181 C272 179.5 292 177.5 310.5 174"
            fill="var(--hairline-plate)"
            stroke="var(--hairline-hi)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle separated finger lines (index, middle, ring) */}
          <path
            d="M214 173.5 L234 172.5 M224 178.5 L240 177"
            stroke="var(--hairline-mid)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          {/* Quiet palm hollow crease */}
          <path
            d="M254 167 C264 169 275 168.5 284 166"
            stroke="var(--hairline-lo)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
