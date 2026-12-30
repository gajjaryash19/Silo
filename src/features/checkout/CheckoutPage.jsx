import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Banknote,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Info,
  Lock,
  ShieldCheck,
  Smartphone,
  Tag,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_SETTLE, SPRING_TAB } from '@/utils/animations';
import { formatINR, formatINRCompact, formatVariantLabel } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useMiniCart } from '@/contexts/MiniCartContext';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { BrandMark } from '@/components/ui/BrandMark';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { PaymentPreviewCard } from '@/features/checkout/components/PaymentPreviewCard';
import { PaymentPreviewUpi } from '@/features/checkout/components/PaymentPreviewUpi';
import { PaymentPreviewCod } from '@/features/checkout/components/PaymentPreviewCod';
import { OrderConfirmationStage } from '@/features/checkout/components/OrderConfirmationStage';

const PAYMENT_OPTIONS = [
  { id: 'cod', label: 'Cash on Delivery', shortLabel: 'COD', icon: Banknote },
  { id: 'card', label: 'Credit / Debit Card', shortLabel: 'Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', shortLabel: 'UPI', icon: Smartphone },
];

const UPI_HANDLES = ['@okaxis', '@ybl', '@oksbi', '@okicici'];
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

function StepBadge({ num, done = false }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold transition-colors ${
        done
          ? 'bg-ok-soft text-ok'
          : 'bg-surface-sunk text-ink'
      }`}
    >
      {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" /> : num}
    </span>
  );
}

export function CheckoutPage() {
  const reduceMotion = useReducedMotion();
  const { user, setCartCount } = useAuth();
  const { notifyCartChanged } = useMiniCart();
  const { showToast } = useToast();

  const [cart, setCart] = useState(null);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [buyerStateCode, setBuyerStateCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [cardKind, setCardKind] = useState('credit');
  const [cardHolder, setCardHolder] = useState(user?.full_name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [activeCardField, setActiveCardField] = useState(null);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [upiFocused, setUpiFocused] = useState(false);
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
    setCardHolder((prev) => prev || user?.full_name || '');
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
  const itemCount = cart?.items?.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0) || 0;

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
  const addressReady = shippingAddress.trim().length >= 10;
  const gstReady =
    gstRequested &&
    GSTIN_REGEX.test(buyerGstin.trim().toUpperCase()) &&
    buyerBusinessName.trim() !== '';
  const paymentReady =
    paymentMethod === 'cod'
      ? addressReady
      : (paymentMethod === 'card' &&
          cardNumber.replace(/\D/g, '').length >= 13 &&
          isExpiryValid(cardExpiry) &&
          /^\d{3,4}$/.test(cardCvv)) ||
        (paymentMethod === 'upi' && /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim()));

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
      let fullOrder = null;
      try {
        const orderRes = await api.get(`/api/orders.php?id=${encodeURIComponent(res.order_id)}`);
        fullOrder = orderRes.order || null;
      } catch {
        fullOrder = {
          order_id: res.order_id,
          order_date: new Date().toISOString(),
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'cod' ? 'pending' : 'paid',
          status: 'pending',
          total_amount: grandTotal,
          subtotal,
          discount_amount: discountAmount,
          shipping_cost: shippingCost,
          shipping_address: shippingAddress.trim(),
          coupon_code: appliedCoupon?.code || '',
          items: (cart?.items || []).map((it) => ({
            ...it,
            price_per_item: it.price,
          })),
        };
      }
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `/checkout/success/${res.order_id}`);
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      setPlacedOrder(fullOrder);
      showToast('Order placed', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const timerText = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;
  const timerUrgent = secondsLeft > 0 && secondsLeft < 120;

  const checkoutHeader = (
    <header className="glass-chrome sticky top-0 z-40 border-b border-line">
      <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="justify-self-start">
          <Link
            to="/cart"
            className="inline-flex min-h-11 items-center gap-1.5 text-[13.5px] font-medium text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Back to bag</span>
            <span className="sm:hidden">Bag</span>
          </Link>
        </div>

        <Link
          to="/"
          aria-label="Silo home"
          className="brand-mark-trigger inline-flex min-h-11 items-center gap-2 justify-self-center text-ink"
        >
          <BrandMark className="h-5 w-5" />
          <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>

        <div className="flex items-center justify-end gap-2.5 justify-self-end">
          {secondsLeft > 0 && (
            <span
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium tabular-nums sm:inline-flex ${
                timerUrgent
                  ? 'bg-warn-soft text-warn'
                  : 'bg-canvas text-ink-muted ring-1 ring-black/[0.06]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Held {timerText}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted">
            <Lock className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
            <span className="hidden md:inline">Encrypted</span>
          </span>
        </div>
      </div>
    </header>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-surface">
        {checkoutHeader}
        <LoadingState label="Preparing checkout..." />
      </div>
    );
  }

  if (placedOrder) {
    return (
      <motion.div
        key="placed-confirmation"
        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.36, ease: EASE_OUT }}
      >
        <OrderConfirmationStage order={placedOrder} />
      </motion.div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-surface">
        {checkoutHeader}
        <div className="wrap py-24 text-center">
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-ink">
            Your bag is empty
          </h1>
          <p className="mt-2 text-[14px] text-ink-muted">Add a device before checking out.</p>
          <Link to="/products" className="btn-primary btn-lg mt-7">
            Browse catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      {checkoutHeader}

      {/* Mobile Collapsible Order Summary Drawer Strip */}
      <div className="border-b border-line bg-canvas lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((o) => !o)}
          aria-expanded={mobileSummaryOpen}
          className="wrap flex min-h-14 w-full items-center justify-between text-[14px] font-medium text-ink"
        >
          <span className="flex items-center gap-2">
            <span>{mobileSummaryOpen ? 'Hide summary' : `Order summary (${itemCount})`}</span>
            <ChevronDown
              className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${
                mobileSummaryOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
          <span className="font-display text-[15px] font-semibold tabular-nums">
            {formatINRCompact(grandTotal)}
          </span>
        </button>

        <div className="accordion-body" data-open={mobileSummaryOpen}>
          <div className="accordion-inner">
            <div className="wrap space-y-4 border-t border-line py-4 text-[13.5px]">
              <ul className="space-y-3">
                {cart.items.map((item) => (
                  <li key={item.cart_item_id} className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-control border border-line bg-surface">
                      {item.image_src ? (
                        <SmartProductImage src={item.image_src} alt={item.product_name} paddingClass="p-1" disableZoom />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Smartphone className="h-4 w-4 text-ink-subtle" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{item.product_name}</p>
                      <p className="text-[12px] text-ink-muted tabular-nums">Qty {item.quantity}</p>
                    </div>
                    <span className="shrink-0 font-semibold text-ink tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2">
                <input
                  id="mobile-coupon-code"
                  name="mobile_coupon_code"
                  type="text"
                  autoComplete="off"
                  aria-label="Mobile coupon code"
                  placeholder="Coupon code (e.g. SILO10)"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    if (couponError) setCouponError('');
                  }}
                  className="input-field min-h-10 flex-1 font-mono text-[13px]"
                />
                <button
                  type="button"
                  disabled={couponBusy || !couponInput.trim()}
                  onClick={handleApplyCoupon}
                  className="btn-secondary btn-sm min-h-10"
                >
                  Apply
                </button>
              </div>
              {couponError && (
                <p role="alert" className="text-[12px] text-danger">
                  {couponError}
                </p>
              )}

              <div className="space-y-1.5 border-t border-line pt-3 text-ink-muted">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-ink">{formatINR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-ok">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">−{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="tabular-nums text-ink">
                    {shippingCost === 0 ? 'Free' : formatINR(shippingCost)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Bleed Architectural Split Checkout (Pure White Flow | Neutral Mist Ledger) */}
      <form
        onSubmit={handlePlaceOrder}
        noValidate
        className="grid min-h-[calc(100svh-4rem)] grid-cols-1 lg:grid-cols-[minmax(0,1.24fr)_minmax(380px,0.76fr)]"
      >
        {/* LEFT: Seamless Pure White Editorial Form Column */}
        <main
          id="main-content"
          className="bg-surface px-5 pt-8 pb-16 sm:px-8 lg:ml-auto lg:w-full lg:max-w-[740px] lg:pt-12 lg:pr-12 lg:pb-24 lg:pl-12 xl:pr-16"
        >
          {/* Editorial Title + Live 3-Step Hairline Status */}
          <div className="flex flex-col gap-5 pb-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="font-display text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-ink">
                Checkout
              </h1>
              {secondsLeft > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium tabular-nums sm:hidden ${
                    timerUrgent ? 'bg-warn-soft text-warn' : 'bg-canvas text-ink-muted'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Stock held {timerText}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <StepBadge num="1" done={addressReady} />
                <span className={addressReady ? 'text-ink' : ''}>Delivery</span>
              </span>
              <span aria-hidden="true" className="h-px w-5 bg-line-strong" />
              <span className="inline-flex items-center gap-2">
                <StepBadge num="2" done={gstReady} />
                <span className={gstRequested ? 'text-ink' : ''}>GST Invoice</span>
              </span>
              <span aria-hidden="true" className="h-px w-5 bg-line-strong" />
              <span className="inline-flex items-center gap-2">
                <StepBadge num="3" done={paymentReady} />
                <span className="text-ink">Payment</span>
              </span>
            </div>
          </div>

          {/* 01 — Delivery Address */}
          <section aria-labelledby="step-delivery" className="border-t border-line py-8">
            <div className="flex items-center gap-3">
              <StepBadge num="01" done={addressReady} />
              <h2
                id="step-delivery"
                className="font-display text-[20px] font-semibold tracking-[-0.025em] text-ink"
              >
                Delivery address
              </h2>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="checkout-address" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                  Street, flat or building, landmark, city, state, and PIN code
                </label>
                <textarea
                  id="checkout-address"
                  name="shipping_address"
                  rows={3}
                  autoComplete="street-address"
                  value={shippingAddress}
                  onChange={(e) => {
                    setShippingAddress(e.target.value);
                    if (errors.shippingAddress) setErrors((prev) => ({ ...prev, shippingAddress: '' }));
                  }}
                  onBlur={() => handleBlur('shippingAddress')}
                  placeholder="Flat 402, MG Road, Bengaluru, Karnataka 560001"
                  className={`input-field min-h-[88px] resize-y py-3 leading-relaxed ${
                    errors.shippingAddress ? 'border-danger focus:border-danger' : ''
                  }`}
                />
                {errors.shippingAddress && (
                  <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-danger">
                    {errors.shippingAddress}
                  </p>
                )}
              </div>

              {gstStates.length > 0 && (
                <div className="max-w-xs">
                  <label htmlFor="delivery-state" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Delivery state{' '}
                    <span className="font-normal text-ink-subtle">(for GST split)</span>
                  </label>
                  <select
                    id="delivery-state"
                    name="delivery_state"
                    value={buyerStateCode}
                    onChange={(e) => setBuyerStateCode(e.target.value)}
                    className="input-field"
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
            </div>
          </section>

          {/* 02 — GST Business Invoice (Optional) */}
          <section aria-labelledby="step-gst" className="border-t border-line py-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  <StepBadge num="02" done={gstReady} />
                </div>
                <div>
                  <h2
                    id="step-gst"
                    className="font-display text-[20px] font-semibold leading-tight tracking-[-0.025em] text-ink"
                  >
                    GST business invoice
                  </h2>
                  <p className="mt-1 text-[13px] text-ink-muted">
                    Optional. Add your GSTIN for itemized tax invoicing.
                  </p>
                </div>
              </div>

              {/* Clean Apple-style toggle switch */}
              <button
                type="button"
                role="switch"
                aria-checked={gstRequested}
                aria-label="Request GST business invoice"
                onClick={() => setGstRequested((prev) => !prev)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  gstRequested ? 'bg-brand' : 'bg-surface-sunk ring-1 ring-black/[0.08]'
                }`}
              >
                <motion.span
                  layout
                  transition={reduceMotion ? { duration: 0.1 } : SPRING_SETTLE}
                  className={`h-5 w-5 rounded-full bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.2)] ${
                    gstRequested ? 'ml-6' : 'ml-1'
                  }`}
                />
              </button>
            </div>

            <div className="accordion-body" data-open={gstRequested}>
              <div className="accordion-inner">
                <div className="mt-5 space-y-4 pt-1">
                  {savedGstProfiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {savedGstProfiles.map((p) => (
                        <button
                          key={p.gst_detail_id}
                          type="button"
                          onClick={() => handleSelectGstProfile(p)}
                          className="rounded-full border border-line-strong bg-canvas px-3.5 py-1.5 text-[12px] font-medium text-ink transition-colors hover:border-brand hover:text-brand"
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
                        name="buyer_gstin"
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
                        className="input-field font-mono"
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
                        name="buyer_business_name"
                        value={buyerBusinessName}
                        onChange={(e) => {
                          setBuyerBusinessName(e.target.value);
                          if (errors.buyerBusinessName) {
                            setErrors((prev) => ({ ...prev, buyerBusinessName: '' }));
                          }
                        }}
                        onBlur={() => handleBlur('buyerBusinessName')}
                        placeholder="Registered entity name"
                        className="input-field"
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
                      Registered business address{' '}
                      <span className="font-normal text-ink-subtle">(optional)</span>
                    </label>
                    <input
                      id="gst-addr"
                      name="buyer_registered_address"
                      value={buyerRegAddress}
                      onChange={(e) => setBuyerRegAddress(e.target.value)}
                      placeholder="Registered office address"
                      className="input-field"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink-muted">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-ink">
                      <input
                        id="gst-save"
                        name="save_gst_profile"
                        type="checkbox"
                        checked={saveGstProfile}
                        onChange={(e) => setSaveGstProfile(e.target.checked)}
                        className="h-4 w-4 accent-brand"
                      />
                      Save GST details to my account
                    </label>
                    <span>ITC depends on applicable GST rules.</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 03 — Payment Method + Live Hardware Preview Stage */}
          <section aria-labelledby="step-payment" className="border-t border-line py-8">
            <div className="flex items-center gap-3">
              <StepBadge num="03" done={paymentReady} />
              <h2
                id="step-payment"
                className="font-display text-[20px] font-semibold tracking-[-0.025em] text-ink"
              >
                Payment method
              </h2>
            </div>

            {/* Clean Apple Segmented Track */}
            <div
              role="radiogroup"
              aria-label="Payment method"
              className="mt-5 grid grid-cols-3 gap-1 rounded-[16px] border border-line bg-canvas p-1.5"
            >
              {PAYMENT_OPTIONS.map(({ id, label, shortLabel, icon: Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setPaymentMethod(id);
                      setErrors((prev) => ({
                        shippingAddress: prev.shippingAddress,
                        buyerGstin: prev.buyerGstin,
                        buyerBusinessName: prev.buyerBusinessName,
                      }));
                    }}
                    className={`relative flex min-h-12 items-center justify-center gap-2 rounded-[12px] px-3 text-[13px] font-semibold transition-colors ${
                      active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="checkout-payment-pill"
                        transition={reduceMotion ? { duration: 0.1 } : SPRING_TAB}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[12px] bg-surface shadow-[0_1px_4px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06]"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 shrink-0 ${active ? 'text-brand' : ''}`}
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span className="relative z-10 truncate sm:hidden">{shortLabel}</span>
                    <span className="relative z-10 hidden truncate sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Dedicated Interactive Preview Stage */}
            <div className="mt-5">
              <AnimatePresence mode="wait">
                {paymentMethod === 'cod' && (
                  <motion.div
                    key="cod"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="grid grid-cols-1 items-center gap-6 rounded-stage border border-line bg-canvas p-6 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:p-8"
                  >
                    <PaymentPreviewCod />

                    <div className="space-y-3">
                      <p className="text-[12px] font-medium text-ink-subtle">Cash on Delivery</p>
                      <h3 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink tabular-nums">
                        Pay {formatINRCompact(grandTotal)} at delivery
                      </h3>
                      <p className="text-[13.5px] leading-relaxed text-ink-muted">
                        No online payment required now. Settle directly when your sealed Silo package arrives.
                      </p>
                      <ul className="space-y-2 border-t border-line pt-3.5 text-[13px] text-ink-muted">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={2.2} aria-hidden="true" />
                          <span>Original factory-sealed packaging</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={2.2} aria-hidden="true" />
                          <span>Itemized GST invoice included</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-ink" strokeWidth={2.2} aria-hidden="true" />
                          <span>7-day replacement for damage or defects</span>
                        </li>
                      </ul>
                    </div>
                  </motion.div>
                )}

                {paymentMethod === 'card' && (
                  <motion.div
                    key="card"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="space-y-6 rounded-stage border border-line bg-canvas p-5 sm:p-8"
                  >
                    <PaymentPreviewCard
                      cardKind={cardKind}
                      onCardKindChange={setCardKind}
                      cardNumber={cardNumber}
                      cardHolder={cardHolder}
                      cardExpiry={cardExpiry}
                      cardCvv={cardCvv}
                      activeField={activeCardField}
                      flipped={cardFlipped}
                      onToggleFlip={() => setCardFlipped((prev) => !prev)}
                      selectedEmiPlan={selectedEmiPlan}
                    />

                    <p className="flex items-center gap-2 text-[12.5px] text-ink-muted">
                      <Info className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      <span>Demo checkout: no real card charge is processed.</span>
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label htmlFor="cc-num" className="mb-1.5 block text-[13px] font-medium text-ink">
                          Card number
                        </label>
                        <input
                          id="cc-num"
                          name="card_number"
                          type="text"
                          inputMode="numeric"
                          autoComplete="cc-number"
                          value={cardNumber}
                          onFocus={() => {
                            setActiveCardField('number');
                            setCardFlipped(false);
                          }}
                          onChange={(e) => {
                            setCardNumber(formatCardDigits(e.target.value));
                            if (errors.cardNumber) setErrors((prev) => ({ ...prev, cardNumber: '' }));
                          }}
                          onBlur={() => {
                            setActiveCardField(null);
                            handleBlur('cardNumber');
                          }}
                          placeholder="4242 4242 4242 4242"
                          className={`input-field font-mono tabular-nums ${
                            errors.cardNumber ? 'border-danger focus:border-danger' : ''
                          }`}
                        />
                        {errors.cardNumber && (
                          <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                            {errors.cardNumber}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="cc-name" className="mb-1.5 block text-[13px] font-medium text-ink">
                          Cardholder name
                        </label>
                        <input
                          id="cc-name"
                          name="card_holder"
                          type="text"
                          autoComplete="cc-name"
                          maxLength={28}
                          value={cardHolder}
                          onFocus={() => {
                            setActiveCardField('holder');
                            setCardFlipped(false);
                          }}
                          onChange={(e) => setCardHolder(e.target.value)}
                          onBlur={() => setActiveCardField(null)}
                          placeholder="Name printed on card"
                          className="input-field"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="cc-exp" className="mb-1.5 block text-[13px] font-medium text-ink">
                            Expiry (MM/YY)
                          </label>
                          <input
                            id="cc-exp"
                            name="card_expiry"
                            type="text"
                            inputMode="numeric"
                            autoComplete="cc-exp"
                            value={cardExpiry}
                            onFocus={() => {
                              setActiveCardField('expiry');
                              setCardFlipped(false);
                            }}
                            onChange={(e) => {
                              setCardExpiry(formatExpiry(e.target.value));
                              if (errors.cardExpiry) setErrors((prev) => ({ ...prev, cardExpiry: '' }));
                            }}
                            onBlur={() => {
                              setActiveCardField(null);
                              handleBlur('cardExpiry');
                            }}
                            placeholder="08/29"
                            className={`input-field font-mono tabular-nums ${
                              errors.cardExpiry ? 'border-danger focus:border-danger' : ''
                            }`}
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
                            name="card_cvv"
                            type="password"
                            inputMode="numeric"
                            autoComplete="cc-csc"
                            maxLength={4}
                            value={cardCvv}
                            onFocus={() => {
                              setActiveCardField('cvv');
                              setCardFlipped(true);
                            }}
                            onChange={(e) => {
                              setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                              if (errors.cardCvv) setErrors((prev) => ({ ...prev, cardCvv: '' }));
                            }}
                            onBlur={() => {
                              setActiveCardField(null);
                              setCardFlipped(false);
                              handleBlur('cardCvv');
                            }}
                            placeholder="123"
                            className={`input-field font-mono tabular-nums ${
                              errors.cardCvv ? 'border-danger focus:border-danger' : ''
                            }`}
                          />
                          {errors.cardCvv && (
                            <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                              {errors.cardCvv}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {emiPlans.length > 0 && (
                      <div className="border-t border-line pt-5">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <label htmlFor="emi-plan-select" className="text-[13px] font-medium text-ink">
                            Optional EMI plan
                          </label>
                          <Link
                            to={`/emi?amount=${Math.round(grandTotal)}`}
                            className="text-[12px] font-medium text-brand hover:underline"
                          >
                            Compare all plans
                          </Link>
                        </div>
                        <select
                          id="emi-plan-select"
                          name="emi_plan_id"
                          value={selectedEmiPlanId ?? ''}
                          onChange={(e) =>
                            setSelectedEmiPlanId(e.target.value ? Number(e.target.value) : null)
                          }
                          className="input-field"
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
                          <div className="mt-3 grid grid-cols-2 gap-3 rounded-card border border-line bg-surface p-3.5 text-[12px] text-ink-muted tabular-nums sm:grid-cols-4">
                            <div>
                              <span className="block text-ink-subtle">Monthly EMI</span>
                              <strong className="text-ink">{formatINR(selectedEmiPlan.monthly_emi)}</strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Interest</span>
                              <strong className={selectedEmiPlan.is_no_cost ? 'text-ok' : 'text-ink'}>
                                {selectedEmiPlan.is_no_cost
                                  ? '₹0 (No-cost)'
                                  : formatINR(selectedEmiPlan.total_interest)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Processing fee</span>
                              <strong className="text-ink">
                                {formatINR(selectedEmiPlan.processing_fee)}
                              </strong>
                            </div>
                            <div>
                              <span className="block text-ink-subtle">Total payable</span>
                              <strong className="text-ink">
                                {formatINR(selectedEmiPlan.total_payable)}
                              </strong>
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
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="grid grid-cols-1 items-center gap-8 rounded-stage border border-line bg-canvas p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8"
                  >
                    <div className="space-y-5">
                      <div>
                        <p className="text-[12px] font-medium text-ink-subtle">UPI Collect</p>
                        <h3 className="mt-1 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                          Pay directly from your UPI app
                        </h3>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">
                          Enter your UPI ID or linked mobile handle — it writes live onto your phone screen.
                        </p>
                      </div>

                      <div>
                        <label htmlFor="upi-id" className="mb-1.5 block text-[13px] font-medium text-ink">
                          UPI ID or linked number
                        </label>
                        <input
                          id="upi-id"
                          name="upi_id"
                          type="text"
                          autoComplete="off"
                          value={upiId}
                          onFocus={() => setUpiFocused(true)}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            if (errors.upiId) setErrors((prev) => ({ ...prev, upiId: '' }));
                          }}
                          onBlur={() => {
                            setUpiFocused(false);
                            handleBlur('upiId');
                          }}
                          placeholder="9876543210@okaxis"
                          className={`input-field font-mono ${
                            errors.upiId ? 'border-danger focus:border-danger' : ''
                          }`}
                        />
                        {errors.upiId && (
                          <p role="alert" className="mt-1.5 text-[12px] font-medium text-danger">
                            {errors.upiId}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="mb-2 text-[12px] font-medium text-ink-subtle">Quick handles</p>
                        <div className="grid grid-cols-2 gap-2">
                          {UPI_HANDLES.map((handle) => (
                            <button
                              key={handle}
                              type="button"
                              onClick={() => {
                                const prefix =
                                  upiId.split('@')[0].trim() ||
                                  (user?.phone_number
                                    ? String(user.phone_number).replace(/\D/g, '').slice(-10)
                                    : 'yourname');
                                setUpiId(`${prefix}${handle}`);
                                if (errors.upiId) setErrors((prev) => ({ ...prev, upiId: '' }));
                                document.getElementById('upi-id')?.focus();
                              }}
                              className="whitespace-nowrap rounded-full border border-line-strong bg-surface px-3 py-2 font-mono text-[12px] font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                            >
                              {handle}
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className="flex items-center gap-2 border-t border-line pt-4 text-[12.5px] text-ink-muted">
                        <Info className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                        <span>Demo checkout: no real UPI collect request is sent.</span>
                      </p>
                    </div>

                    <PaymentPreviewUpi
                      upiId={upiId}
                      amount={grandTotal}
                      itemCount={itemCount}
                      shippingCost={shippingCost}
                      focused={upiFocused}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Primary CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary btn-lg mt-8 w-full lg:hidden"
            >
              <span>{submitting ? 'Placing order...' : 'Place order'}</span>
              {!submitting && (
                <span className="tabular-nums opacity-90">({formatINRCompact(grandTotal)})</span>
              )}
            </button>
          </section>
        </main>

        {/* RIGHT: Seamless Apple Neutral Mist Sticky Order Ledger */}
        <aside className="hidden bg-canvas lg:block lg:border-l lg:border-line">
          <div className="lg:sticky lg:top-16 lg:flex lg:max-h-[calc(100svh-4rem)] lg:w-full lg:max-w-[460px] lg:flex-col lg:overflow-y-auto lg:py-12 lg:pr-10 lg:pl-12 xl:pr-12 xl:pl-14">
            <div className="flex items-baseline justify-between gap-2 pb-6">
              <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">
                Order summary
              </h2>
              <span className="text-[12.5px] font-medium text-ink-subtle tabular-nums">
                {itemCount} item{itemCount === 1 ? '' : 's'}
              </span>
            </div>

            {/* Studio Thumbnail Product List */}
            <ul className="divide-y divide-line border-y border-line">
              {cart.items.map((item) => (
                <li key={item.cart_item_id} className="flex items-center gap-3.5 py-4">
                  <div className="relative h-15 w-15 shrink-0">
                    <div className="h-full w-full overflow-hidden rounded-control border border-line bg-surface">
                      {item.image_src ? (
                        <SmartProductImage
                          src={item.image_src}
                          alt={item.product_name}
                          paddingClass="p-1.5"
                          disableZoom
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Smartphone className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white tabular-nums ring-2 ring-canvas">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-ink">
                      {item.product_name}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-ink-subtle">
                      {formatVariantLabel(item)}
                    </p>
                  </div>

                  <span className="shrink-0 text-[13.5px] font-semibold text-ink tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon Box */}
            <div className="border-b border-line py-5">
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-card bg-ok-soft px-3.5 py-2.5 text-[13px] text-ok">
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
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex gap-2">
                    <input
                      id="desktop-coupon-code"
                      name="coupon_code"
                      type="text"
                      autoComplete="off"
                      aria-label="Coupon code"
                      placeholder="Coupon code (e.g. SILO10)"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError('');
                      }}
                      className="input-field min-h-10 flex-1 font-mono text-[13px]"
                    />
                    <button
                      type="button"
                      disabled={couponBusy || !couponInput.trim()}
                      onClick={handleApplyCoupon}
                      className="btn-secondary min-h-10 px-4 text-[13px]"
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

            {/* Totals Ledger */}
            <div className="space-y-2.5 border-b border-line py-5 text-[13.5px]">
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
                <span>Insured shipping</span>
                <span className="tabular-nums text-ink">
                  {shippingCost === 0 ? 'Free' : formatINR(shippingCost)}
                </span>
              </div>
              {paymentMethod === 'card' && selectedEmiPlan && (
                <div className="flex justify-between text-brand">
                  <span>Selected EMI ({selectedEmiPlan.tenure_months}M)</span>
                  <span className="font-medium tabular-nums">
                    {formatINRCompact(selectedEmiPlan.monthly_emi)}/mo
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between py-5">
              <span className="font-display text-[16px] font-semibold text-ink">Total</span>
              <span className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                {formatINR(grandTotal)}
              </span>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary btn-lg w-full">
              <span>{submitting ? 'Placing order...' : 'Place order'}</span>
              {!submitting && (
                <span className="tabular-nums opacity-90">({formatINRCompact(grandTotal)})</span>
              )}
            </button>

            <div className="mt-5 space-y-2 text-[12px] text-ink-subtle">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.8} aria-hidden="true" />
                <span>Factory-sealed hardware with official India warranty</span>
              </p>
              <p className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.8} aria-hidden="true" />
                <span>GST invoice generated automatically after order</span>
              </p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
