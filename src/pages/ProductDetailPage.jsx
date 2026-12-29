import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Heart,
  ShoppingCart,
  Star,
  Smartphone,
  BadgeCheck,
  Minus,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatINR } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState } from '../components/ui/LoadingState';
import { SpecIcon } from '../components/ui/SpecIcon';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, setCartCount } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStorage, setSelectedStorage] = useState(null);
  const [selectedRam, setSelectedRam] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/api/products.php?id=${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        const p = res.product;
        setProduct(p);
        setIsWishlisted(Boolean(res.is_wishlisted));
        const firstVariant = p.variants?.[0];
        if (firstVariant) {
          setSelectedColor(firstVariant.color || '');
          setSelectedStorage(firstVariant.storage_gb || 0);
          setSelectedRam(firstVariant.ram_gb || 0);
        }
        const firstImg = p.images?.[0]?.image_src || '';
        setActiveImage(firstImg);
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

  const colors = useMemo(
    () => [...new Set((product?.variants || []).map((v) => v.color).filter(Boolean))],
    [product]
  );
  const storages = useMemo(
    () => [...new Set((product?.variants || []).map((v) => v.storage_gb).filter((x) => x > 0))].sort((a, b) => a - b),
    [product]
  );
  const rams = useMemo(
    () => [...new Set((product?.variants || []).map((v) => v.ram_gb).filter((x) => x > 0))].sort((a, b) => a - b),
    [product]
  );

  const activeVariant = useMemo(() => {
    const list = product?.variants || [];
    if (list.length === 0) return null;
    return (
      list.find(
        (v) =>
          (!selectedColor || v.color === selectedColor) &&
          (!selectedStorage || v.storage_gb === selectedStorage) &&
          (!selectedRam || v.ram_gb === selectedRam)
      ) ||
      list.find((v) => !selectedColor || v.color === selectedColor) ||
      list[0]
    );
  }, [product, selectedColor, selectedStorage, selectedRam]);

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

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.', 'warning');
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
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist.', 'warning');
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    try {
      const res = await api.post('/api/user/wishlist.php', { product_id: product.product_id });
      setIsWishlisted(Boolean(res.added));
      showToast(res.message, res.added ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in to submit a review.', 'warning');
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post('/api/reviews.php', {
        product_id: product.product_id,
        rating,
        comment: comment.trim(),
      });
      showToast(res.message, 'success');
      setComment('');
      setRating(5);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingState label="Loading device details..." />;
  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Product not found</h2>
        <p className="mt-2 text-sm text-slate-500">{error || 'This product may have been removed.'}</p>
        <Link
          to="/products"
          className="mt-6 inline-flex rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const specsEntries = Object.entries(product.specifications || {});
  const stock = activeVariant ? activeVariant.stock_quantity : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-brand">Home</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-brand">Catalog</Link>
        {product.brand_name && (
          <>
            <span>/</span>
            <Link to={`/products?brand=${encodeURIComponent(product.brand_name)}`} className="hover:text-brand">
              {product.brand_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-medium text-slate-900">{product.product_name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <div className="sticky top-24 space-y-4">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-50 p-10">
              {activeImage ? (
                <motion.img
                  key={activeImage}
                  initial={{ opacity: 0.4, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  src={activeImage}
                  alt={product.product_name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Smartphone className="h-24 w-24 text-slate-300" />
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {galleryImages.map((img) => (
                  <button
                    key={img.image_id}
                    type="button"
                    onClick={() => setActiveImage(img.image_src)}
                    className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border bg-slate-50 p-2 transition ${
                      activeImage === img.image_src
                        ? 'border-brand ring-2 ring-brand/20'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={img.image_src} alt="" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            {product.brand_name && (
              <span className="text-xs font-semibold uppercase tracking-widest text-brand">
                {product.brand_name}
              </span>
            )}
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {product.product_name}
            </h1>

            <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-4 w-4 ${
                      n <= Math.round(product.avg_rating) && product.review_count > 0
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              {product.review_count > 0 ? (
                <span>
                  <strong className="text-slate-900">{product.avg_rating.toFixed(1)}</strong> (
                  {product.review_count} review{product.review_count === 1 ? '' : 's'})
                </span>
              ) : (
                <span className="text-slate-400">No reviews yet</span>
              )}
            </div>
          </div>

          {activeVariant && (
            <div className="rounded-2xl bg-slate-50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-3xl font-bold text-slate-900">
                  {formatINR(activeVariant.price)}
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    stock > 5 ? 'text-emerald-700' : stock > 0 ? 'text-amber-700' : 'text-red-600'
                  }`}
                >
                  {stock > 0 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      {stock > 5 ? 'In Stock' : `Only ${stock} left`}
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      Out of Stock
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Or from <strong>{formatINR(activeVariant.price / 12)}/mo</strong> with 12-month No-Cost EMI
              </p>
            </div>
          )}

          {product.description && (
            <p className="text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}

          {/* Variant Selectors */}
          {colors.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Color: <span className="text-slate-900">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      selectedColor === color
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {rams.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                RAM
              </p>
              <div className="flex flex-wrap gap-2">
                {rams.map((ram) => (
                  <button
                    key={ram}
                    type="button"
                    onClick={() => setSelectedRam(ram)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      selectedRam === ram
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {ram} GB
                  </button>
                ))}
              </div>
            </div>
          )}

          {storages.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Storage
              </p>
              <div className="flex flex-wrap gap-2">
                {storages.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSelectedStorage(st)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                      selectedStorage === st
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {st} GB
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center rounded-full border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-11 w-10 items-center justify-center rounded-l-full text-slate-600 hover:bg-slate-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                aria-label="Increase quantity"
                className="flex h-11 w-10 items-center justify-center rounded-r-full text-slate-600 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={adding || stock <= 0 || !activeVariant}
              onClick={handleAddToCart}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white shadow-md shadow-brand/25 transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              {adding ? 'Adding...' : stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleWishlist}
              aria-label="Toggle wishlist"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-red-300 hover:text-red-500"
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </motion.button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <Truck className="h-4 w-4 text-brand" />
              <span>Free delivery over ₹1,999</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <ShieldCheck className="h-4 w-4 text-brand" />
              <span>1-year official warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specs */}
      {specsEntries.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">Specifications</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specsEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <SpecIcon specKey={key} className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {key.replace(/_/g, ' ')}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">{String(val)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
            Customer Reviews ({product.review_count})
          </h2>
          {product.reviews.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No approved reviews yet. Be the first to share your thoughts!
            </p>
          ) : (
            <div className="space-y-4">
              {product.reviews.map((rev) => (
                <div
                  key={rev.review_id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-slate-900">{rev.full_name}</span>
                      {rev.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <BadgeCheck className="h-3 w-3" /> Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6"
          >
            <h3 className="text-lg font-semibold text-slate-900">Write a Review</h3>
            <p className="mt-1 text-xs text-slate-500">
              Reviews are moderated by our team before appearing publicly.
            </p>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Your Rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className="p-1"
                  >
                    <Star
                      className={`h-6 w-6 transition ${
                        n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Your Review
              </label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what you liked or didn't like..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:border-brand focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="mt-4 w-full rounded-full bg-brand py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
