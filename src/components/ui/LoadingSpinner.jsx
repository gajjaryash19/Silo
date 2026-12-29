import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div
      data-silo-route-loading
      className="flex flex-col items-center justify-center gap-3 py-20 text-ink-muted"
    >
      <Loader2 className="h-6 w-6 animate-spin text-brand" />
      <p className="text-[14px] font-medium">{label}</p>
    </div>
  );
}
