export function SkeletonCard() {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className="aspect-[4/5] w-full animate-pulse rounded-[18px] bg-surface-sunk" />
      <div className="mt-3.5 space-y-2">
        <div className="h-3 w-16 animate-pulse rounded-[4px] bg-surface-sunk" />
        <div className="h-4 w-4/5 animate-pulse rounded-[4px] bg-surface-sunk" />
        <div className="h-4 w-1/3 animate-pulse rounded-[4px] bg-surface-sunk" />
      </div>
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, cols = 6 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b border-line" aria-hidden="true">
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c} className="px-4 py-3.5">
              <div className={`h-4 animate-pulse rounded-[4px] bg-surface-sunk ${c === 0 ? 'w-32' : 'w-20'}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
