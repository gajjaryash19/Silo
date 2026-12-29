import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '../lib/format';
import { StatusBadge } from '../components/ui/StatusBadge';
import { LoadingState } from '../components/ui/LoadingState';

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
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Invoice unavailable</h2>
        <p className="mt-2 text-sm text-slate-500">{error || 'Unauthorized or not found.'}</p>
        <Link to="/profile?tab=orders" className="mt-6 inline-flex rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-5 flex max-w-3xl items-center justify-between">
        <Link
          to="/profile?tab=orders"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          <Printer className="h-4 w-4" /> Print Invoice
        </button>
      </div>

      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/media/logo/logo.png" alt="Logo" className="h-9 w-9 rounded-lg" />
              <span className="text-xl font-bold text-slate-900">The Mobile Store</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Tax Invoice / Official Purchase Receipt</p>
          </div>
          <div className="text-left sm:text-right">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Invoice #{order.order_id}
            </h1>
            <p className="mt-1 text-xs text-slate-500">{formatDate(order.order_date, true)}</p>
            <div className="mt-2">
              <StatusBadge status={order.status} />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Billed To
            </p>
            <p className="mt-1 font-semibold text-slate-900">{order.full_name}</p>
            <p className="text-slate-600">{order.email}</p>
            {order.phone_number && <p className="text-slate-600">{order.phone_number}</p>}
            <p className="mt-2 whitespace-pre-line text-slate-600">{order.shipping_address}</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Payment Details
            </p>
            <p className="mt-1 font-medium text-slate-900">
              {formatPaymentMethod(order.payment_method)}
            </p>
            <p className="mt-1 text-slate-600">
              Status: <strong className="text-slate-900">{order.payment_status}</strong>
            </p>
          </div>
        </div>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3">Item</th>
                <th className="py-3 text-center">Qty</th>
                <th className="py-3 text-right">Unit Price</th>
                <th className="py-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <tr key={item.order_item_id}>
                  <td className="py-3.5">
                    <p className="font-medium text-slate-900">{item.product_name}</p>
                    <p className="text-xs text-slate-500">{formatVariantLabel(item)}</p>
                  </td>
                  <td className="py-3.5 text-center text-slate-700">{item.quantity}</td>
                  <td className="py-3.5 text-right text-slate-700">
                    {formatINR(item.price_per_item)}
                  </td>
                  <td className="py-3.5 text-right font-semibold text-slate-900">
                    {formatINR(item.price_per_item * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-5">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{order.shipping_cost === 0 ? 'Free' : formatINR(order.shipping_cost)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span>{formatINR(order.total_amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
