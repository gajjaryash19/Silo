import { motion, useReducedMotion } from 'motion/react';
import { SPRING_SETTLE } from '@/utils/animations';

export function FilterPills({
  items,
  activeKey,
  onChange,
  layoutId,
  ariaLabel = 'Filter options',
  className = 'flex flex-wrap gap-1.5',
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div role="tablist" aria-label={ariaLabel} className={className}>
      {items.map((item) => {
        const key = typeof item === 'string' ? item : item.key;
        const label = typeof item === 'string' ? item : item.label;
        const count = typeof item === 'object' ? item.count : undefined;
        const active = activeKey === key;

        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(key)}
            className={`relative flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
              active
                ? 'text-white'
                : 'bg-canvas text-ink-muted hover:bg-surface-sunk hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={reduceMotion ? { duration: 0.12 } : SPRING_SETTLE}
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-obsidian"
              />
            )}
            <span className="relative z-10">{label}</span>
            {count !== undefined && (
              <span
                className={`relative z-10 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-black/[0.07] text-ink-muted'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
