import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Eye,
  EyeOff,
  FileText,
  Heart,
  Lock,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { api } from '../../lib/api';
import { SPRING_TAB } from '../../lib/animations';
import { formatDate, formatINR, formatPaymentMethod } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Drawer, Phone } from '@lucasmarkes/hairline/react';
import { SmartProductImage } from '../../components/ui/SmartProductImage';

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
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

const LINEAR_STEPS = ['Pending', 'Processing', 'Shipping', 'Delivered'];
const NON_LINEAR_STATUSES = ['cancelled', 'rejected', 'return processing', 'returned'];

function getStepIndex(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'pending') return 0;
  if (s === 'processing' || s === 'accepted') return 1;
  if (s === 'shipping' || s === 'out for delivery') return 2;
  if (s === 'delivered' || s === 'completed') return 3;
  return -1;
}

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'profile';
  const normalizedTab = rawTab === 'order-history' ? 'orders' : rawTab;

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loadingTab, setLoadingTab] = useState(false);

  const [returnModalOrder, setReturnModalOrder] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComments, setReturnComments] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [cancelReturnTarget, setCancelReturnTarget] = useState(null);
  const [cancellingReturn, setCancellingReturn] = useState(false);

  const wishlistIdsRef = useRef(new Set());
  wishlistIdsRef.current = new Set(wishlist.map((i) => i.product_id));

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
  }, [user]);

  const loadOrders = async () => {
    setLoadingTab(true);
    try {
      const [ordRes, retRes] = await Promise.all([
        api.get('/api/orders.php'),
        api.get('/api/returns.php').catch(() => ({ returns: [] })),
      ]);
      setOrders(ordRes.orders || []);
      setReturns(retRes.returns || []);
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
    if (normalizedTab === 'orders') loadOrders();
    if (normalizedTab === 'returns') loadReturns();
    if (normalizedTab === 'wishlist') loadWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedTab]);

  const activeReturnOrderIds = useMemo(() => {
    const ids = new Set();
    returns.forEach((r) => {
      const st = String(r.status || '').toLowerCase();
      if (!['cancelled', 'rejected'].includes(st)) {
        ids.add(Number(r.order_id));
      }
    });
    return ids;
  }, [returns]);

  const isProfileDirty =
    fullName !== (user?.full_name || '') ||
    phone !== (user?.phone_number || '') ||
    address !== (user?.address || '');

  const setTab = (id) => setSearchParams({ tab: id });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isProfileDirty) return;
    setSavingProfile(true);
    try {
      const res = await api.post('/api/user/profile.php', {
        action: 'update_profile',
        full_name: fullName,
        phone_number: phone,
        address,
      });
      setUser(res.user);
      showToast('Changes saved', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await api.post('/api/user/profile.php', {
        action: 'change_password',
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmPassword,
      });
      showToast('Password updated', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnModalOrder) return;
    setSubmittingReturn(true);
    try {
      await api.post('/api/returns.php', {
        action: 'submit_return',
        order_id: returnModalOrder.order_id,
        reason: returnReason,
        comments: returnComments,
      });
      showToast('Return request submitted', 'success');
      setReturnModalOrder(null);
      setReturnComments('');
      setTab('returns');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleConfirmCancelReturn = async () => {
    if (!cancelReturnTarget) return;
    setCancellingReturn(true);
    try {
      await api.post('/api/returns.php', {
        action: 'cancel_return',
        return_id: cancelReturnTarget.return_id,
      });
      showToast('Return request cancelled', 'info');
      setCancelReturnTarget(null);
      loadReturns();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancellingReturn(false);
    }
  };

  const handleRemoveWishlist = async (item) => {
    const productId = item.product_id;
    try {
      await api.post('/api/user/wishlist.php', { product_id: productId });
      setWishlist((prev) => prev.filter((i) => i.product_id !== productId));

      let undone = false;
      showToast(`Removed ${item.product_name}`, 'info', {
        duration: 5000,
        action: {
          label: 'Undo',
          onClick: async () => {
            if (undone || wishlistIdsRef.current.has(productId)) return;
            undone = true;
            try {
              await api.post('/api/user/wishlist.php', { product_id: productId });
              loadWishlist();
              showToast('Restored to wishlist', 'success');
            } catch (err) {
              showToast(err.message, 'error');
            }
          },
        },
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="bg-canvas py-8 lg:py-14">
      <div className="wrap">
        <div className="border-b border-line pb-5">
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-ink">
            Account
          </h1>
          <p className="mt-1 text-[14px] text-ink-muted">
            {user?.full_name} ({user?.email})
          </p>
        </div>

        {/* Mobile sticky horizontal segmented tabs */}
        <nav
          aria-label="Account sections"
          className="glass-chrome no-scrollbar sticky top-[76px] z-30 -mx-5 flex justify-between gap-0.5 overflow-x-auto border-b border-line px-4 py-2 sm:-mx-8 sm:justify-start sm:gap-1 sm:px-8 lg:hidden"
        >
          {TABS.map(({ id, label }) => {
            const active = normalizedTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-colors sm:px-4 sm:text-[14px] ${
                  active ? 'text-brand' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="profile-tab-mobile"
                    transition={SPRING_TAB}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-brand-soft"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
          {/* Desktop Left Rail */}
          <aside className="hidden h-fit lg:sticky lg:top-24 lg:block">
            <nav aria-label="Account navigation" className="space-y-1">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = normalizedTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3.5 text-[14px] font-medium transition-colors ${
                      active ? 'text-brand' : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="profile-tab-desktop"
                        transition={SPRING_TAB}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[10px] bg-brand-soft"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Tab Panel */}
          <section className="rounded-[18px] bg-surface p-6 sm:p-8">
            {normalizedTab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="max-w-xl space-y-5">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Profile</h2>
                  <p className="mt-1 text-[14px] text-ink-muted">
                    Update your contact information and default shipping address.
                  </p>
                </div>
                <div>
                  <label htmlFor="prof-name" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Full name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Email address
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="h-11 w-full rounded-[4px] border border-line bg-surface-sunk px-3.5 text-[14px] text-ink-muted"
                  />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Phone number
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-addr" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Default shipping address
                  </label>
                  <textarea
                    id="prof-addr"
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, city, state, PIN code"
                    className="w-full rounded-[4px] border border-line-strong bg-surface p-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile || !isProfileDirty}
                  className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save changes'}
                </button>
              </form>
            )}

            {normalizedTab === 'orders' && (
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Orders</h2>
                <p className="mt-1 text-[14px] text-ink-muted">
                  Track status, open invoices, or request a replacement.
                </p>

                {loadingTab ? (
                  <p className="py-10 text-[14px] text-ink-muted">Loading orders...</p>
                ) : orders.length === 0 ? (
                  <div className="mt-6 flex flex-col items-center rounded-[14px] bg-canvas py-12 text-center text-[14px] text-ink-muted">
                    <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty orders drawer" />
                    <p className="mt-2">
                      No orders yet.{' '}
                      <Link to="/products" className="font-semibold text-brand hover:underline">
                        Browse catalog
                      </Link>
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 divide-y divide-line border-t border-line">
                    {orders.map((ord) => {
                      const lowerStatus = String(ord.status || '').toLowerCase();
                      const nonLinear = NON_LINEAR_STATUSES.includes(lowerStatus);
                      const stepIdx = getStepIndex(ord.status);
                      const hasActiveReturn = activeReturnOrderIds.has(Number(ord.order_id));

                      return (
                        <article key={ord.order_id} className="py-6">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-[16px] font-semibold text-ink tabular-nums">
                                  Order #{ord.order_id}
                                </span>
                                <StatusBadge status={ord.status} />
                              </div>
                              <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
                                {formatDate(ord.order_date, true)}, {formatPaymentMethod(ord.payment_method)} ({ord.total_items} item{Number(ord.total_items) === 1 ? '' : 's'})
                              </p>
                              <p className="mt-1 text-[16px] font-semibold text-ink tabular-nums">
                                {formatINR(ord.total_amount)}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Link
                                to={`/orders/${ord.order_id}/invoice`}
                                className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
                              >
                                <FileText className="h-4 w-4" /> Invoice
                              </Link>
                              {lowerStatus === 'delivered' && !hasActiveReturn && (
                                <button
                                  type="button"
                                  onClick={() => setReturnModalOrder(ord)}
                                  className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-warn/30 bg-warn-soft px-4 text-[13px] font-medium text-warn hover:bg-warn/15"
                                >
                                  <RotateCcw className="h-4 w-4" /> Request return
                                </button>
                              )}
                              {hasActiveReturn && (
                                <Link
                                  to="/profile?tab=returns"
                                  className="inline-flex min-h-[44px] items-center rounded-full bg-surface-sunk px-4 text-[13px] font-medium text-ink-muted hover:text-ink"
                                >
                                  View return
                                </Link>
                              )}
                            </div>
                          </div>

                          {nonLinear ? (
                            <p className="mt-4 rounded-[8px] bg-canvas px-3.5 py-2.5 text-[13px] text-ink-muted">
                              Status: <strong className="text-ink">{ord.status}</strong>. See the
                              invoice or Returns tab for full details.
                            </p>
                          ) : (
                            <div className="mt-5 grid grid-cols-4 gap-2" aria-label="Order progress">
                              {LINEAR_STEPS.map((label, idx) => {
                                const done = idx <= stepIdx;
                                return (
                                  <div key={label}>
                                    <div
                                      className={`h-1 w-full rounded-full ${
                                        done ? 'bg-brand' : 'bg-surface-sunk'
                                      }`}
                                    />
                                    <p
                                      className={`mt-1.5 text-[12px] font-medium ${
                                        done ? 'text-ink' : 'text-ink-subtle'
                                      }`}
                                    >
                                      {label}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {normalizedTab === 'returns' && (
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Returns</h2>
                <p className="mt-1 text-[14px] text-ink-muted">
                  Review your replacement and return claims.
                </p>

                {loadingTab ? (
                  <p className="py-10 text-[14px] text-ink-muted">Loading returns...</p>
                ) : returns.length === 0 ? (
                  <div className="mt-6 flex flex-col items-center rounded-[14px] bg-canvas py-12 text-center text-[14px] text-ink-muted">
                    <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty returns drawer" />
                    <p className="mt-2">No return requests submitted.</p>
                  </div>
                ) : (
                  <div className="mt-6 divide-y divide-line border-t border-line">
                    {returns.map((ret) => (
                      <article
                        key={ret.return_id}
                        className="flex flex-col justify-between gap-4 py-6 sm:flex-row sm:items-start"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-[15px] font-semibold text-ink tabular-nums">
                              Return #{ret.return_id} (Order #{ret.order_id})
                            </span>
                            <StatusBadge status={ret.status} />
                          </div>
                          <p className="text-[14px] font-medium text-ink">{ret.reason}</p>
                          {ret.comments && <p className="text-[13px] text-ink-muted">{ret.comments}</p>}
                          {ret.admin_notes && (
                            <p className="mt-1 rounded-[8px] bg-canvas px-3 py-2 text-[13px] text-ink-muted">
                              <strong className="text-ink">Store note:</strong> {ret.admin_notes}
                            </p>
                          )}
                          <p className="text-[12px] text-ink-subtle tabular-nums">
                            Submitted {formatDate(ret.created_at, true)}
                          </p>
                        </div>
                        {ret.status === 'Requested' && (
                          <button
                            type="button"
                            onClick={() => setCancelReturnTarget(ret)}
                            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border border-danger/30 px-4 text-[13px] font-medium text-danger hover:bg-danger-soft"
                          >
                            Cancel request
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {normalizedTab === 'wishlist' && (
              <div>
                <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Wishlist</h2>
                <p className="mt-1 text-[14px] text-ink-muted">Saved devices for later.</p>

                {loadingTab ? (
                  <p className="py-10 text-[14px] text-ink-muted">Loading wishlist...</p>
                ) : wishlist.length === 0 ? (
                  <div className="mt-6 flex flex-col items-center rounded-[14px] bg-canvas py-12 text-center text-[14px] text-ink-muted">
                    <Phone className="hairline-on-canvas w-36" intensity={0.55} label="Saved devices placeholder" />
                    <p className="mt-2">Your wishlist is empty.</p>
                  </div>
                ) : (
                  <ul className="mt-6 divide-y divide-line border-t border-line">
                    {wishlist.map((item) => (
                      <li key={item.wishlist_item_id} className="flex items-center gap-4 py-4">
                        <Link
                          to={`/products/${item.product_id}`}
                          className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface ring-1 ring-black/[0.06]"
                        >
                          {item.image_src ? (
                            <SmartProductImage
                              src={item.image_src}
                              alt={item.product_name}
                              paddingClass="p-2"
                            />
                          ) : (
                            <Smartphone className="h-7 w-7 text-ink-muted/50" />
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          {item.brand_name && (
                            <p className="text-[12px] text-ink-muted">{item.brand_name}</p>
                          )}
                          <Link
                            to={`/products/${item.product_id}`}
                            className="block truncate text-[15px] font-semibold text-ink hover:text-brand"
                          >
                            {item.product_name}
                          </Link>
                          <p className="mt-0.5 text-[14px] font-semibold text-ink tabular-nums">
                            {formatINR(item.starting_price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/products/${item.product_id}`}
                            className="btn-press hidden min-h-[44px] items-center rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk sm:inline-flex"
                          >
                            View device
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRemoveWishlist(item)}
                            aria-label={`Remove ${item.product_name} from wishlist`}
                            className="btn-press flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-[18px] w-[18px]" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {normalizedTab === 'security' && (
              <form onSubmit={handleChangePassword} noValidate className="max-w-md space-y-4">
                <div>
                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Password</h2>
                  <p className="mt-1 text-[14px] text-ink-muted">
                    Use at least 8 characters for your new password.
                  </p>
                </div>

                {pwError && (
                  <p role="alert" className="rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger">
                    {pwError}
                  </p>
                )}

                <div>
                  <label htmlFor="pw-current" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Current password
                  </label>
                  <div className="relative">
                    <input
                      id="pw-current"
                      type={showCurrentPw ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-3.5 pr-12 text-[14px] focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                      className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
                    >
                      {showCurrentPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="pw-new" className="mb-1.5 block text-[13px] font-medium text-ink">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="pw-new"
                      type={showNewPw ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-3.5 pr-12 text-[14px] focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                      className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
                    >
                      {showNewPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="pw-confirm" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Confirm new password
                  </label>
                  <input
                    id="pw-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] focus:border-brand focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPw}
                  className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {savingPw ? 'Updating...' : 'Update password'}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>

      <Modal
        open={Boolean(returnModalOrder)}
        onClose={() => setReturnModalOrder(null)}
        title={`Request return (Order #${returnModalOrder?.order_id})`}
      >
        <form onSubmit={handleSubmitReturn} className="space-y-4">
          <div>
            <label htmlFor="ret-reason" className="mb-1.5 block text-[13px] font-medium text-ink">
              Reason
            </label>
            <select
              id="ret-reason"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            >
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ret-comments" className="mb-1.5 block text-[13px] font-medium text-ink">
              Additional details
            </label>
            <textarea
              id="ret-comments"
              rows={3}
              value={returnComments}
              onChange={(e) => setReturnComments(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full rounded-[4px] border border-line-strong bg-surface p-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setReturnModalOrder(null)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReturn}
              className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {submittingReturn ? 'Submitting...' : 'Submit request'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(cancelReturnTarget)}
        onClose={() => setCancelReturnTarget(null)}
        onConfirm={handleConfirmCancelReturn}
        title={`Cancel return #${cancelReturnTarget?.return_id}?`}
        description="This closes your return claim for this order. You can submit a new request later while the order remains eligible."
        confirmLabel="Cancel return"
        cancelLabel="Keep request"
        tone="danger"
        busy={cancellingReturn}
      />
    </div>
  );
}
