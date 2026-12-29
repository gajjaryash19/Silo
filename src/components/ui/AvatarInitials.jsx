import { getInitials } from '@/utils/format';

export function AvatarInitials({ name, size = 'md', className = '' }) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 text-[15px]'
        : 'h-9 w-9 text-[12px]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-black/[0.06] font-semibold text-ink ${dims} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
