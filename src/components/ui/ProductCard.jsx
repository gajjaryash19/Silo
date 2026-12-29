import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Smartphone, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINRCompact } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SmartProductImage } from './SmartProductImage';

export function ProductCard({ product, isWishlisted = false, onWishlistChange, preview = false }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [optimistic, setOptimistic] = useState(null);
  const wishlistedRef = useRef(isWishlisted);
  wishlistedRef.current = optimistic !== null ? optimistic : isWishlisted;

  const displayedWishlisted = optimistic !== null ? optimistic : isWishlisted;
  const outOfStock =
    product.total_stock !== undefined &&
    product.total_stock !== null &&
    Number(product.total_stock) === 0;
  const isInactive = String(product.status || '').toLowerCase() === 'inactive';

  const starting = Number(product.starting_price) || 0;
  const maxPrice = product.max_price !== undefined ? Number(product.max_price) : starting;
  const hasRange = maxPrice > starting;

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (preview) return;
    if (!isAuthenticated) {
      showToast('Sign in to save devices to your wishlist.', 'warning');
      navigate('/login');
      return;
    }
    if (busy) return;
    const prev = wishlistedRef.current;
    const targetState = !prev;
    setOptimistic(targetState);
    setBusy(true);
    try {
      const res = await api.post('/api/user/wishlist.php', { product_id: product.product_id });
      const added = Boolean(res.added);
      setOptimistic(null);
      onWishlistChange?.(product.product_id, added);

      if (!added) {
        let undone = false;
        showToast('Removed from wishlist', 'info', {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: async () => {
              if (undone || wishlistedRef.current) return;
              undone = true;
              try {
                const re = await api.post('/api/user/wishlist.php', {
                  product_id: product.product_id,
                });
                const reAdded = Boolean(re.added);
                onWishlistChange?.(product.product_id, reAdded);
                showToast(
                  reAdded ? 'Saved back to wishlist' : 'Removed from wishlist',
                  reAdded ? 'success' : 'info'
                );
              } catch (err) {
                showToast(err.message, 'error');
              }
            },
          },
        });
      } else {
        showToast('Saved to wishlist', 'success');
      }
    } catch (err) {
      setOptimistic(null);
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const reviewCount = Number(product.review_count) || 0;
  const avgRating = Number(product.avg_rating) || 0;

  const content = (
    <>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[18px] bg-surface ring-1 ring-black/[0.06]">
        {product.image_src ? (
          <SmartProductImage
            src={product.image_src}
            alt={product.product_name || 'Device'}
            paddingClass="p-5 sm:p-6"
            className="plinth-media"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Smartphone className="h-12 w-12 text-ink-muted/40" strokeWidth={1.25} />
          </div>
        )}

        {(isInactive || outOfStock) && (
          <span className="absolute bottom-3 left-3 rounded-full bg-surface/95 px-2.5 py-1 text-[12px] font-medium text-ink ring-1 ring-black/10 backdrop-blur-[8px]">
            {isInactive ? 'Inactive' : 'Out of stock'}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex flex-1 flex-col gap-1">
        {product.brand_name && (
          <span className="text-[12px] font-medium text-ink-muted">{product.brand_name}</span>
        )}
        <h3 className="plinth-title line-clamp-2 text-[16px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink transition-colors duration-150">
          {product.product_name || 'Untitled device'}
        </h3>

        <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-muted tabular-nums">
          {reviewCount > 0 ? (
            <>
              <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
              <span className="font-medium text-ink">{avgRating.toFixed(1)}</span>
              <span>({reviewCount})</span>
            </>
          ) : (
            <span className="text-ink-subtle">—</span>
          )}
        </div>

        <p className="mt-auto pt-1.5 text-[15px] font-semibold text-ink tabular-nums">
          {hasRange ? `From ${formatINRCompact(starting)}` : formatINRCompact(starting)}
        </p>
      </div>
    </>
  );

  return (
    <article className="plinth-card group relative flex flex-col">
      {!preview && (
        <button
          type="button"
          disabled={busy}
          onClick={handleToggleWishlist}
          aria-label={displayedWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="btn-press absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-ink-muted ring-1 ring-black/[0.06] backdrop-blur-[8px] hover:bg-surface hover:text-danger disabled:opacity-60"
        >
          <Heart
            className={`h-[18px] w-[18px] transition-colors ${
              displayedWishlisted ? 'fill-danger text-danger' : ''
            }`}
            strokeWidth={1.75}
          />
        </button>
      )}

      {preview ? (
        <div className="flex flex-1 flex-col">{content}</div>
      ) : (
        <Link to={`/products/${product.product_id}`} className="flex flex-1 flex-col">
          {content}
        </Link>
      )}
    </article>
  );
}
