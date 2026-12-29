import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

export function AdminDashboardPage() {
  const { hasPermission } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/admin/dashboard.php')
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading overview..." />;
  if (error) {
    return (
      <div role="alert" className="rounded-control bg-danger-soft p-5 text-[14px] text-danger">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recent_orders || [];
  const pendingReturns = Number(stats.pending_returns) || 0;
  const pendingReviews = Number(stats.pending_reviews) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Overview</h1>
        <p className="mt-0.5 text-[14px] text-ink-muted">Live catalog, order, and moderation counts.</p>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-control border border-line bg-surface p-6 lg:col-span-6">
          <p className="text-[13px] font-medium text-ink-muted">
            {stats.revenue === null || stats.revenue === undefined ? 'Active catalogue' : 'Net revenue'}
          </p>
          <p className="mt-2 text-[clamp(1.85rem,3vw,2.5rem)] font-semibold leading-none tracking-[-0.03em] text-ink tabular-nums">
            {stats.revenue === null || stats.revenue === undefined
              ? `${Number(stats.products ?? 0).toLocaleString('en-IN')} devices`
              : formatINR(stats.revenue)}
          </p>
          <p className="mt-2 text-[12px] text-ink-subtle">
            {stats.revenue === null || stats.revenue === undefined
              ? 'Revenue and order records are restricted to Admin and Order & Support roles.'
              : 'Excludes cancelled, rejected, and returned orders.'}
          </p>
        </div>

        <div
          className={`flex flex-col justify-between rounded-control border p-6 lg:col-span-3 ${
            pendingReturns > 0
              ? 'border-warn/35 bg-warn-soft'
              : 'border-line bg-surface'
          }`}
        >
          <p className="text-[13px] font-medium text-ink-muted">Pending returns</p>
          <p className="mt-3 text-[28px] font-semibold leading-none text-ink tabular-nums">
            {pendingReturns}
          </p>
          {hasPermission('returns.manage') ? (
            <Link to="/admin/returns" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline">
              Review queue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="mt-3 text-[12px] text-ink-subtle">View only</span>
          )}
        </div>

        <div
          className={`flex flex-col justify-between rounded-control border p-6 lg:col-span-3 ${
            pendingReviews > 0
              ? 'border-brand/35 bg-brand-soft'
              : 'border-line bg-surface'
          }`}
        >
          <p className="text-[13px] font-medium text-ink-muted">Pending reviews</p>
          <p className="mt-3 text-[28px] font-semibold leading-none text-ink tabular-nums">
            {pendingReviews}
          </p>
          {hasPermission('reviews.moderate') ? (
            <Link to="/admin/reviews" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline">
              Moderate <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="mt-3 text-[12px] text-ink-subtle">View only</span>
          )}
        </div>
      </div>

      {/* Inline Secondary Metric Bar */}
      <div className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Products', value: stats.products ?? 0, to: '/admin/products', perm: 'products.manage' },
          { label: 'Low stock', value: stats.low_stock_count ?? 0, to: '/admin/inventory?filter=low_stock', perm: 'inventory.manage', warn: (stats.low_stock_count ?? 0) > 0 },
          { label: 'Orders', value: stats.orders ?? 0, to: '/admin/orders', perm: 'orders.manage' },
          { label: 'Users', value: stats.users ?? 0, to: '/admin/users', perm: 'users.view' },
          { label: 'Brands', value: stats.brands ?? 0, to: '/admin/brands', perm: 'brands.manage' },
        ].map((item) =>
          hasPermission(item.perm) ? (
            <Link
              key={item.label}
              to={item.to}
              className="block min-h-11 px-5 py-4 transition-colors hover:bg-canvas/70"
            >
              <span className="block text-[12px] font-medium text-ink-muted">{item.label}</span>
              <span className={`mt-1 block text-[20px] font-semibold tabular-nums ${item.warn ? 'text-warn' : 'text-ink'}`}>
                {Number(item.value).toLocaleString('en-IN')}
              </span>
            </Link>
          ) : (
            <div key={item.label} className="min-h-11 px-5 py-4">
              <span className="block text-[12px] font-medium text-ink-muted">{item.label}</span>
              <span className={`mt-1 block text-[20px] font-semibold tabular-nums ${item.warn ? 'text-warn' : 'text-ink'}`}>
                {Number(item.value).toLocaleString('en-IN')}
              </span>
            </div>
          )
        )}
      </div>

      {/* Recent Orders */}
      {hasPermission('orders.manage') && (
        <section className="rounded-control border border-line bg-surface">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold text-ink">Recent orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-brand hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-ink-muted">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentOrders.map((ord) => (
                    <tr key={ord.order_id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3 font-semibold text-ink tabular-nums">#{ord.order_id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{ord.full_name}</p>
                        <p className="text-[12px] text-ink-muted">{ord.email}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-muted tabular-nums">
                        {formatDate(ord.order_date, true)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                        {formatINR(ord.total_amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={ord.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/admin/orders/${ord.order_id}`}
                          aria-label={`View order ${ord.order_id}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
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
        </section>
      )}
    </div>
  );
}
