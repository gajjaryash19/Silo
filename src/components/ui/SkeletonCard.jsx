export function SkeletonCard() {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className="aspect-4/5 w-full animate-pulse rounded-plinth bg-surface-sunk" />
      <div className="mt-3.5 space-y-2">
        <div className="h-3 w-16 animate-pulse rounded-tech bg-surface-sunk" />
        <div className="h-4 w-4/5 animate-pulse rounded-tech bg-surface-sunk" />
        <div className="h-4 w-1/3 animate-pulse rounded-tech bg-surface-sunk" />
      </div>
    </div>
  );
}
