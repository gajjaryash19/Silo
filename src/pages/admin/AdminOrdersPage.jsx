import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR, formatPaymentMethod } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { useTransitionNavigate } from '../../context/RouteTransitionContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

const STATUSES = [
  'All',
  'Pending',
  'Processing',
  'Accepted',
  'Rejected',
  'Shipping',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Processing',
  'Returned',
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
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
    const timer = setTimeout(() => load(status, search), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Orders</h1>
        <p className="text-[14px] text-ink-muted">Review customer purchases and update fulfillment.</p>
      </div>

      <div className="rounded-control border border-line bg-surface">
        <div className="space-y-3 border-b border-line p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID or customer..."
              aria-label="Search orders"
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-9 pr-3 text-[14px] text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors ${
                  status === st ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={5} cols={7} />
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.order_id}
                    onClick={() => navigate(`/admin/orders/${o.order_id}`)}
                    className="cursor-pointer hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3 font-semibold text-ink tabular-nums">#{o.order_id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{o.full_name}</p>
                      <p className="text-[12px] text-ink-muted">{o.email}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {formatDate(o.order_date, true)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-ink">{formatPaymentMethod(o.payment_method)}</p>
                      <p className="text-[12px] text-ink-muted">{o.payment_status}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                      {formatINR(o.total_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/admin/orders/${o.order_id}`}
                        aria-label={`Open order ${o.order_id}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
