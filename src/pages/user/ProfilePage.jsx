import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  ShoppingBag,
  RotateCcw,
  Heart,
  Lock,
  FileText,
  Trash2,
  Smartphone,
} from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR, formatPaymentMethod } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'orders', label: 'Order History', icon: ShoppingBag },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'security', label: 'Password', icon: Lock },
];

const RETURN_REASONS = [
  'Defective / Damaged Item',
  'Wrong Item Received',
  'Item Not as Described',
  'Performance or Technical Issue',
  'Changed Mind / No Longer Needed',
  'Other',
];

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loadingTab, setLoadingTab] = useState(false);

  const [returnModalOrder, setReturnModalOrder] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComments, setReturnComments] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
  }, [user]);

  const loadOrders = async () => {
    setLoadingTab(true);
    try {
      const res = await api.get('/api/orders.php');
      setOrders(res.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingTab(false);
    }
  };

  const loadReturns = async () => {
    setLoadingTab(true);
    try {
      const res = await api.get('/api/returns.php');
      setReturns(res.returns || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingTab(false);
    }
  };

  const loadWishlist = async () => {
    setLoadingTab(true);
    try {
      const res = await api.get('/api/user/wishlist.php');
      setWishlist(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingTab(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'orders' || activeTab === 'order-history') loadOrders();
    if (activeTab === 'returns') loadReturns();
    if (activeTab === 'wishlist') loadWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const setTab = (id) => setSearchParams({ tab: id });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.post('/api/user/profile.php', {
        action: 'update_profile',
        full_name: fullName,
        phone_number: phone,
        address,
      });
      setUser(res.user);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await api.post('/api/user/profile.php', {
        action: 'change_password',
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmPassword,
      });
      showToast(res.message, 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnModalOrder) return;
    setSubmittingReturn(true);
    try {
      const res = await api.post('/api/returns.php', {
        action: 'submit_return',
        order_id: returnModalOrder.order_id,
        reason: returnReason,
        comments: returnComments,
      });
      showToast(res.message, 'success');
      setReturnModalOrder(null);
      setReturnComments('');
      setTab('returns');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleCancelReturn = async (returnId) => {
    try {
      const res = await api.post('/api/returns.php', {
        action: 'cancel_return',
        return_id: returnId,
      });
      showToast(res.message, 'info');
      loadReturns();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveWishlist = async (productId) => {
    try {
      await api.post('/api/user/wishlist.php', { product_id: productId });
      setWishlist((prev) => prev.filter((item) => item.product_id !== productId));
      showToast('Removed from wishlist.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const normalizedTab = activeTab === 'order-history' ? 'orders' : activeTab;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand">
              {(user?.full_name || 'U').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{user?.full_name}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <nav className="space-y-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  normalizedTab === id
                    ? 'bg-brand-soft text-brand'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8">
          {normalizedTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="max-w-xl space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Profile Details</h1>
                <p className="mt-1 text-sm text-slate-500">Update your personal contact and delivery address.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Default Shipping Address</label>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, city, state, PIN code"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {normalizedTab === 'orders' && (
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Order History</h1>
              <p className="mt-1 text-sm text-slate-500">Track purchases, view invoices, or request a return.</p>
              {loadingTab ? (
                <p className="py-10 text-sm text-slate-500">Loading orders...</p>
              ) : orders.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-500">
                  No orders yet.{' '}
                  <Link to="/products" className="font-semibold text-brand hover:underline">
                    Start shopping
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {orders.map((ord) => (
                    <div
                      key={ord.order_id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-semibold text-slate-900">Order #{ord.order_id}</span>
                          <StatusBadge status={ord.status} />
                        </div>
                        <p className="text-xs text-slate-500">
                          {formatDate(ord.order_date, true)} · {formatPaymentMethod(ord.payment_method)} · {ord.total_items} item(s)
                        </p>
                        <p className="text-sm font-bold text-slate-900">{formatINR(ord.total_amount)}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/orders/${ord.order_id}/invoice`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="h-3.5 w-3.5" /> Invoice
                        </Link>
                        {String(ord.status).toLowerCase() === 'delivered' && (
                          <button
                            type="button"
                            onClick={() => setReturnModalOrder(ord)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Request Return
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {normalizedTab === 'returns' && (
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Return Requests</h1>
              <p className="mt-1 text-sm text-slate-500">Monitor the status of your return claims.</p>
              {loadingTab ? (
                <p className="py-10 text-sm text-slate-500">Loading returns...</p>
              ) : returns.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-500">
                  No return requests submitted.
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {returns.map((ret) => (
                    <div
                      key={ret.return_id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 p-5 sm:flex-row sm:items-start"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-semibold text-slate-900">
                            Return #{ret.return_id} (Order #{ret.order_id})
                          </span>
                          <StatusBadge status={ret.status} />
                        </div>
                        <p className="text-sm font-medium text-slate-700">{ret.reason}</p>
                        {ret.comments && <p className="text-xs text-slate-500">{ret.comments}</p>}
                        {ret.admin_notes && (
                          <p className="mt-1 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                            <strong>Store note:</strong> {ret.admin_notes}
                          </p>
                        )}
                        <p className="text-xs text-slate-400">Submitted {formatDate(ret.created_at, true)}</p>
                      </div>
                      {ret.status === 'Requested' && (
                        <button
                          type="button"
                          onClick={() => handleCancelReturn(ret.return_id)}
                          className="rounded-full border border-red-200 px-4 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {normalizedTab === 'wishlist' && (
            <div>
              <h1 className="text-2xl font-bold text-slate-900">My Wishlist</h1>
              <p className="mt-1 text-sm text-slate-500">Saved devices for later.</p>
              {loadingTab ? (
                <p className="py-10 text-sm text-slate-500">Loading wishlist...</p>
              ) : wishlist.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center text-sm text-slate-500">
                  Your wishlist is empty.
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {wishlist.map((item) => (
                    <div
                      key={item.wishlist_item_id}
                      className="flex items-center gap-4 rounded-2xl border border-slate-200/80 p-3.5"
                    >
                      <Link
                        to={`/products/${item.product_id}`}
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-50 p-2"
                      >
                        {item.image_src ? (
                          <img src={item.image_src} alt={item.product_name} className="h-full w-full object-contain" />
                        ) : (
                          <Smartphone className="h-8 w-8 text-slate-300" />
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-slate-400">{item.brand_name}</p>
                        <Link
                          to={`/products/${item.product_id}`}
                          className="block truncate text-sm font-semibold text-slate-900 hover:text-brand"
                        >
                          {item.product_name}
                        </Link>
                        <p className="mt-0.5 text-sm font-bold text-slate-900">
                          {formatINR(item.starting_price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveWishlist(item.product_id)}
                        aria-label="Remove from wishlist"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {normalizedTab === 'security' && (
            <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Change Password</h1>
                <p className="mt-1 text-sm text-slate-500">Use at least 8 characters for your new password.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(returnModalOrder)}
        onClose={() => setReturnModalOrder(null)}
        title={`Request Return — Order #${returnModalOrder?.order_id}`}
      >
        <form onSubmit={handleSubmitReturn} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Reason</label>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:outline-none"
            >
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Additional Comments
            </label>
            <textarea
              rows={3}
              value={returnComments}
              onChange={(e) => setReturnComments(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReturnModalOrder(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReturn}
              className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {submittingReturn ? 'Submitting...' : 'Submit Return'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
