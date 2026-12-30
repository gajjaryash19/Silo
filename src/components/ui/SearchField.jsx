import { useId } from 'react';
import { Search, X } from 'lucide-react';

export function SearchField({
  id,
  name,
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  className = 'w-full sm:max-w-sm',
}) {
  const autoId = useId();
  const fieldId = id || `search-${autoId}`;
  const fieldName = name || fieldId;

  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        aria-hidden="true"
      />
      <input
        id={fieldId}
        name={fieldName}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-10 w-full rounded-full border border-line bg-canvas pl-10 pr-10 text-[13.5px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-surface focus:outline-none focus:ring-3 focus:ring-brand/14"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface-sunk hover:text-ink"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
