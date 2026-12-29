import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Padlock } from '@lucasmarkes/hairline/react';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { BrandMark } from '@/components/ui/BrandMark';

export function AuthShell({ children, headline = 'Authorized hardware, built to last.' }) {
  const navigate = useTransitionNavigate();

  const handleBack = () => {
    const idx = typeof window !== 'undefined' ? window.history.state?.idx : 0;
    if (typeof idx === 'number' && idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="relative bg-surface">
      {/* Minimal corner navigation — Back button on auth pages */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6 lg:px-12 lg:py-8">
        <Link
          to="/"
          aria-label="Silo home"
          className="brand-mark-trigger btn-press pointer-events-auto inline-flex min-h-10 items-center gap-2 text-ink lg:text-white"
        >
          <BrandMark className="h-6 w-6" />
          <span className="font-display text-[17px] font-semibold tracking-[-0.03em]">Silo</span>
        </Link>

        <button
          type="button"
          onClick={handleBack}
          className="btn-press pointer-events-auto inline-flex min-h-10 items-center gap-1.5 rounded-full border border-black/10 bg-surface/90 px-3.5 text-[13px] font-medium text-ink-muted transition-colors hover:border-black/25 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
          <span>Back</span>
        </button>
      </div>

      <div className="grid min-h-svh grid-cols-1 lg:grid-cols-2">
        <div
          data-header-dark
          className="hidden flex-col justify-between bg-obsidian px-12 pb-12 pt-28 text-white lg:flex xl:px-16 xl:pb-16"
        >
          <div aria-hidden="true" />

          <div className="max-w-md">
            <h2 className="font-display text-[clamp(2rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
              {headline}
            </h2>
            <ul className="mt-8 space-y-3 border-t border-white/15 pt-6 text-[14px] text-white/75">
              <li>Factory-sealed devices with official manufacturer warranty</li>
              <li>Insured express shipping on orders of ₹1,999 or more</li>
              <li>GST invoices and 7-day replacement for faults</li>
            </ul>
          </div>

          <div className="flex items-end justify-between gap-6">
            <p className="text-[12px] text-white/50">
              Session cookies are protected with CSRF tokens.
            </p>
            <div className="w-28 shrink-0">
              <Padlock
                theme="dark"
                className="hairline-on-black w-full"
                intensity={0.65}
                label="Interactive security padlock"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center bg-surface px-5 pb-14 pt-24 sm:px-10 sm:py-24 lg:px-16">
          <div className="w-full max-w-100">{children}</div>
        </div>
      </div>
    </div>
  );
}
