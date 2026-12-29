import { Link } from 'react-router-dom';
import { ArrowUpRight, Smartphone, Trash2 } from 'lucide-react';
import { Phone } from '@lucasmarkes/hairline/react';
import { formatINR } from '@/utils/format';
import { SmartProductImage } from '@/components/ui/ProductImage';

export function AccountWishlistPanel({ wishlist, loadingData, onRemove }) {
  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
            Wishlist
          </h2>
          <p className="mt-1 text-[14px] text-ink-muted">
            Saved devices ready when you are.
          </p>
        </div>
        <Link
          to="/products"
          className="btn-press inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink hover:bg-canvas"
        >
          <span>Browse catalog</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {loadingData ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-plinth bg-canvas" />
          ))}
        </div>
      ) : wishlist.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-plinth bg-canvas py-14 text-center">
          <Phone className="hairline-on-canvas w-36" intensity={0.55} label="Saved devices placeholder" />
          <p className="mt-3 text-[16px] font-semibold text-ink">Your wishlist is empty</p>
          <p className="mt-1 max-w-[34ch] text-[14px] text-ink-muted">
            Tap the heart icon on any device to keep it saved here across sessions.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {wishlist.map((item) => (
            <li
              key={item.wishlist_item_id}
              className="group flex items-center gap-4 rounded-plinth bg-canvas/70 p-3.5 ring-1 ring-black/[0.05] transition-colors hover:bg-canvas"
            >
              <Link
                to={`/products/${item.product_id}`}
                className="relative flex h-22 w-22 shrink-0 items-center justify-center overflow-hidden rounded-card bg-surface ring-1 ring-black/[0.06]"
              >
                {item.image_src ? (
                  <SmartProductImage src={item.image_src} alt={item.product_name} paddingClass="p-2" />
                ) : (
                  <Smartphone className="h-7 w-7 text-ink-muted/50" />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                {item.brand_name && (
                  <p className="text-[12px] font-medium text-ink-subtle">{item.brand_name}</p>
                )}
                <Link
                  to={`/products/${item.product_id}`}
                  className="block truncate font-display text-[15px] font-semibold tracking-[-0.015em] text-ink hover:text-brand"
                >
                  {item.product_name}
                </Link>
                <p className="mt-1 text-[14px] font-semibold text-ink tabular-nums">
                  {formatINR(item.starting_price)}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Link
                    to={`/products/${item.product_id}`}
                    className="btn-press inline-flex min-h-8 items-center gap-1 rounded-full bg-obsidian px-3 text-[12px] font-semibold text-white hover:bg-ink-hover"
                  >
                    <span>Configure</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onRemove(item)}
                    aria-label={`Remove ${item.product_name} from wishlist`}
                    className="btn-press flex h-8 w-8 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
