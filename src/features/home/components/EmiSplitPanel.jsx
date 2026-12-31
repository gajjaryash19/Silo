import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { SPRING_SETTLE } from '@/utils/animations';
import { computeEmiBreakdown } from '@/utils/deviceFinishes';
import { formatINR, formatINRCompact } from '@/utils/format';

const EMI_TENURES = [3, 6, 9, 12];

/**
 * F5 — Unboxed Cost-of-Ownership EMI Split Instrument.
 * Renders directly onto the #08080A obsidian lab surface with GPU scaleX slices.
 */
export function EmiSplitPanel({ flagshipPrice = 164900, reduceMotion = false }) {
  const [tenure, setTenure] = useState(12);
  const [planType, setPlanType] = useState('standard');

  const calc = useMemo(() => {
    const isStandard = planType === 'standard';
    return computeEmiBreakdown({
      principal: flagshipPrice,
      tenureMonths: tenure,
      annualRatePct: isStandard ? 14 : 0,
      processingFeeFlat: isStandard ? 199 : 0,
    });
  }, [flagshipPrice, tenure, planType]);

  const segments = [
    { key: 'principal', label: 'Principal', value: calc.principal, share: calc.shares.principal, color: 'bg-white' },
    { key: 'interest', label: 'Interest', value: calc.interest, share: calc.shares.interest, color: 'bg-[#7CB8FF]' },
    { key: 'fee', label: 'Proc. fee', value: calc.fee, share: calc.shares.fee, color: 'bg-[#F5B971]' },
    { key: 'gst', label: 'GST (18%)', value: calc.gstOnFinance, share: calc.shares.gst, color: 'bg-white/40' },
  ];

  const transition = reduceMotion ? { duration: 0.08 } : SPRING_SETTLE;

  return (
    <div className="flex flex-col justify-between gap-8 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="EMI plan type"
          className="inline-flex rounded-full border border-white/14 bg-white/[0.03] p-1"
        >
          {[
            { id: 'nocost', label: 'No-Cost 0%' },
            { id: 'standard', label: 'Standard 14%' },
          ].map((opt) => {
            const active = planType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPlanType(opt.id)}
                className={`min-h-10 rounded-full px-4 text-[12px] font-semibold transition-colors ${
                  active ? 'bg-white text-ink' : 'text-white/70 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Preview EMI tenure"
          className="inline-flex rounded-full border border-white/14 bg-white/[0.03] p-1"
        >
          {EMI_TENURES.map((m) => {
            const active = tenure === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => setTenure(m)}
                className={`relative min-h-10 rounded-full px-3.5 text-[12px] font-semibold tabular-nums transition-colors ${
                  active ? 'text-ink' : 'text-white/70 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="home-emi-tenure"
                    transition={transition}
                    className="absolute inset-0 rounded-full bg-white"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{m}m</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unboxed monumental instalment readout directly on obsidian */}
      <div className="space-y-7 border-y border-white/10 py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
              Estimated monthly instalment
            </p>
            <p className="mt-2 font-display text-[2.4rem] font-semibold leading-none tracking-[-0.045em] text-white tabular-nums sm:text-[3.2rem] lg:text-[3.75rem]">
              {formatINR(calc.monthlyInstalment, { decimals: 0 })}
              <span className="ml-2 font-sans text-[15px] font-normal tracking-normal text-white/50">
                / mo
              </span>
            </p>
          </div>
          <div className="sm:text-right tabular-nums">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/50">
              Total payable
            </p>
            <p className="mt-1.5 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-white sm:text-[1.75rem]">
              {formatINRCompact(calc.totalPayable)}
            </p>
          </div>
        </div>

        {/* GPU-composited proportional cost-of-ownership bar (transform: scaleX only) */}
        <div
          className="relative h-3 w-full overflow-hidden rounded-full bg-white/10"
          role="img"
          aria-label={`Cost split: Principal ${Math.round(calc.shares.principal * 100)}%, Interest ${Math.round(calc.shares.interest * 100)}%, Fee and GST ${Math.round((calc.shares.fee + calc.shares.gst) * 100)}%`}
        >
          {(() => {
            let offset = 0;
            return segments.map((seg) => {
              const startX = offset;
              offset += seg.share;
              return (
                <motion.div
                  key={seg.key}
                  initial={false}
                  animate={{
                    scaleX: Math.max(0, seg.share),
                    x: `${startX * 100}%`,
                  }}
                  transition={transition}
                  style={{ transformOrigin: 'left center' }}
                  className={`absolute inset-y-0 left-0 w-full ${seg.color}`}
                />
              );
            });
          })()}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {segments.map((seg) => (
            <div key={seg.key} className="flex flex-col gap-1">
              <dt className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-white/55">
                <span className={`h-2 w-2 rounded-full ${seg.color}`} aria-hidden="true" />
                <span>{seg.label}</span>
              </dt>
              <dd className="font-display text-[1.2rem] font-semibold tracking-[-0.02em] text-white tabular-nums">
                {formatINRCompact(seg.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="font-mono text-[11px] text-white/50">
        Illustrative estimate on {formatINRCompact(flagshipPrice)}. Actual bank interest, GST, and
        processing fees vary.
      </p>
    </div>
  );
}
