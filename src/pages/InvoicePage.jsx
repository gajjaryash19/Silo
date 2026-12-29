import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '../lib/format';
import { LoadingState } from '../components/ui/LoadingState';
import { BrandMark } from '../components/ui/BrandMark';

export function InvoicePage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/orders.php?id=${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <LoadingState label="Generating invoice..." />;
  if (error || !order) {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="text-[24px] font-semibold text-ink">Invoice unavailable</h1>
        <p className="mt-2 text-[14px] text-ink-muted">{error || 'Unauthorized or not found.'}</p>
        <Link
          to="/profile?tab=orders"
          className="btn-press mt-6 inline-flex min-h-[44px] items-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-10 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-5 flex max-w-3xl items-center justify-between gap-3">
        <Link
          to="/profile?tab=orders"
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
        >
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
        >
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <article className="mx-auto max-w-3xl rounded-[4px] border border-line-strong bg-surface p-8 text-ink sm:p-10 print:max-w-none print:border-0 print:p-0">
        <header className="flex flex-col justify-between gap-6 border-b border-black pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2.5 text-ink">
              <BrandMark className="h-5 w-5" />
              <span className="text-[18px] font-semibold tracking-[-0.025em]">
                The Mobile Store
              </span>
            </div>
            <p className="mt-1.5 text-[12px] text-ink-muted">Tax Invoice / Purchase Receipt</p>
            {/* Insert legal entity name & verified GSTIN here once provided */}
          </div>
          <div className="text-left sm:text-right">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] tabular-nums">
              Invoice #{order.order_id}
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
              {formatDate(order.order_date, true)}
            </p>
            <p className="mt-1 text-[13px] font-medium text-ink">Order status: {order.status}</p>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-1 gap-6 text-[14px] sm:grid-cols-2">
          <div>
            <h2 className="text-[12px] font-medium text-ink-muted">Billed to</h2>
            <p className="mt-1 font-semibold text-ink">{order.full_name}</p>
            <p className="text-ink-muted">{order.email}</p>
            {order.phone_number && <p className="text-ink-muted tabular-nums">{order.phone_number}</p>}
            <p className="mt-2 whitespace-pre-line text-ink-muted">{order.shipping_address}</p>
          </div>
          <div className="sm:text-right">
            <h2 className="text-[12px] font-medium text-ink-muted">Order &amp; payment</h2>
            <p className="mt-1 font-medium text-ink">
              {formatPaymentMethod(order.payment_method)}
            </p>
            <p className="mt-1 text-ink-muted">
              Payment status: <strong className="text-ink">{order.payment_status}</strong>
            </p>
          </div>
        </section>

        {/* Mobile stacked line items (zero horizontal clipping) */}
        <ul className="mt-8 divide-y divide-line border-t border-black sm:hidden print:hidden">
          {order.items.map((item) => (
            <li key={item.order_item_id} className="flex items-start justify-between gap-4 py-4 text-[14px]">
              <div className="min-w-0">
                <p className="font-medium text-ink">{item.product_name}</p>
                <p className="text-[12px] text-ink-muted">{formatVariantLabel(item)}</p>
                <p className="mt-1 text-[12px] text-ink-muted tabular-nums">
                  {item.quantity} &times; {formatINR(item.price_per_item)}
                </p>
              </div>
              <p className="shrink-0 font-semibold text-ink tabular-nums">
                {formatINR(item.price_per_item * item.quantity)}
              </p>
            </li>
          ))}
        </ul>

        {/* Tablet/Desktop & Print table */}
        <div className="mt-8 hidden sm:block print:block">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-black text-[12px] font-semibold text-ink">
                <th className="py-3 pr-4">Item</th>
                <th className="py-3 px-2 text-center">Qty</th>
                <th className="py-3 px-2 text-right">Unit price</th>
                <th className="py-3 pl-2 text-right">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {order.items.map((item) => (
                <tr key={item.order_item_id} className="print-avoid-break">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-ink">{item.product_name}</p>
                    <p className="text-[12px] text-ink-muted">{formatVariantLabel(item)}</p>
                  </td>
                  <td className="py-3.5 px-2 text-center text-ink tabular-nums">{item.quantity}</td>
                  <td className="py-3.5 px-2 text-right text-ink tabular-nums">
                    {formatINR(item.price_per_item)}
                  </td>
                  <td className="py-3.5 pl-2 text-right font-semibold text-ink tabular-nums">
                    {formatINR(item.price_per_item * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="print-avoid-break mt-6 flex justify-end border-t border-black pt-5">
          <dl className="w-full max-w-xs space-y-2 text-[14px]">
            <div className="flex justify-between text-ink-muted">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-ink">{formatINR(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-ink-muted">
              <dt>Shipping</dt>
              <dd className="tabular-nums text-ink">
                {Number(order.shipping_cost) === 0 ? 'Free' : formatINR(order.shipping_cost)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-line-strong pt-2.5 text-[16px] font-semibold text-ink">
              <dt>Grand total</dt>
              <dd className="tabular-nums">{formatINR(order.total_amount)}</dd>
            </div>
          </dl>
        </div>
      </article>
    </div>
  );
}
