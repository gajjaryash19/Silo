import { motion, useReducedMotion } from 'motion/react';
import { RotateCcw, Wifi } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';

/** Detect card network strictly from leading digits (no external icons). */
export function detectCardNetwork(rawNumber = '') {
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return null;
  if (/^4/.test(digits)) return { id: 'visa', label: 'VISA' };
  if (/^(5[1-5]|2[2-7])/.test(digits)) return { id: 'mastercard', label: 'Mastercard' };
  if (/^(34|37)/.test(digits)) return { id: 'amex', label: 'AMEX' };
  if (/^(60|65|81|82|508|353|356)/.test(digits)) return { id: 'rupay', label: 'RuPay' };
  return null;
}

function buildDisplayGroups(rawNumber = '') {
  const digits = rawNumber.replace(/\D/g, '');
  const isAmex = /^(34|37)/.test(digits);
  const maxLen = isAmex ? 15 : 16;
  const padded = digits.slice(0, maxLen).padEnd(maxLen, '•');

  if (isAmex) {
    return [padded.slice(0, 4), padded.slice(4, 10), padded.slice(10, 15)];
  }
  const groups = [
    padded.slice(0, 4),
    padded.slice(4, 8),
    padded.slice(8, 12),
    padded.slice(12, 16),
  ];
  if (digits.length > 16) {
    groups.push(digits.slice(16, 19));
  }
  return groups;
}

function NetworkMark({ network, isCredit }) {
  if (!network) {
    return (
      <span
        className={`text-[11px] font-medium tracking-[0.06em] ${
          isCredit ? 'text-white/40' : 'text-ink/40'
        }`}
      >
        Card
      </span>
    );
  }
  if (network.id === 'mastercard') {
    return (
      <span className="inline-flex items-center gap-1.5" aria-label="Mastercard">
        <span className="inline-flex items-center">
          <span
            className={`h-5 w-5 rounded-full border ${
              isCredit ? 'border-white/50 bg-white/18' : 'border-ink/45 bg-ink/12'
            }`}
          />
          <span
            className={`-ml-2.5 h-5 w-5 rounded-full border ${
              isCredit ? 'border-white/65 bg-white/32' : 'border-ink/60 bg-ink/25'
            }`}
          />
        </span>
      </span>
    );
  }
  return (
    <span
      className={`font-display text-[12.5px] font-semibold tracking-[0.06em] sm:text-[15px] ${
        isCredit ? 'text-white' : 'text-ink'
      }`}
    >
      {network.label}
    </span>
  );
}

function EmvChip({ isCredit }) {
  const stroke = isCredit ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.36)';
  const fill = isCredit ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
  return (
    <svg
      viewBox="0 0 38 28"
      fill="none"
      aria-hidden="true"
      className="h-[22px] w-[30px] sm:h-[28px] sm:w-[38px]"
    >
      <rect x="0.75" y="0.75" width="36.5" height="26.5" rx="5.5" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <line x1="12" y1="1" x2="12" y2="27" stroke={stroke} strokeWidth="0.9" />
      <line x1="26" y1="1" x2="26" y2="27" stroke={stroke} strokeWidth="0.9" />
      <line x1="1" y1="10" x2="12" y2="10" stroke={stroke} strokeWidth="0.9" />
      <line x1="26" y1="10" x2="37" y2="10" stroke={stroke} strokeWidth="0.9" />
      <line x1="1" y1="18" x2="12" y2="18" stroke={stroke} strokeWidth="0.9" />
      <line x1="26" y1="18" x2="37" y2="18" stroke={stroke} strokeWidth="0.9" />
      <rect x="14.5" y="8" width="9" height="12" rx="2.5" stroke={stroke} strokeWidth="0.9" />
    </svg>
  );
}

