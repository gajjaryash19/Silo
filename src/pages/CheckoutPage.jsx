import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, CreditCard, Smartphone, ShieldCheck, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, formatVariantLabel } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';

export function CheckoutPage() {
  const { user, setCartCount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');

  useEffect(() => {
    setShippingAddress((prev) => prev || user?.address || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    api
      .get('/api/cart.php')
      .then((res) => {
        if (!active) return;
        setCart(res);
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

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      showToast('Please enter a shipping address.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        shipping_address: shippingAddress.trim(),
        payment_method: paymentMethod,
      };
      if (paymentMethod === 'card') {
        payload.card_number = cardNumber;
        payload.card_expiry = cardExpiry;
        payload.card_cvv = cardCvv;
      } else if (paymentMethod === 'upi') {
        payload.upi_id = upiId;
      }
      const res = await api.post('/api/checkout.php', payload);
      setCartCount(0);
      showToast(res.message, 'success');
      navigate(`/checkout/success/${res.order_id}`, { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState label="Preparing checkout..." />;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Your cart is empty</h2>
        <p className="mt-2 text-sm text-slate-500">Add items before proceeding to checkout.</p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white"
        >
          Browse Catalog <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Checkout</h1>

      <form onSubmit={handlePlaceOrder} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">1. Shipping Address</h2>
            <textarea
              rows={3}
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House/Flat no., Street, Landmark, City, State, PIN code"
              className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">2. Payment Method</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
                { id: 'upi', label: 'UPI', icon: Smartphone },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-sm font-medium transition ${
                    paymentMethod === id
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-slate-200 text-slate-600 hover:border-slate-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {paymentMethod === 'card' && (
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Card Number
                  </label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Expiry (MM/YY)
                  </label>
                  <input
                    type="text"
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="08/29"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">CVV</label>
                  <input
                    type="password"
                    required
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    placeholder="123"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'upi' && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <label className="mb-1 block text-xs font-semibold text-slate-600">UPI ID</label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-brand focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 lg:sticky lg:top-24 lg:col-span-5">
          <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-b border-slate-100 pb-4">
            {cart.items.map((item) => (
              <div key={item.cart_item_id} className="flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {item.product_name} <span className="text-slate-400">× {item.quantity}</span>
                  </p>
                  <p className="text-xs text-slate-500">{formatVariantLabel(item)}</p>
                </div>
                <span className="shrink-0 font-semibold text-slate-900">
                  {formatINR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}</span>
            </div>
          </div>

          <div className="mt-4 flex justify-between text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatINR(cart.total)}</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-semibold text-white shadow-md shadow-brand/20 transition hover:bg-brand-hover disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Placing Order...' : `Place Order · ${formatINR(cart.total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
