import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, Smartphone } from 'lucide-react';
import { EASE_OUT } from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { SmartProductImage } from '@/components/ui/ProductImage';

export function HeaderSearchResults({
  searching,
  results,
  query,
  reduceMotion,
  onSelectResult,
  onSubmit,
  onClose,
}) {
  return (
    <>
      {searching ? (
        <p className="px-3 py-4 text-[13px] text-ink-muted">Searching catalog...</p>
      ) : results.length === 0 ? (
        <p className="px-3 py-4 text-[14px] text-ink-muted">
          No matches for &ldquo;{query.trim()}&rdquo;. Press Enter to browse all devices.
        </p>
      ) : (
        <ul className="space-y-1">
          {results.map((item, idx) => (
            <motion.li
              key={item.product_id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: reduceMotion ? 0 : idx * 0.03,
                ease: EASE_OUT,
              }}
            >
              <Link
                to={`/products/${item.product_id}`}
                onClick={onSelectResult}
                className="flex min-h-14.5 items-center gap-3.5 rounded-2xl px-2.5 py-2 transition-colors hover:bg-black/[0.05]"
              >
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface ring-1 ring-black/[0.06]">
                  {item.image_src ? (
                    <SmartProductImage
                      src={item.image_src}
                      alt={item.product_name}
                      paddingClass="p-1"
                    />
                  ) : (
                    <Smartphone className="h-5 w-5 text-ink-muted" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-ink">
                    {item.product_name}
                  </p>
                  <p className="text-[12px] text-ink-muted">{item.brand_name}</p>
                </div>
                <span className="shrink-0 text-[14px] font-semibold text-ink tabular-nums">
                  {formatINRCompact(item.starting_price)}
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-black/[0.08] px-2 pt-2">
        <button
          type="button"
          onClick={onSubmit}
          className="btn-press inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
        >
          View all results for &ldquo;{query.trim()}&rdquo;
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-press inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-ink-muted hover:bg-black/[0.05] hover:text-ink"
        >
          Close
        </button>
      </div>
    </>
  );
}
