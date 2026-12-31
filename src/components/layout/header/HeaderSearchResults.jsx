import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Grid2X2,
  Percent,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Truck,
} from 'lucide-react';
import { EASE_OUT } from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { SmartProductImage } from '@/components/ui/ProductImage';

export const QUICK_COMMANDS = [
  { id: 'cmd-catalog', label: 'All devices', meta: 'Browse catalog', to: '/products', icon: Grid2X2 },
  { id: 'cmd-compare', label: 'Relative-scale compare', meta: 'Compare', to: '/compare', icon: ArrowLeftRight },
  { id: 'cmd-emi', label: 'EMI cost-of-ownership', meta: 'Planner', to: '/emi', icon: Percent },
  { id: 'cmd-imei', label: 'IMEI & serial check', meta: 'Luhn tool', to: '/imei-checker', icon: ShieldCheck },
  { id: 'cmd-track', label: 'Track order', meta: 'Fulfillment', to: '/track-order', icon: Truck },
  { id: 'cmd-cart', label: 'Shopping bag', meta: 'Bag', to: '/cart', icon: ShoppingBag },
  { id: 'cmd-craft', label: 'Open Craft spec drawer', meta: 'Tokens & grid', action: 'craft-spec', icon: SlidersHorizontal },
];

export function HeaderSearchResults({
  searching,
  results,
  query,
  reduceMotion,
  activeIndex = -1,
  onSelectResult,
  onSubmit,
  onCommand,
}) {
  const trimmed = query.trim();

  if (!trimmed) {
    return (
      <div className="space-y-1">
        <p className="px-3 pt-1.5 pb-1 text-[12px] font-medium text-ink-subtle">
          Quick jumps &amp; tools
        </p>
        <ul role="listbox" aria-label="Quick navigation commands" className="space-y-0.5">
          {QUICK_COMMANDS.map((cmd, idx) => {
            const Icon = cmd.icon;
            const active = activeIndex === idx;
            const rowCls = `flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors ${
              active ? 'bg-brand-soft text-ink' : 'text-ink hover:bg-black/[0.05]'
            }`;
            if (cmd.action) {
              return (
                <li key={cmd.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => onCommand?.(cmd)}
                    className={rowCls}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface ring-1 ring-black/[0.07]">
                      <Icon className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">
                      {cmd.label}
                    </span>
                    <span className="shrink-0 text-[12px] text-ink-subtle">{cmd.meta}</span>
                  </button>
                </li>
              );
            }
            return (
              <li key={cmd.id} role="option" aria-selected={active}>
                <Link
                  to={cmd.to}
                  onClick={onSelectResult}
                  className={rowCls}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-surface ring-1 ring-black/[0.07]">
                    <Icon className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">
                    {cmd.label}
                  </span>
                  <span className="shrink-0 text-[12px] text-ink-subtle">{cmd.meta}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <>
      {searching ? (
        <p className="px-3 py-4 text-[13px] text-ink-muted">Searching catalog...</p>
      ) : results.length === 0 ? (
        <p className="px-3 py-4 text-[14px] text-ink-muted">
          No matches for &ldquo;{trimmed}&rdquo;. Press Enter to browse all devices.
        </p>
      ) : (
        <ul role="listbox" aria-label="Matching devices" className="space-y-1">
          {results.map((item, idx) => {
            const active = activeIndex === idx;
            return (
              <motion.li
                key={item.product_id}
                role="option"
                aria-selected={active}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0.06 : 0.2,
                  delay: reduceMotion ? 0 : idx * 0.025,
                  ease: EASE_OUT,
                }}
              >
                <Link
                  to={`/products/${item.product_id}`}
                  onClick={onSelectResult}
                  className={`flex min-h-14.5 items-center gap-3.5 rounded-2xl px-2.5 py-2 transition-colors ${
                    active ? 'bg-brand-soft' : 'hover:bg-black/[0.05]'
                  }`}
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
            );
          })}
        </ul>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-black/[0.08] px-2 pt-2">
        <button
          type="button"
          onClick={onSubmit}
          className="btn-press inline-flex min-h-11 w-full items-center justify-between rounded-xl px-2 text-[13px] font-semibold text-brand transition-colors hover:bg-brand-soft"
        >
          <span>View all results for &ldquo;{trimmed}&rdquo;</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
