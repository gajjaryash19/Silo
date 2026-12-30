import { getInitials } from '@/utils/format';

export function AvatarInitials({ name, size = 'md', tone, className = '' }) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 text-[15px]'
        : 'h-9 w-9 text-[12px]';

  const hasCustomBg = /\bbg-/.test(className);
  const hasCustomText = /\btext-(?!\[|xs|sm|base|lg|xl|2xl|left|center|right)/.test(className);
  const defaultTone =
    tone === 'dark'
      ? 'bg-obsidian text-white'
      : tone === 'light'
        ? 'bg-surface-sunk text-ink'
        : `${hasCustomBg ? '' : 'bg-surface-sunk'} ${hasCustomText ? '' : 'text-ink'}`;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dims} ${defaultTone} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
