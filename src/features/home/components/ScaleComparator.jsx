import { useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, ChevronDown, GripVertical } from 'lucide-react';
import { formatINRCompact } from '@/utils/format';
import { getDisplayDiagonalInches, shortModelName } from '@/utils/deviceFinishes';
import { SmartProductImage } from '@/components/ui/ProductImage';

/**
 * F2 — Interactive Relative-Scale Calibration Bench.
 * Unboxed Apple/Braun comparison stage on #08080A obsidian with:
 *   - Compact A ↔ B selectors with one-click swap
 *   - Generous hardware cutouts grounded on a shared 0.0" baseline datum
 *   - Soft studio rim halo so dark titanium/glass silhouettes separate cleanly
 *   - Horizontal peak datum lines revealing the verified diagonal height delta
 *   - 1:1 pointer-capture divider seam (keyboard accessible)
 */
export function ScaleComparator({ products = [], reduceMotion = false }) {
  const candidates = useMemo(() => {
    const withMedia = products.filter((p) => p.image_src && getDisplayDiagonalInches(p));
    return withMedia.length >= 2 ? withMedia : products.filter((p) => p.image_src).slice(0, 6);
  }, [products]);

  const defaultLeft = useMemo(() => {
    return (
      candidates.find(
        (p) =>
          String(p.product_name).toLowerCase().includes('iphone 18 pro') &&
          !String(p.product_name).toLowerCase().includes('max')
      ) ||
      candidates[0] ||
      null
    );
  }, [candidates]);

  const defaultRight = useMemo(() => {
    return (
      candidates.find((p) =>
        String(p.product_name).toLowerCase().includes('galaxy s26 ultra')
      ) ||
      candidates.find((p) => p.product_id !== defaultLeft?.product_id) ||
      candidates[1] ||
      null
    );
  }, [candidates, defaultLeft]);

  const [leftId, setLeftId] = useState(null);
  const [rightId, setRightId] = useState(null);
  const [splitPct, setSplitPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);

  const leftDevice =
    candidates.find((p) => Number(p.product_id) === Number(leftId)) || defaultLeft;
  const rightDevice =
    candidates.find((p) => Number(p.product_id) === Number(rightId)) || defaultRight;

  if (!leftDevice || !rightDevice) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-[14px] text-white/65">
        Side-by-side scale comparison loads once catalog devices are available.
      </div>
    );
  }

  const diagLeft = getDisplayDiagonalInches(leftDevice) || 6.3;
  const diagRight = getDisplayDiagonalInches(rightDevice) || 6.3;
  const maxDiag = Math.max(diagLeft, diagRight, 1);
  const minDiag = Math.min(diagLeft, diagRight, 1);
  const scaleLeft = Math.max(0.46, Math.min(1, diagLeft / maxDiag));
  const scaleRight = Math.max(0.46, Math.min(1, diagRight / maxDiag));
  const priceDiff = Math.abs(
    (Number(leftDevice.starting_price) || 0) - (Number(rightDevice.starting_price) || 0)
  );
  const diagDiff = Math.abs(diagLeft - diagRight);
  const relativePct = Math.round((maxDiag / minDiag) * 100);
  const largerSide =
    Math.abs(diagLeft - diagRight) < 0.01 ? 'equal' : diagLeft > diagRight ? 'left' : 'right';

  const handleSwap = () => {
    const prevL = Number(leftDevice.product_id);
    const prevR = Number(rightDevice.product_id);
    setLeftId(prevR);
    setRightId(prevL);
  };

  const updateFromClientX = (clientX) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(16, Math.min(84, raw)));
  };

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = (e) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setDragging(false);
  };

  const onSliderKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitPct((v) => Math.max(16, v - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitPct((v) => Math.min(84, v + 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSplitPct(16);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSplitPct(84);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Compact hairline A ↔ B device selector strip */}
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5">
        <label htmlFor="compare-device-a" className="block">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
            Device A
          </span>
          <div className="relative mt-1.5">
            <select
              id="compare-device-a"
              name="compare-device-a"
              value={leftDevice.product_id}
              onChange={(e) => setLeftId(Number(e.target.value))}
              className="min-h-11 w-full appearance-none border-b border-white/22 bg-transparent pr-9 font-display text-[15px] font-medium text-white transition-colors hover:border-white/45 focus:border-[#7CB8FF] focus:outline-none sm:text-[16px]"
            >
              {candidates.map((item) => (
                <option key={item.product_id} value={item.product_id} className="bg-[#0C0C0E] text-white">
                  {item.brand_name} {shortModelName(item)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55"
              strokeWidth={1.75}
            />
          </div>
        </label>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap Device A and Device B"
          title="Swap devices"
          className="btn-press mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/18 bg-white/[0.04] text-white/80 transition-colors hover:border-white/45 hover:bg-white/[0.09] hover:text-white sm:mb-0.5"
        >
          <ArrowLeftRight className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
        </button>

        <label htmlFor="compare-device-b" className="block">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
            Device B
          </span>
          <div className="relative mt-1.5">
            <select
              id="compare-device-b"
              name="compare-device-b"
              value={rightDevice.product_id}
              onChange={(e) => setRightId(Number(e.target.value))}
              className="min-h-11 w-full appearance-none border-b border-white/22 bg-transparent pr-9 font-display text-[15px] font-medium text-white transition-colors hover:border-white/45 focus:border-[#7CB8FF] focus:outline-none sm:text-[16px]"
            >
              {candidates.map((item) => (
                <option key={item.product_id} value={item.product_id} className="bg-[#0C0C0E] text-white">
                  {item.brand_name} {shortModelName(item)}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-1 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55"
              strokeWidth={1.75}
            />
          </div>
        </label>
      </div>

      {/* Seamless unboxed calibration stage with drafting grid, studio rim light & live datum lines */}
      <div
        ref={stageRef}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative h-[300px] w-full select-none overflow-hidden sm:h-[360px] lg:h-[400px]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.085) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      >
        {/* Top precision graduation rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between border-t border-white/10"
        >
          {Array.from({ length: 25 }).map((_, i) => (
            <span
              key={i}
              className={`w-px ${i % 6 === 0 ? 'h-3.5 bg-white/30' : i % 3 === 0 ? 'h-2.5 bg-white/16' : 'h-1.5 bg-white/10'}`}
            />
          ))}
        </div>

        {/* Soft horizontal spotlight wash behind focused side */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_0%,rgba(255,255,255,0.015)_100%)]"
          style={{ width: `${splitPct}%` }}
        />

        {/* Devices + scaled horizontal top-datum reference lines */}
        <div className="relative flex h-full w-full flex-col justify-end px-2 pb-12 sm:px-6">
          <div className="relative grid h-[210px] w-full grid-cols-2 items-end gap-4 sm:h-[268px] sm:gap-8 lg:h-[304px]">
            {/* Horizontal peak datum markers comparing relative display diagonal */}
            <div
              aria-hidden="true"
              style={{ bottom: `${scaleLeft * 100}%` }}
              className="pointer-events-none absolute inset-x-0 z-0 border-t border-dashed border-[#7CB8FF]/45 transition-[bottom] duration-300"
            >
              <span className="absolute -top-4.5 left-0 font-mono text-[10px] tracking-[0.08em] text-[#7CB8FF]/90 tabular-nums">
                {diagLeft.toFixed(2)}&Prime;
              </span>
            </div>
            {largerSide !== 'equal' && (
              <div
                aria-hidden="true"
                style={{ bottom: `${scaleRight * 100}%` }}
                className="pointer-events-none absolute inset-x-0 z-0 border-t border-dashed border-white/24 transition-[bottom] duration-300"
              >
                <span className="absolute -top-4.5 right-0 font-mono text-[10px] tracking-[0.08em] text-white/60 tabular-nums">
                  {diagRight.toFixed(2)}&Prime;
                </span>
              </div>
            )}

            {/* Device A */}
            <div
              className="relative z-10 flex h-full flex-col items-center justify-end transition-opacity duration-200"
              style={{ opacity: splitPct < 24 ? 0.36 : 1 }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-1/2 h-[72%] w-[78%] max-w-[260px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.095)_0%,rgba(255,255,255,0.02)_46%,transparent_72%)]"
              />
              <div
                className="relative flex h-full w-full max-w-[240px] items-end justify-center sm:max-w-[280px]"
                style={{
                  transform: `scale(${scaleLeft})`,
                  transformOrigin: 'center bottom',
                  transition: reduceMotion
                    ? 'none'
                    : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <SmartProductImage
                  src={leftDevice.image_src}
                  alt={leftDevice.product_name}
                  disableZoom
                  paddingClass="p-0"
                />
              </div>
            </div>

            {/* Device B */}
            <div
              className="relative z-10 flex h-full flex-col items-center justify-end transition-opacity duration-200"
              style={{ opacity: splitPct > 76 ? 0.36 : 1 }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 left-1/2 h-[72%] w-[78%] max-w-[260px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.095)_0%,rgba(255,255,255,0.02)_46%,transparent_72%)]"
              />
              <div
                className="relative flex h-full w-full max-w-[240px] items-end justify-center sm:max-w-[280px]"
                style={{
                  transform: `scale(${scaleRight})`,
                  transformOrigin: 'center bottom',
                  transition: reduceMotion
                    ? 'none'
                    : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <SmartProductImage
                  src={rightDevice.image_src}
                  alt={rightDevice.product_name}
                  disableZoom
                  paddingClass="p-0"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Crisp shared 0.0" baseline datum */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-10 h-px bg-white/22"
        />

        {/* Quiet model labels anchored cleanly below baseline */}
        <div className="pointer-events-none absolute bottom-2.5 left-0 flex items-baseline gap-2 text-[12px] sm:text-[13px] tabular-nums">
          <span className="font-semibold text-white">{shortModelName(leftDevice)}</span>
          <span className="font-mono text-[11px] text-white/55">
            {formatINRCompact(leftDevice.starting_price)}
          </span>
        </div>
        <div className="pointer-events-none absolute right-0 bottom-2.5 flex items-baseline gap-2 text-right text-[12px] sm:text-[13px] tabular-nums">
          <span className="font-mono text-[11px] text-white/55">
            {formatINRCompact(rightDevice.starting_price)}
          </span>
          <span className="font-semibold text-white">{shortModelName(rightDevice)}</span>
        </div>

        {/* Full-height draggable calibration seam */}
        <button
          type="button"
          role="slider"
          aria-label="Drag to compare relative device scale"
          aria-valuemin={16}
          aria-valuemax={84}
          aria-valuenow={Math.round(splitPct)}
          onPointerDown={onPointerDown}
          onKeyDown={onSliderKeyDown}
          style={{ left: `${splitPct}%` }}
          className="group absolute inset-y-0 z-20 flex w-11 -translate-x-1/2 cursor-ew-resize items-center justify-center touch-none focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            className={`h-full w-px transition-colors ${
              dragging ? 'bg-[#7CB8FF]' : 'bg-white/45 group-hover:bg-white/80'
            }`}
          />
          <span
            className={`absolute flex h-10 w-10 items-center justify-center rounded-full border bg-obsidian text-white shadow-(--shadow-float) transition-[border-color,transform] duration-200 ${
              dragging
                ? 'scale-105 border-[#7CB8FF] text-[#7CB8FF]'
                : 'border-white/28 group-hover:border-white/60'
            } group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#7CB8FF]`}
          >
            <GripVertical className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Unboxed typographic telemetry strip */}
      <div className="flex flex-col gap-5 border-t border-white/10 pt-5 sm:flex-row sm:items-end sm:justify-between">
        <dl className="grid grid-cols-3 gap-6 sm:gap-10">
          <div>
            <dd className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[1.75rem]">
              {formatINRCompact(priceDiff)}
            </dd>
            <dt className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/50">
              Price delta
            </dt>
          </div>
          <div>
            <dd className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums sm:text-[1.75rem]">
              {diagDiff > 0.01 ? `${diagDiff.toFixed(2)}"` : '0.00"'}
            </dd>
            <dt className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/50">
              Display delta
            </dt>
          </div>
          <div>
            <dd className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-[#7CB8FF] tabular-nums sm:text-[1.75rem]">
              {relativePct}%
            </dd>
            <dt className="mt-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-white/50">
              Scale ratio
            </dt>
          </div>
        </dl>

        <p className="font-mono text-[11px] leading-relaxed text-white/50 sm:text-right">
          Approx. relative scale from verified display diagonal
        </p>
      </div>
    </div>
  );
}
