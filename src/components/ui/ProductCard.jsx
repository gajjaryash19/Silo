import { memo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Smartphone, Star } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINRCompact } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { prepareProductFlight, runProductViewTransition } from '@/utils/viewTransition';

export const ProductCard = memo(function ProductCard({ product, isWishlisted = false, onWishlistChange, preview = false }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const rawNavigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [optimistic, setOptimistic] = useState(null);
  const [heartPulse, setHeartPulse] = useState(0);
  const mediaWrapRef = useRef(null);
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
    if (targetState) setHeartPulse((k) => k + 1);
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
      <div
        ref={mediaWrapRef}
        className="relative aspect-4/5 w-full overflow-hidden rounded-plinth bg-surface-sunk ring-1 ring-black/[0.06] transition-[box-shadow,background-color] duration-300 group-hover:shadow-(--shadow-card-hover)"
      >
        {product.image_src ? (
          <SmartProductImage
            src={product.image_src}
            alt={product.product_name || 'Device'}
            paddingClass="p-4 sm:p-5"
            blendStudio
            className="plinth-media relative z-10"
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center">
            <Smartphone className="h-12 w-12 text-ink-muted/40" strokeWidth={1.25} />
          </div>
        )}

        {(isInactive || outOfStock) && (
          <span className="absolute bottom-3 left-3 z-20 rounded-full bg-surface/95 px-2.5 py-1 text-[12px] font-medium text-ink ring-1 ring-black/10 backdrop-blur-sm">
            {isInactive ? 'Inactive' : 'Out of stock'}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-0.5">
        {product.brand_name && (
          <span className="text-[12px] font-medium text-ink-subtle">{product.brand_name}</span>
        )}
        <h3 className="plinth-title line-clamp-2 text-[15px] font-semibold leading-[1.3] tracking-[-0.015em] text-ink transition-colors duration-150 sm:text-[16px]">
          {product.product_name || 'Untitled device'}
        </h3>

        {reviewCount > 0 && (
          <div className="mt-0.5 flex min-h-4.5 items-center gap-1.5 text-[12px] text-ink-muted tabular-nums">
            <Star className="h-3.5 w-3.5 fill-star-fill text-star-fill" aria-hidden="true" />
            <span className="font-medium text-ink">{avgRating.toFixed(1)}</span>
            <span>({reviewCount})</span>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-2 tabular-nums">
          <p className="text-[15px] font-semibold text-ink">
            {hasRange ? `From ${formatINRCompact(starting)}` : formatINRCompact(starting)}
          </p>
          {Number(product.discount_percent) > 0 && product.mrp && (
            <>
              <span className="text-[12px] text-ink-subtle line-through">
                {formatINRCompact(product.mrp)}
              </span>
              <span className="text-[12px] font-semibold text-ok">
                {product.discount_percent}% off
              </span>
            </>
          )}
        </div>
      </div>
    </>
  );

  return (
    <article className="plinth-card group relative flex h-full flex-col">
      {!preview && (
        <button
          type="button"
          disabled={busy}
          onClick={handleToggleWishlist}
          aria-pressed={displayedWishlisted}
          aria-label={displayedWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`btn-press absolute right-2.5 top-2.5 z-20 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-[color,background-color,transform] duration-150 active:scale-[0.88] disabled:opacity-60 ${
            displayedWishlisted
              ? 'bg-danger-soft text-danger shadow-(--shadow-card) ring-1 ring-danger/25'
              : 'bg-surface/85 text-ink-muted shadow-(--shadow-card) ring-1 ring-black/[0.08] hover:bg-surface hover:text-danger'
          }`}
        >
          <span
            key={`${heartPulse}-${displayedWishlisted}`}
            className={`inline-flex ${heartPulse > 0 ? 'wishlist-heart-pop' : ''}`}
          >
            <Heart
              fill={displayedWishlisted ? 'currentColor' : 'none'}
              className="h-4.5 w-4.5 transition-colors"
              strokeWidth={1.85}
            />
          </span>
        </button>
      )}

      {preview ? (
        <div className="flex flex-1 flex-col">{content}</div>
      ) : (
        <Link
          to={`/products/${product.product_id}`}
          data-no-transition
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            const prepared = prepareProductFlight(product.product_id, mediaWrapRef.current);
            if (!prepared) return;
            e.preventDefault();
            runProductViewTransition(() => rawNavigate(`/products/${product.product_id}`));
          }}
          className="flex flex-1 flex-col"
        >
          {content}
        </Link>
      )}
    </article>
  );
});
