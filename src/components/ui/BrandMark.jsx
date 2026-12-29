export function BrandMark({ className = 'h-6 w-6' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <line x1="10" y1="5.5" x2="14" y2="5.5" />
      <circle cx="12" cy="18" r="0.85" fill="currentColor" stroke="none" />
    </svg>
  );
}
