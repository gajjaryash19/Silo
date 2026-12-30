import { motion, useReducedMotion } from 'motion/react';
import { SPRING_SETTLE } from '@/utils/animations';

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  variant = 'default',
  valueClassName = 'text-ink',
  loading = false,
  delay = 0,
  onClick,
}) {
  const reduceMotion = useReducedMotion();
  const isDark = variant === 'dark';
  const baseClass = isDark
    ? 'rounded-plinth bg-obsidian p-5 text-white'
    : 'flex flex-col items-start justify-between rounded-plinth border border-line bg-surface p-5 text-left transition-colors hover:border-line-strong';

  const content = (
    <>
      <span
        className={`flex w-full items-center justify-between text-[12px] font-medium ${
          isDark ? 'text-white/68' : 'text-ink-muted'
        }`}
      >
        <span>{label}</span>
        {Icon && (
          <Icon
            className={`h-4 w-4 ${isDark ? 'text-white/60' : 'text-ink-subtle'}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
      </span>
      <p
        className={`mt-3 font-display font-semibold leading-none tracking-[-0.03em] tabular-nums ${
          isDark
            ? 'text-[clamp(1.35rem,2.4vw,2rem)] text-white'
            : `text-[28px] ${valueClassName}`
        }`}
      >
        {loading ? '—' : typeof value === 'number' ? value.toLocaleString('en-IN') : value}
      </p>
      {sub && (
        <p
          className={`mt-2 text-[12px] ${
            isDark ? 'text-white/62 tabular-nums' : 'text-ink-subtle'
          }`}
        >
          {loading ? 'Loading...' : sub}
        </p>
      )}
    </>
  );

  if (onClick) {
    return (
      <motion.button
        type="button"
        onClick={onClick}
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        whileTap={reduceMotion ? undefined : { scale: 0.985 }}
        transition={{ ...SPRING_SETTLE, delay }}
        className={`${baseClass} cursor-pointer`}
      >
        {content}
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_SETTLE, delay }}
      className={baseClass}
    >
      {content}
    </motion.div>
  );
}
