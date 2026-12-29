import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  PackageCheck,
  Search,
  Truck,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { StatusBadge } from '@/components/ui/StatusBadge';

const MILESTONE_STEPS = [
  { key: 'placed', label: 'Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getMilestoneProgress(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('cancel') || s.includes('refund') || s.includes('declin') || s.includes('return')) {
    return { index: -1, terminal: true };
  }
  if (s.includes('deliver')) return { index: 3, terminal: false };
  if (s.includes('ship') || s.includes('transit') || s.includes('dispatch') || s.includes('out for')) {
    return { index: 2, terminal: false };
  }
  if (s.includes('confirm') || s.includes('pack') || s.includes('process') || s.includes('approv')) {
    return { index: 1, terminal: false };
  }
  return { index: 0, terminal: false };
}

export function TrackOrderPage() {
  const { isAuthenticated } = useAuth();
  const reduceMotion = useReducedMotion();
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('order_id') || '');
  const [email, setEmail] = useState('');
  const [tracking, setTracking] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const [pincode, setPincode] = useState('');
  const [pinResult, setPinResult] = useState(null);
  const [pinError, setPinError] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  const runTrack = async (oid, mail = '') => {
    setTrackError('');
    setTracking(null);
    if (!oid.trim()) {
      setTrackError('Enter your numeric Order ID.');
      return;
    }
    setTrackingBusy(true);
    try {
      const qs = new URLSearchParams({ order_id: oid.trim() });
      if (mail.trim()) qs.set('email', mail.trim());
      const res = await api.get(`/api/shipping.php?${qs.toString()}`);
      setTracking(res);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTrackingBusy(false);
    }
  };

  useEffect(() => {
    const fromUrl = searchParams.get('order_id');
    if (fromUrl) runTrack(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePinCheck = async (e) => {
    e.preventDefault();
    setPinError('');
    setPinResult(null);
    setPinBusy(true);
    try {
      const res = await api.get(`/api/shipping.php?pincode=${encodeURIComponent(pincode.trim())}`);
      setPinResult(res);
    } catch (err) {
      setPinError(err.message);
    } finally {
      setPinBusy(false);
    }
  };

  const handleCopyTracking = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTracking(true);
      window.setTimeout(() => setCopiedTracking(false), 1800);
    } catch {}
  };

  const milestone = useMemo(
    () => (tracking ? getMilestoneProgress(tracking.order?.status) : null),
    [tracking]
  );

  return (
    <div className="bg-canvas py-10 sm:py-14 lg:py-16">
      <div className="wrap max-w-5xl space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium tracking-[0.02em] text-ink-subtle">
            <Truck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            Fulfillment &amp; delivery
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            Track your order
          </h1>
          <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
            Follow live shipment milestones, courier tracking details, and estimated delivery timelines for your PIN code.
          </p>
        </header>

        {/* Balanced 2-Zone Lookup Stage */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Primary Obsidian Shipment Console */}
          <section className="relative overflow-hidden rounded-stage bg-obsidian p-6 text-white sm:p-8 lg:col-span-7">
            <div className="relative">
              <p className="text-[13px] font-medium text-white/62">
                Order lookup
              </p>
              <h2 className="mt-1.5 font-display text-[22px] font-semibold tracking-[-0.025em] text-white">
                Shipment status
              </h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runTrack(orderId, email);
                }}
                className="mt-5 space-y-3"
              >
                <div className={`grid grid-cols-1 gap-3 ${isAuthenticated ? 'sm:grid-cols-[1fr_auto] sm:items-center' : 'sm:grid-cols-2'}`}>
                  <input
                    id="track-order-id"
                    name="order_id"
                    type="text"
                    inputMode="numeric"
                    aria-label="Order ID"
                    placeholder="Order ID (e.g. 1)"
                    value={orderId}
                    onChange={(e) => {
                      setOrderId(e.target.value);
                      if (trackError) setTrackError('');
                    }}
                    className="h-12 w-full rounded-full border border-white/18 bg-white/[0.08] px-4.5 text-[14px] text-white tabular-nums placeholder:text-white/55 transition-colors focus:border-white/55 focus:bg-white/[0.12] focus:outline-none"
                  />
                  {!isAuthenticated && (
                    <input
                      id="track-order-email"
                      name="email"
                      type="email"
                      aria-label="Order email address"
                      placeholder="Order email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 w-full rounded-full border border-white/18 bg-white/[0.08] px-4.5 text-[14px] text-white placeholder:text-white/55 transition-colors focus:border-white/55 focus:bg-white/[0.12] focus:outline-none"
                    />
                  )}
                  {isAuthenticated && (
                    <motion.button
                      type="submit"
                      disabled={trackingBusy}
                      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                      className="btn-press inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-6 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto disabled:opacity-60"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      {trackingBusy ? 'Checking...' : 'Track order'}
                    </motion.button>
                  )}
                </div>

                {!isAuthenticated && (
                  <motion.button
                    type="submit"
                    disabled={trackingBusy}
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    className="btn-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover sm:w-auto disabled:opacity-60"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    {trackingBusy ? 'Checking...' : 'Track order'}
                  </motion.button>
                )}
              </form>

              <AnimatePresence>
                {trackError && (
                  <motion.p
                    key="track-error"
                    role="alert"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.14 } }}
                    transition={SPRING_GLASS_CARD}
                    className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-[14px] text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{trackError}</span>
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </section>

          {/* Side White PIN Code ETA Card */}
          <section className="flex flex-col rounded-plinth border border-line bg-surface p-6 shadow-(--shadow-card) sm:p-8 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-medium text-ink-subtle">
                  Serviceability
                </p>
                <h2 className="mt-1.5 flex items-center gap-2 font-display text-[20px] font-semibold tracking-[-0.025em] text-ink">
                  <MapPin className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
                  PIN delivery check
                </h2>
              </div>
              <span className="font-mono text-[12px] text-ink-subtle tabular-nums">
                {pincode.length}/6
              </span>
            </div>

            <form onSubmit={handlePinCheck} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <input
                id="pin-delivery-code"
                name="pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                aria-label="6-digit PIN code"
                placeholder="e.g. 380001"
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (pinError) setPinError('');
                }}
                className="h-12 w-full shrink-0 rounded-full border border-line-strong bg-canvas px-4 font-mono text-[14px] tracking-[0.06em] text-ink tabular-nums placeholder:font-sans placeholder:tracking-normal placeholder:text-ink-subtle focus:border-brand focus:bg-surface focus:outline-none sm:flex-1"
              />
              <motion.button
                type="submit"
                disabled={pinBusy || pincode.length !== 6}
                whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                className="btn-press min-h-12 shrink-0 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-45"
              >
                {pinBusy ? 'Checking...' : 'Check ETA'}
              </motion.button>
            </form>

            {pinError && (
              <p role="alert" className="mt-3 text-[13px] text-danger">
                {pinError}
              </p>
            )}

            <AnimatePresence mode="wait">
              {pinResult ? (
                <motion.div
                  key={pinResult.pincode}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="mt-4 rounded-card bg-canvas p-4 text-[14px]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-ink tabular-nums">
                      PIN {pinResult.pincode}
                      {pinResult.city ? ` · ${pinResult.city}` : ''}
                    </p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        pinResult.cod_available ? 'bg-ok-soft text-ok' : 'bg-surface-sunk text-ink-muted'
                      }`}
                    >
                      {pinResult.cod_available ? 'COD available' : 'Prepaid only'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-ink-muted">
                    Estimated delivery in{' '}
                    <strong className="text-ink tabular-nums">
                      {pinResult.estimated_days} business days
                    </strong>{' '}
                    ({formatDate(pinResult.estimated_delivery_date)}).
                  </p>
                  {pinResult.state_name && (
                    <p className="mt-1 text-[12px] text-ink-subtle">{pinResult.state_name}</p>
                  )}
                  {!pinResult.verified_zone && pinResult.message && (
                    <p className="mt-1 text-[12px] text-ink-subtle">{pinResult.message}</p>
                  )}
                </motion.div>
              ) : (
                <p className="mt-auto pt-4 text-[13px] leading-relaxed text-ink-subtle">
                  Enter any 6-digit Indian PIN code to check insured delivery timelines and Cash on Delivery availability.
                </p>
              )}
            </AnimatePresence>
          </section>
        </div>

        {/* Live Tracking Result Dossier */}
        <AnimatePresence mode="wait">
          {tracking && (
            <motion.section
              key={tracking.order.order_id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, transition: { duration: 0.16, ease: EASE_OUT } }
              }
              transition={SPRING_GLASS_BOUNCE}
              className="rounded-stage border border-black/[0.06] bg-surface p-6 shadow-(--shadow-card) sm:p-8"
            >
              {/* Summary Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
                <div>
                  <p className="text-[13px] font-medium text-ink-subtle">
                    Shipment dossier
                  </p>
                  <h3 className="mt-1 font-display text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                    Order #{tracking.order.order_id}
                  </h3>
                  <p className="mt-1 text-[14px] text-ink-muted tabular-nums">
                    Placed {formatDate(tracking.order.order_date, true)} ·{' '}
                    {formatPaymentMethod(tracking.order.payment_method)} ·{' '}
                    <span className="font-semibold text-ink">
                      {formatINR(tracking.order.total_amount)}
                    </span>
                  </p>
                </div>
                <StatusBadge status={tracking.order.status} />
              </div>

              {/* Animated 4-step Milestone Stepper */}
              {milestone && !milestone.terminal && (
                <div className="py-7">
                  <div className="relative grid grid-cols-4 gap-2">
                    {/* Connecting track */}
                    <div
                      aria-hidden="true"
                      className="absolute left-[12.5%] right-[12.5%] top-3.5 h-0.5 rounded-full bg-black/10"
                    >
                      <motion.div
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        animate={{ scaleX: milestone.index / (MILESTONE_STEPS.length - 1) }}
                        transition={SPRING_GLASS_CARD}
                        className="h-full origin-left rounded-full bg-ink"
                      />
                    </div>

                    {MILESTONE_STEPS.map((step, i) => {
                      const done = i <= milestone.index;
                      const current = i === milestone.index;
                      return (
                        <div key={step.key} className="relative z-10 flex flex-col items-center text-center">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${
                              done
                                ? 'border-ink bg-ink text-white'
                                : 'border-black/15 bg-surface text-ink-subtle'
                            } ${current ? 'ring-4 ring-brand/15' : ''}`}
                          >
                            {done ? (
                              <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-black/20" aria-hidden="true" />
                            )}
                          </span>
                          <span
                            className={`mt-2.5 text-[12px] font-medium sm:text-[13px] ${
                              done ? 'text-ink' : 'text-ink-subtle'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Split Courier Info + Detailed Timeline */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {tracking.shipment && (
                  <div className="rounded-plinth border border-black/[0.06] bg-canvas/60 p-6 lg:col-span-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-brand">
                        <PackageCheck className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[15px] font-semibold text-ink">
                          {tracking.shipment.carrier_name}
                        </p>
                        <p className="text-[13px] text-ink-muted">
                          {tracking.shipment.shipment_status}
                        </p>
                      </div>
                    </div>

                    {tracking.shipment.tracking_number && (
                      <div className="mt-5 rounded-card bg-surface p-3.5">
                        <p className="text-[11px] font-medium tracking-[0.01em] text-ink-subtle">
                          Tracking number
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[14px] font-semibold text-ink">
                            {tracking.shipment.tracking_number}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyTracking(tracking.shipment.tracking_number)}
                            className="btn-press inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-canvas px-2.5 text-[12px] font-medium text-ink-muted hover:text-ink"
                          >
                            {copiedTracking ? (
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
                    )}

                    {tracking.shipment.estimated_delivery && (
                      <p className="mt-4 text-[14px] text-ink-muted tabular-nums">
                        Estimated delivery:{' '}
                        <strong className="text-ink">
                          {formatDate(tracking.shipment.estimated_delivery)}
                        </strong>
                      </p>
                    )}

                    {tracking.shipment.tracking_url && (
                      <a
                        href={tracking.shipment.tracking_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-press mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-white hover:bg-ink-hover"
                      >
                        Open courier tracking
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                )}

                <div className={tracking.shipment ? 'lg:col-span-7' : 'lg:col-span-12'}>
                  <h4 className="mb-4 text-[13px] font-semibold tracking-[0.01em] text-ink-subtle">
                    Status timeline
                  </h4>
                  <ol className="relative space-y-5 border-l border-black/12 pl-6">
                    {(tracking.history || []).map((h, i) => {
                      const isLatest = i === 0;
                      return (
                        <li key={i} className="relative">
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface ${
                              isLatest ? 'bg-brand' : 'bg-black/25'
                            }`}
                          />
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className={`text-[14px] font-semibold ${isLatest ? 'text-ink' : 'text-ink-muted'}`}>
                              {h.status}
                            </p>
                            <p className="text-[12px] text-ink-subtle tabular-nums">
                              {formatDate(h.created_at, true)}
                            </p>
                          </div>
                          {h.note && (
                            <p className="mt-0.5 text-[14px] leading-relaxed text-ink-muted">
                              {h.note}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
