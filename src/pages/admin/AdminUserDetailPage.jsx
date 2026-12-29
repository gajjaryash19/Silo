import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, IndianRupee, Heart, MessageSquareQuote, ShieldCheck, Eye, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

export function AdminUserDetailPage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/users.php?id=${encodeURIComponent(id)}`);
      setData(res);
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

  const handleToggleAdmin = async () => {
    const nextAdmin = !data.user.is_admin;
    setToggling(true);
    try {
      const res = await api.post('/api/admin/users.php', {
        action: 'toggle_admin',
        user_id: data.user.id,
        is_admin: nextAdmin,
      });
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <LoadingState label="Loading user profile..." />;
  if (!data?.user) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p className="text-slate-600">User not found.</p>
        <Link to="/admin/users" className="mt-4 inline-flex text-sm font-semibold text-brand">
          Back to Users
        </Link>
      </div>
    );
  }

  const { user, stats, orders, reviews, wishlist } = data;
  const isSelf = currentUser?.id === user.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/users" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Users
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{user.full_name}</h1>
            <StatusBadge status={user.is_admin ? 'Admin' : 'Customer'} />
          </div>
          <p className="text-xs text-slate-500">User #{user.id} · Joined {formatDate(user.created_at, true)}</p>
        </div>

        <button
          type="button"
          disabled={toggling || isSelf}
          onClick={handleToggleAdmin}
          title={isSelf ? 'Cannot modify your own admin role' : ''}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4 text-brand" />
          {user.is_admin ? 'Revoke Admin' : 'Make Admin'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Orders', value: stats.total_orders, icon: ShoppingBag, tone: 'bg-blue-50 text-blue-600' },
          { label: 'Total Spent', value: formatINR(stats.total_spent), icon: IndianRupee, tone: 'bg-emerald-50 text-emerald-600' },
          { label: 'Wishlist Items', value: stats.wishlist_count, icon: Heart, tone: 'bg-rose-50 text-rose-600' },
          { label: 'Reviews', value: stats.reviews_count, icon: MessageSquareQuote, tone: 'bg-amber-50 text-amber-700' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-xl font-bold text-slate-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-sm">
            <h2 className="mb-3 font-semibold text-slate-900">Contact Details</h2>
            <p className="text-slate-600"><strong>Email:</strong> {user.email}</p>
            <p className="mt-1.5 text-slate-600"><strong>Phone:</strong> {user.phone_number || 'Not provided'}</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Default Address</p>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              {user.address || 'No shipping address saved.'}
            </p>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-3 font-semibold text-slate-900">Order History</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => (
                      <tr key={o.order_id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">#{o.order_id}</td>
                        <td className="py-2.5 pr-3 text-slate-500">{formatDate(o.order_date)}</td>
                        <td className="py-2.5 pr-3 font-semibold">{formatINR(o.total_amount)}</td>
                        <td className="py-2.5 pr-3"><StatusBadge status={o.status} /></td>
                        <td className="py-2.5 text-right">
                          <Link to={`/admin/orders/${o.order_id}`} className="text-brand hover:underline">
                            <Eye className="inline h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-3 font-semibold text-slate-900">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews written yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.review_id} className="rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <strong>{r.product_name}</strong>
                      <span className="inline-flex items-center gap-0.5 text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-3 font-semibold text-slate-900">Wishlist</h2>
            {wishlist.length === 0 ? (
              <p className="text-sm text-slate-500">Wishlist is empty.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {wishlist.map((w) => (
                  <li key={w.wishlist_item_id} className="flex justify-between py-2">
                    <Link to={`/products/${w.product_id}`} className="font-medium text-slate-900 hover:text-brand">
                      {w.product_name}
                    </Link>
                    <span className="text-xs text-slate-400">{formatDate(w.added_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
