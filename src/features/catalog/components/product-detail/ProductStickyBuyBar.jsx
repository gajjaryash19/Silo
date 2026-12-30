import { AnimatePresence, motion } from 'motion/react';
import { Check, ShoppingBag, Trash2 } from 'lucide-react';
import { SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { SmartProductImage } from '@/components/ui/ProductImage';

export function ProductStickyBuyBar({
  visible,
  activeVariant,
  activeImage,
  productName,
  configSummary,
  cartCount,
  bagPulseKey,
  inBagEntry,
  stock,
  adding,
  addedFlash,
  removingCart,
  reduceMotion,
  onNavigateCart,
  onAddToCart,
  onRemoveFromCart,
}) {
  return (
    <AnimatePresence>
      {visible && activeVariant && (
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { y: 24, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { y: 18, opacity: 0, scale: 0.97 }}
          transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
          className="liquid-glass-panel fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 rounded-full bg-surface/94 px-3 py-2 backdrop-blur-[20px] sm:inset-x-auto sm:bottom-5 sm:left-1/2 sm:w-[min(calc(100%-2rem),640px)] sm:-translate-x-1/2 sm:px-3.5 sm:py-2"
        >
          <div className="flex items-center gap-3">
            {activeImage && (
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-surface ring-1 ring-black/[0.08]">
                <SmartProductImage src={activeImage} alt="" paddingClass="p-1.5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold leading-tight text-ink">{productName}</p>
              <p className="truncate text-[12px] text-ink-muted tabular-nums">
                {configSummary ? `${configSummary} · ` : ''}
                <strong className="font-semibold text-ink">{formatINRCompact(activeVariant.price)}</strong>
              </p>
            </div>
            <motion.button
              type="button"
              data-bag-target="pdp-floating"
              onClick={onNavigateCart}
              title={cartCount > 0 ? `View bag (${cartCount})` : 'View bag'}
              aria-label={cartCount > 0 ? `View shopping bag, ${cartCount} items` : 'View shopping bag'}
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              transition={SPRING_GLASS_BOUNCE}
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink ring-1 ring-black/[0.08] transition-colors hover:bg-surface-sunk"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              {cartCount > 0 && (
                <motion.span
                  key={`${cartCount}-${bagPulseKey}`}
                  initial={reduceMotion ? false : { scale: 0.4 }}
                  animate={{ scale: [1, 1.28, 1] }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="tabular-nums absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
                >
                  {cartCount > 99 ? '99+' : cartCount}
                </motion.span>
              )}
            </motion.button>
            {inBagEntry ? (
              <motion.button
                type="button"
                disabled={removingCart}
                onClick={onRemoveFromCart}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                transition={SPRING_GLASS_BOUNCE}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-danger-soft px-4 text-[13px] font-semibold text-danger ring-1 ring-danger/25 transition-colors hover:bg-danger/15 disabled:opacity-55"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                <span>{removingCart ? 'Removing...' : 'Remove'}</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                disabled={adding || stock <= 0}
                onClick={onAddToCart}
                whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                transition={SPRING_GLASS_BOUNCE}
                className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-[14px] font-semibold text-white transition-colors disabled:opacity-50 ${
                  addedFlash ? 'bg-ok' : 'bg-brand hover:bg-brand-hover'
                }`}
              >
                {addedFlash && <Check className="h-3.5 w-3.5" strokeWidth={2.4} />}
                <span>
                  {adding ? 'Adding...' : addedFlash ? 'Added' : stock <= 0 ? 'Out of stock' : 'Add to bag'}
                </span>
              </motion.button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
