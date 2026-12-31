import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { formatINR, formatINRCompact } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useMiniCart } from '@/contexts/MiniCartContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { ProductCard } from '@/components/ui/ProductCard';
import { isLightSwatch, resolveColorHex } from '@/components/ui/ColorSwatch';
import { formatCategoryLabel } from '@/features/catalog/components/CatalogFilterSheet';
import { EMI_MONTHS, findImagesForColor } from '@/features/catalog/components/product-detail/productDetailHelpers';
import { ProductGalleryStage } from '@/features/catalog/components/product-detail/ProductGalleryStage';
import { ProductSpecsSection } from '@/features/catalog/components/product-detail/ProductSpecsSection';
import { ProductReviewsSection } from '@/features/catalog/components/product-detail/ProductReviewsSection';
import { ProductStickyBuyBar } from '@/features/catalog/components/product-detail/ProductStickyBuyBar';
import { ProductLightbox } from '@/features/catalog/components/product-detail/ProductLightbox';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useTransitionNavigate();
  const reduceMotion = useReducedMotion();
  const { isAuthenticated, cartCount, setCartCount } = useAuth();
  const { flyToBag, bagPulseKey, notifyCartChanged } = useMiniCart();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [heartPulse, setHeartPulse] = useState(0);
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
  const [removingCart, setRemovingCart] = useState(false);
  const [addedFlash, setAddedFlash] = useState(false);
  const [cartItemsMap, setCartItemsMap] = useState(() => new Map());
  const [relatedWishlistIds, setRelatedWishlistIds] = useState([]);
  const handleRelatedWishlistChange = useCallback((pid, added) => {
    setRelatedWishlistIds((prev) =>
      added ? (prev.includes(pid) ? prev : [...prev, pid]) : prev.filter((x) => x !== pid)
    );
  }, []);
  const [showStickyBuy, setShowStickyBuy] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);

  const inlineBuyBtnRef = useRef(null);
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
    setEmiOpen(false);
    setEmiPlans([]);
    setRelatedProducts([]);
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
        const initColor = firstVariant?.color || '';
        if (firstVariant) {
          setSelectedColor(initColor);
          setSelectedStorage(Number(firstVariant.storage_gb) || 0);
          setSelectedRam(Number(firstVariant.ram_gb) || 0);
        } else {
          setSelectedColor('');
          setSelectedStorage(0);
          setSelectedRam(0);
        }
        const initialImgs = findImagesForColor(p.images || [], initColor);
        setActiveImage(initialImgs[0]?.image_src || p.images?.[0]?.image_src || '');
        setQuantity(1);

        // Warm browser cache for all color images so swatch switching is instantaneous
        (p.images || []).forEach((img) => {
          if (img?.image_src) {
            const preload = new Image();
            preload.decoding = 'async';
            preload.src = img.image_src;
          }
        });

        if (p.category_name) {
          api
            .get(`/api/products.php?category=${encodeURIComponent(p.category_name)}`)
            .then((rel) => {
              if (!active) return;
              const others = (rel.products || [])
                .filter((item) => Number(item.product_id) !== Number(p.product_id))
                .slice(0, 4);
              setRelatedProducts(others);
              setRelatedWishlistIds(rel.wishlist_ids || []);
            })
            .catch(() => {});
        }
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
      const nextColor = exact.color || '';
      setSelectedColor(nextColor);
      setSelectedRam(Number(exact.ram_gb) || 0);
      setSelectedStorage(Number(exact.storage_gb) || 0);
      if (attr === 'color') {
        const nextImgs = findImagesForColor(product?.images || [], nextColor);
        if (nextImgs[0]?.image_src) setActiveImage(nextImgs[0].image_src);
      }
      setSwitchNotice('');
      return;
    }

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

    const nextColor = fallback.color || '';
    setSelectedColor(nextColor);
    setSelectedRam(Number(fallback.ram_gb) || 0);
    setSelectedStorage(Number(fallback.storage_gb) || 0);
    const nextImgs = findImagesForColor(product?.images || [], nextColor);
    if (nextImgs[0]?.image_src) setActiveImage(nextImgs[0].image_src);

    const chosenLabel = attr === 'color' ? value : `${value} GB`;
    setSwitchNotice(
      `Switched to ${changes.join(', ')} (previous option unavailable with ${chosenLabel}).`
    );
  };

  const galleryImages = useMemo(
    () => findImagesForColor(product?.images || [], selectedColor),
    [product, selectedColor]
  );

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

  // Floating quick-buy capsule visibility (mobile & desktop once inline CTA scrolls off)
  useEffect(() => {
    const el = inlineBuyBtnRef.current;
    if (!el) return undefined;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      setShowStickyBuy(rect.bottom < 0);
    };
    sync();
    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              setShowStickyBuy(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
            },
            { threshold: 0 }
          )
        : null;
    observer?.observe(el);
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [loading, activeVariant]);

  useEffect(() => {
    if (showStickyBuy) document.body.dataset.stickyBuy = 'true';
    else delete document.body.dataset.stickyBuy;
    return () => {
      delete document.body.dataset.stickyBuy;
    };
  }, [showStickyBuy]);

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) navigate(-1);
    else navigate('/products');
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.product_name || 'Silo device', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      showToast('Link copied to clipboard', 'info');
      window.setTimeout(() => setCopiedShare(false), 1600);
    } catch {
      // User dismissed share sheet or clipboard unavailable
    }
  };

  const handleCopySku = async () => {
    if (!activeVariant?.sku) return;
    try {
      await navigator.clipboard.writeText(activeVariant.sku);
      setCopiedSku(true);
      showToast('SKU copied', 'info');
      window.setTimeout(() => setCopiedSku(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const syncCartItemsMap = useCallback((items = []) => {
    const next = new Map();
    (items || []).forEach((item) => {
      if (item && item.variant_id !== undefined) {
        next.set(Number(item.variant_id), {
          cart_item_id: Number(item.cart_item_id),
          quantity: Number(item.quantity) || 1,
        });
      }
    });
    setCartItemsMap(next);
  }, []);

  // Load current bag items when authenticated so in-bag variants show direct Remove controls
  useEffect(() => {
    if (!isAuthenticated) {
      setCartItemsMap(new Map());
      return undefined;
    }
    let active = true;
    api
      .get('/api/cart.php')
      .then((res) => {
        if (!active) return;
        syncCartItemsMap(res.items || []);
        if (res.cart_count !== undefined) setCartCount(Number(res.cart_count) || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, id, syncCartItemsMap, setCartCount]);

  const handleAddToCart = async (e) => {
    if (!activeVariant) return;
    const sourceEl = e?.currentTarget || inlineBuyBtnRef.current;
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
      const nextCount = Number(res.cart_count) || 0;
      const nextItems = res.items || [];
      setAddedFlash(true);
      window.setTimeout(() => setAddedFlash(false), 900);
      flyToBag({
        sourceEl,
        quantity,
        onArrive: () => {
          setCartCount(nextCount);
          syncCartItemsMap(nextItems);
        },
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveFromCart = async () => {
    if (!activeVariant) return;
    const entry = cartItemsMap.get(Number(activeVariant.variant_id));
    if (!entry) return;
    const snapshot = {
      variantId: Number(activeVariant.variant_id),
      quantity: entry.quantity,
      name: product?.product_name || 'item',
    };
    setRemovingCart(true);
    try {
      const res = await api.post('/api/cart.php', {
        action: 'remove',
        cart_item_id: entry.cart_item_id,
      });
      syncCartItemsMap(res.items || []);
      setCartCount(Number(res.cart_count) || 0);
      notifyCartChanged();
      setQuantity(1);
      showToast(`Removed ${snapshot.name} from bag`, 'info', {
        duration: 5000,
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              const restored = await api.post('/api/cart.php', {
                action: 'add',
                variant_id: snapshot.variantId,
                quantity: snapshot.quantity,
              });
              syncCartItemsMap(restored.items || []);
              setCartCount(Number(restored.cart_count) || 0);
              notifyCartChanged();
              showToast(`Restored ${snapshot.name}`, 'success');
            } catch (err) {
              showToast(err.message, 'error');
            }
          },
        },
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemovingCart(false);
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
    const prevState = wishlistedRef.current;
    const optimisticNext = !prevState;
    setIsWishlisted(optimisticNext);
    setHeartPulse((k) => k + 1);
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
              setIsWishlisted(true);
              setHeartPulse((k) => k + 1);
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
                if (activeProductIdRef.current === targetProductId) setIsWishlisted(false);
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
      if (activeProductIdRef.current === targetProductId) {
        setIsWishlisted(prevState);
      }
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

  const specsEntries = useMemo(() => Object.entries(product?.specifications || {}), [product?.specifications]);

  const highlightSpecs = useMemo(() => {
    if (specsEntries.length === 0) return [];
    const priority = ['display', 'processor', 'chip', 'rear_camera', 'camera', 'battery', 'weight', 'connectivity'];
    const picked = [];
    for (const p of priority) {
      const match = specsEntries.find(([k]) => k.toLowerCase() === p);
      if (match && !picked.some(([pk]) => pk === match[0])) picked.push(match);
      if (picked.length === 4) break;
    }
    for (const entry of specsEntries) {
      if (picked.length >= 4) break;
      if (!picked.some(([pk]) => pk === entry[0])) picked.push(entry);
    }
    return picked;
  }, [specsEntries]);

  const additionalSpecsEntries = useMemo(() => {
    if (highlightSpecs.length < 2) return specsEntries;
    const shownKeys = new Set(highlightSpecs.map(([k]) => k));
    return specsEntries.filter(([k]) => !shownKeys.has(k));
  }, [specsEntries, highlightSpecs]);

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
      <div className="min-h-svh bg-canvas">
        <div className="wrap flex h-18 items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleBack}
            className="liquid-pill btn-press inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium text-ink"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
        <div className="wrap py-20 text-center">
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em] text-ink">
            Device not found
          </h1>
          <p className="mt-2 text-[14px] text-ink-muted">
            {error || 'This product may have been removed.'}
          </p>
          <Link
            to="/products"
            className="btn-press mt-6 inline-flex min-h-11 items-center rounded-full bg-obsidian px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  const stock = activeVariant ? Number(activeVariant.stock_quantity) || 0 : 0;
  const inBagEntry = activeVariant ? cartItemsMap.get(Number(activeVariant.variant_id)) || null : null;
  const totalReviews = (product.reviews || []).length;
  const categoryLabel = formatCategoryLabel(product.category_name, product.category_name);
  const configSummary = [
    selectedColor,
    selectedRam > 0 ? `${selectedRam} GB RAM` : '',
    selectedStorage > 0 ? `${selectedStorage} GB` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="min-h-svh bg-canvas pb-28">
      {/* Quiet non-sticky top chrome: Back, Silo mark, Share, Bag (zero navbar) */}
      <div className="wrap relative grid h-18 grid-cols-[1fr_auto_1fr] items-center gap-3 pt-2 sm:h-20">
        <motion.button
          type="button"
          onClick={handleBack}
          whileHover={reduceMotion ? undefined : { y: -1 }}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          transition={SPRING_GLASS_BOUNCE}
          className="liquid-pill inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full px-4 text-[14px] font-medium text-ink transition-colors hover:bg-white/95"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          <span>Back</span>
        </motion.button>

        <Link
          to="/"
          aria-label="Silo home"
          className="brand-mark-trigger btn-press inline-flex min-h-11 items-center gap-2 justify-self-center text-ink"
        >
          <BrandMark className="h-5.5 w-5.5" />
          <span className="font-display text-[17px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>

        <div className="flex items-center gap-2 justify-self-end">
          <motion.button
            type="button"
            onClick={handleShare}
            aria-label="Share device link"
            whileHover={reduceMotion ? undefined : { y: -1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
            transition={SPRING_GLASS_BOUNCE}
            className="liquid-pill flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-white/95"
          >
            {copiedShare ? (
              <Check className="h-4 w-4 text-ok" strokeWidth={2.2} aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </motion.button>

          <motion.button
            type="button"
            data-bag-target="pdp-top"
            onClick={() => navigate('/cart')}
            aria-label={cartCount > 0 ? `Open shopping bag, ${cartCount} items` : 'Open shopping bag'}
            whileHover={reduceMotion ? undefined : { y: -1 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            transition={SPRING_GLASS_BOUNCE}
            className="liquid-pill relative inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[14px] font-medium text-ink transition-colors hover:bg-white/95"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Bag</span>
            <AnimatePresence>
              {cartCount > 0 && (
                <motion.span
                  key={`${cartCount}-${bagPulseKey}`}
                  initial={reduceMotion ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: [1, 1.28, 1], opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-white tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <div className="wrap pt-1 sm:pt-2">
        {/* Compact Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-3.5 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-subtle">
          <Link to="/products" className="hover:text-ink">
            Catalog
          </Link>
          {categoryLabel && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/products?category=${encodeURIComponent(product.category_name)}`}
                className="hover:text-ink"
              >
                {categoryLabel}
              </Link>
            </>
          )}
          {product.brand_name && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand_name)}`}
                className="hover:text-ink"
              >
                {product.brand_name}
              </Link>
            </>
          )}
        </nav>

        {/* ABOVE-THE-FOLD HARDWARE STAGE + CONFIGURATOR */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14">
          <ProductGalleryStage
            productId={product.product_id}
            productName={product.product_name}
            brandName={product.brand_name}
            activeColor={selectedColor}
            galleryImages={galleryImages}
            activeImage={activeImage}
            activeImgIndex={activeImgIndex}
            setActiveImage={setActiveImage}
            stepGallery={stepGallery}
            onOpenLightbox={() => {
              setZoomed(false);
              setLightboxOpen(true);
            }}
            reduceMotion={reduceMotion}
          />

          {/* RIGHT: Precision Configurator & Purchase Console */}
          <div className="lg:col-span-5">
            <div className="space-y-4.5">
              {/* Brand, Title, Condition, Rating */}
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-ink-muted">
                  {product.brand_name && <span>{product.brand_name}</span>}
                  {product.condition && (
                    <span className="rounded-full bg-surface-sunk px-2.5 py-0.5 text-[12px] font-semibold text-ink">
                      {product.condition}
                    </span>
                  )}
                </div>

                <h1 className="font-display mt-1.5 overflow-visible pb-[0.04em] text-[clamp(2rem,3.4vw,2.65rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink">
                  {product.product_name}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-ink-muted tabular-nums">
                  <a href="#reviews" className="inline-flex items-center gap-1.5 hover:text-ink">
                    {product.review_count > 0 ? (
                      <>
                        <Star className="h-4 w-4 fill-star-fill text-star-fill" aria-hidden="true" />
                        <span className="font-semibold text-ink">
                          {Number(product.avg_rating).toFixed(1)}
                        </span>
                        <span>
                          ({product.review_count} review{product.review_count === 1 ? '' : 's'})
                        </span>
                      </>
                    ) : (
                      <span>No reviews yet</span>
                    )}
                  </a>

                  {activeVariant?.sku && (
                    <button
                      type="button"
                      onClick={handleCopySku}
                      className="btn-press inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-subtle hover:text-ink"
                    >
                      <span>SKU {activeVariant.sku}</span>
                      {copiedSku ? (
                        <Check className="h-3 w-3 text-ok" strokeWidth={2.4} aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Price, Stock & Interactive EMI Surface */}
              {activeVariant && (
                <div className="rounded-plinth bg-surface p-4.5 shadow-(--shadow-card) ring-1 ring-black/[0.06] sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="tabular-nums">
                      <p className="font-display text-[clamp(1.85rem,2.8vw,2.25rem)] font-semibold leading-none tracking-[-0.03em] text-ink">
                        {formatINRCompact(activeVariant.price)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {Number(activeVariant.discount_percent) > 0 && activeVariant.mrp ? (
                          <>
                            <span className="text-[14px] text-ink-subtle line-through">
                              {formatINRCompact(activeVariant.mrp)}
                            </span>
                            <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-semibold text-ok">
                              Save {formatINRCompact(activeVariant.savings)} ({activeVariant.discount_percent}% off)
                            </span>
                          </>
                        ) : (
                          <span className="text-[13px] text-ink-subtle">Inclusive of all taxes (GST invoice included)</span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${
                        stock > Number(activeVariant.low_stock_threshold ?? 5)
                          ? 'bg-ok-soft text-ok'
                          : stock > 0
                            ? 'bg-warn-soft text-warn'
                            : 'bg-danger-soft text-danger'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          stock > Number(activeVariant.low_stock_threshold ?? 5)
                            ? 'bg-ok'
                            : stock > 0
                              ? 'bg-warn'
                              : 'bg-danger'
                        }`}
                      />
                      {stock > Number(activeVariant.low_stock_threshold ?? 5)
                        ? `In stock`
                        : stock > 0
                          ? `Only ${stock} left`
                          : 'Out of stock'}
                    </span>
                  </div>

                  {/* Interactive EMI Accordion */}
                  <div className="mt-4 border-t border-line pt-3">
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
                      className="flex min-h-9 w-full items-center justify-between gap-2 text-left text-[13px] font-medium text-ink-muted hover:text-ink"
                    >
                      <span className="tabular-nums">
                        No-cost EMI from{' '}
                        <strong className="font-semibold text-ink">
                          {formatINR(Math.round(activeVariant.price / emiMonths), { decimals: 0 })}/mo
                        </strong>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 ${emiOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    <div className="accordion-body" data-open={emiOpen}>
                      <div className="accordion-inner">
                        <div className="mt-3 space-y-3 rounded-card bg-canvas p-3.5">
                          <div className="inline-flex rounded-full bg-surface p-1 ring-1 ring-black/[0.06]">
                            {EMI_MONTHS.map((m) => {
                              const active = emiMonths === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => setEmiMonths(m)}
                                  className={`relative min-h-9 rounded-full px-3.5 text-[13px] font-semibold tabular-nums transition-colors ${
                                    active ? 'text-white' : 'text-ink-muted hover:text-ink'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="emi-tenure-pill"
                                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                                      className="absolute inset-0 rounded-full bg-obsidian"
                                    />
                                  )}
                                  <span className="relative z-10">{m} mo</span>
                                </button>
                              );
                            })}
                          </div>

                          {emiPlans.filter((p) => p.tenure_months === emiMonths).length > 0 ? (
                            <ul className="divide-y divide-line text-[13px]">
                              {emiPlans
                                .filter((p) => p.tenure_months === emiMonths)
                                .slice(0, 4)
                                .map((p) => (
                                  <li key={p.plan_id} className="flex items-center justify-between gap-2 py-2">
                                    <div className="min-w-0">
                                      <span className="font-medium text-ink">{p.provider_name}</span>
                                      <span className="ml-1.5 text-[12px] text-ink-muted">
                                        {p.is_no_cost ? 'No-cost' : `${p.annual_interest_rate}% p.a.`} · Fee{' '}
                                        {formatINR(p.processing_fee, { decimals: 0 })}
                                      </span>
                                    </div>
                                    <strong className="shrink-0 tabular-nums text-ink">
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

                          <div className="flex items-center justify-between border-t border-line pt-2.5 text-[12px]">
                            <span className="text-ink-subtle">Pick eligible bank plan at checkout.</span>
                            <Link
                              to={`/emi?amount=${Math.round(activeVariant.price)}`}
                              className="inline-flex items-center gap-0.5 font-semibold text-brand hover:underline"
                            >
                              All plans
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {product.description && (
                <p className="max-w-[56ch] text-[14px] leading-[1.55] text-ink-muted">
                  {product.description}
                </p>
              )}

              {switchNotice && (
                <p
                  role="status"
                  className="rounded-card bg-warn-soft px-4 py-2.5 text-[13px] font-medium text-warn"
                >
                  {switchNotice}
                </p>
              )}

              {/* Variant Selectors */}
              <div className="space-y-3.5">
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
                            <motion.button
                              key={color}
                              type="button"
                              onClick={() => selectAttribute('color', color)}
                              aria-pressed={active}
                              aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                              whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                              transition={SPRING_GLASS_BOUNCE}
                              className={`relative inline-flex min-h-10.5 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors ${
                                active
                                  ? 'bg-obsidian text-white shadow-[0_6px_16px_-6px_rgba(0,0,0,0.4)]'
                                  : 'bg-surface text-ink ring-1 ring-black/[0.1] hover:ring-black/30'
                              } ${!compatible ? 'opacity-55' : ''}`}
                            >
                              {hex && (
                                <span
                                  aria-hidden="true"
                                  style={{ backgroundColor: hex }}
                                  className={`h-3.5 w-3.5 shrink-0 rounded-full ${
                                    light ? 'border border-black/20' : ''
                                  }`}
                                />
                              )}
                              <span>{color}</span>
                            </motion.button>
                          );
                        }
                        return (
                          <motion.button
                            key={color}
                            type="button"
                            onClick={() => selectAttribute('color', color)}
                            aria-label={`Finish: ${color}`}
                            aria-pressed={active}
                            aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                            title={color}
                            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                            transition={SPRING_GLASS_BOUNCE}
                            className={`relative flex h-11 w-11 items-center justify-center rounded-full ${
                              active ? 'ring-2 ring-obsidian ring-offset-2 ring-offset-canvas' : ''
                            } ${!compatible ? 'opacity-50' : ''}`}
                          >
                            <span
                              style={{ backgroundColor: hex }}
                              className={`h-8.5 w-8.5 rounded-full ${
                                light ? 'border border-black/18' : 'shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]'
                              }`}
                            />
                            {!compatible && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-1.5 top-1/2 -translate-y-1/2 -rotate-45 border-t-[1.5px] border-ink/60"
                              />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {rams.length === 1 && (
                  <p className="text-[13px] font-medium text-ink-muted">
                    Memory: <strong className="font-semibold text-ink tabular-nums">{rams[0]} GB</strong>
                  </p>
                )}

                {rams.length > 1 && (
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-ink-muted">Memory</p>
                    <div className="inline-flex flex-wrap gap-1.5 rounded-full bg-surface p-1 ring-1 ring-black/[0.08]">
                      {rams.map((ram) => {
                        const active = selectedRam === ram;
                        const compatible = matchCheck('ram', ram);
                        return (
                          <motion.button
                            key={ram}
                            type="button"
                            onClick={() => selectAttribute('ram', ram)}
                            aria-pressed={active}
                            aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                            transition={SPRING_GLASS_BOUNCE}
                            className={`relative min-h-10 rounded-full px-4 text-[13px] font-medium tabular-nums transition-colors ${
                              active ? 'text-white' : 'text-ink-muted hover:text-ink'
                            } ${!compatible ? 'opacity-50' : ''}`}
                          >
                            {active && (
                              <motion.span
                                layoutId="pdp-ram-pill"
                                transition={reduceMotion ? { duration: 0.12 } : SPRING_GLASS_BOUNCE}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-obsidian"
                              />
                            )}
                            <span className="relative z-10">{ram} GB</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {storages.length === 1 && (
                  <p className="text-[13px] font-medium text-ink-muted">
                    Storage:{' '}
                    <strong className="font-semibold text-ink tabular-nums">
                      {storages[0] >= 1024 ? `${storages[0] / 1024} TB` : `${storages[0]} GB`}
                    </strong>
                  </p>
                )}

                {storages.length > 1 && (
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-ink-muted">Storage</p>
                    <div className="inline-flex flex-wrap gap-1.5 rounded-full bg-surface p-1 ring-1 ring-black/[0.08]">
                      {storages.map((st) => {
                        const active = selectedStorage === st;
                        const compatible = matchCheck('storage', st);
                        return (
                          <motion.button
                            key={st}
                            type="button"
                            onClick={() => selectAttribute('storage', st)}
                            aria-pressed={active}
                            aria-describedby={!compatible ? 'variant-compat-note' : undefined}
                            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                            transition={SPRING_GLASS_BOUNCE}
                            className={`relative min-h-10 rounded-full px-4 text-[13px] font-medium tabular-nums transition-colors ${
                              active ? 'text-white' : 'text-ink-muted hover:text-ink'
                            } ${!compatible ? 'opacity-50' : ''}`}
                          >
                            {active && (
                              <motion.span
                                layoutId="pdp-storage-pill"
                                transition={reduceMotion ? { duration: 0.12 } : SPRING_GLASS_BOUNCE}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-obsidian"
                              />
                            )}
                            <span className="relative z-10">
                              {st >= 1024 ? `${st / 1024} TB` : `${st} GB`}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <span id="variant-compat-note" className="sr-only">
                Selecting this option switches to the nearest available configuration.
              </span>

              {/* Primary Purchase Row — uniform 48px (h-12) Apple CTA rhythm */}
              <div ref={inlineBuyBtnRef} className="flex flex-wrap items-center gap-3 pt-1">
                {inBagEntry ? (
                  <>
                    <span className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-ok-soft px-4 text-[14px] font-semibold text-ok tabular-nums">
                      <Check className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
                      <span>In bag · {inBagEntry.quantity}</span>
                    </span>

                    <motion.button
                      key="remove-from-bag"
                      type="button"
                      disabled={removingCart}
                      onClick={handleRemoveFromCart}
                      initial={reduceMotion ? false : { opacity: 0.7, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                      transition={SPRING_GLASS_BOUNCE}
                      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-danger-soft px-6 text-[15px] font-semibold text-danger ring-1 ring-danger/25 transition-colors hover:bg-danger/15 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Trash2 className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
                      <span>{removingCart ? 'Removing...' : 'Remove from bag'}</span>
                    </motion.button>
                  </>
                ) : (
                  <>
                    <div className="inline-flex h-12 items-center rounded-full bg-surface ring-1 ring-black/[0.1]">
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

                    <motion.button
                      key="add-to-bag"
                      type="button"
                      disabled={adding || stock <= 0 || !activeVariant}
                      onClick={handleAddToCart}
                      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                      transition={SPRING_GLASS_BOUNCE}
                      className={`inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        addedFlash ? 'bg-ok' : 'bg-brand hover:bg-brand-hover'
                      }`}
                    >
                      {addedFlash ? (
                        <Check className="h-4.5 w-4.5" strokeWidth={2.4} />
                      ) : (
                        <ShoppingBag className="h-4.5 w-4.5" />
                      )}
                      <span>
                        {adding ? 'Adding...' : addedFlash ? 'Added to bag' : stock <= 0 ? 'Out of stock' : 'Add to bag'}
                      </span>
                    </motion.button>
                  </>
                )}

                <motion.button
                  type="button"
                  disabled={wishlistBusy}
                  onClick={handleWishlist}
                  aria-pressed={isWishlisted}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors disabled:opacity-60 ${
                    isWishlisted
                      ? 'bg-danger-soft text-danger ring-1 ring-danger/25'
                      : 'bg-surface text-ink ring-1 ring-black/[0.1] hover:text-danger hover:ring-danger/25'
                  }`}
                >
                  <motion.span
                    key={`${heartPulse}-${isWishlisted}`}
                    initial={heartPulse > 0 && !reduceMotion ? { scale: 0.72 } : false}
                    animate={
                      heartPulse > 0 && !reduceMotion
                        ? { scale: [0.72, 1.24, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="inline-flex"
                  >
                    <Heart
                      fill={isWishlisted ? 'currentColor' : 'none'}
                      className="h-5 w-5"
                      strokeWidth={1.85}
                    />
                  </motion.span>
                </motion.button>
              </div>

              {/* Quick Tools Strip */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Link
                  to={`/compare?ids=${product.product_id}`}
                  className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-4 text-[13px] font-medium text-ink-muted ring-1 ring-black/[0.08] hover:text-ink"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Compare specs</span>
                </Link>
                <Link
                  to="/imei-checker"
                  className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-surface px-4 text-[13px] font-medium text-ink-muted ring-1 ring-black/[0.08] hover:text-ink"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>IMEI &amp; warranty</span>
                </Link>
              </div>

              {/* Ownership Guarantees on Mobile/Tablet (placed below buy box so product name & CTA stay above the fold) */}
              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3 lg:hidden">
                {[
                  { icon: Truck, title: 'Insured delivery', sub: 'Free on ₹1,999+' },
                  { icon: ShieldCheck, title: '1-year warranty', sub: 'GST invoice included' },
                  { icon: RefreshCw, title: '7-day replacement', sub: 'Doorstep pickup' },
                ].map(({ icon: Icon, title, sub }) => (
                  <div
                    key={title}
                    className="flex items-center gap-3 rounded-card border border-line bg-surface p-3.5"
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0 text-ink" strokeWidth={1.75} aria-hidden="true" />
                    <div>
                      <p className="text-[13px] font-semibold leading-tight text-ink">{title}</p>
                      <p className="mt-0.5 text-[12px] text-ink-subtle">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <ProductSpecsSection
          specsEntries={specsEntries}
          highlightSpecs={highlightSpecs}
          additionalSpecsEntries={additionalSpecsEntries}
          reduceMotion={reduceMotion}
        />

        <ProductReviewsSection
          reviews={product.reviews || []}
          avgRating={product.avg_rating}
          ratingCounts={ratingCounts}
          rating={rating}
          setRating={setRating}
          hoverRating={hoverRating}
          setHoverRating={setHoverRating}
          comment={comment}
          setComment={setComment}
          reviewError={reviewError}
          setReviewError={setReviewError}
          reviewSubmitted={reviewSubmitted}
          submittingReview={submittingReview}
          onSubmitReview={handleSubmitReview}
          reduceMotion={reduceMotion}
        />

        {/* MORE IN THIS CATEGORY */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-line pt-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-[clamp(1.5rem,2.4vw,2rem)] font-semibold tracking-[-0.03em] text-ink">
                More in {categoryLabel || 'catalog'}
              </h2>
              <Link
                to={`/products?category=${encodeURIComponent(product.category_name || '')}`}
                className="btn-press inline-flex items-center gap-1 text-[14px] font-semibold text-brand hover:underline"
              >
                View all
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-6">
              {relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.product_id}
                  product={rel}
                  isWishlisted={relatedWishlistIds.includes(rel.product_id)}
                  onWishlistChange={handleRelatedWishlistChange}
                />
              ))}
            </div>
          </section>
        )}

        {/* Quiet End-of-Page Return Strip (no full footer) */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-[13px] text-ink-muted">
          <Link
            to="/products"
            className="btn-press inline-flex min-h-9.5 items-center gap-1.5 rounded-full bg-surface px-4 font-medium text-ink ring-1 ring-black/[0.08] hover:bg-surface-sunk"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to catalog</span>
          </Link>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/policies#returns" className="hover:text-ink">
              7-day replacement
            </Link>
            <Link to="/emi" className="hover:text-ink">
              EMI plans
            </Link>
            <Link to="/compare" className="hover:text-ink">
              Compare
            </Link>
          </div>
        </div>
      </div>

      <ProductStickyBuyBar
        visible={showStickyBuy}
        activeVariant={activeVariant}
        activeImage={activeImage}
        productName={product.product_name}
        configSummary={configSummary}
        cartCount={cartCount}
        bagPulseKey={bagPulseKey}
        inBagEntry={inBagEntry}
        stock={stock}
        adding={adding}
        addedFlash={addedFlash}
        removingCart={removingCart}
        reduceMotion={reduceMotion}
        onNavigateCart={() => navigate('/cart')}
        onAddToCart={handleAddToCart}
        onRemoveFromCart={handleRemoveFromCart}
      />

      <ProductLightbox
        lightboxOpen={lightboxOpen}
        lightboxRef={lightboxRef}
        activeImage={activeImage}
        productName={product.product_name}
        galleryImages={galleryImages}
        activeImgIndex={activeImgIndex}
        zoomed={zoomed}
        setZoomed={setZoomed}
        onClose={() => setLightboxOpen(false)}
        stepGallery={stepGallery}
      />
    </div>
  );
}
