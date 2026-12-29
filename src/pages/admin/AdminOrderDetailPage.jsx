import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Lock } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

const ORDER_STATUSES = ['Pending', 'Processing', 'Accepted', 'Rejected', 'Shipping', 'Out for Delivery', 'Delivered', 'Cancelled'];

export function AdminOrderDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/orders.php?id=${encodeURIComponent(id)}`);
      setOrder(res.order);
      setSelectedStatus(res.order.status);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await api.post('/api/admin/orders.php', {
        order_id: Number(id),
        status: selectedStatus,
      });
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingState label="Loading order details..." />;
  if (!order) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p className="text-slate-600">Order not found.</p>
        <Link to="/admin/orders" className="mt-4 inline-flex text-sm font-semibold text-brand">
          Back to Orders
        </Link>
      </div>
    );
  }

  const isLocked =
    ['returned', 'return processing', 'cancelled'].includes(String(order.status).toLowerCase()) ||
    Boolean(
      order.latest_return &&
        ['Requested', 'Approved', 'Processing', 'Completed'].includes(order.latest_return.status)
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">Order #{order.order_id}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-xs text-slate-500">Placed on {formatDate(order.order_date, true)}</p>
        </div>

        <Link
          to={`/orders/${order.order_id}/invoice`}
          target="_blank"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <FileText className="h-4 w-4" /> Open Invoice
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-4 text-base font-semibold text-slate-900">Order Items</h2>
            <div className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <div key={item.order_item_id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{item.product_name}</p>
                    <p className="text-xs text-slate-500">
                      {formatVariantLabel(item)} · Qty {item.quantity} × {formatINR(item.price_per_item)}
                    </p>
                  </div>
                  <p className="font-bold text-slate-900">
                    {formatINR(item.price_per_item * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>{order.shipping_cost === 0 ? 'Free' : formatINR(order.shipping_cost)}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-3 text-base font-semibold text-slate-900">Update Status</h2>
            {isLocked ? (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Status changes are locked due to an active return or cancellation.</span>
              </div>
            ) : (
              <form onSubmit={handleUpdateStatus} className="space-y-3">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={updating || selectedStatus === order.status}
                  className="w-full rounded-full bg-brand py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                >
                  {updating ? 'Updating...' : 'Save Status'}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-sm">
            <h2 className="mb-3 text-base font-semibold text-slate-900">Customer &amp; Shipping</h2>
            <p className="font-semibold text-slate-900">{order.full_name}</p>
            <p className="text-slate-600">{order.email}</p>
            {order.phone_number && <p className="text-slate-600">{order.phone_number}</p>}
            <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              {order.shipping_address}
            </p>
            <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
              <p>Payment: <strong className="text-slate-900">{formatPaymentMethod(order.payment_method)}</strong></p>
              <p className="mt-1">Payment Status: <strong className="text-slate-900">{order.payment_status}</strong></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
