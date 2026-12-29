import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Search,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { formatDate } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

const MODES = [
  { id: 'auto', label: 'Auto-detect', short: 'Auto' },
  { id: 'imei', label: 'IMEI (15 digits)', short: 'IMEI' },
  { id: 'serial', label: 'Serial number', short: 'Serial' },
];

// Client-side Luhn checksum preview for instant 15-digit IMEI feedback before submit
function checkLuhn15(raw) {
  if (!/^\d{15}$/.test(raw)) return null;
  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    let digit = Number(raw[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export function ImeiCheckerPage() {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState('auto');
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [resources, setResources] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .get('/api/device-check.php')
      .then((res) => setResources(res.manufacturer_resources || []))
      .catch(() => {});
  }, []);

  const cleaned = identifier.trim();
  const isDigitsOnly = /^\d+$/.test(cleaned);
  const showImeiProgress = mode === 'imei' || (mode === 'auto' && isDigitsOnly && cleaned.length > 0);
  const luhnPreview = useMemo(() => checkLuhn15(cleaned), [cleaned]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!cleaned) {
      setError('Enter an IMEI or serial number to check.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/api/device-check.php', {
        identifier: cleaned,
        type: mode,
      });
      setResult(res);
      if (res.manufacturer_resources) setResources(res.manufacturer_resources);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  // Compute remaining warranty bar ratio when both start & expiry dates are provided
  const warrantyPct = useMemo(() => {
    const w = result?.device?.warranty;
    if (!w || w.days_remaining === null || w.days_remaining === undefined) return null;
    if (w.warranty_start_date && w.warranty_expiry_date) {
      const start = new Date(w.warranty_start_date).getTime();
      const end = new Date(w.warranty_expiry_date).getTime();
      const totalDays = Math.max(1, (end - start) / 86400000);
      return Math.max(0, Math.min(100, Math.round((w.days_remaining / totalDays) * 100)));
    }
    return Math.max(0, Math.min(100, Math.round((w.days_remaining / 365) * 100)));
  }, [result]);

  return (
    <div className="bg-canvas py-10 sm:py-14 lg:py-16">
      <div className="wrap max-w-5xl space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            Device &amp; warranty verification
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            IMEI &amp; Serial Checker
          </h1>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
            Validate 15-digit IMEI checksums, verify devices sold by Silo, inspect active warranty coverage, or open official manufacturer portals.
          </p>
        </header>

        {/* Monolithic Obsidian Verification Console */}
        <section className="relative overflow-hidden rounded-[28px] bg-obsidian p-6 text-white shadow-[0_28px_72px_-36px_rgba(0,0,0,0.45)] sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,transparent_68%)]"
          />

          <div className="relative space-y-6">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Identifier type"
                className="inline-flex flex-nowrap items-center rounded-full border border-white/15 bg-white/[0.06] p-1"
              >
                {MODES.map((m) => {
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMode(m.id);
                        setError('');
                      }}
                      className={`btn-press relative inline-flex min-h-9.5 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors sm:px-4 ${
                        active ? 'text-ink' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="imei-mode-pill"
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                          className="absolute inset-0 rounded-full bg-white"
                        />
                      )}
                      <span className="relative z-10 sm:hidden">{m.short}</span>
                      <span className="relative z-10 hidden sm:inline">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {showImeiProgress && (
                <div className="flex items-center gap-2 text-[12px] font-mono tabular-nums">
                  <span className="text-white/55">{Math.min(cleaned.length, 15)} / 15 digits</span>
                  {luhnPreview !== null && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-sans text-[11px] font-semibold ${
                        luhnPreview
                          ? 'bg-emerald-400/15 text-emerald-300'
                          : 'bg-rose-400/15 text-rose-300'
                      }`}
                    >
                      {luhnPreview ? 'Checksum valid' : 'Invalid digit'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Mono Input Capsule */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-white/45"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="IMEI or serial number"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={
                    mode === 'imei'
                      ? '15-digit IMEI (dial *#06#)'
                      : mode === 'serial'
                        ? 'Serial (e.g. C02X1234ABCD)'
                        : 'IMEI or serial number'
                  }
                  className="h-14 w-full rounded-full border border-white/15 bg-white/[0.08] pl-11 pr-11 font-mono text-[15px] tracking-[0.04em] text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-white/40 transition-colors focus:border-white/50 focus:bg-white/[0.11] focus:outline-none"
                />
                {identifier.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear input"
                    onClick={() => {
                      setIdentifier('');
                      setError('');
                    }}
                    className="btn-press absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <motion.button
                type="submit"
                disabled={busy}
                whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                className="btn-press min-h-14 shrink-0 rounded-full bg-brand px-8 text-[14.5px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {busy ? 'Checking...' : 'Check device'}
              </motion.button>
            </form>

            <AnimatePresence>
              {error && (
                <motion.div
                  key="imei-error"
                  role="alert"
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                  transition={SPRING_GLASS_CARD}
                  className="flex items-center gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-white/50">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-white/40" aria-hidden="true" />
              <span>
                IMEIs identify cellular hardware (smartphones, LTE tablets, and cellular watches).
                Wi-Fi tablets, laptops, audio gear, and smart tags use serial numbers.
              </span>
            </p>
          </div>
        </section>

        {/* Verification Result Dossier */}
        <AnimatePresence mode="wait">
          {result && (
            <motion.section
              key={result.identifier_value}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, transition: { duration: 0.16, ease: EASE_OUT } }
              }
              transition={SPRING_GLASS_BOUNCE}
              className="rounded-[28px] border border-black/[0.06] bg-surface p-6 shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)] sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/[0.08] pb-6">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
                    {result.identifier_type === 'imei' ? 'IMEI lookup result' : 'Serial lookup result'}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <p className="font-mono text-[clamp(1.25rem,2.4vw,1.65rem)] font-semibold tracking-[0.03em] text-ink tabular-nums">
                      {result.identifier_value}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.identifier_value)}
                      className="btn-press inline-flex min-h-8 items-center gap-1 rounded-full border border-black/10 bg-canvas px-3 text-[12px] font-medium text-ink-muted hover:text-ink"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-ok" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {result.found ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-4 py-2 text-[13px] font-semibold text-ok">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Verified in Silo Registry
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-4 py-2 text-[13px] font-semibold text-warn">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    Not found in Silo Registry
                  </span>
                )}
              </div>

              {result.identifier_type === 'imei' && (
                <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-[18px] bg-canvas p-4">
                    <dt className="text-[11.5px] font-medium text-ink-subtle">Luhn checksum</dt>
                    <dd className={`mt-1 text-[14.5px] font-semibold ${result.luhn_valid ? 'text-ok' : 'text-danger'}`}>
                      {result.luhn_valid ? 'Valid IMEI format' : 'Invalid checksum digit'}
                    </dd>
                  </div>
                  <div className="rounded-[18px] bg-canvas p-4">
                    <dt className="text-[11.5px] font-medium text-ink-subtle">TAC prefix (8 digits)</dt>
                    <dd className="mt-1 font-mono text-[14.5px] font-semibold text-ink tabular-nums">
                      {result.tac_code}
                    </dd>
                  </div>
                  <div className="rounded-[18px] bg-canvas p-4">
                    <dt className="text-[11.5px] font-medium text-ink-subtle">Registry source</dt>
                    <dd className="mt-1 text-[14.5px] font-medium text-ink">
                      {result.found ? 'Silo sold-device registry' : 'Local format check only'}
                    </dd>
                  </div>
                </dl>
              )}

              {result.found && result.device ? (
                <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Hardware details */}
                  <div className="rounded-[22px] border border-black/[0.06] bg-canvas/55 p-6 lg:col-span-6">
                    <h2 className="flex items-center gap-2 text-[15.5px] font-semibold text-ink">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface text-brand">
                        <Smartphone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      Device details
                    </h2>
                    <dl className="mt-4 divide-y divide-black/[0.06] text-[14px]">
                      <div className="flex justify-between gap-4 py-2.5">
                        <dt className="text-ink-subtle">Brand</dt>
                        <dd className="font-semibold text-ink">{result.device.brand_name}</dd>
                      </div>
                      <div className="flex justify-between gap-4 py-2.5">
                        <dt className="text-ink-subtle">Model</dt>
                        <dd className="font-semibold text-ink text-right">{result.device.model_name}</dd>
                      </div>
                      {result.device.model_number && (
                        <div className="flex justify-between gap-4 py-2.5">
                          <dt className="text-ink-subtle">Model no.</dt>
                          <dd className="font-mono text-ink">{result.device.model_number}</dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-4 py-2.5">
                        <dt className="text-ink-subtle">Manufacturer</dt>
                        <dd className="text-ink">{result.device.manufacturer}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-2.5">
                        <dt className="text-ink-subtle">Condition</dt>
                        <dd><StatusBadge status={result.device.condition} /></dd>
                      </div>
                      {result.device.purchase_date && (
                        <div className="flex justify-between gap-4 py-2.5">
                          <dt className="text-ink-subtle">Purchase date</dt>
                          <dd className="tabular-nums text-ink">{formatDate(result.device.purchase_date)}</dd>
                        </div>
                      )}
                    </dl>
                    {result.device.product_id && (
                      <Link
                        to={`/products/${result.device.product_id}`}
                        className="btn-press mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
                      >
                        View product page
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  {/* Warranty coverage */}
                  {result.device.warranty && (
                    <div className="flex flex-col rounded-[22px] border border-black/[0.06] bg-canvas/55 p-6 lg:col-span-6">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15.5px] font-semibold text-ink">Warranty coverage</h3>
                        <StatusBadge status={result.device.warranty.status} />
                      </div>

                      {warrantyPct !== null && (
                        <div className="mt-4">
                          <div className="flex items-baseline justify-between text-[12.5px]">
                            <span className="text-ink-subtle">Remaining coverage</span>
                            <span className="font-semibold text-ok tabular-nums">
                              {result.device.warranty.days_remaining >= 0
                                ? `${result.device.warranty.days_remaining} days left`
                                : 'Expired'}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/[0.08]">
                            <motion.div
                              initial={reduceMotion ? false : { scaleX: 0 }}
                              animate={{ scaleX: warrantyPct / 100 }}
                              transition={SPRING_GLASS_CARD}
                              className={`h-full origin-left rounded-full ${
                                result.device.warranty.days_remaining > 30 ? 'bg-ok' : 'bg-warn'
                              }`}
                            />
                          </div>
                        </div>
                      )}

                      <dl className="mt-4 divide-y divide-black/[0.06] text-[14px]">
                        <div className="flex justify-between gap-4 py-2.5">
                          <dt className="text-ink-subtle">Provider</dt>
                          <dd className="font-semibold text-ink text-right">
                            {result.device.warranty.warranty_provider}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 py-2.5">
                          <dt className="text-ink-subtle">Type</dt>
                          <dd className="text-ink">{result.device.warranty.warranty_type}</dd>
                        </div>
                        {result.device.warranty.warranty_start_date && (
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-ink-subtle">Start date</dt>
                            <dd className="tabular-nums text-ink">
                              {formatDate(result.device.warranty.warranty_start_date)}
                            </dd>
                          </div>
                        )}
                        {result.device.warranty.warranty_expiry_date && (
                          <div className="flex justify-between gap-4 py-2.5">
                            <dt className="text-ink-subtle">Expiry date</dt>
                            <dd className="tabular-nums font-medium text-ink">
                              {formatDate(result.device.warranty.warranty_expiry_date)}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {result.device.warranty.coverage_summary && (
                        <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
                          {result.device.warranty.coverage_summary}
                        </p>
                      )}

                      {result.device.warranty.support_url && (
                        <a
                          href={result.device.warranty.support_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13px] font-semibold text-brand hover:underline"
                        >
                          Manufacturer support
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-6 text-[14.5px] leading-relaxed text-ink-muted">{result.note}</p>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* Official Manufacturer Portals */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
                Official manufacturer portals
              </h2>
              <p className="mt-1 text-[13.5px] text-ink-muted">
                Cross-check serials or IMEIs directly with the original brand.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {resources.map((r) => (
              <motion.article
                key={r.brand}
                whileHover={reduceMotion ? undefined : { y: -3 }}
                transition={SPRING_GLASS_BOUNCE}
                className="flex flex-col rounded-[24px] border border-black/[0.06] bg-surface p-6 transition-shadow hover:shadow-[0_18px_40px_-28px_rgba(0,0,0,0.16)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
                    {r.brand}
                  </h3>
                  <span className="h-1.5 w-1.5 rounded-full bg-black/20" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-[12px] font-medium text-ink-subtle">{r.identifiers}</p>
                <p className="mt-2.5 flex-1 text-[13.5px] leading-relaxed text-ink-muted">
                  {r.instructions}
                </p>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-press mt-5 inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full border border-black/10 bg-canvas px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
                >
                  Check {r.brand} coverage
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </motion.article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
