import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { Loader2, Minus, Plus, Smartphone, Trash2, Truck, X } from 'lucide-react';
import { Basket } from '@lucasmarkes/hairline/react';
import { api } from '../../lib/api';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_SHEET,
  projectMomentum,
  rubberband,
} from '../../lib/animations';
import {
  FREE_SHIPPING_THRESHOLD,
  formatINR,
  formatVariantLabel,
} from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useLenisContext } from '../../context/LenisContext';
import { useMiniCart } from '../../context/MiniCartContext';
import { useToast } from '../../context/ToastContext';
import { SmartProductImage } from '../ui/SmartProductImage';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function MiniCartDrawer() {
  const { isOpen, refreshKey, closeCart } = useMiniCart();
  const { isAuthenticated, setCartCount } = useAuth();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const titleId = useId();
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const undoGuardRef = useRef(new Set());

  const [cart, setCart] = useState({
    items: [],
    subtotal: 0,
    shipping_cost: 0,
    total: 0,
    shipping_threshold: FREE_SHIPPING_THRESHOLD,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const x = useMotionValue(0);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    committed: false,
    offsetAtStart: 0,
    samples: [],
  });
  const animControlsRef = useRef(null);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({
        items: [],
        subtotal: 0,
        shipping_cost: 0,
        total: 0,
        shipping_threshold: FREE_SHIPPING_THRESHOLD,
      });
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/api/cart.php');
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
    } catch (err) {
      setError(err.message || 'Unable to load your bag.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setCartCount]);

  useEffect(() => {
    if (isOpen) {
      x.set(0);
      fetchCart();
    }
  }, [isOpen, refreshKey, fetchCart, x]);

  useEffect(() => {
    if (!isOpen) return undefined;

    triggerRef.current = document.activeElement;
    const releaseScroll = lockScroll();

    const raf = requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = panel.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) focusables[0].focus();
      else panel.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeCart();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = Array.from(panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      animControlsRef.current?.stop?.();
      releaseScroll();
      const prev = triggerRef.current;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
        prev.focus();
      }
    };
  }, [isOpen, closeCart, lockScroll]);

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('button, a, input, select, textarea')) return;
    animControlsRef.current?.stop?.();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      committed: false,
      offsetAtStart: x.get(),
      samples: [{ t: performance.now(), x: e.clientX }],
    };
  };

  const handlePointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.committed) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        st.active = false;
        return;
      }
      if (Math.abs(dx) < 8) return;
      st.committed = true;
      panelRef.current?.setPointerCapture?.(e.pointerId);
    }
    const width = panelRef.current?.offsetWidth || 380;
    const raw = st.offsetAtStart + dx;
    const nextX = raw < 0 ? rubberband(raw, width, 0.55) : raw;
    x.set(nextX);

    const now = performance.now();
    st.samples.push({ t: now, x: e.clientX });
    st.samples = st.samples.filter((s) => now - s.t <= 120);
  };

  const handlePointerUp = (e) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    if (!st.committed) return;

    const width = panelRef.current?.offsetWidth || 380;
    const samples = st.samples;
    let velocity = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.005) velocity = (last.x - first.x) / dt;
    }

    const current = x.get();
    const projected = current + projectMomentum(velocity, 0.99);
    if (projected > width * 0.35) {
      animControlsRef.current = animate(x, width, {
        ...SPRING_SHEET,
        velocity,
        onComplete: () => {
          closeCart();
        },
      });
    } else {
      animControlsRef.current = animate(x, 0, {
        ...SPRING_SHEET,
        velocity,
      });
    }
  };

  const updateQty = async (item, nextQty) => {
    if (nextQty < 1) {
      removeItem(item);
      return;
    }
    if (nextQty > item.stock_quantity) {
      showToast(`Max stock reached: ${item.stock_quantity} available`, 'warning');
      return;
    }
    setBusyId(item.cart_item_id);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'update',
        cart_item_id: item.cart_item_id,
        quantity: nextQty,
      });
      setCart(res);
      setCartCount(Number(res.cart_count) || 0);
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

  const threshold = cart.shipping_threshold || FREE_SHIPPING_THRESHOLD;
  const remaining = Math.max(0, threshold - (Number(cart.subtotal) || 0));
  const progressRatio = Math.min(1, (Number(cart.subtotal) || 0) / threshold);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={closeCart}
            className="no-print fixed inset-0 z-[180] bg-obsidian/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%', transition: { duration: 0.22, ease: EASE_OUT } }}
            transition={{ duration: 0.28, ease: EASE_DRAWER }}
            className="no-print fixed inset-y-0 right-0 z-[190] flex w-full max-w-[420px]"
          >
            <motion.aside
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              data-lenis-prevent
              style={{ x }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="flex h-full w-full touch-pan-y flex-col bg-surface text-ink shadow-[var(--shadow-drawer)] outline-none"
            >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 id={titleId} className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
                  Your bag
                </h2>
                <p className="text-[13px] text-ink-muted tabular-nums">
                  {(() => {
                    const count = cart.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
                    return `${count} item${count === 1 ? '' : 's'}`;
                  })()}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close bag"
                className="btn-press -mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-ink"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <ShoppingBag className="h-10 w-10 text-ink-muted/60" strokeWidth={1.5} />
                <p className="mt-4 text-[16px] font-semibold text-ink">Sign in to view your bag</p>
                <p className="mt-1.5 max-w-[28ch] text-[14px] text-ink-muted">
                  Your saved devices and cart quantities sync across your account.
                </p>
                <Link
                  to="/login"
                  onClick={closeCart}
                  className="btn-press mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover"
                >
                  Sign in
                </Link>
              </div>
            ) : loading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-ink-muted">
                <Loader2 className="h-5 w-5 animate-spin text-brand" />
                <span className="text-[14px]">Loading bag...</span>
              </div>
            ) : error ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <p className="text-[14px] text-danger">{error}</p>
                <button
                  type="button"
                  onClick={fetchCart}
                  className="btn-press mt-4 inline-flex min-h-[44px] items-center rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                >
                  Retry
                </button>
              </div>
            ) : cart.items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Basket className="hairline-on-surface w-36 max-w-full" intensity={0.6} label="Empty shopping basket" />
                <p className="mt-2 text-[16px] font-semibold text-ink">Your bag is empty</p>
                <p className="mt-1.5 max-w-[26ch] text-[14px] text-ink-muted">
                  Explore flagship phones, watches, and essentials.
                </p>
                <Link
                  to="/products"
                  onClick={closeCart}
                  className="btn-press mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
                >
                  Browse catalog
                </Link>
              </div>
            ) : (
              <>
                <div className="border-b border-line bg-canvas px-5 py-3.5">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    <Truck className="h-4 w-4 shrink-0 text-brand" />
                    {remaining === 0 ? (
                      <span className="text-ok">Free insured shipping unlocked</span>
                    ) : (
                      <span>
                        Add <strong className="tabular-nums">{formatINR(remaining)}</strong> for free shipping
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-sunk">
                    <div
                      className="h-full w-full origin-left rounded-full bg-brand transition-transform duration-300 ease-[var(--ease-out)]"
                      style={{ transform: `scaleX(${progressRatio})` }}
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-3" data-lenis-prevent>
                  <ul className="divide-y divide-line">
                    {cart.items.map((item) => (
                      <li key={item.cart_item_id} className="flex gap-3.5 py-4">
                        <Link
                          to={`/products/${item.product_id}`}
                          onClick={closeCart}
                          className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-surface ring-1 ring-black/[0.06]"
                        >
                          {item.image_src ? (
                            <SmartProductImage
                              src={item.image_src}
                              alt={item.product_name}
                              paddingClass="p-1.5"
                            />
                          ) : (
                            <Smartphone className="h-7 w-7 text-ink-muted/60" />
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/products/${item.product_id}`}
                              onClick={closeCart}
                              className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink hover:text-brand"
                            >
                              {item.product_name}
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === item.cart_item_id}
                              onClick={() => removeItem(item)}
                              aria-label={`Remove ${item.product_name}`}
                              className="btn-press -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="text-[12px] text-ink-muted">{formatVariantLabel(item)}</p>
                          <div className="mt-2.5 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
                              <button
                                type="button"
                                disabled={busyId === item.cart_item_id}
                                onClick={() => updateQty(item, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="btn-press flex h-11 w-11 items-center justify-center rounded-l-full text-ink hover:bg-surface-sunk disabled:opacity-40"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[24px] text-center text-[13px] font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={busyId === item.cart_item_id || item.quantity >= item.stock_quantity}
                                onClick={() => updateQty(item, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="btn-press flex h-11 w-11 items-center justify-center rounded-r-full text-ink hover:bg-surface-sunk disabled:opacity-40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="text-[14px] font-semibold text-ink tabular-nums">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-line bg-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="flex items-center justify-between text-[14px] text-ink-muted">
                    <span>Subtotal</span>
                    <span className="font-semibold text-ink tabular-nums">{formatINR(cart.subtotal)}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-ink-subtle">
                    Shipping ({cart.shipping_cost === 0 ? 'Free' : formatINR(cart.shipping_cost)}) calculated in bag.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <Link
                      to="/cart"
                      onClick={closeCart}
                      className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-semibold text-ink hover:bg-surface-sunk"
                    >
                      View bag
                    </Link>
                    <Link
                      to="/checkout"
                      onClick={closeCart}
                      className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-hover"
                    >
                      Checkout
                    </Link>
                  </div>
                </div>
              </>
            )}
            </motion.aside>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
