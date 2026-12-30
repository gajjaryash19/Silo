import { motion, useReducedMotion } from 'motion/react';
import {
  BadgeCheck,
  Check,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { formatINR } from '@/utils/format';

const UPI_PROVIDERS = [
  { match: /@okaxis$/i, name: 'Google Pay · Axis' },
  { match: /@okicici$/i, name: 'Google Pay · ICICI' },
  { match: /@okhdfcbank$/i, name: 'Google Pay · HDFC' },
  { match: /@oksbi$/i, name: 'SBI Pay' },
  { match: /@(ybl|ibl|axl)$/i, name: 'PhonePe' },
  { match: /@paytm$/i, name: 'Paytm UPI' },
  { match: /@apl$/i, name: 'Amazon Pay' },
];

function detectUpiProvider(handle = '') {
  const clean = handle.trim();
  if (!clean.includes('@')) return null;
  const hit = UPI_PROVIDERS.find((p) => p.match.test(clean));
  return hit ? hit.name : 'UPI Collect';
}

function StatusSignalBars() {
  return (
    <svg width="13" height="9" viewBox="0 0 13 9" fill="none" aria-hidden="true">
      <rect x="0.5" y="6" width="2" height="2.5" rx="0.6" fill="currentColor" />
      <rect x="3.8" y="4.2" width="2" height="4.3" rx="0.6" fill="currentColor" />
      <rect x="7.1" y="2.3" width="2" height="6.2" rx="0.6" fill="currentColor" />
      <rect x="10.4" y="0.5" width="2" height="8" rx="0.6" fill="currentColor" />
    </svg>
  );
}

function StatusBattery() {
  return (
    <svg width="19" height="9" viewBox="0 0 19 9" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.75" width="15" height="7.5" rx="2" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <rect x="2" y="2.25" width="10.5" height="4.5" rx="1" fill="currentColor" />
      <rect x="16.5" y="2.8" width="1.5" height="3.4" rx="0.6" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

export function PaymentPreviewUpi({
  upiId = '',
  amount = 0,
  itemCount = 0,
  shippingCost = 0,
  focused = false,
}) {
  const reduceMotion = useReducedMotion();
  const cleanId = upiId.trim();
  const isValid = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(cleanId);
  const provider = detectUpiProvider(cleanId);

  return (
    <div className="flex items-center justify-center">
      {/* Realistic tall titanium smartphone chassis (~1 : 2.1 flagship proportions) */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 22, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_CARD}
        className="relative h-[512px] w-[244px] rounded-[42px] border-[6px] border-[#111113] bg-[#111113] p-[1.5px] shadow-[0_24px_48px_-26px_rgba(0,0,0,0.48)] ring-1 ring-black/25 sm:h-[528px] sm:w-[252px]"
      >
        {/* Subtle metallic side rim buttons */}
        <span
          aria-hidden="true"
          className="absolute -left-[8px] top-[76px] h-5 w-[2.5px] rounded-l-sm bg-[#27272A]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[8px] top-[112px] h-10 w-[2.5px] rounded-l-sm bg-[#27272A]"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[8px] top-[160px] h-10 w-[2.5px] rounded-l-sm bg-[#27272A]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[8px] top-[128px] h-14 w-[2.5px] rounded-r-sm bg-[#27272A]"
        />

        {/* Display Glass */}
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[35px] bg-surface text-ink">
          {/* Status Bar + Dynamic Island */}
          <div className="flex shrink-0 items-center justify-between px-5 pt-3 pb-2 text-[10px] font-semibold tracking-[-0.01em] text-ink tabular-nums">
            <span>9:41</span>
            <span
              aria-hidden="true"
              className="flex h-[18px] w-[70px] items-center justify-end rounded-full bg-ink pr-2"
            >
              <span className="h-[6px] w-[6px] rounded-full bg-[#1E242D]" />
            </span>
            <span className="flex items-center gap-1">
              <StatusSignalBars />
              <Wifi className="h-2.5 w-2.5" strokeWidth={2.4} aria-hidden="true" />
              <StatusBattery />
            </span>
          </div>

          {/* App Opening Reveal filling the full realistic screen height */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.9, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              reduceMotion ? { duration: 0.12 } : { ...SPRING_SETTLE, delay: 0.14 }
            }
            className="flex min-h-0 flex-1 flex-col justify-between px-4 pt-2 pb-2"
          >
            {/* Top App Content */}
            <div>
              {/* App Header */}
              <div className="flex items-center justify-between pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-ink text-white">
                    <BrandMark className="h-4 w-4" animate={false} />
                  </span>
                  <div className="leading-none">
                    <p className="text-[11.5px] font-semibold tracking-[-0.015em] text-ink">
                      Silo Pay
                    </p>
                    <p className="mt-0.5 text-[9.5px] text-ink-subtle">
                      {provider || 'UPI Collect'}
                    </p>
                  </div>
                </div>
                <ShieldCheck className="h-4 w-4 text-brand" strokeWidth={1.9} aria-hidden="true" />
              </div>

              {/* Verified Merchant Strip */}
              <div className="flex items-center justify-between rounded-[14px] border border-line bg-canvas px-3 py-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-[10.5px] font-semibold text-ink">
                    <span>Silo Store</span>
                    <BadgeCheck className="h-3 w-3 shrink-0 text-brand" strokeWidth={2.2} aria-hidden="true" />
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[9px] text-ink-subtle">
                    silo.store@icici
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[8.5px] font-semibold text-ink-muted ring-1 ring-black/[0.06]">
                  Merchant
                </span>
              </div>

              {/* Hero Amount */}
              <div className="py-3.5 text-center">
                <p className="text-[9.5px] font-medium text-ink-subtle">Amount payable</p>
                <p className="mt-1 font-display text-[25px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                  {formatINR(amount, { decimals: 0 })}
                </p>
                <p className="mt-1 text-[9px] text-ink-subtle tabular-nums">
                  {itemCount > 0 ? `${itemCount} item${itemCount === 1 ? '' : 's'} · ` : ''}
                  Incl. GST
                </p>
              </div>

              {/* Live UPI Screen Entry */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[9.5px] font-medium text-ink-subtle">
                  <span>Enter UPI ID or number</span>
                  {isValid && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-ok">
                      <Check className="h-2.5 w-2.5" strokeWidth={2.8} aria-hidden="true" />
                      Valid
                    </span>
                  )}
                </div>

                <div
                  className={`flex min-h-[42px] items-center gap-2 rounded-[12px] border px-3 py-2 transition-colors duration-150 ${
                    isValid
                      ? 'border-ok/60 bg-ok-soft/45'
                      : focused
                        ? 'border-brand bg-brand-soft/35'
                        : 'border-line-strong bg-surface'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                  <p className="min-w-0 flex-1 break-all font-mono text-[11px] font-medium leading-tight text-ink">
                    {cleanId ? (
                      <>
                        <span>{cleanId}</span>
                        {focused && !reduceMotion && (
                          <motion.span
                            animate={{ opacity: [1, 0, 1] }}
                            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                            aria-hidden="true"
                            className="ml-0.5 inline-block h-[11px] w-[1.5px] translate-y-[1.5px] bg-brand"
                          />
                        )}
                      </>
                    ) : (
                      <span className="text-ink-subtle">
                        {focused && !reduceMotion && (
                          <motion.span
                            animate={{ opacity: [1, 0, 1] }}
                            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                            aria-hidden="true"
                            className="mr-0.5 inline-block h-[11px] w-[1.5px] translate-y-[1.5px] bg-brand"
                          />
                        )}
                        name@okaxis
                      </span>
                    )}
                  </p>
                </div>

                <p className="mt-1.5 text-[9px] leading-snug text-ink-subtle">
                  {isValid
                    ? `Routed via ${provider || 'UPI Collect'}`
                    : 'Mirrors live as you type your UPI ID'}
                </p>
              </div>

              {/* Compact Order Breakdown Rows */}
              <div className="mt-3 divide-y divide-line border-y border-line text-[9.5px] tabular-nums">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-ink-subtle">Payment mode</span>
                  <span className="font-medium text-ink">UPI Collect</span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-ink-subtle">Shipping</span>
                  <span className="font-medium text-ink">
                    {shippingCost === 0 ? 'Free' : formatINR(shippingCost, { decimals: 0 })}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-ink-subtle">App detected</span>
                  <span className="font-medium text-ink">{provider || '—'}</span>
                </div>
              </div>
            </div>

            {/* Bottom Pinned Action + iOS Home Indicator */}
            <div className="pt-2.5">
              <div
                className={`flex h-9 w-full items-center justify-center rounded-full text-[11px] font-semibold transition-colors duration-200 ${
                  isValid
                    ? 'bg-brand text-white'
                    : 'bg-surface-sunk text-ink-subtle'
                }`}
              >
                {isValid ? `Request ${formatINR(amount, { decimals: 0 })}` : 'Awaiting UPI ID'}
              </div>

              <p className="mt-1.5 text-center text-[8.5px] text-ink-subtle">
                Encrypted preview · Demo checkout
              </p>

              <div
                aria-hidden="true"
                className="mx-auto mt-2.5 h-[3.5px] w-20 rounded-full bg-ink/22"
              />
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
