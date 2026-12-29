import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Banknote,
  ChevronDown,
  CreditCard,
  Info,
  Lock,
  Smartphone,
} from 'lucide-react';
import { api } from '../lib/api';
import { EASE_OUT, SPRING_TAB } from '../lib/animations';
import { formatINR, formatINRCompact, formatVariantLabel } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useMiniCart } from '../context/MiniCartContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';
import { BrandMark } from '../components/ui/BrandMark';

const PAYMENT_OPTIONS = [
  { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
  { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
];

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
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setShippingAddress((prev) => prev || user?.address || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .get('/api/cart.php')
      .then((res) => {
        if (active) setCart(res);
      })
      .catch((err) => {
        showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const next = {
      shippingAddress: validateField('shippingAddress'),
    };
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
      };
      if (paymentMethod === 'card') {
        payload.card_number = cardNumber.replace(/\s+/g, '');
        payload.card_expiry = cardExpiry;
        payload.card_cvv = cardCvv;
      } else if (paymentMethod === 'upi') {
        payload.upi_id = upiId.trim();
      }
      const res = await api.post('/api/checkout.php', payload);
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
        <Link to="/" className="flex min-h-[44px] items-center gap-2.5 text-ink">
          <BrandMark className="h-5 w-5" />
          <span className="font-display text-[15px] font-semibold tracking-[-0.025em]">The Mobile Store</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="hidden items-center gap-1.5 text-[13px] font-medium text-ink-muted sm:inline-flex">
            <Lock className="h-3.5 w-3.5" /> Secure checkout
          </span>
          <Link
            to="/cart"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-ink hover:text-brand"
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
            className="btn-press mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white"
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
        <h1 className="text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
          Checkout
        </h1>

        {/* Mobile collapsible summary */}
        <div className="mt-6 overflow-hidden rounded-[14px] bg-surface lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((o) => !o)}
            aria-expanded={mobileSummaryOpen}
            className="flex min-h-[56px] w-full items-center justify-between px-4 text-[14px] font-medium text-ink"
          >
            <span className="flex items-center gap-2">
              <span>{mobileSummaryOpen ? 'Hide order summary' : 'Show order summary'}</span>
              <ChevronDown
                className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${
                  mobileSummaryOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
            <span className="font-semibold tabular-nums">{formatINRCompact(cart.total)}</span>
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
                <div className="flex justify-between border-t border-line pt-3 text-ink-muted">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} noValidate className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-[18px] bg-surface p-6 sm:p-7">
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
                className={`mt-2 w-full rounded-[4px] border bg-surface p-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:outline-none ${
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
            </section>

            <section className="rounded-[18px] bg-surface p-6 sm:p-7">
              <h2 className="text-[18px] font-semibold text-ink">2. Payment method</h2>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {PAYMENT_OPTIONS.map(({ id, label, icon: Icon }) => {
                  const active = paymentMethod === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(id);
                        setErrors((prev) => ({ shippingAddress: prev.shippingAddress }));
                      }}
                      className={`btn-press relative flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-[12px] border p-4 text-[14px] font-medium transition-colors ${
                        active ? 'border-transparent text-brand' : 'border-line-strong text-ink-muted hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="payment-active-ring"
                          transition={SPRING_TAB}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-[12px] border-2 border-brand bg-brand-soft"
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
                    className="mt-5 space-y-4 rounded-[12px] bg-canvas p-5"
                  >
                    <p className="flex items-start gap-2 text-[13px] text-ink-muted">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      <span>Demo checkout: no real card charge is processed.</span>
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
                        className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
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
                          className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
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
                          className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
                        />
                        {errors.cardCvv && (
                          <p role="alert" className="mt-1 text-[12px] font-medium text-danger">
                            {errors.cardCvv}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}

                {paymentMethod === 'upi' && (
                  <motion.div
                    key="upi"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="mt-5 space-y-3 rounded-[12px] bg-canvas p-5"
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
                        className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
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
                className="btn-press mt-6 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60 lg:hidden"
              >
                <span>{submitting ? 'Placing order...' : 'Place order'}</span>
                {!submitting && (
                  <span className="tabular-nums opacity-90">({formatINRCompact(cart.total)})</span>
                )}
              </button>
            </section>
          </div>

          <aside className="hidden h-fit rounded-[18px] bg-surface p-7 lg:sticky lg:top-24 lg:col-span-5 lg:block">
            <h2 className="text-[18px] font-semibold text-ink">Order summary</h2>
            <ul className="mt-5 max-h-72 space-y-3.5 overflow-y-auto border-b border-line pb-5">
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

            <div className="mt-4 space-y-2.5 border-b border-line pb-4 text-[14px]">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-ink-muted">
                <span>Shipping</span>
                <span className="tabular-nums text-ink">
                  {cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-between text-[16px] font-semibold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(cart.total)}</span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-press mt-6 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              <span>{submitting ? 'Placing order...' : 'Place order'}</span>
              {!submitting && (
                <span className="tabular-nums opacity-90">({formatINRCompact(cart.total)})</span>
              )}
            </button>
          </aside>
        </form>
      </main>
    </div>
  );
}
