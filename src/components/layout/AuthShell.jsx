import { BrandMark } from '../ui/BrandMark';

export function AuthShell({ children, headline = 'Authorized hardware, built to last.' }) {
  return (
    <div className="bg-surface">
      <div className="grid min-h-[100svh] grid-cols-1 lg:grid-cols-2">
        <div className="hidden flex-col justify-between bg-obsidian px-12 pb-12 pt-28 text-white lg:flex xl:px-16 xl:pb-16">
          <div className="flex items-center gap-2.5 text-white/85">
            <BrandMark className="h-5 w-5" />
            <span className="font-display text-[15px] font-semibold tracking-[-0.025em]">The Mobile Store</span>
          </div>

          <div className="max-w-md">
            <h2 className="text-[clamp(2rem,3vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
              {headline}
            </h2>
            <ul className="mt-8 space-y-3 border-t border-white/15 pt-6 text-[14px] text-white/75">
              <li>Factory-sealed devices with official manufacturer warranty</li>
              <li>Insured express shipping on orders of ₹1,999 or more</li>
              <li>GST invoices and 7-day replacement for faults</li>
            </ul>
          </div>

          <p className="text-[12px] text-white/50">
            Session cookies are protected with CSRF tokens.
          </p>
        </div>

        <div className="flex items-center justify-center bg-surface px-5 pb-12 pt-24 sm:px-10 lg:px-16 lg:pt-28">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </div>
    </div>
  );
}
