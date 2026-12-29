import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-brand" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
