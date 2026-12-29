import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Banknote,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  Info,
  Lock,
  Smartphone,
  Tag,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_TAB } from '@/utils/animations';
import { formatINR, formatINRCompact, formatVariantLabel } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useMiniCart } from '@/contexts/MiniCartContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { BrandMark } from '@/components/ui/BrandMark';

const PAYMENT_OPTIONS = [
  { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
  { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
];

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

function formatCardDigits(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isExpiryValid(mmYY) {
  const m = mmYY.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;
  return year > curY || (year === curY && month >= curM);
}

export function CheckoutPage() {
  const { user, setCartCount } = useAuth();
  const { notifyCartChanged } = useMiniCart();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [buyerStateCode, setBuyerStateCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [errors, setErrors] = useState({});

  // Coupons
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState('');

  // GST Business Invoice
  const [gstStates, setGstStates] = useState([]);
  const [savedGstProfiles, setSavedGstProfiles] = useState([]);
  const [gstRequested, setGstRequested] = useState(false);
  const [buyerGstin, setBuyerGstin] = useState('');
  const [buyerBusinessName, setBuyerBusinessName] = useState('');
  const [buyerRegAddress, setBuyerRegAddress] = useState('');
  const [saveGstProfile, setSaveGstProfile] = useState(true);

  // EMI Plans
  const [emiPlans, setEmiPlans] = useState([]);
  const [selectedEmiPlanId, setSelectedEmiPlanId] = useState(null);

  // Stock Reservation
  const [reservationExpiry, setReservationExpiry] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const orderPlacedRef = useRef(false);

  useEffect(() => {
    setShippingAddress((prev) => prev || user?.address || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/cart.php'),
      api.get('/api/gst.php').catch(() => ({ states: [], profiles: [] })),
    ])
      .then(async ([res, gstRes]) => {
        if (!active) return;
        setCart(res);
        setGstStates(gstRes.states || []);
        setSavedGstProfiles(gstRes.profiles || []);
        if (res?.items?.length > 0) {
          try {
            const hold = await api.post('/api/reservations.php', { action: 'reserve' });
            if (active && hold?.expires_at) setReservationExpiry(hold.expires_at);
          } catch (err) {
            if (active) showToast(err.message, 'warning');
          }
        }
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (!orderPlacedRef.current) {
        api.post('/api/reservations.php', { action: 'release' }).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!reservationExpiry) {
      setSecondsLeft(0);
      return undefined;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(reservationExpiry).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [reservationExpiry]);

  const subtotal = Number(cart?.subtotal) || 0;
  const discountAmount = appliedCoupon ? Number(appliedCoupon.discount_amount) || 0 : 0;
  const netAfterDiscount = Math.max(0, subtotal - discountAmount);
  const threshold = Number(cart?.shipping_threshold ?? 1999);
  const shippingCost = netAfterDiscount === 0 || netAfterDiscount >= threshold ? 0 : 150;
  const grandTotal = Math.round((netAfterDiscount + shippingCost) * 100) / 100;

  useEffect(() => {
    if (grandTotal <= 0) {
      setEmiPlans([]);
      setSelectedEmiPlanId(null);
      return;
    }
    let active = true;
    api
      .get(`/api/emi.php?amount=${encodeURIComponent(grandTotal)}`)
      .then((res) => {
        if (!active) return;
        const plans = res.plans || [];
        setEmiPlans(plans);
        setSelectedEmiPlanId((prev) => (plans.some((p) => p.plan_id === prev) ? prev : null));
      })
      .catch(() => {
        if (active) setEmiPlans([]);
      });
    return () => {
      active = false;
    };
  }, [grandTotal]);

  const selectedEmiPlan = emiPlans.find((p) => p.plan_id === selectedEmiPlanId) || null;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponError('');
    setCouponBusy(true);
    try {
      const res = await api.post('/api/coupons.php', { code: couponInput.trim() });
      setAppliedCoupon(res);
      showToast(res.message || 'Coupon applied', 'success');
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    } finally {
      setCouponBusy(false);
    }
  };

  const handleSelectGstProfile = (profile) => {
    setBuyerGstin(profile.gstin);
    setBuyerBusinessName(profile.business_name);
    setBuyerRegAddress(profile.registered_address);
    setBuyerStateCode(profile.state_code || profile.gstin.slice(0, 2));
    setErrors((prev) => ({ ...prev, buyerGstin: '', buyerBusinessName: '' }));
  };

  const validateField = (field, values = {}) => {
    const addr = values.shippingAddress ?? shippingAddress;
    const cn = values.cardNumber ?? cardNumber;
    const ce = values.cardExpiry ?? cardExpiry;
    const cv = values.cardCvv ?? cardCvv;
    const upi = values.upiId ?? upiId;
    const pm = values.paymentMethod ?? paymentMethod;

    if (field === 'shippingAddress') {
      return addr.trim().length < 10 ? 'Enter your full delivery address including PIN code.' : '';
    }
    if (gstRequested) {
      if (field === 'buyerGstin') {
        return !GSTIN_REGEX.test(buyerGstin.trim().toUpperCase())
          ? 'Enter a valid 15-character GSTIN (e.g. 24ABCDE1234F1Z5).'
          : '';
      }
      if (field === 'buyerBusinessName') {
        return buyerBusinessName.trim() === '' ? 'Enter the registered business name.' : '';
      }
    }
    if (pm === 'card') {
      if (field === 'cardNumber') {
        const len = cn.replace(/\D/g, '').length;
        return len < 13 || len > 19 ? 'Enter a valid 13–19 digit card number.' : '';
      }
      if (field === 'cardExpiry') {
        return !isExpiryValid(ce) ? 'Enter a valid future expiry (MM/YY).' : '';
      }
      if (field === 'cardCvv') {
        return !/^\d{3,4}$/.test(cv) ? 'Enter a 3 or 4 digit CVV.' : '';
      }
    }
    if (pm === 'upi' && field === 'upiId') {
      return !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upi.trim())
        ? 'Enter a valid UPI handle (for example, name@okaxis).'
        : '';
    }
    return '';
  };

  const handleBlur = (field) => {
    const msg = validateField(field);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const validateAll = () => {
    const next = { shippingAddress: validateField('shippingAddress') };
    if (gstRequested) {
      next.buyerGstin = validateField('buyerGstin');
      next.buyerBusinessName = validateField('buyerBusinessName');
    }
    if (paymentMethod === 'card') {
      next.cardNumber = validateField('cardNumber');
      next.cardExpiry = validateField('cardExpiry');
      next.cardCvv = validateField('cardCvv');
    } else if (paymentMethod === 'upi') {
      next.upiId = validateField('upiId');
    }
    const cleaned = Object.fromEntries(Object.entries(next).filter(([, v]) => Boolean(v)));
    setErrors(cleaned);
    const firstKey = Object.keys(cleaned)[0];
    if (firstKey) {
      const idMap = {
        shippingAddress: 'checkout-address',
        buyerGstin: 'gst-input',
        buyerBusinessName: 'gst-biz',
        cardNumber: 'cc-num',
        cardExpiry: 'cc-exp',
        cardCvv: 'cc-cvv',
        upiId: 'upi-id',
      };
      document.getElementById(idMap[firstKey])?.focus();
    }
    return !firstKey;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!validateAll()) {
      showToast('Check the highlighted fields before placing your order.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        shipping_address: shippingAddress.trim(),
        payment_method: paymentMethod,
        coupon_code: appliedCoupon?.code || '',
        buyer_state_code: buyerStateCode || (gstRequested ? buyerGstin.trim().slice(0, 2) : ''),
        gst_requested: gstRequested,
        buyer_gstin: gstRequested ? buyerGstin.trim().toUpperCase() : '',
        buyer_business_name: gstRequested ? buyerBusinessName.trim() : '',
        buyer_registered_address: gstRequested ? buyerRegAddress.trim() : '',
        save_gst_profile: gstRequested && saveGstProfile,
        emi_plan_id: paymentMethod === 'card' && selectedEmiPlanId ? selectedEmiPlanId : null,
      };
      if (paymentMethod === 'card') {
        payload.card_number = cardNumber.replace(/\s+/g, '');
        payload.card_expiry = cardExpiry;
        payload.card_cvv = cardCvv;
      } else if (paymentMethod === 'upi') {
        payload.upi_id = upiId.trim();
      }
      const res = await api.post('/api/checkout.php', payload);
      orderPlacedRef.current = true;
      setCartCount(0);
      notifyCartChanged();
      showToast('Order placed', 'success');
      navigate(`/checkout/success/${res.order_id}`, { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const minimalHeader = (
    <header className="glass-chrome sticky top-0 z-40 border-b border-line">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <Link to="/" className="brand-mark-trigger flex min-h-11 items-center gap-2.5 text-ink">
          <BrandMark className="h-5 w-5" />
          <span className="font-display text-[15px] font-semibold tracking-tight">Silo</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-1.5 text-[13px] font-medium text-ink-muted sm:inline-flex">
            <Lock className="h-3.5 w-3.5" /> Secure checkout
          </span>
          <Link
            to="/cart"
            className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-ink hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to bag</span>
          </Link>
        </div>
      </div>
    </header>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas">
        {minimalHeader}
        <LoadingState label="Preparing checkout..." />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-canvas">
        {minimalHeader}
        <div className="wrap py-20 text-center">
          <h1 className="text-[24px] font-semibold text-ink">Your bag is empty</h1>
          <p className="mt-2 text-[14px] text-ink-muted">Add a device before checking out.</p>
          <Link
            to="/products"
            className="btn-press mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white"
          >
            Browse catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas pb-16">
      {minimalHeader}

      <main id="main-content" className="wrap py-8 lg:py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-tight text-ink">
            Checkout
          </h1>
          {secondsLeft > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3.5 py-1.5 text-[13px] font-medium text-brand tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Stock reserved for {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
              {String(secondsLeft % 60).padStart(2, '0')}
            </span>
          )}
        </div>

        {/* Mobile collapsible summary */}
        <div className="mt-6 overflow-hidden rounded-card bg-surface lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            aria-expanded={mobileSummaryOpen}
            className="flex min-h-14 w-full items-center justify-between px-4 text-[14px] font-medium text-ink"
          >
            <span className="flex items-center gap-2">
              <span>{mobileSummaryOpen ? 'Hide order summary' : 'Show order summary'}</span>
              <ChevronDown
                className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${
                  mobileSummaryOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
            <span className="font-semibold tabular-nums">{formatINRCompact(grandTotal)}</span>
          </button>
          <div className="accordion-body" data-open={mobileSummaryOpen}>
            <div className="accordion-inner">
              <div className="space-y-3 border-t border-line px-4 py-4 text-[14px]">
                {cart.items.map((item) => (
                  <div key={item.cart_item_id} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate text-ink-muted">
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="shrink-0 font-medium text-ink tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-ok">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    aria-label="Mobile coupon code"
                    placeholder="Coupon code (e.g. SILO10)"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    className="h-10 flex-1 rounded-[12px] border border-line-strong bg-surface px-3 font-mono text-[13px] focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={couponBusy || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                    className="h-10 rounded-[12px] border border-line-strong px-3 text-[13px] font-semibold text-ink disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
                <div className="flex justify-between border-t border-line pt-3 text-ink-muted">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {shippingCost === 0 ? 'Free' : formatINR(shippingCost)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} noValidate className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            {/* 1. Delivery address + State */}
            <section className="rounded-plinth bg-surface p-6 sm:p-7">
              <h2 className="text-[18px] font-semibold text-ink">1. Delivery address</h2>
              <label htmlFor="checkout-address" className="mt-3 block text-[13px] text-ink-muted">
                Street, flat or building, landmark, city, state, and PIN code
              </label>
              <textarea
                id="checkout-address"
                rows={3}
                value={shippingAddress}
                onChange={(e) => {
                  setShippingAddress(e.target.value);
                  if (errors.shippingAddress) setErrors((prev) => ({ ...prev, shippingAddress: '' }));
                }}
                onBlur={() => handleBlur('shippingAddress')}
                placeholder="Flat 402, MG Road, Bengaluru, Karnataka 560001"
                className={`mt-2 w-full rounded-[12px] border bg-surface p-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:outline-none ${
                  errors.shippingAddress
                    ? 'border-danger focus:border-danger'
                    : 'border-line-strong focus:border-brand'
                }`}
              />
              {errors.shippingAddress && (
                <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
                  {errors.shippingAddress}
                </p>
              )}

              {gstStates.length > 0 && (
                <div className="mt-4 max-w-xs">
                  <label htmlFor="delivery-state" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Delivery state <span className="font-normal text-ink-muted">(for GST split)</span>
                  </label>
                  <select
                    id="delivery-state"
                    value={buyerStateCode}
                    onChange={(e) => setBuyerStateCode(e.target.value)}
                    className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="">Select state</option>
                    {gstStates.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.name} ({st.code})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </section>

            {/* 2. Optional GST Business Invoice */}
            <section className="rounded-plinth bg-surface p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-[18px] font-semibold text-ink">
                    <FileText className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
                    2. GST business invoice
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-muted">
                    Optional. Add your GSTIN and registered entity details for business invoicing.
                  </p>
                </div>
                <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-[14px] font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={gstRequested}
                    onChange={(e) => setGstRequested(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                  Request
                </label>
              </div>

              {gstRequested && (
                <div className="mt-4 space-y-4 border-t border-line pt-4">
                  {savedGstProfiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {savedGstProfiles.map((p) => (
                        <button
                          key={p.gst_detail_id}
                          type="button"
                          onClick={() => handleSelectGstProfile(p)}
                          className="rounded-full border border-line-strong bg-canvas px-3.5 py-1.5 text-[12px] font-medium text-ink hover:border-brand hover:text-brand"
                        >
                          {p.business_name} · <span className="font-mono">{p.gstin}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="gst-input" className="mb-1.5 block text-[13px] font-medium text-ink">
                        GSTIN (15 characters)
                      </label>
                      <input
                        id="gst-input"
                        maxLength={15}
                        value={buyerGstin}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setBuyerGstin(val);
                          if (val.length >= 2 && /^\d{2}/.test(val)) {
                            setBuyerStateCode(val.slice(0, 2));
                          }
                          if (errors.buyerGstin) setErrors((prev) => ({ ...prev, buyerGstin: '' }));
                        }}
                        onBlur={() => handleBlur('buyerGstin')}
                        placeholder="24ABCDE1234F1Z5"
                        className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 font-mono text-[14px] focus:border-brand focus:outline-none"
                      />
                      {errors.buyerGstin && (
                        <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                          {errors.buyerGstin}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="gst-biz" className="mb-1.5 block text-[13px] font-medium text-ink">
                        Business name
                      </label>
                      <input
                        id="gst-biz"
                        value={buyerBusinessName}
                        onChange={(e) => {
                          setBuyerBusinessName(e.target.value);
                          if (errors.buyerBusinessName) setErrors((prev) => ({ ...prev, buyerBusinessName: '' }));
                        }}
                        onBlur={() => handleBlur('buyerBusinessName')}
                        placeholder="Registered entity name"
                        className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
                      />
                      {errors.buyerBusinessName && (
                        <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                          {errors.buyerBusinessName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="gst-addr" className="mb-1.5 block text-[13px] font-medium text-ink">
                      Registered business address <span className="font-normal text-ink-muted">(optional if same as delivery)</span>
                    </label>
                    <input
                      id="gst-addr"
                      value={buyerRegAddress}
                      onChange={(e) => setBuyerRegAddress(e.target.value)}
                      placeholder="Registered office address"
                      className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-muted">
                    <label className="inline-flex items-center gap-2 text-ink">
                      <input
                        type="checkbox"
                        checked={saveGstProfile}
                        onChange={(e) => setSaveGstProfile(e.target.checked)}
                        className="h-4 w-4 accent-brand"
                      />
                      Save GST details to my account
                    </label>
                    <span>Note: ITC eligibility depends on applicable GST rules and buyer circumstances.</span>
                  </div>
                </div>
              )}
            </section>

            {/* 3. Payment method + EMI selection */}
            <section className="rounded-plinth bg-surface p-6 sm:p-7">
              <h2 className="text-[18px] font-semibold text-ink">3. Payment method</h2>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => {
                  const active = paymentMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(id);
                        setErrors((prev) => ({
                          shippingAddress: prev.shippingAddress,
                          buyerGstin: prev.buyerGstin,
                          buyerBusinessName: prev.buyerBusinessName,
                        }));
                      }}
                      className={`btn-press relative flex min-h-19 flex-col items-center justify-center gap-2 rounded-xl border p-4 text-[14px] font-medium transition-colors ${
                        active ? 'border-transparent text-brand' : 'border-line-strong text-ink-muted hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="payment-active-ring"
                          transition={SPRING_TAB}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl border-2 border-brand bg-brand-soft"
                        />
                      )}
                      <Icon className="relative z-10 h-5 w-5" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                {paymentMethod === 'card' && (
                  <motion.div
                    key="card"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="mt-5 space-y-4 rounded-xl bg-canvas p-5"
                  >
                    <p className="flex items-start gap-2 text-[13px] text-ink-muted">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      <span>Demo checkout: no real card charge is processed. Never store raw cards in production.</span>
                    </p>
                    <div>
                      <label htmlFor="cc-num" className="mb-1.5 block text-[13px] font-medium text-ink">
                        Card number
                      </label>
                      <input
                        id="cc-num"
                        type="text"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(formatCardDigits(e.target.value));
                          if (errors.cardNumber) setErrors((prev) => ({ ...prev, cardNumber: '' }));
                        }}
                        onBlur={() => handleBlur('cardNumber')}
                        placeholder="4242 4242 4242 4242"
                        className="tabular-nums h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                      />
                      {errors.cardNumber && (
                        <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                          {errors.cardNumber}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="cc-exp" className="mb-1.5 block text-[13px] font-medium text-ink">
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="cc-exp"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          value={cardExpiry}
                          onChange={(e) => {
                            setCardExpiry(formatExpiry(e.target.value));
                            if (errors.cardExpiry) setErrors((prev) => ({ ...prev, cardExpiry: '' }));
                          }}
                          onBlur={() => handleBlur('cardExpiry')}
                          placeholder="08/29"
                          className="tabular-nums h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                        />
                        {errors.cardExpiry && (
                          <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                            {errors.cardExpiry}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="cc-cvv" className="mb-1.5 block text-[13px] font-medium text-ink">
                          CVV
                        </label>
                        <input
                          id="cc-cvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => {
                            setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                            if (errors.cardCvv) setErrors((prev) => ({ ...prev, cardCvv: '' }));
                          }}
                          onBlur={() => handleBlur('cardCvv')}
                          placeholder="123"
                          className="tabular-nums h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                        />
                        {errors.cardCvv && (
                          <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                            {errors.cardCvv}
                          </p>
                        )}
                      </div>
                    </div>

                    {emiPlans.length > 0 && (
                      <div className="border-t border-line pt-4">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <label htmlFor="emi-plan-select" className="text-[13px] font-medium text-ink">
                            Optional EMI plan
                          </label>
                          <Link to={`/emi?amount=${Math.round(grandTotal)}`} className="text-[12px] font-medium text-brand hover:underline">
                            Compare all plans
                          </Link>
                        </div>
                        <select
                          id="emi-plan-select"
                          value={selectedEmiPlanId ?? ''}
                          onChange={(e) =>
                            setSelectedEmiPlanId(e.target.value ? Number(e.target.value) : null)
                          }
                          className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand focus:outline-none"
                        >
                          <option value="">Pay full amount ({formatINRCompact(grandTotal)})</option>
                          {emiPlans.map((p) => (
                            <option key={p.plan_id} value={p.plan_id}>
                              {p.provider_name} · {p.tenure_months}M — {formatINRCompact(p.monthly_emi)}/mo
                              {p.is_no_cost ? ' (No-cost EMI)' : ` (${p.annual_interest_rate}% p.a.)`}
                            </option>
                          ))}
                        </select>
                        {selectedEmiPlan && (
                          <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-lg bg-surface p-3 text-[12px] text-ink-muted tabular-nums sm:grid-cols-4">
                            <div>
                              <span className="block text-ink-subtle">Monthly EMI</span>
                              <strong className="text-ink">{formatINR(selectedEmiPlan.monthly_emi)}</strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Interest</span>
                              <strong className={selectedEmiPlan.is_no_cost ? 'text-ok' : 'text-ink'}>
                                {selectedEmiPlan.is_no_cost ? '₹0 (No-cost)' : formatINR(selectedEmiPlan.total_interest)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Processing fee</span>
                              <strong className="text-ink">{formatINR(selectedEmiPlan.processing_fee)}</strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Total payable</span>
                              <strong className="text-ink">{formatINR(selectedEmiPlan.total_payable)}</strong>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}

                {paymentMethod === 'upi' && (
                  <motion.div
                    key="upi"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="mt-5 space-y-3 rounded-xl bg-canvas p-5"
                  >
                    <p className="flex items-start gap-2 text-[13px] text-ink-muted">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      <span>Demo checkout: no real UPI collect request is sent.</span>
                    </p>
                    <div>
                      <label htmlFor="upi-id" className="mb-1.5 block text-[13px] font-medium text-ink">
                        UPI ID
                      </label>
                      <input
                        id="upi-id"
                        type="text"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          if (errors.upiId) setErrors((prev) => ({ ...prev, upiId: '' }));
                        }}
                        onBlur={() => handleBlur('upiId')}
                        placeholder="yourname@okaxis"
                        className="h-11 w-full rounded-[12px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                      />
                      <p className="mt-1 text-[12px] text-ink-subtle">
                        Examples: @okaxis, @ybl, @oksbi
                      </p>
                      {errors.upiId && (
                        <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                          {errors.upiId}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={submitting}
                className="btn-press mt-6 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60 lg:hidden"
              >
                <span>{submitting ? 'Placing order...' : 'Place order'}</span>
                {!submitting && (
                  <span className="tabular-nums opacity-90">({formatINRCompact(grandTotal)})</span>
                )}
              </button>
            </section>
          </div>

          <aside className="hidden h-fit rounded-plinth bg-surface p-7 lg:sticky lg:top-24 lg:col-span-5 lg:block">
            <h2 className="text-[18px] font-semibold text-ink">Order summary</h2>
            <ul className="mt-5 max-h-64 space-y-3.5 overflow-y-auto border-b border-line pb-5">
              {cart.items.map((item) => (
                <li key={item.cart_item_id} className="flex items-start justify-between gap-4 text-[14px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">
                      {item.product_name}{' '}
                      <span className="text-ink-muted tabular-nums">× {item.quantity}</span>
                    </p>
                    <p className="text-[12px] text-ink-muted">{formatVariantLabel(item)}</p>
                  </div>
                  <span className="shrink-0 font-semibold text-ink tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon Box */}
            <div className="mt-4 border-b border-line pb-4">
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-lg bg-ok-soft px-3 py-2 text-[13px] text-ok">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-mono font-semibold">{appliedCoupon.code}</span> applied
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                    aria-label="Remove coupon"
                    className="rounded-full p-1 hover:bg-white/60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Coupon code"
                      placeholder="Coupon code (e.g. SILO10)"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError('');
                      }}
                      className="h-10 flex-1 rounded-[12px] border border-line-strong bg-surface px-3 font-mono text-[13px] focus:border-brand focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={couponBusy || !couponInput.trim()}
                      onClick={handleApplyCoupon}
                      className="btn-press h-10 rounded-[12px] border border-line-strong px-3.5 text-[13px] font-semibold text-ink hover:bg-surface-sunk disabled:opacity-50"
                    >
                      {couponBusy ? '...' : 'Apply'}
                    </button>
                  </div>
                  {couponError && (
                    <p role="alert" className="mt-1.5 text-[12px] text-danger">
                      {couponError}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2.5 border-b border-line pb-4 text-[14px]">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal (incl. GST)</span>
                <span className="tabular-nums text-ink">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-ok">
                  <span>Coupon discount</span>
                  <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span className="tabular-nums text-ink">
                  {shippingCost === 0 ? 'Free' : formatINR(shippingCost)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-between text-[16px] font-semibold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(grandTotal)}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-press mt-6 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              <span>{submitting ? 'Placing order...' : 'Place order'}</span>
              {!submitting && (
                <span className="tabular-nums opacity-90">({formatINRCompact(grandTotal)})</span>
              )}
            </button>
          </aside>
        </form>
      </main>
    </div>
  );
}
