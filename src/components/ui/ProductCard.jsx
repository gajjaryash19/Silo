import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, Smartphone, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function ProductCard({ product, isWishlisted = false, onWishlistChange }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist.', 'warning');
      navigate('/login');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await api.post('/api/user/wishlist.php', { product_id: product.product_id });
      showToast(res.message, res.added ? 'success' : 'info');
      onWishlistChange?.(product.product_id, Boolean(res.added));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const roundedStars = Math.round(Number(product.avg_rating) || 0);

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="product-item-card group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-shadow duration-300 hover:shadow-xl hover:shadow-slate-900/5"
    >
      <motion.button
        type="button"
        whileTap={{ scale: 0.86 }}
        disabled={busy}
        onClick={handleToggleWishlist}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow-sm backdrop-blur transition hover:bg-white hover:text-red-500 disabled:opacity-60"
      >
        <Heart
          className={`h-[18px] w-[18px] transition-colors ${
            isWishlisted ? 'fill-red-500 text-red-500' : ''
          }`}
        />
      </motion.button>

      <Link to={`/products/${product.product_id}`} className="flex flex-1 flex-col">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-slate-50 p-6">
          {product.image_src ? (
            <img
              src={product.image_src}
              alt={product.product_name}
              loading="lazy"
              className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <Smartphone className="h-14 w-14 text-slate-300" />
          )}
        </div>

        <div className="flex flex-1 flex-col gap-1.5 p-4">
          {product.brand_name && (
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {product.brand_name}
            </span>
          )}
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand">
            {product.product_name}
          </h3>

          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    n <= roundedStars && product.review_count > 0
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-200'
                  }`}
                />
              ))}
            </div>
            <span>
              {product.review_count > 0
                ? `${Number(product.avg_rating).toFixed(1)} (${product.review_count})`
                : 'No reviews'}
            </span>
          </div>

          <div className="mt-auto flex items-baseline gap-1.5 pt-2">
            <span className="text-xs font-medium text-slate-400">From</span>
            <span className="text-base font-semibold text-slate-900">
              {formatINR(product.starting_price)}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
