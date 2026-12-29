import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Sealed dispatch',
    timing: 'Within 24 hrs',
    desc: 'Every order leaves factory-sealed from authorized stock and passes IMEI verification before pickup.',
  },
  {
    step: '02',
    title: 'Insured transit',
    timing: '2–4 business days',
    desc: 'Free delivery on orders of ₹1,999 or more (flat ₹150 below), tracked end-to-end to your door.',
  },
  {
    step: '03',
    title: 'GST invoice & warranty',
    timing: 'Official India cover',
    desc: 'Downloadable invoice lists your device IMEI for authorized service center claims nationwide.',
  },
  {
    step: '04',
    title: 'Replacement window',
    timing: '7 days from delivery',
    desc: 'Free pickup and replacement for transit damage or defects opened directly from your Orders tab.',
  },
];

/**
 * Compact horizontal 4-stage fulfillment & protection timeline replacing the generic ServiceLedger.
 * Gives shoppers exact store terms and direct links to /policies#returns and /policies#terms.
 */
export function DeliveryPipeline() {
  return (
    <section
      aria-label="Order fulfillment and protection timeline"
      className="relative overflow-x-clip bg-canvas py-14 md:py-20"
    >
      <div className="wrap">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
              From checkout to doorstep
            </h2>
            <p className="mt-2 max-w-[46ch] text-[14.5px] text-ink-muted">
              Exact fulfillment, shipping, warranty, and replacement terms for every order.
            </p>
          </div>
          <Link
            to="/policies#returns"
            className="inline-flex min-h-11 w-fit items-center gap-1 text-[14px] font-medium text-brand hover:underline"
          >
            <span>Read return policy</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-6 border-t border-black/14 pt-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {STEPS.map((item) => (
            <li key={item.step} className="relative flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[13px] font-semibold text-ink tabular-nums">
                  {item.step}
                </span>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11.5px] font-medium text-ink-muted ring-1 ring-black/[0.06]">
                  {item.timing}
                </span>
              </div>
              <h3 className="mt-4 font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">{item.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
