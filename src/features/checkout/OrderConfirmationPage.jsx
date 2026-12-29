import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { api } from '@/services/apiClient';
import { gsap, useGSAP } from '@/utils/animations';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { BrandMark } from '@/components/ui/BrandMark';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LoadingState } from '@/components/ui/LoadingSpinner';

export function OrderSuccessPage() {
  const { orderId } = useParams();
  const scopeRef = useRef(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/api/orders.php?id=${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  useGSAP(
    () => {
      if (loading) return;
      const mm = gsap.matchMedia();
      mm.add({ reduceMotion: '(prefers-reduced-motion: reduce)' }, (context) => {
        if (context.conditions.reduceMotion) {
          gsap.set('[data-success-card], [data-success-badge], [data-check-path]', {
            clearProps: 'transform,opacity,visibility,strokeDashoffset',
          });
          return;
        }
        const path = scopeRef.current?.querySelector('[data-check-path]');
        const len = path?.getTotalLength?.() || 32;
        if (path) {
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        }

        const tl = gsap.timeline();
        tl.fromTo(
          '[data-success-card]',
          { scale: 0.95, y: 12, autoAlpha: 0 },
          {
            scale: 1,
            y: 0,
            autoAlpha: 1,
            duration: 0.42,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          }
        ).fromTo(
          '[data-success-badge]',
          { scale: 0.92, autoAlpha: 0.6 },
          { scale: 1, autoAlpha: 1, duration: 0.3, ease: 'power3.out', clearProps: 'transform,opacity,visibility' },
          0.1
        );

        if (path) {
          tl.to(path, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.out' }, 0.14);
        }
      });
      return () => mm.revert();
    },
    { scope: scopeRef, dependencies: [loading] }
  );

  if (loading) return <LoadingState label="Loading receipt..." />;

  const isCodPending =
    order &&
    String(order.payment_method || '').toLowerCase() === 'cod' &&
    String(order.payment_status || '').toLowerCase() === 'pending';

  return (
    <div ref={scopeRef} className="flex min-h-svh flex-col bg-canvas">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <Link
          to="/"
          className="brand-mark-trigger btn-press inline-flex min-h-10 items-center gap-2 text-ink"
        >
          <BrandMark className="h-6 w-6" />
          <span className="font-display text-[17px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>
        <Link
          to="/products"
          className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
        >
          <span>Continue shopping</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 pb-16 pt-6 lg:pb-24">
        <div
          data-success-card
          className="mx-auto w-full max-w-xl rounded-3xl bg-surface p-8 text-center sm:p-10"
        >
        <div
          data-success-badge
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ok-soft text-ok"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-8 w-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path data-check-path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>

        <h1 className="mt-5 text-[clamp(1.75rem,3vw,2.25rem)] font-semibold tracking-tight text-ink">
          Order confirmed
        </h1>
        <p className="mt-2 text-[15px] text-ink-muted">
          We received your order and will email dispatch details within 24 hours.
        </p>

        {order && (
          <dl className="mt-8 divide-y divide-line border-y border-line text-left text-[14px]">
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-ink-muted">Order ID</dt>
              <dd className="font-semibold text-ink tabular-nums">#{order.order_id}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-ink-muted">Date</dt>
              <dd className="text-ink tabular-nums">{formatDate(order.order_date, true)}</dd>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-ink-muted">Payment</dt>
              <dd className="text-ink">{formatPaymentMethod(order.payment_method)}</dd>
            </div>
            {order.invoice?.invoice_number && (
              <div className="flex items-center justify-between py-3.5">
                <dt className="text-ink-muted">GST Invoice</dt>
                <dd className="font-mono text-[13px] font-medium text-ink">{order.invoice.invoice_number}</dd>
              </div>
            )}
            {order.coupon_code && order.discount_amount > 0 && (
              <div className="flex items-center justify-between py-3.5 text-ok">
                <dt>Coupon ({order.coupon_code})</dt>
                <dd className="tabular-nums">−{formatINR(order.discount_amount)}</dd>
              </div>
            )}
            {order.emi_summary && (
              <div className="flex items-center justify-between py-3.5">
                <dt className="text-ink-muted">EMI plan</dt>
                <dd className="text-right text-[13px] text-ink tabular-nums">
                  {order.emi_summary.provider_name} · {order.emi_summary.tenure_months} mo ({formatINR(order.emi_summary.monthly_emi)}/mo)
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between py-3.5">
              <dt className="text-ink-muted">Status</dt>
              <dd>
                <StatusBadge status={order.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between py-4 text-[16px] font-semibold text-ink">
              <dt>{isCodPending ? 'Total payable' : 'Total paid'}</dt>
              <dd className="tabular-nums">{formatINR(order.total_amount)}</dd>
            </div>
          </dl>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {order && (
            <Link
              to={`/orders/${order.order_id}/invoice`}
              className="btn-press inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-6 text-[14px] font-medium text-ink hover:bg-surface-sunk"
            >
              <FileText className="h-4 w-4" />
              View invoice
            </Link>
          )}
          <Link
            to="/profile?tab=orders"
            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
          >
            Track in orders
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
