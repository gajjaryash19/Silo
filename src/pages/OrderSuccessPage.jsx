import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, FileText, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatINR, formatPaymentMethod } from '../lib/format';
import { gsap, useGSAP, prefersReducedMotion } from '../lib/animations';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/LoadingState';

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
      if (loading || prefersReducedMotion()) return;
      const tl = gsap.timeline({ defaults: { ease: 'back.out(1.4)' } });
      tl.fromTo('.success-card', { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, clearProps: 'transform,opacity' })
        .fromTo('.success-icon', { scale: 0 }, { scale: 1, duration: 0.4, clearProps: 'transform' }, '-=0.2');
    },
    { scope: scopeRef, dependencies: [loading] }
  );

  if (loading) return <LoadingState label="Loading receipt..." />;

  return (
    <div ref={scopeRef} className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="success-card rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xl shadow-slate-900/5 sm:p-10">
        <div className="success-icon mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
          Order Placed Successfully!
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Thank you for shopping with The Mobile Store. Your order is confirmed.
        </p>

        {order && (
          <div className="mt-8 rounded-2xl border border-slate-100 bg-slate-50/70 p-5 text-left text-sm">
            <div className="flex justify-between border-b border-slate-200/70 pb-3">
              <span className="text-slate-500">Order ID</span>
              <strong className="text-slate-900">#{order.order_id}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200/70 py-3">
              <span className="text-slate-500">Date</span>
              <span className="text-slate-900">{formatDate(order.order_date, true)}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/70 py-3">
              <span className="text-slate-500">Payment</span>
              <span className="text-slate-900">{formatPaymentMethod(order.payment_method)}</span>
            </div>
            <div className="flex justify-between border-b border-slate-200/70 py-3">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex justify-between pt-3 text-base font-bold text-slate-900">
              <span>Total Paid</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order && (
            <Link
              to={`/orders/${order.order_id}/invoice`}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <FileText className="h-4 w-4" />
              View Invoice
            </Link>
          )}
          <Link
            to="/profile?tab=orders"
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            My Orders <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
