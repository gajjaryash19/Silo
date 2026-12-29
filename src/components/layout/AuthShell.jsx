import { Padlock } from '@lucasmarkes/hairline/react';

export function AuthShell({ children, headline = 'Authorized hardware, built to last.' }) {
  return (
    <div className="bg-surface">
      <div className="grid min-h-svh grid-cols-1 lg:grid-cols-2">
        <div data-header-dark className="hidden flex-col justify-between bg-obsidian px-12 pb-12 pt-28 text-white lg:flex xl:px-16 xl:pb-16">
          <div aria-hidden="true" />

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

        <div className="flex items-center justify-center bg-surface px-5 pb-28 pt-10 sm:px-10 sm:pb-12 sm:pt-24 lg:px-16 lg:pt-28">
          <div className="w-full max-w-100">{children}</div>
        </div>
      </div>
    </div>
  );
}
