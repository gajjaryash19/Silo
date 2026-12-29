import { motion, useReducedMotion } from 'motion/react';
import { SPRING_GLASS_BOUNCE, SPRING_SETTLE } from '@/utils/animations';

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
    ? 'rounded-plinth bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]'
    : 'flex flex-col items-start justify-between rounded-plinth border border-black/[0.06] bg-surface p-5 text-left shadow-(--shadow-card) transition-colors hover:border-black/[0.14]';

  const content = (
    <>
      <span
        className={`flex w-full items-center justify-between text-[12px] font-medium ${
          isDark ? 'text-white/55' : 'text-ink-muted'
        }`}
      >
        <span>{label}</span>
        {Icon && (
          <Icon
            className={`h-4 w-4 ${isDark ? 'text-white/40' : 'text-ink-subtle'}`}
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
            isDark ? 'text-white/42 tabular-nums' : 'text-ink-subtle'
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
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={reduceMotion ? undefined : { y: -2, scale: 1.01 }}
        whileTap={reduceMotion ? undefined : { scale: 0.975 }}
        transition={{
          opacity: { ...SPRING_SETTLE, delay },
          y: { ...SPRING_SETTLE, delay },
          scale: SPRING_GLASS_BOUNCE,
        }}
        className={`${baseClass} cursor-pointer`}
      >
        {content}
      </motion.button>
    );
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_SETTLE, delay }}
      className={baseClass}
    >
      {content}
    </motion.div>
  );
}