export function PaymentPreviewCard({
  cardKind = 'credit',
  onCardKindChange,
  cardNumber = '',
  cardHolder = '',
  cardExpiry = '',
  cardCvv = '',
  activeField = null,
  flipped = false,
  onToggleFlip,
  selectedEmiPlan = null,
}) {
  const reduceMotion = useReducedMotion();
  const isCredit = cardKind === 'credit';
  const network = detectCardNetwork(cardNumber);
  const digitGroups = buildDisplayGroups(cardNumber);
  const rawLen = cardNumber.replace(/\D/g, '').length;
  const formattedName = cardHolder.trim().toUpperCase() || 'YOUR NAME';
  const formattedExpiry = cardExpiry.trim() || 'MM/YY';
  const maskedCvv = cardCvv.trim() || '•••';

  const faceClass = isCredit
    ? 'border-white/14 text-white bg-gradient-to-br from-[#1C1C1F] via-[#0E0E10] to-[#050506]'
    : 'border-line-strong text-ink bg-gradient-to-br from-[#FFFFFF] via-[#F2F2F5] to-[#E2E2E7]';

  const subtleText = isCredit ? 'text-white/52' : 'text-ink-subtle';
  const highlightRing = (field) => {
    if (activeField !== field) return 'border-transparent';
    return isCredit ? 'border-white/45 bg-white/[0.06]' : 'border-brand/55 bg-white/60';
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Credit / Debit Hardware Selector + Flip Trigger */}
      <div className="flex w-full max-w-[380px] items-center justify-between gap-2 sm:gap-3">
        <div
          role="group"
          aria-label="Select card type"
          className="inline-flex shrink-0 rounded-full border border-line bg-surface p-1"
        >
          {[
            { id: 'credit', full: 'Credit Card', short: 'Credit' },
            { id: 'debit', full: 'Debit Card', short: 'Debit' },
          ].map((opt) => {
            const active = cardKind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onCardKindChange?.(opt.id)}
                className={`relative min-h-8 whitespace-nowrap rounded-full px-3 text-[12px] font-semibold transition-colors sm:px-3.5 ${
                  active ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="checkout-card-kind-pill"
                    transition={reduceMotion ? { duration: 0.1 } : SPRING_SETTLE}
                    className="absolute inset-0 rounded-full bg-ink"
                  />
                )}
                <span className="relative z-10 sm:hidden">{opt.short}</span>
                <span className="relative z-10 hidden sm:inline">{opt.full}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleFlip}
          aria-label={flipped ? 'Show card front' : 'Show card back'}
          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{flipped ? 'Front' : 'Back'}</span>
        </button>
      </div>

      {/* 3D Perspective Stage */}
      <div className="w-full max-w-[380px]" style={{ perspective: '1200px' }}>
        <motion.div
          initial={false}
          animate={{ rotateY: reduceMotion ? 0 : flipped ? 180 : 0 }}
          transition={reduceMotion ? { duration: 0.15 } : SPRING_GLASS_CARD}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative aspect-[1.586/1] w-full"
        >
          {/* FRONT FACE */}
          <div
            aria-hidden={flipped}
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[20px] border p-4 sm:p-6 ${faceClass}`}
          >
            {/* Subtle architectural brushed line sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isCredit
                  ? 'linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.02) 34%, transparent 62%)'
                  : 'linear-gradient(125deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.18) 38%, rgba(0,0,0,0.04) 100%)',
              }}
            />

            {/* Top Row: BrandMark + Kind label + Contactless */}
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <BrandMark
                  className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${isCredit ? 'text-white' : 'text-ink'}`}
                  animate={false}
                />
                <span className="font-display text-[12.5px] font-semibold tracking-[-0.02em] sm:text-[13px]">
                  Silo
                </span>
                <span
                  className={`ml-0.5 rounded-[5px] border px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.12em] sm:ml-1 sm:text-[9.5px] ${
                    isCredit
                      ? 'border-white/22 bg-white/[0.06] text-white/85'
                      : 'border-ink/18 bg-white/60 text-ink/80'
                  }`}
                >
                  {isCredit ? 'CREDIT' : 'DEBIT'}
                </span>
              </div>

              <Wifi
                className={`h-3.5 w-3.5 rotate-90 sm:h-4 sm:w-4 ${isCredit ? 'text-white/55' : 'text-ink/50'}`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            {/* Middle Row: EMV Chip + Live Card Number */}
            <div className="relative space-y-1.5 sm:space-y-3">
              <EmvChip isCredit={isCredit} />

              <div
                className={`-mx-1.5 rounded-[10px] border px-1.5 py-0.5 transition-colors duration-200 sm:-mx-2 sm:px-2 sm:py-1 ${highlightRing(
                  'number'
                )}`}
              >
                <p
                  className="flex flex-nowrap items-center gap-x-2 whitespace-nowrap font-mono text-[clamp(0.82rem,3.2vw,1.14rem)] font-medium tracking-[0.04em] tabular-nums sm:gap-x-2.5 sm:tracking-[0.06em]"
                  aria-label="Live card number preview"
                >
                  {digitGroups.map((group, gIdx) => {
                    const offset = digitGroups
                      .slice(0, gIdx)
                      .reduce((sum, prev) => sum + prev.length, 0);
                    return (
                      <span key={gIdx} className="inline-flex">
                        {group.split('').map((ch, cIdx) => {
                          const written = offset + cIdx < rawLen;
                          return (
                            <span
                              key={cIdx}
                              className={
                                written
                                  ? 'opacity-100'
                                  : isCredit
                                    ? 'opacity-32'
                                    : 'opacity-28'
                              }
                            >
                              {ch}
                            </span>
                          );
                        })}
                      </span>
                    );
                  })}
                </p>
              </div>
            </div>

            {/* Bottom Row: Cardholder Name + Expiry + Network */}
            <div className="relative flex items-end justify-between gap-2 sm:gap-3">
              <div
                className={`-ml-1.5 min-w-0 flex-1 rounded-[8px] border px-1.5 py-0.5 transition-colors duration-200 sm:-ml-2 sm:px-2 ${highlightRing(
                  'holder'
                )}`}
              >
                <span className={`block text-[8px] font-medium tracking-[0.1em] sm:text-[9px] sm:tracking-[0.12em] ${subtleText}`}>
                  CARDHOLDER
                </span>
                <span
                  className={`block truncate font-display text-[10.5px] font-semibold tracking-[0.03em] sm:text-[13px] sm:tracking-[0.05em] ${
                    cardHolder.trim() ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  {formattedName}
                </span>
              </div>

              <div
                className={`shrink-0 rounded-[8px] border px-1.5 py-0.5 transition-colors duration-200 sm:px-2 ${highlightRing(
                  'expiry'
                )}`}
              >
                <span className={`block text-[8px] font-medium tracking-[0.1em] sm:text-[9px] sm:tracking-[0.12em] ${subtleText}`}>
                  VALID THRU
                </span>
                <span
                  className={`block font-mono text-[10.5px] font-semibold tabular-nums sm:text-[13px] ${
                    cardExpiry.trim() ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  {formattedExpiry}
                </span>
              </div>

              <div className="shrink-0 pb-0.5">
                <NetworkMark network={network} isCredit={isCredit} />
              </div>
            </div>
          </div>

          {/* BACK FACE (revealed when focusing CVV or toggling Back) */}
          <div
            aria-hidden={!flipped}
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className={`absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[20px] border py-5 sm:py-6 ${faceClass}`}
          >
            {/* Magnetic stripe */}
            <div className={`mt-1 h-10 w-full ${isCredit ? 'bg-black' : 'bg-[#2C2C30]'}`} />

            {/* Signature strip + Live CVV box */}
            <div className="space-y-2.5 px-5 sm:px-6">
              <div className="flex items-center justify-between text-[10px] font-medium tracking-[0.08em]">
                <span className={subtleText}>AUTHORIZED SIGNATURE</span>
                <span className={subtleText}>CVV / CVC</span>
              </div>
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 flex-1 items-center rounded-[6px] px-3 font-mono text-[11px] italic ${
                    isCredit ? 'bg-white/14 text-white/60' : 'bg-white text-ink-subtle'
                  }`}
                >
                  {cardHolder.trim() || 'Authorized Holder'}
                </div>
                <div
                  className={`flex h-9 min-w-[66px] items-center justify-center rounded-[6px] border px-2.5 font-mono text-[14px] font-semibold tracking-[0.14em] tabular-nums transition-colors ${
                    activeField === 'cvv'
                      ? 'border-brand bg-white text-ink ring-2 ring-brand/25'
                      : isCredit
                        ? 'border-white/25 bg-white text-ink'
                        : 'border-ink/25 bg-white text-ink'
                  }`}
                >
                  {maskedCvv}
                </div>
              </div>
            </div>

            {/* Footer line */}
            <div className="flex items-center justify-between px-5 text-[10px] sm:px-6">
              <span className={subtleText}>
                {isCredit ? 'Silo Credit' : 'Silo Debit'} · Demo preview only
              </span>
              <NetworkMark network={network} isCredit={isCredit} />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle status line when EMI plan is attached */}
      {selectedEmiPlan && (
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] font-medium text-ink tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          <span>
            {selectedEmiPlan.provider_name} · {selectedEmiPlan.tenure_months}M at{' '}
            {formatINRCompact(selectedEmiPlan.monthly_emi)}/mo
          </span>
        </p>
      )}
    </div>
  );
}
