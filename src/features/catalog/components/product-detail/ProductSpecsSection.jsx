import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, BadgeCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { SpecIcon } from '@/components/ui/SpecIcon';

export function ProductSpecsSection({
  specsEntries,
  highlightSpecs,
  additionalSpecsEntries,
  reduceMotion,
}) {
  if (specsEntries.length === 0) return null;

  return (
    <section id="specs" className="mt-20 scroll-mt-12 space-y-6">
      {highlightSpecs.length >= 2 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlightSpecs.map(([key, val], i) => (
            <motion.div
              key={key}
              initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={reduceMotion ? { duration: 0.12 } : { ...SPRING_GLASS_BOUNCE, delay: i * 0.045 }}
              className="flex flex-col gap-3 rounded-plinth bg-surface p-5 shadow-(--shadow-card) ring-1 ring-black/[0.06]"
            >
              <div className="flex items-center gap-2 text-[13px] font-medium text-ink-subtle">
                <SpecIcon specKey={key} className="h-4 w-4 shrink-0 text-ink-muted" />
                <span className="capitalize">{key.replace(/_/g, ' ')}</span>
              </div>
              <p className="font-display text-[16px] font-semibold leading-[1.32] tracking-[-0.02em] text-ink tabular-nums">
                {String(val)}
              </p>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {additionalSpecsEntries.length > 0 && (
          <div className="rounded-stage border border-line bg-surface p-6 shadow-(--shadow-card) sm:p-10 lg:col-span-8">
            <h2 className="font-display text-[clamp(1.6rem,1.2rem+1.4vw,2.15rem)] font-semibold tracking-[-0.03em] text-ink">
              Technical specifications
            </h2>
            <dl className="mt-6 grid grid-cols-1 gap-x-10 sm:grid-cols-2">
              {additionalSpecsEntries.map(([key, val], idx) => {
                const isOddLast =
                  additionalSpecsEntries.length % 2 === 1 &&
                  idx === additionalSpecsEntries.length - 1;
                return (
                  <div
                    key={key}
                    className={`flex items-start justify-between gap-6 border-b border-line py-4 ${
                      isOddLast ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <dt className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[14px] text-ink-muted">
                      <SpecIcon specKey={key} className="h-4 w-4 shrink-0 text-ink-subtle" />
                      <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                    </dt>
                    <dd className="max-w-[60%] text-right text-[14px] font-semibold leading-snug text-ink tabular-nums">
                      {String(val)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        )}

        <aside
          className={`flex flex-col justify-between rounded-stage bg-obsidian p-6 text-white shadow-(--shadow-stage) ring-1 ring-white/10 sm:p-8 ${
            additionalSpecsEntries.length > 0 ? 'lg:col-span-4' : 'lg:col-span-12'
          }`}
        >
          <div>
            <p className="text-[13px] font-medium text-white/62">Silo standard</p>
            <h3 className="font-display mt-2 text-[24px] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
              Factory-sealed &amp; authorized
            </h3>
            <ul className="mt-6 space-y-3.5 border-t border-white/12 pt-5 text-[14px] text-white/80">
              <li className="flex items-start gap-2.5">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok-soft" aria-hidden="true" />
                <span>Original sealed unit with manufacturer warranty card</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
                <span>Itemized tax-compliant GST invoice issued per order</span>
              </li>
              <li className="flex items-start gap-2.5">
                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
                <span>7-day replacement for transit damage or hardware defects</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-white/12 pt-4 text-[13px]">
            <span className="text-white/62">Verify any serial</span>
            <Link to="/imei-checker" className="inline-flex items-center gap-1 font-semibold text-white hover:underline">
              IMEI checker
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
