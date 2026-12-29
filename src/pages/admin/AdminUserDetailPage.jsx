import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, ShieldCheck, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function AdminUserDetailPage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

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

  const handleConfirmToggleAdmin = async () => {
    const nextAdmin = !data.user.is_admin;
    setToggling(true);
    try {
      await api.post('/api/admin/users.php', {
        action: 'toggle_admin',
        user_id: data.user.id,
        is_admin: nextAdmin,
      });
      showToast(nextAdmin ? 'Admin access granted' : 'Admin access revoked', 'success');
      setConfirmOpen(false);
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
      <div className="rounded-[10px] border border-line bg-surface p-10 text-center">
        <p className="text-ink-muted">User not found.</p>
        <Link to="/admin/users" className="mt-4 inline-flex text-[14px] font-semibold text-brand">
          Back to users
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
          <Link
            to="/admin/users"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to users
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">{user.full_name}</h1>
            <StatusBadge status={user.is_admin ? 'Admin' : 'Customer'} />
          </div>
          <p className="mt-0.5 text-[13px] text-ink-muted tabular-nums">
            User #{user.id}, joined {formatDate(user.created_at, true)}
          </p>
        </div>

        <button
          type="button"
          disabled={toggling || isSelf}
          onClick={() => setConfirmOpen(true)}
          title={isSelf ? 'Cannot modify your own admin role' : ''}
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4 text-brand" />
          {user.is_admin ? 'Revoke admin' : 'Make admin'}
        </button>
      </div>

      <dl className="grid grid-cols-2 divide-y divide-line rounded-[10px] border border-line bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total orders', value: stats.total_orders },
          { label: 'Total spent', value: formatINR(stats.total_spent) },
          { label: 'Wishlist items', value: stats.wishlist_count },
          { label: 'Reviews', value: stats.reviews_count },
        ].map((item) => (
          <div key={item.label} className="px-5 py-4">
            <dt className="text-[12px] font-medium text-ink-muted">{item.label}</dt>
            <dd className="mt-1 text-[20px] font-semibold text-ink tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-fit rounded-[10px] border border-line bg-surface p-5 text-[14px]">
          <h2 className="mb-3 text-[16px] font-semibold text-ink">Contact details</h2>
          <p className="text-ink-muted">
            <strong className="text-ink">Email:</strong> {user.email}
          </p>
          <p className="mt-1.5 text-ink-muted tabular-nums">
            <strong className="text-ink">Phone:</strong> {user.phone_number || 'Not provided'}
          </p>
          <p className="mt-4 text-[12px] font-medium text-ink-muted">Default address</p>
          <p className="mt-1 whitespace-pre-line rounded-[8px] bg-canvas p-3 text-[13px] text-ink-muted">
            {user.address || 'No shipping address saved.'}
          </p>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-[10px] border border-line bg-surface">
            <h2 className="border-b border-line px-5 py-4 text-[16px] font-semibold text-ink">
              Order history
            </h2>
            {orders.length === 0 ? (
              <p className="p-5 text-[14px] text-ink-muted">No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <tbody className="divide-y divide-line">
                    {orders.map((o) => (
                      <tr key={o.order_id}>
                        <td className="px-5 py-3 font-semibold text-ink tabular-nums">#{o.order_id}</td>
                        <td className="px-4 py-3 text-ink-muted tabular-nums">{formatDate(o.order_date)}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatINR(o.total_amount)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/admin/orders/${o.order_id}`}
                            aria-label={`View order ${o.order_id}`}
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
          </div>

          <div className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-[14px] text-ink-muted">No reviews written yet.</p>
            ) : (
              <div className="divide-y divide-line">
                {reviews.map((r) => (
                  <div key={r.review_id} className="py-3 text-[14px]">
                    <div className="flex items-center justify-between">
                      <strong className="text-ink">{r.product_name}</strong>
                      <span className="inline-flex items-center gap-1 text-star tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-star" /> {r.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-ink-muted">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[10px] border border-line bg-surface p-5">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Wishlist</h2>
            {wishlist.length === 0 ? (
              <p className="text-[14px] text-ink-muted">Wishlist is empty.</p>
            ) : (
              <ul className="divide-y divide-line text-[14px]">
                {wishlist.map((w) => (
                  <li key={w.wishlist_item_id} className="flex justify-between py-2.5">
                    <Link
                      to={`/products/${w.product_id}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {w.product_name}
                    </Link>
                    <span className="text-[12px] text-ink-muted tabular-nums">
                      {formatDate(w.added_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmToggleAdmin}
        title={
          user.is_admin
            ? `Revoke admin access for ${user.full_name}?`
            : `Grant admin access to ${user.full_name}?`
        }
        description={
          user.is_admin
            ? 'They will lose access to the admin panel, orders management, and catalog controls.'
            : 'Admins can view all orders, manage products, moderate reviews, and edit user roles.'
        }
        confirmLabel={user.is_admin ? 'Revoke admin' : 'Grant admin'}
        tone={user.is_admin ? 'danger' : 'brand'}
        busy={toggling}
      />
    </div>
  );
}
