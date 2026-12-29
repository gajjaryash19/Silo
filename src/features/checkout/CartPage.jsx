import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
} from 'lucide-react';
import { Basket } from '@lucasmarkes/hairline/react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import {
  FREE_SHIPPING_THRESHOLD,
  formatINR,
  formatVariantLabel,
} from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useMiniCart } from '@/contexts/MiniCartContext';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { SmartProductImage } from '@/components/ui/ProductImage';

export function CartPage() {
  const reduceMotion = useReducedMotion();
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
    <div className="min-h-[calc(100svh-4rem)] bg-canvas py-6 sm:py-9 lg:py-12">
      <div className="wrap">
        {/* Editorial Bag Header */}
        <header className="flex flex-col gap-3 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display overflow-visible pb-[0.06em] text-[clamp(2.2rem,4.4vw,3.45rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
              Your bag
            </h1>
            <p className="mt-1.5 text-[14px] text-ink-muted tabular-nums">
              {totalCount === 0
                ? 'No devices selected yet'
                : `${totalCount} item${totalCount === 1 ? '' : 's'} ready for insured dispatch`}
            </p>
          </div>

          {cart.items.length > 0 && (
            <Link
              to="/products"
              className="btn-press inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full bg-surface px-4 text-[13.5px] font-medium text-ink ring-1 ring-black/[0.08] hover:bg-surface-sunk"
            >
              <span>Continue shopping</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            </Link>
          )}
        </header>

        {cart.items.length === 0 ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SPRING_GLASS_CARD}
            className="flex flex-col items-center justify-center rounded-[32px] bg-surface px-6 py-20 text-center shadow-[0_18px_48px_-32px_rgba(0,0,0,0.16)] ring-1 ring-black/[0.06]"
          >
            <Basket
              className="hairline-on-surface w-44 max-w-full"
              intensity={0.6}
              label="Empty shopping basket"
            />
            <h2 className="font-display mt-4 text-[24px] font-semibold tracking-[-0.025em] text-ink">
              Your bag is empty
            </h2>
            <p className="mt-2 max-w-[36ch] text-[14.5px] text-ink-muted">
              Explore authorized smartphones, smartwatches, laptops, and accessories.
            </p>
            <Link
              to="/products"
              className="btn-press mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-obsidian px-7 text-[14.5px] font-semibold text-white hover:bg-ink-hover"
            >
              <span>Explore catalog</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12 lg:gap-10">
            {/* LEFT: Free Shipping Slab + Sculpted Device Cards */}
            <div className="space-y-4 lg:col-span-7 xl:col-span-8">
              {/* Free Insured Shipping Progress Card */}
              <div className="rounded-[24px] bg-surface p-5 shadow-[0_10px_28px_-22px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
                  <div className="flex items-center gap-2.5 font-medium text-ink">
                    <Truck
                      className={`h-4 w-4 shrink-0 ${remaining === 0 ? 'text-ok' : 'text-brand'}`}
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    {remaining === 0 ? (
                      <span>Free insured express shipping unlocked</span>
                    ) : (
                      <span>
                        Add <strong className="font-semibold tabular-nums">{formatINR(remaining)}</strong> more for free insured shipping
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] font-semibold text-ink-subtle tabular-nums">
                    {Math.round(progressRatio * 100)}%
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-sunk">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: progressRatio }}
                    transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                    className={`h-full w-full origin-left rounded-full ${
                      remaining === 0 ? 'bg-ok' : 'bg-brand'
                    }`}
                  />
                </div>
              </div>

              {/* Sculpted Cart Item Cards */}
              <ul className="space-y-3.5">
                <AnimatePresence initial={false}>
                  {cart.items.map((item, idx) => {
                    const atMax = item.quantity >= item.stock_quantity;
                    const variantText = formatVariantLabel(item);
                    const isBusy = busyId === item.cart_item_id;
                    return (
                      <motion.li
                        key={item.cart_item_id}
                        layout={!reduceMotion}
                        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0, transition: { duration: 0.12 } }
                            : { opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.2, ease: EASE_OUT } }
                        }
                        transition={
                          reduceMotion
                            ? { duration: 0.12 }
                            : { ...SPRING_GLASS_CARD, delay: Math.min(idx, 5) * 0.03 }
                        }
                        className="rounded-[26px] bg-surface p-4 shadow-[0_12px_32px_-24px_rgba(0,0,0,0.14)] ring-1 ring-black/[0.06] sm:p-5"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                          {/* Studio Thumbnail Plinth */}
                          <Link
                            to={`/products/${item.product_id}`}
                            className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-[20px] bg-canvas/65 ring-1 ring-black/[0.05] sm:h-30 sm:w-30"
                          >
                            {item.image_src ? (
                              <SmartProductImage
                                src={item.image_src}
                                alt={item.product_name}
                                paddingClass="p-2.5"
                              />
                            ) : (
                              <Smartphone className="h-9 w-9 text-ink-muted/45" strokeWidth={1.3} />
                            )}
                          </Link>

                          {/* Details + Inline Actions */}
                          <div className="flex min-w-0 flex-1 flex-col gap-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                {item.brand_name && (
                                  <p className="text-[12px] font-medium text-ink-subtle">
                                    {item.brand_name}
                                  </p>
                                )}
                                <Link
                                  to={`/products/${item.product_id}`}
                                  className="font-display block truncate text-[18px] font-semibold tracking-[-0.02em] text-ink hover:text-brand"
                                >
                                  {item.product_name}
                                </Link>
                                {variantText && (
                                  <p className="mt-1 inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[12px] font-medium text-ink-muted">
                                    {variantText}
                                  </p>
                                )}
                              </div>

                              <p className="font-display shrink-0 text-[18px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
                                {formatINR(item.price * item.quantity)}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap items-center gap-3">
                                {/* Bouncy Quantity Stepper */}
                                <div className="inline-flex h-10 items-center rounded-full bg-canvas ring-1 ring-black/[0.07]">
                                  <motion.button
                                    type="button"
                                    disabled={isBusy || item.quantity <= 1}
                                    onClick={() => updateQty(item, item.quantity - 1)}
                                    whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                                    transition={SPRING_GLASS_BOUNCE}
                                    aria-label="Decrease quantity"
                                    className="flex h-10 w-10 items-center justify-center rounded-l-full text-ink transition-colors hover:bg-surface-sunk disabled:opacity-35"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </motion.button>
                                  <span className="min-w-7 text-center text-[13.5px] font-semibold tabular-nums text-ink">
                                    {item.quantity}
                                  </span>
                                  <motion.button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => updateQty(item, item.quantity + 1)}
                                    whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                                    transition={SPRING_GLASS_BOUNCE}
                                    aria-label="Increase quantity"
                                    className={`flex h-10 w-10 items-center justify-center rounded-r-full text-ink transition-colors hover:bg-surface-sunk disabled:opacity-35 ${
                                      atMax ? 'opacity-35' : ''
                                    }`}
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </motion.button>
                                </div>

                                <span className="text-[12.5px] text-ink-subtle tabular-nums">
                                  {formatINR(item.price)} each
                                </span>
                              </div>

                              <motion.button
                                type="button"
                                disabled={isBusy}
                                onClick={() => removeItem(item)}
                                whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                                transition={SPRING_GLASS_BOUNCE}
                                aria-label={`Remove ${item.product_name}`}
                                className="inline-flex min-h-9.5 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-45"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                                <span>Remove</span>
                              </motion.button>
                            </div>

                            {(stockNoticeId === item.cart_item_id || atMax) && (
                              <p className="text-[12px] font-medium text-warn tabular-nums">
                                Maximum stock reached ({item.stock_quantity} available)
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </div>

            {/* RIGHT: Monolithic Obsidian Order Summary */}
            <aside className="lg:sticky lg:top-22 lg:col-span-5 xl:col-span-4">
              <div className="overflow-hidden rounded-[28px] bg-obsidian p-6 text-white shadow-[0_24px_60px_-28px_rgba(0,0,0,0.48)] ring-1 ring-white/10 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-[22px] font-semibold tracking-[-0.025em] text-white">
                    Order summary
                  </h2>
                  <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[12px] font-semibold text-white/85 tabular-nums">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <dl className="mt-6 space-y-3.5 border-y border-white/12 py-5 text-[14px]">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/60">Subtotal</dt>
                    <dd className="font-medium text-white tabular-nums">
                      {formatINR(cart.subtotal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/60">Insured shipping</dt>
                    <dd
                      className={`font-medium tabular-nums ${
                        cart.shipping_cost === 0 ? 'text-[#5EE482]' : 'text-white'
                      }`}
                    >
                      {cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/60">Taxes (GST)</dt>
                    <dd className="text-white/85">Included</dd>
                  </div>
                </dl>

                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <span className="text-[14px] font-medium text-white/70">Total</span>
                  <span className="font-display text-[28px] font-semibold tracking-[-0.03em] text-white tabular-nums">
                    {formatINR(cart.total)}
                  </span>
                </div>

                <div className="mt-6 space-y-2.5">
                  <motion.div
                    whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                    transition={SPRING_GLASS_BOUNCE}
                  >
                    <Link
                      to="/checkout"
                      className="flex min-h-12.5 w-full items-center justify-center gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(0,102,204,0.65)] transition-colors hover:bg-brand-hover"
                    >
                      <span>Proceed to checkout</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </motion.div>

                  <Link
                    to="/products"
                    className="btn-press flex min-h-11 w-full items-center justify-center rounded-full border border-white/15 text-[13.5px] font-medium text-white/80 transition-colors hover:border-white/30 hover:text-white"
                  >
                    Continue shopping
                  </Link>
                </div>

                <ul className="mt-6 space-y-2.5 border-t border-white/12 pt-5 text-[12.5px] text-white/65">
                  <li className="flex items-center gap-2.5">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[#5EE482]" aria-hidden="true" />
                    <span>Factory-sealed with official warranty</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                    <span>Itemized GST invoice issued per order</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <RefreshCw className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                    <span>7-day doorstep replacement guarantee</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
