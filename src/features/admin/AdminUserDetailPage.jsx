import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Heart,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Star,
  UserCheck,
  UserX,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_CARD } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AdminUserDetailPage({ userIdProp }) {
  const params = useParams();
  const id = userIdProp ?? params.id;
  const ws = useAdminWorkspace();
  const { user: currentUser, hasPermission } = useAuth();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();
  const canManageRoles = hasPermission('roles.manage');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingRole, setPendingRole] = useState('');
  const [roleBusy, setRoleBusy] = useState(false);
  const [confirmActiveOpen, setConfirmActiveOpen] = useState(false);
  const [activeBusy, setActiveBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/admin/users.php?id=${encodeURIComponent(id)}`);
      setData(res);
      setPendingRole(res.user?.role_key || 'customer');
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

  const handleSaveRole = async () => {
    if (!pendingRole || pendingRole === data.user.role_key) return;
    setRoleBusy(true);
    try {
      const res = await api.post('/api/admin/users.php', {
        action: 'set_role',
        user_id: data.user.id,
        role_key: pendingRole,
      });
      showToast(res.message || 'Role updated', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
      setPendingRole(data.user.role_key);
    } finally {
      setRoleBusy(false);
    }
  };

  const handleConfirmActiveToggle = async () => {
    const nextActive = !(data.user.is_active !== false);
    setActiveBusy(true);
    try {
      await api.post('/api/admin/users.php', {
        action: 'toggle_active',
        user_id: data.user.id,
        is_active: nextActive,
      });
      showToast(nextActive ? 'Account reactivated' : 'Account deactivated', 'success');
      setConfirmActiveOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActiveBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading user profile">
        <div className="h-9 w-36 animate-pulse rounded-full bg-black/[0.06]" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-[24px] bg-black/[0.05]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-[26px] bg-black/[0.04]" />
      </div>
    );
  }

  if (!data?.user) {
    return (
      <div className="rounded-[26px] border border-black/[0.06] bg-surface p-12 text-center shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]">
        <p className="font-display text-[18px] font-semibold text-ink">User not found</p>
        <p className="mt-1 text-[13.5px] text-ink-muted">This account may have been removed.</p>
        <button
          type="button"
          onClick={() => ws?.openSection('users')}
          className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-black px-5 text-[13.5px] font-semibold text-white hover:bg-ink-hover"
        >
          <ArrowLeft className="h-4 w-4" /> Back to users
        </button>
      </div>
    );
  }

  const { user, stats, orders = [], reviews = [], wishlist = [], roles = [] } = data;
  const assignableRoles = roles.filter((r) => r.role_key !== 'guest');
  const isSelf = currentUser?.id === user.id;
  const isActive = user.is_active !== false;

  return (
    <div className="space-y-5">
      {/* Header & RBAC Controls */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
        className="space-y-4"
      >
        <button
          type="button"
          onClick={() => ws?.openSection('users')}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-medium text-ink shadow-xs ring-1 ring-black/[0.06] transition-colors hover:bg-black hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to users
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-black font-display text-[18px] font-semibold text-white shadow-sm">
              {initials(user.full_name)}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[28px] font-semibold leading-none tracking-[-0.035em] text-ink">
                  {user.full_name}
                </h1>
                <StatusBadge status={user.role_name || (user.is_admin ? 'Admin' : 'Customer')} />
                {!isActive && <StatusBadge status="Inactive" />}
              </div>
              <p className="mt-1.5 text-[13px] text-ink-muted tabular-nums">
                Account #{user.id} · joined {formatDate(user.created_at, true)}
                {isSelf ? ' · Current session' : ''}
              </p>
            </div>
          </div>

          {canManageRoles && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="user-role-select" className="sr-only">
                Assigned role
              </label>
              <select
                id="user-role-select"
                value={pendingRole}
                disabled={isSelf || roleBusy}
                onChange={(e) => setPendingRole(e.target.value)}
                className="h-10 rounded-full border border-black/[0.1] bg-surface pl-4 text-[13px] font-medium text-ink focus:border-brand focus:outline-none disabled:opacity-50"
              >
                {assignableRoles.map((r) => (
                  <option key={r.role_key} value={r.role_key}>
                    {r.role_name}
                  </option>
                ))}
              </select>
              <motion.button
                type="button"
                disabled={isSelf || roleBusy || pendingRole === user.role_key}
                onClick={handleSaveRole}
                whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 text-[13px] font-semibold text-white transition-colors hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {roleBusy ? 'Saving...' : 'Save role'}
              </motion.button>
              <button
                type="button"
                disabled={isSelf || activeBusy}
                onClick={() => setConfirmActiveOpen(true)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.1] bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isActive ? (
                  <>
                    <UserX className="h-3.5 w-3.5 text-danger" aria-hidden="true" /> Deactivate
                  </>
                ) : (
                  <>
                    <UserCheck className="h-3.5 w-3.5 text-ok" aria-hidden="true" /> Reactivate
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* 4-Tile KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Total spent</span>
            <IndianRupee className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
            {formatINR(stats.total_spent)}
          </p>
        </motion.div>

        {[
          { label: 'Total orders', value: stats.total_orders, icon: ShoppingBag },
          { label: 'Wishlist items', value: stats.wishlist_count, icon: Heart },
          { label: 'Reviews written', value: stats.reviews_count, icon: Star },
        ].map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className="rounded-[24px] border border-black/[0.06] bg-surface p-5 shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)]"
            >
              <span className="flex items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[22px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                {k.value}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Contact Details */}
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
          className="space-y-4 rounded-[26px] border border-black/[0.06] bg-surface p-5 shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)] lg:col-span-4"
        >
          <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
            Contact details
          </h2>
          <div className="space-y-3 text-[13.5px]">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-muted">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-ink-muted">Email</p>
                <p className="truncate font-medium text-ink">{user.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-muted">
                <Phone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-ink-muted">Phone</p>
                <p className="font-medium text-ink tabular-nums">
                  {user.phone_number || 'Not provided'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-muted">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-ink-muted">Default shipping address</p>
                <p className="mt-1 whitespace-pre-line rounded-2xl bg-canvas p-3 text-[13px] leading-relaxed text-ink">
                  {user.address || 'No shipping address saved.'}
                </p>
              </div>
            </div>
          </div>
        </motion.aside>

        {/* Right Stack */}
        <div className="space-y-5 lg:col-span-8">
          {/* Orders */}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_GLASS_CARD, delay: 0.16 }}
            className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 sm:px-6">
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Order history
              </h2>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-muted tabular-nums">
                {orders.length}
              </span>
            </div>
            {orders.length === 0 ? (
              <p className="px-6 py-10 text-center text-[13.5px] text-ink-muted">
                No orders placed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13.5px]">
                  <tbody className="divide-y divide-black/[0.05]">
                    {orders.map((o) => (
                      <tr key={o.order_id} className="transition-colors hover:bg-canvas/60">
                        <td className="px-5 py-3.5 font-semibold text-ink tabular-nums sm:px-6">
                          Order #{o.order_id}
                        </td>
                        <td className="px-4 py-3.5 text-ink-muted tabular-nums">
                          {formatDate(o.order_date)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                          {formatINR(o.total_amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right sm:px-6">
                          {hasPermission('orders.manage') && (
                            <button
                              type="button"
                              onClick={() => ws?.openOrder(o.order_id)}
                              aria-label={`View order ${o.order_id}`}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3 text-[12px] font-semibold text-ink hover:bg-black hover:text-white"
                            >
                              Open
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.section>

          {/* Reviews */}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_GLASS_CARD, delay: 0.2 }}
            className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 sm:px-6">
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Reviews
              </h2>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-muted tabular-nums">
                {reviews.length}
              </span>
            </div>
            {reviews.length === 0 ? (
              <p className="px-6 py-10 text-center text-[13.5px] text-ink-muted">
                No reviews written yet.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.05]">
                {reviews.map((r) => (
                  <div key={r.review_id} className="px-5 py-4 text-[13.5px] sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-ink">{r.product_name}</strong>
                      <span className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-0.5 text-[12px] font-semibold text-ink tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
                        {r.rating}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Wishlist */}
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_GLASS_CARD, delay: 0.24 }}
            className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 sm:px-6">
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Wishlist
              </h2>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-muted tabular-nums">
                {wishlist.length}
              </span>
            </div>
            {wishlist.length === 0 ? (
              <p className="px-6 py-10 text-center text-[13.5px] text-ink-muted">
                Wishlist is empty.
              </p>
            ) : (
              <ul className="divide-y divide-black/[0.05] text-[13.5px]">
                {wishlist.map((w) => (
                  <li key={w.wishlist_item_id} className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
                    <Link
                      to={`/products/${w.product_id}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 font-medium text-ink transition-colors hover:text-brand"
                    >
                      {w.product_name}
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                    </Link>
                    <span className="text-[12px] text-ink-muted tabular-nums">
                      {formatDate(w.added_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>
        </div>
      </div>

      <ConfirmModal
        open={confirmActiveOpen}
        onClose={() => setConfirmActiveOpen(false)}
        onConfirm={handleConfirmActiveToggle}
        title={isActive ? `Deactivate ${user.full_name}?` : `Reactivate ${user.full_name}?`}
        description={
          isActive
            ? 'They will be unable to sign in or access the store or admin workspace until reactivated.'
            : 'They will regain access based on their assigned role.'
        }
        confirmLabel={isActive ? 'Deactivate' : 'Reactivate'}
        tone={isActive ? 'danger' : 'brand'}
        busy={activeBusy}
      />
    </div>
  );
}
