import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR, formatPaymentMethod } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

const STATUSES = ['All', 'Pending', 'Processing', 'Accepted', 'Shipping', 'Out for Delivery', 'Delivered', 'Return Processing', 'Returned', 'Cancelled', 'Rejected'];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (s = status, q = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (s && s !== 'All') qs.set('status', s);
      if (q.trim()) qs.set('search', q.trim());
      const res = await api.get(`/api/admin/orders.php?${qs.toString()}`);
      setOrders(res.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(status, search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
        <p className="text-sm text-slate-500">Review customer purchases and update fulfillment status.</p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load(status, search);
            }}
            className="relative max-w-xs flex-1"
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID or customer..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
            />
          </form>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingState label="Loading orders..." />
        ) : orders.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No orders found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Order ID</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Payment</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o.order_id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900">#{o.order_id}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{o.full_name}</p>
                      <p className="text-xs text-slate-500">{o.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{formatDate(o.order_date, true)}</td>
                    <td className="py-3 pr-4 text-slate-600">
                      <p>{formatPaymentMethod(o.payment_method)}</p>
                      <p className="text-xs text-slate-400">{o.payment_status}</p>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{formatINR(o.total_amount)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={o.status} /></td>
                    <td className="py-3 text-center">
                      <Link
                        to={`/admin/orders/${o.order_id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
