import { getStatusTone } from '../../lib/format';

const TONE_CLASSES = {
  success: 'bg-ok-soft text-ok',
  warning: 'bg-warn-soft text-warn',
  error: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

export function StatusBadge({ status, className = '' }) {
  const tone = getStatusTone(status);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium leading-none ${TONE_CLASSES[tone]} ${className}`}
    >
      {status || 'Unknown'}
    </span>
  );
}
