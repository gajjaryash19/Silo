import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { api } from '../lib/api';
import { EASE_DRAWER, EASE_OUT } from '../lib/animations';
import { formatDate, formatINR, formatINRCompact } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useLenisContext } from '../context/LenisContext';
import { useMiniCart } from '../context/MiniCartContext';
import { useTransitionNavigate } from '../context/RouteTransitionContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';
import { SpecIcon } from '../components/ui/SpecIcon';
import { SmartProductImage } from '../components/ui/SmartProductImage';
import { isLightSwatch, resolveColorHex } from '../components/ui/ColorSwatch';

const EMI_MONTHS = [3, 6, 9, 12];

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useTransitionNavigate();
  const { isAuthenticated, setCartCount } = useAuth();
  const { openCart } = useMiniCart();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStorage, setSelectedStorage] = useState(0);
  const [selectedRam, setSelectedRam] = useState(0);
  const [switchNotice, setSwitchNotice] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [emiOpen, setEmiOpen] = useState(false);
  const [emiMonths, setEmiMonths] = useState(12);
  const [emiPlans, setEmiPlans] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [showStickyBuy, setShowStickyBuy] = useState(false);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const inlineBuyBtnRef = useRef(null);
  const touchStartXRef = useRef(null);
  const lightboxRef = useRef(null);
  const lightboxTriggerRef = useRef(null);
  const wishlistedRef = useRef(isWishlisted);
  wishlistedRef.current = isWishlisted;
  const activeProductIdRef = useRef(product?.product_id ?? null);
  activeProductIdRef.current = product?.product_id ?? null;
  const pendingWishlistIdsRef = useRef(new Set());

  const syncWishlistBusy = useCallback(() => {
    setWishlistBusy(pendingWishlistIdsRef.current.has(activeProductIdRef.current));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSwitchNotice('');
    setReviewSubmitted(false);
    setReviewError('');
    api
      .get(`/api/products.php?id=${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        const p = res.product;
        activeProductIdRef.current = p.product_id;
        setProduct(p);
        setIsWishlisted(Boolean(res.is_wishlisted));
        setWishlistBusy(pendingWishlistIdsRef.current.has(p.product_id));
        const firstVariant = p.variants?.[0];
        if (firstVariant) {
          setSelectedColor(firstVariant.color || '');
          setSelectedStorage(Number(firstVariant.storage_gb) || 0);
          setSelectedRam(Number(firstVariant.ram_gb) || 0);
        }
        setActiveImage(p.images?.[0]?.image_src || '');
        setQuantity(1);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const variants = useMemo(() => product?.variants || [], [product]);

  const colors = useMemo(
    () => [...new Set(variants.map((v) => v.color).filter(Boolean))],
    [variants]
  );
  const rams = useMemo(
    () =>
      [...new Set(variants.map((v) => Number(v.ram_gb) || 0).filter((x) => x > 0))].sort(
        (a, b) => a - b
      ),
    [variants]
  );
  const storages = useMemo(
    () =>
      [...new Set(variants.map((v) => Number(v.storage_gb) || 0).filter((x) => x > 0))].sort(
        (a, b) => a - b
      ),
    [variants]
  );

  const activeVariant = useMemo(() => {
    if (variants.length === 0) return null;
    return (
      variants.find(
        (v) =>
          (!colors.length || v.color === selectedColor) &&
          (!storages.length || (Number(v.storage_gb) || 0) === selectedStorage) &&
          (!rams.length || (Number(v.ram_gb) || 0) === selectedRam)
      ) || null
    );
  }, [variants, colors.length, storages.length, rams.length, selectedColor, selectedStorage, selectedRam]);

  // Clamp quantity whenever variant stock changes
  useEffect(() => {
    if (!activeVariant) return;
    const stock = Number(activeVariant.stock_quantity) || 0;
    setQuantity((prev) => (stock <= 0 ? 1 : Math.min(prev, stock)));
  }, [activeVariant]);

  const matchCheck = useCallback(
    (attr, val) => {
      return variants.some((v) => {
        const c = attr === 'color' ? val : selectedColor;
        const r = attr === 'ram' ? val : selectedRam;
        const s = attr === 'storage' ? val : selectedStorage;
        return (
          (!colors.length || v.color === c) &&
          (!rams.length || (Number(v.ram_gb) || 0) === r) &&
          (!storages.length || (Number(v.storage_gb) || 0) === s)
        );
      });
    },
    [variants, colors.length, rams.length, storages.length, selectedColor, selectedRam, selectedStorage]
  );

  const selectAttribute = (attr, value) => {
    const targetColor = attr === 'color' ? value : selectedColor;
    const targetRam = attr === 'ram' ? value : selectedRam;
    const targetStorage = attr === 'storage' ? value : selectedStorage;

    const exact = variants.find(
      (v) =>
        (!colors.length || v.color === targetColor) &&
        (!rams.length || (Number(v.ram_gb) || 0) === targetRam) &&
        (!storages.length || (Number(v.storage_gb) || 0) === targetStorage)
    );

    if (exact) {
      setSelectedColor(exact.color || '');
      setSelectedRam(Number(exact.ram_gb) || 0);
      setSelectedStorage(Number(exact.storage_gb) || 0);
      setSwitchNotice('');
      return;
    }

    // Nearest valid variant matching the newly chosen attribute
    const matchingNew = variants.filter((v) => {
      if (attr === 'color') return v.color === value;
      if (attr === 'ram') return (Number(v.ram_gb) || 0) === value;
      return (Number(v.storage_gb) || 0) === value;
    });

    const fallback =
      matchingNew.find(
        (v) =>
          (attr !== 'color' && colors.length && v.color === selectedColor) ||
          (attr !== 'storage' && storages.length && (Number(v.storage_gb) || 0) === selectedStorage)
      ) || matchingNew[0];

    if (!fallback) return;

    const changes = [];
    if (colors.length && fallback.color !== targetColor) changes.push(fallback.color);
    if (rams.length && (Number(fallback.ram_gb) || 0) !== targetRam) changes.push(`${fallback.ram_gb} GB`);
    if (storages.length && (Number(fallback.storage_gb) || 0) !== targetStorage)
      changes.push(`${fallback.storage_gb} GB`);

    setSelectedColor(fallback.color || '');
    setSelectedRam(Number(fallback.ram_gb) || 0);
    setSelectedStorage(Number(fallback.storage_gb) || 0);

    const chosenLabel = attr === 'color' ? value : `${value} GB`;
    setSwitchNotice(
      `Switched to ${changes.join(', ')} (previous option unavailable with ${chosenLabel}).`
    );
  };

  const galleryImages = useMemo(() => {
    const imgs = product?.images || [];
    if (!selectedColor) return imgs;
    const byColor = imgs.filter((i) => i.color === selectedColor);
    return byColor.length > 0 ? byColor : imgs;
  }, [product, selectedColor]);

  useEffect(() => {
    if (galleryImages.length > 0 && !galleryImages.some((i) => i.image_src === activeImage)) {
      setActiveImage(galleryImages[0].image_src);
    }
  }, [galleryImages, activeImage]);

  const activeImgIndex = galleryImages.findIndex((i) => i.image_src === activeImage);

  const stepGallery = useCallback(
    (delta) => {
      if (galleryImages.length <= 1) return;
      const cur = Math.max(0, galleryImages.findIndex((i) => i.image_src === activeImage));
      const next = (cur + delta + galleryImages.length) % galleryImages.length;
      setActiveImage(galleryImages[next].image_src);
      setZoomed(false);
    },
    [galleryImages, activeImage]
  );

  // Lightbox scroll lock, focus trap & keyboard nav
  useEffect(() => {
    if (!lightboxOpen) return undefined;
    lightboxTriggerRef.current = document.activeElement;
    const release = lockScroll();
    const raf = requestAnimationFrame(() => {
      const box = lightboxRef.current;
      if (!box) return;
      const focusables = box.querySelectorAll('button:not([disabled])');
      if (focusables.length > 0) focusables[0].focus();
      else box.focus();
    });
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight') stepGallery(1);
      else if (e.key === 'ArrowLeft') stepGallery(-1);
      else if (e.key === 'Tab' && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll('button:not([disabled])')
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !lightboxRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !lightboxRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      release();
      const prev = lightboxTriggerRef.current;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) prev.focus();
    };
  }, [lightboxOpen, lockScroll, stepGallery]);

  // Sticky mobile buy bar visibility + BackToTop coordination
  useEffect(() => {
    const el = inlineBuyBtnRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowStickyBuy(visible);
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, activeVariant]);

  useEffect(() => {
    if (showStickyBuy) document.body.dataset.stickyBuy = 'true';
    else delete document.body.dataset.stickyBuy;
    return () => {
      delete document.body.dataset.stickyBuy;
    };
  }, [showStickyBuy]);

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    if (!isAuthenticated) {
      showToast('Sign in to add devices to your bag.', 'warning');
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    setAdding(true);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'add',
        variant_id: activeVariant.variant_id,
        quantity,
      });
      setCartCount(Number(res.cart_count) || 0);
      openCart();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to save devices to your wishlist.', 'warning');
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    if (!product) return;
    const targetProductId = product.product_id;
    if (pendingWishlistIdsRef.current.has(targetProductId)) return;
    pendingWishlistIdsRef.current.add(targetProductId);
    syncWishlistBusy();
    try {
      const res = await api.post('/api/user/wishlist.php', { product_id: targetProductId });
      const added = Boolean(res.added);
      if (activeProductIdRef.current === targetProductId) {
        setIsWishlisted(added);
      }

      if (!added) {
        let undone = false;
        showToast('Removed from wishlist', 'info', {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: async () => {
              if (undone || pendingWishlistIdsRef.current.has(targetProductId)) return;
              if (activeProductIdRef.current === targetProductId && wishlistedRef.current) return;
              undone = true;
              pendingWishlistIdsRef.current.add(targetProductId);
              syncWishlistBusy();
              try {
                const re = await api.post('/api/user/wishlist.php', {
                  product_id: targetProductId,
                });
                const reAdded = Boolean(re.added);
                if (activeProductIdRef.current === targetProductId) {
                  setIsWishlisted(reAdded);
                }
                showToast(
                  reAdded ? 'Saved back to wishlist' : 'Removed from wishlist',
                  reAdded ? 'success' : 'info'
                );
              } catch (err) {
                showToast(err.message, 'error');
              } finally {
                pendingWishlistIdsRef.current.delete(targetProductId);
                syncWishlistBusy();
              }
            },
          },
        });
      } else {
        showToast('Saved to wishlist', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      pendingWishlistIdsRef.current.delete(targetProductId);
      syncWishlistBusy();
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    if (!isAuthenticated) {
      showToast('Sign in to submit a review.', 'warning');
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 10) {
      setReviewError('Please write at least 10 characters about your experience.');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post('/api/reviews.php', {
        product_id: product.product_id,
        rating,
        comment: trimmed,
      });
      setComment('');
      setRating(5);
      setReviewSubmitted(true);
      showToast('Review submitted for moderation', 'success');
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const ratingCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    (product?.reviews || []).forEach((r) => {
      const k = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
      counts[k] += 1;
    });
    return counts;
  }, [product]);

  if (loading) return <LoadingState label="Loading device details..." />;
  if (error || !product) {
    return (
      <div className="wrap py-20 text-center">
        <h2 className="text-[24px] font-semibold text-ink">Device not found</h2>
        <p className="mt-2 text-[14px] text-ink-muted">{error || 'This product may have been removed.'}</p>
        <Link
          to="/products"
          className="btn-press mt-6 inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white"
        >
          Back to catalog
        </Link>
      </div>
    );
  }

  const specsEntries = Object.entries(product.specifications || {});
  const stock = activeVariant ? Number(activeVariant.stock_quantity) || 0 : 0;
  const totalReviews = (product.reviews || []).length;

  return (
    <div className="bg-canvas pb-24 lg:pb-20">
      <div className="wrap py-8 lg:py-12">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
          <Link to="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link to="/products" className="hover:text-ink">
            Catalog
          </Link>
          {product.brand_name && (
            <>
              <span>/</span>
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand_name)}`}
                className="hover:text-ink"
              >
                {product.brand_name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-medium text-ink">{product.product_name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Gallery */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-24">
              <div
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') stepGallery(1);
                  if (e.key === 'ArrowLeft') stepGallery(-1);
                }}
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
                  touchStartXRef.current = null;
                  if (Math.abs(dx) > 40) stepGallery(dx < 0 ? 1 : -1);
                }}
                className="group relative flex aspect-4/5 w-full items-center justify-center overflow-hidden rounded-stage bg-surface ring-1 ring-black/[0.06] outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <AnimatePresence mode="wait">
                  {activeImage ? (
                    <motion.div
                      key={activeImage}
                      initial={{ opacity: 0.35, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0.35, scale: 0.985 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      onClick={() => {
                        setZoomed(false);
                        setLightboxOpen(true);
                      }}
                      className="relative h-full w-full cursor-zoom-in"
                    >
                      <SmartProductImage
                        src={activeImage}
                        alt={product.product_name}
                        loading="eager"
                        paddingClass="p-8 sm:p-10"
                      />
                    </motion.div>
                  ) : (
                    <Smartphone className="h-24 w-24 text-ink-muted/35" strokeWidth={1} />
                  )}
                </AnimatePresence>

                {activeImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setLightboxOpen(true);
                    }}
                    aria-label="Inspect image fullscreen"
                    className="btn-press absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-ink hover:bg-surface"
                  >
                    <ZoomIn className="h-4.5 w-4.5" />
                  </button>
                )}

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => stepGallery(-1)}
                      aria-label="Previous image"
                      className="btn-press absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/85 text-ink hover:bg-surface"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepGallery(1)}
                      aria-label="Next image"
                      className="btn-press absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/85 text-ink hover:bg-surface"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {galleryImages.length > 1 && (
                <div className="no-scrollbar mt-3.5 flex gap-3 overflow-x-auto pb-1">
                  {galleryImages.map((img, i) => (
                    <button
                      key={img.image_id}
                      type="button"
                      onClick={() => setActiveImage(img.image_src)}
                      aria-label={`View image ${i + 1}`}
                      className={`btn-press relative h-20 w-20 shrink-0 overflow-hidden rounded-control bg-surface ring-1 transition ${
                        activeImage === img.image_src
                          ? 'ring-2 ring-brand ring-offset-2 ring-offset-canvas'
                          : 'ring-black/[0.08] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <SmartProductImage src={img.image_src} alt="" paddingClass="p-2" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Buy Box */}
          <div className="lg:col-span-6">
            <div className="space-y-6">
              <div>
                {product.brand_name && (
                  <p className="text-[13px] font-medium text-ink-muted">{product.brand_name}</p>
                )}
                <h1 className="mt-1 text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
                  {product.product_name}
                </h1>

                <div className="mt-3 flex items-center gap-2 text-[14px] text-ink-muted tabular-nums">
                  {product.review_count > 0 ? (
                    <>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= Math.round(product.avg_rating)
                                ? 'fill-star text-star'
                                : 'text-line-strong'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-semibold text-ink">
                        {Number(product.avg_rating).toFixed(1)}
                      </span>
                      <span>
                        ({product.review_count} review{product.review_count === 1 ? '' : 's'})
                      </span>
                    </>
                  ) : (
                    <span>No approved reviews yet</span>
                  )}
                </div>
              </div>

              {activeVariant && (
                <div className="border-y border-line py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
                      <p className="text-[clamp(1.75rem,2.6vw,2.125rem)] font-semibold tracking-tight text-ink">
                        {formatINRCompact(activeVariant.price)}
                      </p>
                      {Number(activeVariant.discount_percent) > 0 && activeVariant.mrp && (
                        <>
                          <span className="text-[16px] text-ink-subtle line-through">
                            {formatINRCompact(activeVariant.mrp)}
                          </span>
                          <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-semibold text-ok">
                            Save {formatINRCompact(activeVariant.savings)} ({activeVariant.discount_percent}% off)
                          </span>
                        </>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-2 text-[13px] font-medium tabular-nums ${
                        stock > Number(activeVariant.low_stock_threshold ?? 5)
                          ? 'text-ok'
                          : stock > 0
                            ? 'text-warn'
                            : 'text-danger'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          stock > Number(activeVariant.low_stock_threshold ?? 5)
                            ? 'bg-ok'
                            : stock > 0
                              ? 'bg-warn'
                              : 'bg-danger'
                        }`}
                      />
                      {stock > Number(activeVariant.low_stock_threshold ?? 5)
                        ? `In stock (${stock})`
                        : stock > 0
                          ? `Low stock (${stock} left)`
                          : 'Out of stock'}
                    </span>
                  </div>

                  {/* Interactive EMI Calculator */}
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEmiOpen((o) => {
                          const next = !o;
                          if (next && emiPlans.length === 0) {
                            api
                              .get(`/api/emi.php?amount=${encodeURIComponent(activeVariant.price)}`)
                              .then((res) => setEmiPlans(res.plans || []))
                              .catch(() => {});
                          }
                          return next;
                        });
                      }}
                      aria-expanded={emiOpen}
                      className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
                    >
                      <span className="tabular-nums">
                        No-cost EMI from{' '}
                        <strong className="font-semibold text-ink">
                          {formatINR(Math.round(activeVariant.price / emiMonths), { decimals: 0 })}/mo
                        </strong>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${emiOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    <div className="accordion-body" data-open={emiOpen}>
                      <div className="accordion-inner">
                        <div className="mt-2.5 space-y-3 rounded-xl bg-surface p-4">
                          <div className="flex flex-wrap gap-2">
                            {EMI_MONTHS.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setEmiMonths(m)}
                                className={`btn-press min-h-10 rounded-full border px-3.5 text-[13px] font-medium tabular-nums ${
                                  emiMonths === m
                                    ? 'border-brand bg-brand-soft text-brand'
                                    : 'border-line-strong bg-surface text-ink-muted hover:text-ink'
                                }`}
                              >
                                {m} mo
                              </button>
                            ))}
                          </div>
                          {emiPlans.filter((p) => p.tenure_months === emiMonths).length > 0 ? (
                            <ul className="divide-y divide-line text-[13px]">
                              {emiPlans
                                .filter((p) => p.tenure_months === emiMonths)
                                .slice(0, 4)
                                .map((p) => (
                                  <li key={p.plan_id} className="flex items-center justify-between gap-2 py-2">
                                    <div>
                                      <span className="font-medium text-ink">{p.provider_name}</span>
                                      <span className="ml-1.5 text-[11.5px] text-ink-muted">
                                        {p.is_no_cost ? 'No-cost' : `${p.annual_interest_rate}% p.a.`} · Fee {formatINR(p.processing_fee, { decimals: 0 })}
                                      </span>
                                    </div>
                                    <strong className="tabular-nums text-ink">
                                      {formatINR(p.monthly_emi, { decimals: 0 })}/mo
                                    </strong>
                                  </li>
                                ))}
                            </ul>
                          ) : (
                            <p className="text-[14px] font-semibold text-ink tabular-nums">
                              {formatINR(Math.round(activeVariant.price / emiMonths), { decimals: 0 })}
                              /month for {emiMonths} months
                            </p>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-[12px]">
                            <span className="text-ink-subtle">Select eligible bank plan at card checkout.</span>
                            <div className="flex items-center gap-3">
                              <Link
                                to={`/compare?ids=${product.product_id}`}
                                className="font-medium text-ink-muted hover:text-ink"
                              >
                                Compare specs
                              </Link>
                              <Link
                                to={`/emi?amount=${Math.round(activeVariant.price)}`}
                                className="font-semibold text-brand hover:underline"
                              >
                                View all bank plans
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {product.description && (
                <p className="max-w-[60ch] text-[15px] leading-[1.6] text-ink-muted">
                  {product.description}
                </p>
              )}

              {/* Variant Switch Notice */}
              {switchNotice && (
                <p
                  role="status"
                  className="rounded-control bg-warn-soft px-3.5 py-2.5 text-[13px] font-medium text-warn"
                >
                  {switchNotice}
                </p>
              )}

              {/* Color Swatches */}
              {colors.length > 0 && (
                <div>
                  <p className="mb-2.5 text-[13px] font-medium text-ink-muted">
                    Finish: <strong className="font-semibold text-ink">{selectedColor}</strong>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((color) => {
                      const hex = resolveColorHex(color);
                      const active = selectedColor === color;
                      const compatible = matchCheck('color', color);
                      const hasQualifier = color.includes('(') || color.includes('/');
                      const light = hex ? isLightSwatch(hex) : false;
                      if (!hex || hasQualifier) {
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => selectAttribute('color', color)}
                            aria-pressed={active}
                            aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                            className={`btn-press relative inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[14px] font-medium ${
                              active
                                ? 'border-brand bg-brand-soft text-brand'
                                : 'border-line-strong bg-surface text-ink hover:border-ink'
                            } ${!compatible ? 'variant-incompatible opacity-60' : ''}`}
                          >
                            {hex && (
                              <span
                                aria-hidden="true"
                                style={{ backgroundColor: hex }}
                                className={`h-3.5 w-3.5 shrink-0 rounded-full ${
                                  light ? 'border border-line-strong' : ''
                                }`}
                              />
                            )}
                            <span>{color}</span>
                          </button>
                        );
                      }
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => selectAttribute('color', color)}
                          aria-label={`Finish: ${color}`}
                          aria-pressed={active}
                          aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                          title={color}
                          className={`btn-press relative flex h-11 w-11 items-center justify-center rounded-full ${
                            active ? 'ring-2 ring-brand ring-offset-2 ring-offset-canvas' : ''
                          } ${!compatible ? 'opacity-50' : ''}`}
                        >
                          <span
                            style={{ backgroundColor: hex }}
                            className={`h-9 w-9 rounded-full ${light ? 'border border-line-strong' : ''}`}
                          />
                          {!compatible && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 -rotate-45 border-t-[1.5px] border-ink/60"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* RAM */}
              {rams.length > 0 && (
                <div>
                  <p className="mb-2.5 text-[13px] font-medium text-ink-muted">Memory</p>
                  <div className="flex flex-wrap gap-2">
                    {rams.map((ram) => {
                      const active = selectedRam === ram;
                      const compatible = matchCheck('ram', ram);
                      return (
                        <button
                          key={ram}
                          type="button"
                          onClick={() => selectAttribute('ram', ram)}
                          aria-pressed={active}
                          aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                          className={`btn-press min-h-11 rounded-control border px-4 text-[14px] font-medium tabular-nums ${
                            active
                              ? 'border-brand bg-brand-soft text-brand'
                              : 'border-line-strong bg-surface text-ink hover:border-ink'
                          } ${!compatible ? 'variant-incompatible opacity-60' : ''}`}
                        >
                          {ram} GB
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Storage */}
              {storages.length > 0 && (
                <div>
                  <p className="mb-2.5 text-[13px] font-medium text-ink-muted">Storage</p>
                  <div className="flex flex-wrap gap-2">
                    {storages.map((st) => {
                      const active = selectedStorage === st;
                      const compatible = matchCheck('storage', st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => selectAttribute('storage', st)}
                          aria-pressed={active}
                          aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                          className={`btn-press min-h-11 rounded-control border px-4 text-[14px] font-medium tabular-nums ${
                            active
                              ? 'border-brand bg-brand-soft text-brand'
                              : 'border-line-strong bg-surface text-ink hover:border-ink'
                          } ${!compatible ? 'variant-incompatible opacity-60' : ''}`}
                        >
                          {st} GB
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <span id="variant-compat-note" className="sr-only">
                Selecting this option switches to the nearest available configuration.
              </span>

              {/* Primary Action Row */}
              <div ref={inlineBuyBtnRef} className="flex flex-wrap items-center gap-3 pt-1">
                <div className="inline-flex items-center rounded-full border border-line-strong bg-surface">
                  <button
                    type="button"
                    disabled={quantity <= 1 || stock <= 0}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="btn-press flex h-12 w-11 items-center justify-center rounded-l-full text-ink hover:bg-surface-sunk disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-7 text-center text-[15px] font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={stock <= 0 || quantity >= stock}
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                    aria-label="Increase quantity"
                    className="btn-press flex h-12 w-11 items-center justify-center rounded-r-full text-ink hover:bg-surface-sunk disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={adding || stock <= 0 || !activeVariant}
                  onClick={handleAddToCart}
                  className="btn-press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="h-4.5 w-4.5" />
                  {adding ? 'Adding...' : stock <= 0 ? 'Out of stock' : 'Add to cart'}
                </button>

                <button
                  type="button"
                  disabled={wishlistBusy}
                  onClick={handleWishlist}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  className="btn-press flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink hover:border-danger hover:text-danger disabled:opacity-60"
                >
                  <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-danger text-danger' : ''}`} />
                </button>
              </div>

              <ul className="space-y-2.5 border-t border-line pt-5 text-[14px] text-ink-muted">
                <li className="flex items-center gap-3">
                  <Truck className="h-4 w-4 shrink-0 text-ink" />
                  <span>Free insured delivery on orders of ₹1,999 or more</span>
                </li>
                <li className="flex items-center gap-3">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-ink" />
                  <span>1-year official manufacturer warranty &amp; GST invoice</span>
                </li>
                <li className="flex items-center gap-3">
                  <RefreshCw className="h-4 w-4 shrink-0 text-ink" />
                  <span>7-day doorstep replacement for faults or transit damage</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Specifications Plaque */}
        {specsEntries.length > 0 && (
          <section className="mt-20 border-t border-line pt-14">
            <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold tracking-tight text-ink">
              Specifications
            </h2>
            <dl className="mt-8 grid grid-cols-1 gap-x-12 md:grid-cols-2">
              {specsEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-start justify-between gap-6 border-b border-line py-4"
                >
                  <dt className="flex items-center gap-2.5 text-[14px] text-ink-muted">
                    <SpecIcon specKey={key} className="h-4 w-4 shrink-0 text-ink-muted" />
                    <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                  </dt>
                  <dd className="text-right text-[14px] font-semibold text-ink tabular-nums">
                    {String(val)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Reviews */}
        <section className="mt-20 border-t border-line pt-14">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold tracking-tight text-ink">
                Customer reviews
              </h2>

              {totalReviews > 0 && (
                <div className="mt-6 flex flex-col gap-6 rounded-plinth bg-surface p-6 sm:flex-row sm:items-center">
                  <div className="shrink-0">
                    <p className="text-[40px] font-semibold leading-none text-ink tabular-nums">
                      {Number(product.avg_rating).toFixed(1)}
                    </p>
                    <p className="mt-1.5 text-[13px] text-ink-muted tabular-nums">
                      {totalReviews} approved review{totalReviews === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const pct = totalReviews ? ratingCounts[stars] / totalReviews : 0;
                      return (
                        <div key={stars} className="flex items-center gap-3 text-[13px]">
                          <span className="w-6 shrink-0 text-ink-muted tabular-nums">{stars}★</span>
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunk">
                            <div
                              className="h-full w-full origin-left bg-star"
                              style={{ transform: `scaleX(${pct})` }}
                            />
                          </div>
                          <span className="w-6 shrink-0 text-right text-ink-muted tabular-nums">
                            {ratingCounts[stars]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {product.reviews.length === 0 ? (
                <p className="mt-6 rounded-[14px] bg-surface-sunk p-8 text-center text-[14px] text-ink-muted">
                  No approved reviews yet.
                </p>
              ) : (
                <div className="mt-8 divide-y divide-line border-t border-line">
                  {product.reviews.map((rev) => (
                    <article key={rev.review_id} className="py-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold text-ink">{rev.full_name}</span>
                        <span className="text-[12px] text-ink-muted">{formatDate(rev.created_at)}</span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating ? 'fill-star text-star' : 'text-line-strong'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-2.5 max-w-[64ch] text-[15px] leading-relaxed text-ink-muted">
                        {rev.comment}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <form
                onSubmit={handleSubmitReview}
                className="rounded-plinth bg-surface p-6 sm:p-7"
              >
                <h3 className="text-[18px] font-semibold text-ink">Write a review</h3>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Submissions are reviewed before appearing publicly.
                </p>

                {reviewSubmitted && (
                  <p role="status" className="mt-4 rounded-control bg-ok-soft px-3.5 py-2.5 text-[13px] font-medium text-ok">
                    Submitted. Awaiting review before appearing publicly.
                  </p>
                )}

                {reviewError && (
                  <p role="alert" className="mt-4 rounded-control bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger">
                    {reviewError}
                  </p>
                )}

                <div className="mt-5">
                  <span className="mb-1.5 block text-[13px] font-medium text-ink">Rating</span>
                  <div
                    className="flex items-center gap-0.5"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onMouseEnter={() => setHoverRating(n)}
                        onClick={() => setRating(n)}
                        aria-label={`Rate ${n} stars`}
                        className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-sunk"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            n <= (hoverRating || rating) ? 'fill-star text-star' : 'text-line-strong'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="review-comment" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Your review
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      if (reviewError) setReviewError('');
                    }}
                    placeholder="Share how the device performs day to day (min 10 characters)."
                    className="w-full rounded-[4px] border border-line-strong bg-surface p-3 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="btn-press mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit review'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Mobile Buy Bar */}
      <AnimatePresence>
        {showStickyBuy && activeVariant && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%', transition: { duration: 0.18, ease: EASE_OUT } }}
            transition={{ duration: 0.24, ease: EASE_DRAWER }}
            className="glass-chrome fixed inset-x-3 bottom-[calc(max(12px,env(safe-area-inset-bottom))+68px)] z-40 rounded-[22px] border border-line px-4 py-2.5 shadow-(--shadow-float) sm:inset-x-0 sm:bottom-0 sm:rounded-none sm:border-x-0 sm:border-b-0 sm:px-5 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pt-3 sm:shadow-none lg:hidden"
          >
            <div className="flex items-center gap-4">
              <div className="min-w-0">
                <p className="truncate text-[12px] text-ink-muted">{product.product_name}</p>
                <p className="text-[16px] font-semibold text-ink tabular-nums">
                  {formatINRCompact(activeVariant.price)}
                </p>
              </div>
              <button
                type="button"
                disabled={adding || stock <= 0}
                onClick={handleAddToCart}
                className="btn-press ml-auto inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {adding ? 'Adding...' : stock <= 0 ? 'Out of stock' : 'Add to cart'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && activeImage && (
          <motion.div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label="Product image viewer"
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-220 flex flex-col items-center justify-center bg-obsidian/95 p-6 text-white outline-none"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close image viewer"
              className="btn-press absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            <div
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => !z);
              }}
              className="relative flex max-h-[80vh] max-w-[90vw] items-center justify-center overflow-hidden rounded-[20px] bg-surface p-6"
            >
              <img
                src={activeImage}
                alt={product.product_name}
                className={`max-h-[80vh] w-auto object-contain transition-transform duration-200 ease-out ${
                  zoomed ? 'scale-[1.75] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
                }`}
              />
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-5 flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => stepGallery(-1)}
                  aria-label="Previous image"
                  className="btn-press flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-[13px] text-white/75 tabular-nums">
                  {activeImgIndex + 1} / {galleryImages.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepGallery(1)}
                  aria-label="Next image"
                  className="btn-press flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
