import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  ShoppingBag,
  Users,
  Tags,
  IndianRupee,
  RotateCcw,
  MessageSquareQuote,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { gsap, useGSAP, prefersReducedMotion } from '../../lib/animations';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

export function AdminDashboardPage() {
  const scopeRef = useRef(null);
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

  useGSAP(
    () => {
      if (loading || prefersReducedMotion()) return;
      gsap.fromTo(
        '.admin-stat',
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
      gsap.fromTo(
        '.admin-panel',
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.08, delay: 0.1, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    },
    { scope: scopeRef, dependencies: [loading] }
  );

  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recent_orders || [];

  return (
    <div ref={scopeRef} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h1>
        <p className="mt-0.5 text-sm text-slate-500">Welcome to your mobile store administration panel.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Products', value: stats.products ?? 0, icon: Package, tone: 'bg-blue-50 text-blue-600' },
          { label: 'Orders', value: stats.orders ?? 0, icon: ShoppingBag, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Users', value: stats.users ?? 0, icon: Users, tone: 'bg-amber-50 text-amber-700' },
          { label: 'Brands', value: stats.brands ?? 0, icon: Tags, tone: 'bg-rose-50 text-rose-600' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="admin-stat flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5"
          >
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-900">{Number(value).toLocaleString('en-IN')}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="admin-stat flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Revenue</p>
            <p className="text-lg font-bold text-slate-900">{formatINR(stats.revenue)}</p>
          </div>
        </div>
        <Link
          to="/admin/returns"
          className="admin-stat flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-brand/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Returns</p>
            <p className="text-lg font-bold text-slate-900">{stats.pending_returns ?? 0}</p>
          </div>
        </Link>
        <Link
          to="/admin/reviews"
          className="admin-stat flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-brand/30"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <MessageSquareQuote className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Reviews</p>
            <p className="text-lg font-bold text-slate-900">{stats.pending_reviews ?? 0}</p>
          </div>
        </Link>
      </div>

      <div className="admin-panel rounded-2xl border border-slate-200/80 bg-white p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Recent Orders</h2>
            <p className="text-xs text-slate-500">Latest order activity on your store.</p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
            No orders placed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-center">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((ord) => (
                  <tr key={ord.order_id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900">#{ord.order_id}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{ord.full_name}</p>
                      <p className="text-xs text-slate-500">{ord.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{formatDate(ord.order_date, true)}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{formatINR(ord.total_amount)}</td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={ord.status} />
                    </td>
                    <td className="py-3 text-center">
                      <Link
                        to={`/admin/orders/${ord.order_id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand"
                        title="View order"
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
