import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, Smartphone, Trash2, Truck } from 'lucide-react';
import { Basket } from '@lucasmarkes/hairline/react';
import { api } from '../lib/api';
import { EASE_OUT } from '../lib/animations';
import {
  FREE_SHIPPING_THRESHOLD,
  formatINR,
  formatVariantLabel,
} from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useMiniCart } from '../context/MiniCartContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';
import { SmartProductImage } from '../components/ui/SmartProductImage';

export function CartPage() {
  const { setCartCount } = useAuth();
  const { notifyCartChanged } = useMiniCart();
  const { showToast } = useToast();
  const [cart, setCart] = useState({
    items: [],
    subtotal: 0,
    shipping_cost: 0,
    total: 0,
    shipping_threshold: FREE_SHIPPING_THRESHOLD,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [stockNoticeId, setStockNoticeId] = useState(null);
  const undoGuardRef = useRef(new Set());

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

  const updateQty = async (item, nextQty) => {
    if (nextQty < 1) return;
    if (nextQty > item.stock_quantity) {
      setStockNoticeId(item.cart_item_id);
      return;
    }
    setStockNoticeId(null);
    setBusyId(item.cart_item_id);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'update',
        cart_item_id: item.cart_item_id,
        quantity: nextQty,
      });
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
      notifyCartChanged();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item) => {
    const snapshot = {
      variant_id: item.variant_id,
      quantity: item.quantity,
      product_name: item.product_name,
    };
    const token = `${item.cart_item_id}-${Date.now()}`;
    setBusyId(item.cart_item_id);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'remove',
        cart_item_id: item.cart_item_id,
      });
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
      notifyCartChanged();

      showToast(`Removed ${snapshot.product_name}`, 'info', {
        duration: 5500,
        action: {
          label: 'Undo',
          onClick: async () => {
            if (undoGuardRef.current.has(token)) return;
            undoGuardRef.current.add(token);
            try {
              const restored = await api.post('/api/cart.php', {
                action: 'add',
                variant_id: snapshot.variant_id,
                quantity: snapshot.quantity,
              });
              setCart(restored);
              setCartCount(Number(restored.cart_count) || 0);
              notifyCartChanged();
              showToast(`Restored ${snapshot.product_name}`, 'success');
            } catch (err) {
              showToast(err.message || 'Could not restore item (stock may have changed).', 'error');
            } finally {
              undoGuardRef.current.delete(token);
            }
          },
        },
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingState label="Loading your bag..." />;

  const threshold = cart.shipping_threshold || FREE_SHIPPING_THRESHOLD;
  const remaining = Math.max(0, threshold - (Number(cart.subtotal) || 0));
  const progressRatio = Math.min(1, (Number(cart.subtotal) || 0) / threshold);
  const totalCount = cart.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);

  return (
    <div className="bg-canvas py-10 lg:py-14">
      <div className="wrap">
        <div className="border-b border-line pb-6">
          <h1 className="text-[clamp(1.75rem,3vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-ink">
            Your bag
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted tabular-nums">
            {totalCount} item{totalCount === 1 ? '' : 's'}
          </p>
        </div>

        {cart.items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-[18px] bg-surface-sunk px-6 py-16 text-center">
            <Basket className="hairline-on-sunk w-44 max-w-full" intensity={0.6} label="Empty shopping basket" />
            <h2 className="mt-2 text-[20px] font-semibold text-ink">Your bag is empty</h2>
            <p className="mt-1.5 text-[14px] text-ink-muted">
              Explore flagship smartphones, watches, and essentials.
            </p>
            <Link
              to="/products"
              className="btn-press mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
            >
              Browse catalog
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-8">
              <div className="rounded-[14px] bg-surface p-4 sm:p-5">
                <div className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
                  <Truck className="h-4 w-4 shrink-0 text-brand" />
                  {remaining === 0 ? (
                    <span>
                      Free insured shipping <strong className="text-ok">unlocked</strong>
                    </span>
                  ) : (
                    <span>
                      Add <strong className="tabular-nums">{formatINR(remaining)}</strong> more for
                      free insured shipping
                    </span>
                  )}
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-sunk">
                  <div
                    className="h-full w-full origin-left rounded-full bg-brand transition-transform duration-300 ease-[var(--ease-out)]"
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>
              </div>

              <ul className="mt-6 divide-y divide-line border-y border-line">
                <AnimatePresence initial={false}>
                  {cart.items.map((item) => {
                    const atMax = item.quantity >= item.stock_quantity;
                    return (
                      <motion.li
                        key={item.cart_item_id}
                        layout
                        exit={{ opacity: 0, height: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
                          <Link
                            to={`/products/${item.product_id}`}
                            className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface ring-1 ring-black/[0.06]"
                          >
                            {item.image_src ? (
                              <SmartProductImage
                                src={item.image_src}
                                alt={item.product_name}
                                paddingClass="p-2"
                              />
                            ) : (
                              <Smartphone className="h-8 w-8 text-ink-muted/50" />
                            )}
                          </Link>

                          <div className="min-w-0 flex-1">
                            {item.brand_name && (
                              <p className="text-[12px] font-medium text-ink-muted">
                                {item.brand_name}
                              </p>
                            )}
                            <Link
                              to={`/products/${item.product_id}`}
                              className="block truncate text-[16px] font-semibold text-ink hover:text-brand"
                            >
                              {item.product_name}
                            </Link>
                            <p className="mt-0.5 text-[13px] text-ink-muted">
                              {formatVariantLabel(item)}
                            </p>
                            <p className="mt-1 text-[14px] font-medium text-ink tabular-nums">
                              {formatINR(item.price)}
                            </p>
                            {(stockNoticeId === item.cart_item_id || atMax) && (
                              <p className="mt-1 text-[12px] font-medium text-warn tabular-nums">
                                Max stock reached: {item.stock_quantity} available
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
                              <button
                                type="button"
                                disabled={busyId === item.cart_item_id || item.quantity <= 1}
                                onClick={() => updateQty(item, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="btn-press flex h-11 w-11 items-center justify-center rounded-l-full text-ink hover:bg-surface-sunk disabled:opacity-40"
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="min-w-[28px] text-center text-[14px] font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={busyId === item.cart_item_id}
                                onClick={() => updateQty(item, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className={`btn-press flex h-11 w-11 items-center justify-center rounded-r-full text-ink hover:bg-surface-sunk disabled:opacity-40 ${
                                  atMax ? 'opacity-40' : ''
                                }`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>

                            <p className="w-28 text-right text-[15px] font-semibold text-ink tabular-nums">
                              {formatINR(item.price * item.quantity)}
                            </p>

                            <button
                              type="button"
                              disabled={busyId === item.cart_item_id}
                              onClick={() => removeItem(item)}
                              aria-label={`Remove ${item.product_name}`}
                              className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                            >
                              <Trash2 className="h-[18px] w-[18px]" />
                            </button>
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </div>

            <aside className="h-fit rounded-[18px] bg-surface p-6 sm:p-7 lg:sticky lg:top-24 lg:col-span-4">
              <h2 className="text-[18px] font-semibold text-ink">Order summary</h2>
              <div className="mt-5 space-y-3 border-b border-line pb-4 text-[14px]">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span className="font-medium text-ink tabular-nums">
                    {formatINR(cart.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>Shipping</span>
                  <span className="font-medium text-ink tabular-nums">
                    {cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex justify-between text-[16px] font-semibold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(cart.total)}</span>
              </div>
              <Link
                to="/checkout"
                className="btn-press mt-6 flex min-h-[48px] w-full items-center justify-center rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
              >
                Proceed to checkout
              </Link>
              <Link
                to="/products"
                className="mt-3 flex min-h-[44px] items-center justify-center text-[14px] font-medium text-ink-muted hover:text-ink"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
