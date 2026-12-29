import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Heart,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone as PhoneIcon,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react';
import { Drawer, Phone } from '@lucasmarkes/hairline/react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { GstInvoicesPanel } from '@/features/account/GstInvoicesPanel';
import { WarrantySupportPanel } from '@/features/account/WarrantySupportPanel';
import { AddressesPanel } from '@/features/account/SavedAddressesPanel';
import { NotificationsPanel } from '@/features/account/NotificationsPanel';

const WORKSPACE_PILLS = [
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'returns', label: 'Returns', icon: RotateCcw },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'warranty', label: 'Warranty', icon: ShieldCheck },
  { id: 'gst', label: 'GST', title: 'GST & Invoices', icon: FileText },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'security', label: 'Password', icon: Lock },
];

const ORDER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'In progress' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'closed', label: 'Cancelled / Returned' },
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

function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getMemberSince(createdAt) {
  if (!createdAt) return '';
  const dt = new Date(createdAt);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

function getPasswordChecks(pw) {
  return [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'Upper and lowercase letters', ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw) },
    { label: 'Contains a number', ok: /\d/.test(pw) },
    { label: 'Contains a symbol', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

function CopyButton({ value, label, onCopied }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      onCopied?.(label);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="btn-press flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[#30D158]" strokeWidth={2.2} />
      ) : (
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
    </button>
  );
}

export function ProfilePage() {
  const { user, setUser, refreshSession, logout, isStaff, isAdmin, roleName } = useAuth();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const reduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab') || 'orders';
  const normalizedTab = (() => {
    if (rawTab === 'order-history' || rawTab === 'profile') return 'orders';
    if (rawTab === 'password') return 'security';
    return WORKSPACE_PILLS.some((p) => p.id === rawTab) ? rawTab : 'orders';
  })();

  // Data state (fetched concurrently once on mount for live counts & spend ledger)
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Orders filter & search
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderQuery, setOrderQuery] = useState('');

  // Inline card editing (triggered from left profile card or old ?tab=profile link)
  const [editing, setEditing] = useState(rawTab === 'profile');
  const [editFocusField, setEditFocusField] = useState('name');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // OTP verification modal
  const [otpModal, setOtpModal] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpError, setOtpError] = useState('');

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // Returns modals
  const [returnModalOrder, setReturnModalOrder] = useState(null);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [returnComments, setReturnComments] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [cancelReturnTarget, setCancelReturnTarget] = useState(null);
  const [cancellingReturn, setCancellingReturn] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const editNameRef = useRef(null);
  const editPhoneRef = useRef(null);
  const editAddrRef = useRef(null);
  const wishlistIdsRef = useRef(new Set());
  wishlistIdsRef.current = new Set(wishlist.map((i) => i.product_id));

  useEffect(() => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
  }, [user]);

  useEffect(() => {
    if (!editing) return undefined;
    const raf = requestAnimationFrame(() => {
      if (editFocusField === 'phone') editPhoneRef.current?.focus();
      else if (editFocusField === 'address') editAddrRef.current?.focus();
      else editNameRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [editing, editFocusField]);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = window.setInterval(() => {
      setOtpCooldown((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  const loadAccountData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordRes, retRes, wishRes] = await Promise.all([
        api.get('/api/orders.php').catch(() => ({ orders: [] })),
        api.get('/api/returns.php').catch(() => ({ returns: [] })),
        api.get('/api/user/wishlist.php').catch(() => ({ items: [] })),
      ]);
      setOrders(ordRes.orders || []);
      setReturns(retRes.returns || []);
      setWishlist(wishRes.items || []);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const reloadWishlist = useCallback(async () => {
    try {
      const res = await api.get('/api/user/wishlist.php');
      setWishlist(res.items || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  const reloadReturns = useCallback(async () => {
    try {
      const res = await api.get('/api/returns.php');
      setReturns(res.returns || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  const setTab = (id) => setSearchParams({ tab: id });

  const openEditProfile = (focusField = 'name') => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
    setEditFocusField(focusField);
    setEditing(true);
  };

  const cancelEditProfile = () => {
    setFullName(user?.full_name || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
    setEditing(false);
  };

  const sendOtp = async (channel) => {
    setOtpError('');
    setOtpSending(true);
    try {
      const res = await api.post('/api/auth/otp.php', { action: 'send', channel });
      if (res.already_verified) {
        showToast(`${channel === 'email' ? 'Email' : 'Phone'} is already verified.`, 'info');
        await refreshSession();
        return;
      }
      setOtpCode('');
      setOtpCooldown(Number(res.cooldown_seconds) || 45);
      setOtpModal({
        channel,
        target: res.target || (channel === 'email' ? user?.email : user?.phone_number),
        debugOtp: res.debug_otp || null,
      });
      showToast(res.message || 'Verification code sent.', 'success');
    } catch (err) {
      setOtpError(err.message);
      showToast(err.message, 'error');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpModal) return;
    setOtpError('');
    setOtpVerifying(true);
    try {
      await api.post('/api/auth/otp.php', {
        action: 'verify',
        channel: otpModal.channel,
        code: otpCode.trim(),
      });
      showToast(`${otpModal.channel === 'email' ? 'Email' : 'Phone'} verified`, 'success');
      setOtpModal(null);
      setOtpCode('');
      await refreshSession();
    } catch (err) {
      setOtpError(err.message);
    } finally {
      setOtpVerifying(false);
    }
  };

  const isProfileDirty =
    fullName !== (user?.full_name || '') ||
    phone !== (user?.phone_number || '') ||
    address !== (user?.address || '');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isProfileDirty) {
      setEditing(false);
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.post('/api/user/profile.php', {
        action: 'update_profile',
        full_name: fullName,
        phone_number: phone,
        address,
      });
      setUser(res.user);
      setEditing(false);
      showToast('Profile updated', 'success');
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
      await reloadReturns();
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
      await reloadReturns();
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
              await reloadWishlist();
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

  const handleExportData = () => {
    const snapshot = {
      exported_at: new Date().toISOString(),
      account: {
        full_name: user?.full_name || '',
        email: user?.email || '',
        email_verified: Boolean(user?.email_verified),
        phone_number: user?.phone_number || '',
        phone_verified: Boolean(user?.phone_verified),
        address: user?.address || '',
        role: roleName || 'Customer',
        member_since: user?.created_at || null,
      },
      orders,
      returns,
      wishlist: wishlist.map((w) => ({
        product_id: w.product_id,
        product_name: w.product_name,
        brand_name: w.brand_name,
        starting_price: w.starting_price,
      })),
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `silo-account-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Account data exported', 'success');
  };

  const handleSignOut = async () => {
    setSignOutOpen(false);
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  const activeReturnOrderIds = useMemo(() => {
    const ids = new Set();
    returns.forEach((r) => {
      const st = String(r.status || '').toLowerCase();
      if (!['cancelled', 'rejected'].includes(st)) ids.add(Number(r.order_id));
    });
    return ids;
  }, [returns]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      const s = String(ord.status || '').toLowerCase();
      if (orderFilter === 'active' && ['delivered', 'completed', 'cancelled', 'rejected', 'returned'].includes(s)) {
        return false;
      }
      if (orderFilter === 'delivered' && !['delivered', 'completed'].includes(s)) return false;
      if (orderFilter === 'closed' && !['cancelled', 'rejected', 'return processing', 'returned'].includes(s)) {
        return false;
      }
      if (q) {
        const matchId = String(ord.order_id).includes(q);
        const matchPay = String(formatPaymentMethod(ord.payment_method)).toLowerCase().includes(q);
        const matchStatus = s.includes(q);
        if (!matchId && !matchPay && !matchStatus) return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderQuery]);

  const lifetimeSpend = useMemo(
    () =>
      orders.reduce((sum, ord) => {
        const s = String(ord.status || '').toLowerCase();
        if (s === 'cancelled' || s === 'rejected' || s === 'returned') return sum;
        return sum + (Number(ord.total_amount) || 0);
      }, 0),
    [orders]
  );

  // Real profile readiness checklist (drives subtle completion meter inside left card)
  const readiness = useMemo(() => {
    const items = [
      { key: 'name', done: Boolean(user?.full_name?.trim()), label: 'Full name', action: () => openEditProfile('name') },
      { key: 'email', done: Boolean(user?.email_verified), label: 'Verify email', action: () => sendOtp('email') },
      {
        key: 'phone',
        done: Boolean(user?.phone_number && user?.phone_verified),
        label: user?.phone_number ? 'Verify phone' : 'Add phone number',
        action: () => (user?.phone_number ? sendOtp('phone') : openEditProfile('phone')),
      },
      { key: 'addr', done: Boolean(user?.address?.trim()), label: 'Add shipping address', action: () => openEditProfile('address') },
    ];
    const doneCount = items.filter((i) => i.done).length;
    return {
      items,
      nextStep: items.find((i) => !i.done) || null,
      pct: Math.round((doneCount / items.length) * 100),
      doneCount,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const pwChecks = useMemo(() => getPasswordChecks(newPassword), [newPassword]);
  const pwScore = pwChecks.filter((c) => c.ok).length;

  const pillCounts = {
    orders: orders.length,
    returns: returns.length,
    wishlist: wishlist.length,
  };

  const initials = getInitials(user?.full_name);
  const memberSince = getMemberSince(user?.created_at);

  return (
    <div className="min-h-[calc(100svh-4rem)] bg-canvas py-5 sm:py-7 lg:py-8">
      <div className="wrap">
        <h1 className="sr-only">Account</h1>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[420px_1fr] lg:gap-8 xl:grid-cols-[460px_1fr]">
          {/* LEFT COLUMN — Monolithic Obsidian Identity Card */}
          <aside className="lg:sticky lg:top-6">
            <div
              className={`overflow-hidden rounded-[26px] bg-obsidian text-white shadow-[0_24px_60px_-28px_rgba(0,0,0,0.45)] transition-shadow duration-300 ${
                editing ? 'ring-1 ring-white/30' : 'ring-1 ring-white/10'
              }`}
            >
              {/* Identity header + inline-editable contact dossier */}
              <form
                onSubmit={handleSaveProfile}
                onKeyDown={(e) => {
                  if (editing && e.key === 'Escape') {
                    e.preventDefault();
                    cancelEditProfile();
                  }
                }}
              >
                <div className="relative p-5 pb-4 sm:px-6 sm:pt-5.5 sm:pb-4.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-white/[0.08] ring-1 ring-white/20">
                      {initials ? (
                        <span className="font-display text-[17px] font-semibold tracking-[-0.03em] text-white">
                          {initials}
                        </span>
                      ) : (
                        <User className="h-6 w-6 text-white/85" strokeWidth={1.6} aria-hidden="true" />
                      )}
                      <span
                        title={readiness.pct === 100 ? 'Verified account' : 'Verification incomplete'}
                        className={`absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full ring-2 ring-obsidian ${
                          readiness.pct === 100 ? 'bg-[#30D158]' : 'bg-white/25'
                        }`}
                      >
                        {readiness.pct === 100 ? (
                          <Check className="h-2.5 w-2.5 text-obsidian" strokeWidth={2.75} aria-hidden="true" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        )}
                      </span>
                    </div>

                    {editing ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={cancelEditProfile}
                          disabled={savingProfile}
                          className="btn-press inline-flex min-h-9 items-center rounded-full border border-white/18 px-3 text-[12.5px] font-medium text-white/80 transition-colors hover:border-white/35 hover:text-white disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingProfile || !isProfileDirty}
                          className="btn-press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-obsidian transition-colors hover:bg-white/90 disabled:opacity-40"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                          <span>{savingProfile ? 'Saving...' : 'Save'}</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditProfile('name')}
                        className="btn-press inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/18 bg-white/[0.06] px-3 text-[12.5px] font-medium text-white/90 transition-colors hover:border-white/35 hover:bg-white/[0.12] hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  <div className="mt-3.5">
                    {editing ? (
                      <div>
                        <label htmlFor="prof-inline-name" className="mb-1.5 block text-[11.5px] font-medium text-white/55">
                          Full name
                        </label>
                        <input
                          ref={editNameRef}
                          id="prof-inline-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your full name"
                          className="font-display h-11 w-full rounded-[12px] border border-white/20 bg-white/[0.08] px-3.5 text-[18px] font-semibold tracking-[-0.02em] text-white placeholder:text-white/35 transition-colors focus:border-white/55 focus:bg-white/[0.11] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <h2 className="font-display text-[22px] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
                        {user?.full_name || 'Your account'}
                      </h2>
                    )}
                    <p className="mt-1.5 text-[12.5px] text-white/55">
                      {roleName || 'Customer'}
                      {memberSince ? `, member since ${memberSince}` : ''}
                    </p>
                  </div>
                </div>

                {/* Contact & shipping dossier */}
                <div className="divide-y divide-white/[0.09] border-t border-white/[0.09] px-5 sm:px-6">
                  {/* Email */}
                  <div className="flex items-start justify-between gap-2 py-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-white/45" strokeWidth={1.7} aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12px] font-medium text-white/50">Email</p>
                          {user?.email_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#30D158]/15 px-2 py-0.5 text-[10.5px] font-semibold text-[#5EE482]">
                              <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={otpSending}
                              onClick={() => sendOtp('email')}
                              className="text-[11px] font-semibold text-[#6EB4FF] hover:underline disabled:opacity-50"
                            >
                              Verify
                            </button>
                          )}
                          {editing && <span className="text-[11px] text-white/40">Read-only</span>}
                        </div>
                        <p className="mt-0.5 truncate text-[13.5px] font-medium text-white/95">
                          {user?.email || '—'}
                        </p>
                      </div>
                    </div>
                    {!editing && (
                      <CopyButton
                        value={user?.email}
                        label="email"
                        onCopied={() => showToast('Email copied', 'info')}
                      />
                    )}
                  </div>

                  {/* Phone number */}
                  <div className="flex items-start justify-between gap-2 py-3">
                    <div className={`flex min-w-0 items-start gap-3 ${editing ? 'w-full' : ''}`}>
                      <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-white/45" strokeWidth={1.7} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {editing ? (
                            <label htmlFor="prof-inline-phone" className="text-[12px] font-medium text-white/55">
                              Phone number
                            </label>
                          ) : (
                            <p className="text-[12px] font-medium text-white/50">Phone</p>
                          )}
                          {!editing && user?.phone_number ? (
                            user?.phone_verified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#30D158]/15 px-2 py-0.5 text-[10.5px] font-semibold text-[#5EE482]">
                                <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={otpSending}
                                onClick={() => sendOtp('phone')}
                                className="text-[11px] font-semibold text-[#6EB4FF] hover:underline disabled:opacity-50"
                              >
                                Verify
                              </button>
                            )
                          ) : null}
                        </div>
                        {editing ? (
                          <>
                            <input
                              ref={editPhoneRef}
                              id="prof-inline-phone"
                              type="tel"
                              inputMode="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="9876543210"
                              className="mt-1.5 h-10 w-full rounded-[10px] border border-white/18 bg-white/[0.08] px-3 text-[13.5px] font-medium text-white tabular-nums placeholder:text-white/35 transition-colors focus:border-white/55 focus:bg-white/[0.11] focus:outline-none"
                            />
                            {phone.trim() !== (user?.phone_number || '').trim() && user?.phone_verified ? (
                              <p className="mt-1.5 text-[11.5px] leading-snug text-[#FFD60A]">
                                Changing your phone number requires re-verification via OTP.
                              </p>
                            ) : null}
                          </>
                        ) : user?.phone_number ? (
                          <p className="mt-0.5 text-[13.5px] font-medium text-white/95 tabular-nums">
                            {user.phone_number}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditProfile('phone')}
                            className="mt-0.5 text-[13px] font-medium text-[#6EB4FF] hover:underline"
                          >
                            Add phone number
                          </button>
                        )}
                      </div>
                    </div>
                    {!editing && user?.phone_number ? (
                      <CopyButton
                        value={user.phone_number}
                        label="phone number"
                        onCopied={() => showToast('Phone number copied', 'info')}
                      />
                    ) : null}
                  </div>

                  {/* Shipping address */}
                  <div className="flex items-start justify-between gap-2 py-3">
                    <div className={`flex min-w-0 items-start gap-3 ${editing ? 'w-full' : ''}`}>
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/45" strokeWidth={1.7} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        {editing ? (
                          <>
                            <label htmlFor="prof-inline-addr" className="text-[12px] font-medium text-white/55">
                              Shipping address
                            </label>
                            <textarea
                              ref={editAddrRef}
                              id="prof-inline-addr"
                              rows={3}
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                              placeholder="Street, city, state, PIN code"
                              className="mt-1.5 w-full resize-none rounded-[10px] border border-white/18 bg-white/[0.08] p-3 text-[13.5px] leading-relaxed text-white placeholder:text-white/35 transition-colors focus:border-white/55 focus:bg-white/[0.11] focus:outline-none"
                            />
                            <p className="mt-1.5 text-[11px] text-white/45">
                              Press Save above to update, or Esc to cancel.
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-[12px] font-medium text-white/50">Shipping address</p>
                            {user?.address?.trim() ? (
                              <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-relaxed text-white/90">
                                {user.address}
                              </p>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditProfile('address')}
                                className="mt-0.5 text-[13px] font-medium text-[#6EB4FF] hover:underline"
                              >
                                Add default address
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {!editing && user?.address?.trim() ? (
                      <CopyButton
                        value={user.address}
                        label="address"
                        onCopied={() => showToast('Address copied', 'info')}
                      />
                    ) : null}
                  </div>
                </div>
              </form>

              {/* Live metrics strip */}
              <div className="grid grid-cols-3 divide-x divide-white/[0.09] border-t border-white/[0.09]">
                {[
                  { id: 'orders', label: 'Orders', val: orders.length },
                  { id: 'returns', label: 'Returns', val: returns.length },
                  { id: 'wishlist', label: 'Saved', val: wishlist.length },
                ].map((stat) => (
                  <button
                    key={stat.id}
                    type="button"
                    onClick={() => setTab(stat.id)}
                    className="btn-press flex flex-col items-center py-3 transition-colors hover:bg-white/[0.04]"
                  >
                    <span className="font-display text-[19px] font-semibold tracking-[-0.03em] text-white tabular-nums">
                      {loadingData ? '—' : stat.val}
                    </span>
                    <span className="mt-0.5 text-[11px] text-white/50">{stat.label}</span>
                  </button>
                ))}
              </div>

              {/* Profile readiness bar */}
              <div className="border-t border-white/[0.09] px-5 py-3.5 sm:px-6">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-medium text-white/60">Account completeness</span>
                  <span className="font-semibold text-white tabular-nums">{readiness.pct}%</span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full w-full origin-left rounded-full bg-white transition-transform duration-500 ease-out"
                    style={{ transform: `scaleX(${readiness.pct / 100})` }}
                  />
                </div>
                {readiness.nextStep ? (
                  <button
                    type="button"
                    onClick={readiness.nextStep.action}
                    className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#6EB4FF] hover:underline"
                  >
                    <span>Next: {readiness.nextStep.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <p className="mt-1.5 text-[12px] text-[#5EE482]">
                    All contact and delivery details verified.
                  </p>
                )}

                {lifetimeSpend > 0 && (
                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.09] pt-2.5 text-[12.5px]">
                    <span className="text-white/50">Total order value</span>
                    <span className="font-semibold text-white tabular-nums">
                      {formatINR(lifetimeSpend)}
                    </span>
                  </div>
                )}
              </div>

              {/* Utility actions */}
              <div className="space-y-0.5 border-t border-white/[0.09] p-2.5">
                {(isStaff || isAdmin) && (
                  <Link
                    to="/admin"
                    className="flex min-h-9.5 items-center justify-between rounded-[12px] px-3.5 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/[0.07] hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-white/55" strokeWidth={1.75} aria-hidden="true" />
                      Admin console
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-white/45" aria-hidden="true" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleExportData}
                  className="flex min-h-9.5 w-full items-center justify-between rounded-[12px] px-3.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Download className="h-4 w-4 text-white/50" strokeWidth={1.75} aria-hidden="true" />
                    Export account data
                  </span>
                  <span className="text-[11px] text-white/40">JSON</span>
                </button>
                <Link
                  to="/cart"
                  className="flex min-h-9.5 items-center justify-between rounded-[12px] px-3.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShoppingBag className="h-4 w-4 text-white/50" strokeWidth={1.75} aria-hidden="true" />
                    Open shopping bag
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-white/45" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSignOutOpen(true)}
                  className="flex min-h-9.5 w-full items-center gap-2.5 rounded-[12px] px-3.5 text-[13px] font-medium text-[#FF6961] transition-colors hover:bg-[#FF453A]/12"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN — Segmented Pill Switcher + Rich Panels */}
          <div className="min-w-0 space-y-5">
            {/* Pill Bar — 1 crisp edge-to-edge row on >=1380px, balanced 4+4 grid on tablet/laptop, swipeable on mobile */}
            <div className="overflow-hidden rounded-[24px] bg-surface p-1.5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.1)] ring-1 ring-black/[0.06] min-[1380px]:rounded-full">
              <div
                role="tablist"
                aria-label="Account sections"
                className="no-scrollbar flex w-full items-center gap-1 overflow-x-auto sm:max-[1379px]:grid sm:max-[1379px]:grid-cols-4 sm:overflow-visible min-[1380px]:flex-nowrap min-[1380px]:justify-between min-[1380px]:gap-0.5"
              >
                {WORKSPACE_PILLS.map(({ id, label, title, icon: Icon }) => {
                  const active = normalizedTab === id;
                  const count = pillCounts[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      title={title || label}
                      aria-selected={active}
                      onClick={() => setTab(id)}
                      className={`btn-press relative inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium transition-colors 2xl:px-3.5 2xl:text-[13px] ${
                        active ? 'text-white' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="profile-pill-active"
                          transition={reduceMotion ? { duration: 0.12 } : SPRING_GLASS_BOUNCE}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-obsidian"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      <span className="relative z-10">{label}</span>
                      {count !== undefined && count > 0 && (
                        <span
                          className={`relative z-10 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10.5px] font-semibold tabular-nums ${
                            active ? 'bg-white/18 text-white' : 'bg-surface-sunk text-ink-muted'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Workspace Surface */}
            <section className="overflow-hidden rounded-[28px] bg-surface shadow-[0_10px_32px_-20px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.06]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={normalizedTab}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: reduceMotion ? 0.12 : 0.24, ease: EASE_OUT }}
                  className="p-6 sm:p-8"
                >
                  {/* ORDERS */}
                  {normalizedTab === 'orders' && (
                    <div>
                      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
                            Orders
                          </h2>
                          <p className="mt-1 text-[14px] text-ink-muted">
                            Track fulfillment, download GST invoices, or initiate replacements.
                          </p>
                        </div>

                        {orders.length > 0 && (
                          <div className="relative w-full sm:w-56">
                            <Search
                              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <input
                              type="search"
                              value={orderQuery}
                              onChange={(e) => setOrderQuery(e.target.value)}
                              placeholder="Order # or status"
                              aria-label="Search orders"
                              className="h-10 w-full rounded-full border border-line-strong bg-canvas/70 pl-9.5 pr-4 text-[13px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-surface focus:outline-none"
                            />
                          </div>
                        )}
                      </div>

                      {orders.length > 0 && (
                        <div className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
                          {ORDER_FILTERS.map((f) => {
                            const selected = orderFilter === f.id;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => setOrderFilter(f.id)}
                                className={`btn-press min-h-8.5 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
                                  selected
                                    ? 'bg-obsidian text-white'
                                    : 'bg-canvas text-ink-muted hover:text-ink'
                                }`}
                              >
                                {f.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {loadingData ? (
                        <div className="mt-6 space-y-4">
                          {[1, 2].map((n) => (
                            <div key={n} className="h-28 animate-pulse rounded-[20px] bg-canvas" />
                          ))}
                        </div>
                      ) : orders.length === 0 ? (
                        <div className="mt-8 flex flex-col items-center rounded-[22px] bg-canvas py-14 text-center">
                          <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty orders drawer" />
                          <p className="mt-3 text-[16px] font-semibold text-ink">No orders yet</p>
                          <p className="mt-1 max-w-[34ch] text-[14px] text-ink-muted">
                            Your confirmed devices, GST invoices, and tracking progress will appear here.
                          </p>
                          <Link
                            to="/products"
                            className="btn-press mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-obsidian px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
                          >
                            <span>Explore catalog</span>
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      ) : filteredOrders.length === 0 ? (
                        <div className="mt-8 rounded-[20px] bg-canvas px-6 py-12 text-center">
                          <p className="text-[14px] text-ink-muted">No orders match that filter.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setOrderFilter('all');
                              setOrderQuery('');
                            }}
                            className="mt-3 text-[13px] font-semibold text-brand hover:underline"
                          >
                            Clear filters
                          </button>
                        </div>
                      ) : (
                        <div className="mt-6 divide-y divide-line">
                          {filteredOrders.map((ord) => {
                            const lowerStatus = String(ord.status || '').toLowerCase();
                            const nonLinear = NON_LINEAR_STATUSES.includes(lowerStatus);
                            const stepIdx = getStepIndex(ord.status);
                            const hasActiveReturn = activeReturnOrderIds.has(Number(ord.order_id));

                            return (
                              <article key={ord.order_id} className="py-6 first:pt-2 last:pb-1">
                                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
                                        Order #{ord.order_id}
                                      </span>
                                      <StatusBadge status={ord.status} />
                                    </div>
                                    <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
                                      {formatDate(ord.order_date, true)} · {formatPaymentMethod(ord.payment_method)} · {ord.total_items} item{Number(ord.total_items) === 1 ? '' : 's'}
                                    </p>
                                    <p className="mt-2 font-display text-[20px] font-semibold tracking-[-0.025em] text-ink tabular-nums">
                                      {formatINR(ord.total_amount)}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                      to={`/orders/${ord.order_id}/invoice`}
                                      className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-canvas"
                                    >
                                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Invoice</span>
                                    </Link>
                                    {lowerStatus === 'delivered' && !hasActiveReturn && (
                                      <button
                                        type="button"
                                        onClick={() => setReturnModalOrder(ord)}
                                        className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-warn/30 bg-warn-soft px-4 text-[13px] font-medium text-warn hover:bg-warn/15"
                                      >
                                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span>Request return</span>
                                      </button>
                                    )}
                                    {hasActiveReturn && (
                                      <button
                                        type="button"
                                        onClick={() => setTab('returns')}
                                        className="btn-press inline-flex min-h-10 items-center rounded-full bg-surface-sunk px-4 text-[13px] font-medium text-ink hover:bg-line-strong/30"
                                      >
                                        View return
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {nonLinear ? (
                                  <p className="mt-4 rounded-[14px] bg-canvas px-4 py-3 text-[13px] text-ink-muted">
                                    Status: <strong className="text-ink">{ord.status}</strong>. Check the invoice or Returns tab for full details.
                                  </p>
                                ) : (
                                  <div className="mt-5 grid grid-cols-4 gap-2.5" aria-label="Order progress">
                                    {LINEAR_STEPS.map((label, idx) => {
                                      const done = idx <= stepIdx;
                                      return (
                                        <div key={label}>
                                          <div
                                            className={`h-1.5 w-full rounded-full ${
                                              done ? 'bg-obsidian' : 'bg-surface-sunk'
                                            }`}
                                          />
                                          <p
                                            className={`mt-2 text-[12px] font-medium ${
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

                  {/* RETURNS */}
                  {normalizedTab === 'returns' && (
                    <div>
                      <div className="border-b border-line pb-6">
                        <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
                          Returns
                        </h2>
                        <p className="mt-1 text-[14px] text-ink-muted">
                          Review active replacement claims, pickup updates, and store notes.
                        </p>
                      </div>

                      {loadingData ? (
                        <div className="mt-6 h-28 animate-pulse rounded-[20px] bg-canvas" />
                      ) : returns.length === 0 ? (
                        <div className="mt-8 flex flex-col items-center rounded-[22px] bg-canvas py-14 text-center">
                          <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty returns drawer" />
                          <p className="mt-3 text-[16px] font-semibold text-ink">No return claims</p>
                          <p className="mt-1 max-w-[36ch] text-[14px] text-ink-muted">
                            Delivered orders are eligible for a 7-day replacement claim directly from your Orders tab.
                          </p>
                          <Link
                            to="/policies#returns"
                            className="btn-press mt-6 inline-flex min-h-10.5 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-5 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <span>Read return policy</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      ) : (
                        <div className="mt-6 divide-y divide-line">
                          {returns.map((ret) => (
                            <article
                              key={ret.return_id}
                              className="flex flex-col justify-between gap-4 py-6 first:pt-2 last:pb-1 sm:flex-row sm:items-start"
                            >
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="font-display text-[16px] font-semibold text-ink tabular-nums">
                                    Return #{ret.return_id} (Order #{ret.order_id})
                                  </span>
                                  <StatusBadge status={ret.status} />
                                </div>
                                <p className="text-[14px] font-medium text-ink">{ret.reason}</p>
                                {ret.comments && <p className="text-[13.5px] text-ink-muted">{ret.comments}</p>}
                                {ret.admin_notes && (
                                  <p className="mt-2 rounded-[14px] bg-canvas px-4 py-2.5 text-[13px] text-ink-muted">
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
                                  className="btn-press inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-danger/30 px-4 text-[13px] font-medium text-danger hover:bg-danger-soft"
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

                  {/* WISHLIST */}
                  {normalizedTab === 'wishlist' && (
                    <div>
                      <div className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
                            Wishlist
                          </h2>
                          <p className="mt-1 text-[14px] text-ink-muted">
                            Saved devices ready when you are.
                          </p>
                        </div>
                        <Link
                          to="/products"
                          className="btn-press inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink hover:bg-canvas"
                        >
                          <span>Browse catalog</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>

                      {loadingData ? (
                        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {[1, 2].map((n) => (
                            <div key={n} className="h-28 animate-pulse rounded-[20px] bg-canvas" />
                          ))}
                        </div>
                      ) : wishlist.length === 0 ? (
                        <div className="mt-8 flex flex-col items-center rounded-[22px] bg-canvas py-14 text-center">
                          <Phone className="hairline-on-canvas w-36" intensity={0.55} label="Saved devices placeholder" />
                          <p className="mt-3 text-[16px] font-semibold text-ink">Your wishlist is empty</p>
                          <p className="mt-1 max-w-[34ch] text-[14px] text-ink-muted">
                            Tap the heart icon on any device to keep it saved here across sessions.
                          </p>
                        </div>
                      ) : (
                        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {wishlist.map((item) => (
                            <li
                              key={item.wishlist_item_id}
                              className="group flex items-center gap-4 rounded-[20px] bg-canvas/70 p-3.5 ring-1 ring-black/[0.05] transition-colors hover:bg-canvas"
                            >
                              <Link
                                to={`/products/${item.product_id}`}
                                className="relative flex h-22 w-22 shrink-0 items-center justify-center overflow-hidden rounded-[16px] bg-surface ring-1 ring-black/[0.06]"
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
                                  <p className="text-[11.5px] font-medium text-ink-subtle">
                                    {item.brand_name}
                                  </p>
                                )}
                                <Link
                                  to={`/products/${item.product_id}`}
                                  className="block truncate font-display text-[15.5px] font-semibold tracking-[-0.015em] text-ink hover:text-brand"
                                >
                                  {item.product_name}
                                </Link>
                                <p className="mt-1 text-[14px] font-semibold text-ink tabular-nums">
                                  {formatINR(item.starting_price)}
                                </p>
                                <div className="mt-2 flex items-center gap-2">
                                  <Link
                                    to={`/products/${item.product_id}`}
                                    className="btn-press inline-flex min-h-8 items-center gap-1 rounded-full bg-obsidian px-3 text-[12px] font-semibold text-white hover:bg-ink-hover"
                                  >
                                    <span>Configure</span>
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveWishlist(item)}
                                    aria-label={`Remove ${item.product_name} from wishlist`}
                                    className="btn-press flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* PASSWORD & SECURITY */}
                  {normalizedTab === 'security' && (
                    <div className="grid grid-cols-1 gap-10 xl:grid-cols-12">
                      <form onSubmit={handleChangePassword} noValidate className="space-y-4 xl:col-span-7">
                        <div className="border-b border-line pb-5">
                          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
                            Password
                          </h2>
                          <p className="mt-1 text-[14px] text-ink-muted">
                            Keep your account protected with a strong, unique password.
                          </p>
                        </div>

                        {pwError && (
                          <p
                            role="alert"
                            className="rounded-[12px] bg-danger-soft px-4 py-3 text-[13px] font-medium text-danger"
                          >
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
                              className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 pl-4 pr-12 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowCurrentPw((v) => !v)}
                              aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
                            >
                              {showCurrentPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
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
                              className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 pl-4 pr-12 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPw((v) => !v)}
                              aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                              className="btn-press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink-muted hover:text-ink"
                            >
                              {showNewPw ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                            </button>
                          </div>

                          {/* 4-segment password strength indicator */}
                          <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                            {[0, 1, 2, 3].map((idx) => (
                              <div
                                key={idx}
                                className={`h-1 rounded-full transition-colors duration-200 ${
                                  idx < pwScore
                                    ? pwScore >= 4
                                      ? 'bg-ok'
                                      : pwScore >= 3
                                        ? 'bg-brand'
                                        : 'bg-warn'
                                    : 'bg-surface-sunk'
                                }`}
                              />
                            ))}
                          </div>
                          <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {pwChecks.map((check) => (
                              <li
                                key={check.label}
                                className={`flex items-center gap-1.5 text-[12px] ${
                                  check.ok ? 'text-ok' : 'text-ink-subtle'
                                }`}
                              >
                                <Check className={`h-3.5 w-3.5 ${check.ok ? 'opacity-100' : 'opacity-30'}`} strokeWidth={2.2} aria-hidden="true" />
                                <span>{check.label}</span>
                              </li>
                            ))}
                          </ul>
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
                            className="h-11 w-full rounded-[12px] border border-line-strong bg-canvas/50 px-4 text-[14px] focus:border-brand focus:bg-surface focus:outline-none"
                          />
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            disabled={savingPw}
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-7 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                          >
                            {savingPw ? 'Updating...' : 'Update password'}
                          </button>
                        </div>
                      </form>

                      {/* Side verification & session health card */}
                      <div className="space-y-4 xl:col-span-5">
                        <div className="rounded-[20px] bg-canvas p-5 ring-1 ring-black/[0.05]">
                          <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                            <ShieldCheck className="h-4.5 w-4.5 text-ink" strokeWidth={1.75} aria-hidden="true" />
                            <span>Verification channels</span>
                          </div>
                          <div className="mt-4 space-y-3 divide-y divide-line">
                            <div className="flex items-center justify-between gap-3 pt-1">
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-ink">Email</p>
                                <p className="truncate text-[12px] text-ink-muted">{user?.email}</p>
                              </div>
                              {user?.email_verified ? (
                                <span className="shrink-0 rounded-full bg-ok-soft px-2.5 py-1 text-[11.5px] font-semibold text-ok">
                                  Verified
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={otpSending}
                                  onClick={() => sendOtp('email')}
                                  className="btn-press shrink-0 rounded-full bg-obsidian px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
                                >
                                  Send OTP
                                </button>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-3">
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-ink">Phone</p>
                                <p className="truncate text-[12px] text-ink-muted tabular-nums">
                                  {user?.phone_number || 'Not added'}
                                </p>
                              </div>
                              {!user?.phone_number ? (
                                <button
                                  type="button"
                                  onClick={() => openEditProfile('phone')}
                                  className="shrink-0 text-[12px] font-semibold text-brand hover:underline"
                                >
                                  Add
                                </button>
                              ) : user?.phone_verified ? (
                                <span className="shrink-0 rounded-full bg-ok-soft px-2.5 py-1 text-[11.5px] font-semibold text-ok">
                                  Verified
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={otpSending}
                                  onClick={() => sendOtp('phone')}
                                  className="btn-press shrink-0 rounded-full bg-obsidian px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
                                >
                                  Send OTP
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-[20px] bg-canvas p-5 ring-1 ring-black/0.05">
                          <p className="text-[13px] font-semibold text-ink">Session protection</p>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
                            Your active session uses HTTP-only cookies paired with rotating CSRF protection tokens.
                          </p>
                          <button
                            type="button"
                            onClick={() => setSignOutOpen(true)}
                            className="btn-press mt-4 inline-flex min-h-9.5 items-center gap-1.5 rounded-full border-2 border-danger/30 px-4 text-[12.5px] font-semibold text-danger hover:bg-danger-soft"
                          >
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sign out of session</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {normalizedTab === 'addresses' && <AddressesPanel />}

                  {normalizedTab === 'warranty' && <WarrantySupportPanel />}

                  {normalizedTab === 'gst' && <GstInvoicesPanel />}

                  {normalizedTab === 'notifications' && <NotificationsPanel />}
                </motion.div>
              </AnimatePresence>
            </section>
          </div>
        </div>
      </div>

      {/* Return Modal */}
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
              className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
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
              className="w-full rounded-[10px] border border-line-strong bg-surface p-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setReturnModalOrder(null)}
              className="btn-press inline-flex min-h-10.5 items-center rounded-full border border-line-strong px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReturn}
              className="btn-press inline-flex min-h-10.5 items-center rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {submittingReturn ? 'Submitting...' : 'Submit request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* OTP Verification Modal */}
      <Modal
        open={Boolean(otpModal)}
        onClose={() => setOtpModal(null)}
        title={`Verify ${otpModal?.channel === 'phone' ? 'phone number' : 'email address'}`}
      >
        {otpModal && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <p className="text-[14px] text-ink-muted">
              Enter the 6-digit code sent to <strong className="text-ink">{otpModal.target}</strong>.
            </p>
            {otpModal.debugOtp && (
              <div className="rounded-[12px] border border-warn/35 bg-warn-soft px-3.5 py-2.5 text-[12.5px] text-ink">
                <strong>Local sandbox OTP:</strong>{' '}
                <span className="font-mono font-semibold tracking-wider">{otpModal.debugOtp}</span>
                <span className="block text-[11.5px] text-ink-muted">
                  Visible only in local development; production uses an SMS/email provider adapter.
                </span>
              </div>
            )}
            {otpError && (
              <div role="alert" className="rounded-[12px] bg-danger-soft px-3 py-2 text-[13px] text-danger">
                {otpError}
              </div>
            )}
            <div>
              <label htmlFor="otp-code-input" className="mb-1.5 block text-[13px] font-medium text-ink">
                6-digit verification code
              </label>
              <input
                id="otp-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                required
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="h-12 w-full rounded-[10px] border border-line-strong bg-surface px-4 text-center font-mono text-[20px] tracking-[0.35em] text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={otpCooldown > 0 || otpSending}
                onClick={() => sendOtp(otpModal.channel)}
                className="text-[13px] font-medium text-brand hover:underline disabled:text-ink-muted disabled:no-underline"
              >
                {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOtpModal(null)}
                  className="btn-press min-h-10.5 rounded-full border border-line-strong px-4 text-[13.5px] font-medium text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={otpVerifying || otpCode.length !== 6}
                  className="btn-press min-h-10.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white disabled:opacity-50"
                >
                  {otpVerifying ? 'Verifying...' : 'Verify code'}
                </button>
              </div>
            </div>
          </form>
        )}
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

      <ConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        onConfirm={handleSignOut}
        title="Sign out of Silo?"
        description="Your cart and wishlist stay saved to your account when you sign back in."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        tone="danger"
      />
    </div>
  );
}
