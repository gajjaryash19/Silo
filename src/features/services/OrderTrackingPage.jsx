import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, MapPin, PackageCheck, Search, Truck } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('order_id') || '');
  const [email, setEmail] = useState('');
  const [tracking, setTracking] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [trackingBusy, setTrackingBusy] = useState(false);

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

  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap max-w-4xl space-y-10">
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand">
            <Truck className="h-4 w-4" aria-hidden="true" />
            Order &amp; Delivery Tracking
          </p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Track your order
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
            Check real-time status milestones, courier tracking details, or verify delivery timelines for your PIN code.
          </p>
        </header>

        {/* Order Tracker */}
        <section className="rounded-plinth bg-surface p-6 sm:p-8">
          <h2 className="text-[18px] font-semibold text-ink">Shipment status lookup</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runTrack(orderId, email);
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
          >
            <input
              type="text"
              inputMode="numeric"
              aria-label="Order ID"
              placeholder="Order ID (e.g. 1)"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="h-12 rounded-full border border-line-strong bg-surface px-4 text-[14px] tabular-nums sm:col-span-4 focus:border-brand focus:outline-none"
            />
            <input
              type="email"
              aria-label="Order email address"
              placeholder="Email (required if signed out)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-full border border-line-strong bg-surface px-4 text-[14px] sm:col-span-5 focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={trackingBusy}
              className="btn-press inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white sm:col-span-3 disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {trackingBusy ? 'Checking...' : 'Track'}
            </button>
          </form>

          {trackError && (
            <p role="alert" className="mt-4 rounded-control bg-danger-soft px-4 py-3 text-[13.5px] text-danger">
              {trackError}
            </p>
          )}

          {tracking && (
            <div className="mt-6 space-y-6 border-t border-line pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[18px] font-semibold text-ink tabular-nums">
                    Order #{tracking.order.order_id}
                  </h3>
                  <p className="text-[13px] text-ink-muted tabular-nums">
                    Placed {formatDate(tracking.order.order_date, true)} · {formatPaymentMethod(tracking.order.payment_method)} · {formatINR(tracking.order.total_amount)}
                  </p>
                </div>
                <StatusBadge status={tracking.order.status} />
              </div>

              {tracking.shipment && (
                <div className="rounded-xl bg-canvas p-4 text-[13.5px]">
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <PackageCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                    {tracking.shipment.carrier_name} — {tracking.shipment.shipment_status}
                  </p>
                  {tracking.shipment.tracking_number && (
                    <p className="mt-1 font-mono text-[13px] text-ink-muted">
                      Tracking #: <strong className="text-ink">{tracking.shipment.tracking_number}</strong>
                    </p>
                  )}
                  {tracking.shipment.estimated_delivery && (
                    <p className="mt-1 text-ink-muted tabular-nums">
                      Estimated delivery: <strong className="text-ink">{formatDate(tracking.shipment.estimated_delivery)}</strong>
                    </p>
                  )}
                  {tracking.shipment.tracking_url && (
                    <a
                      href={tracking.shipment.tracking_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline"
                    >
                      Open courier tracking <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              <div>
                <h4 className="mb-3 text-[14px] font-semibold text-ink">Status timeline</h4>
                <ol className="space-y-3 border-l-2 border-line pl-5">
                  {(tracking.history || []).map((h, i) => (
                    <li key={i} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-brand ring-4 ring-surface"
                      />
                      <p className="text-[14px] font-semibold text-ink">{h.status}</p>
                      {h.note && <p className="text-[13px] text-ink-muted">{h.note}</p>}
                      <p className="text-[12px] text-ink-subtle tabular-nums">{formatDate(h.created_at, true)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </section>

        {/* Pincode Serviceability */}
        <section className="rounded-plinth bg-surface p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-[18px] font-semibold text-ink">
            <MapPin className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
            PIN code delivery check
          </h2>
          <form onSubmit={handlePinCheck} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit PIN code (e.g. 380001)"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="h-11 flex-1 rounded-full border border-line-strong bg-surface px-4 text-[14px] tabular-nums focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={pinBusy || pincode.length !== 6}
              className="btn-press min-h-11 rounded-full bg-ink px-6 text-[14px] font-semibold text-white disabled:opacity-50"
            >
              {pinBusy ? 'Checking...' : 'Check ETA'}
            </button>
          </form>
          {pinError && <p role="alert" className="mt-3 text-[13px] text-danger">{pinError}</p>}
          {pinResult && (
            <div className="mt-4 rounded-xl bg-canvas p-4 text-[13.5px]">
              <p className="font-semibold text-ink">
                PIN {pinResult.pincode}
                {pinResult.city ? ` — ${pinResult.city}, ${pinResult.state_name}` : ''}
              </p>
              <p className="mt-1 text-ink-muted">
                Estimated delivery in <strong className="text-ink">{pinResult.estimated_days} business days</strong> ({formatDate(pinResult.estimated_delivery_date)}). COD: {pinResult.cod_available ? 'Available' : 'Unavailable'}.
              </p>
              {!pinResult.verified_zone && (
                <p className="mt-1 text-[12px] text-ink-subtle">{pinResult.message}</p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
