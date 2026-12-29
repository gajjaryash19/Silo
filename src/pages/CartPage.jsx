import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Smartphone, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { formatINR, formatVariantLabel } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';

export function CartPage() {
  const { setCartCount } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState({ items: [], subtotal: 0, shipping_cost: 0, total: 0, shipping_threshold: 1999 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadCart = async () => {
    try {
      const res = await api.get('/api/cart.php');
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateQty = async (cartItemId, quantity) => {
    setBusyId(cartItemId);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'update',
        cart_item_id: cartItemId,
        quantity,
      });
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (cartItemId) => {
    setBusyId(cartItemId);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'remove',
        cart_item_id: cartItemId,
      });
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
      showToast('Item removed from cart.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState label="Loading your cart..." />;

  const threshold = cart.shipping_threshold || 1999;
  const remaining = Math.max(0, threshold - cart.subtotal);
  const progress = Math.min(100, (cart.subtotal / threshold) * 100);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Shopping Cart</h1>

      {cart.items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-20 text-center">
          <ShoppingBag className="h-14 w-14 text-slate-300" />
          <h2 className="mt-4 text-xl font-semibold text-slate-900">Your cart is empty</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore our latest flagship smartphones and accessories.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Start Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-2xl border border-slate-200/80 bg-brand-soft/40 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <Truck className="h-4 w-4 text-brand" />
                {remaining === 0 ? (
                  <span>You unlocked <strong className="text-emerald-700">Free Express Shipping!</strong></span>
                ) : (
                  <span>Add <strong>{formatINR(remaining)}</strong> more for free shipping</span>
                )}
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {cart.items.map((item) => (
              <div
                key={item.cart_item_id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/products/${item.product_id}`}
                  className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-50 p-2"
                >
                  {item.image_src ? (
                    <img src={item.image_src} alt={item.product_name} className="h-full w-full object-contain" />
                  ) : (
                    <Smartphone className="h-10 w-10 text-slate-300" />
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {item.brand_name}
                  </p>
                  <Link
                    to={`/products/${item.product_id}`}
                    className="truncate text-base font-semibold text-slate-900 hover:text-brand"
                  >
                    {item.product_name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">{formatVariantLabel(item)}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatINR(item.price)}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center rounded-full border border-slate-200">
                    <button
                      type="button"
                      disabled={busyId === item.cart_item_id}
                      onClick={() => updateQty(item.cart_item_id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="flex h-9 w-8 items-center justify-center rounded-l-full text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={busyId === item.cart_item_id || item.quantity >= item.stock_quantity}
                      onClick={() => updateQty(item.cart_item_id, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="flex h-9 w-8 items-center justify-center rounded-r-full text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="w-24 text-right text-sm font-bold text-slate-900">
                    {formatINR(item.price * item.quantity)}
                  </p>

                  <button
                    type="button"
                    disabled={busyId === item.cart_item_id}
                    onClick={() => removeItem(item.cart_item_id)}
                    aria-label="Remove item"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
            <div className="mt-4 space-y-3 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-medium text-slate-900">
                  {cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}
                </span>
              </div>
            </div>
            <div className="mt-4 flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{formatINR(cart.total)}</span>
            </div>
            <Link
              to="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-semibold text-white shadow-md shadow-brand/20 transition hover:bg-brand-hover"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/products"
              className="mt-3 block text-center text-xs font-medium text-slate-500 hover:text-brand"
            >
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
