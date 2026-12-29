import { Link } from 'react-router-dom';

export function PolicyPage() {
  return (
    <div className="bg-canvas py-16 lg:py-24">
      <div className="wrap">
        <div className="max-w-3xl">
          <Link to="/" className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-ink-muted hover:text-ink">
            Back to showroom
          </Link>
          <h1 className="mt-4 text-[clamp(2rem,3.6vw,3rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink">
            Store policies
          </h1>
          <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-ink-muted">
            Summary of shipping, replacement, privacy, and order terms. Formal legal entity details,
            registered GSTIN, and support email are finalized prior to live payment processing.
          </p>

          <nav
            aria-label="Policy sections"
            className="mt-8 flex flex-wrap gap-2 border-b border-line pb-6"
          >
            {[
              { href: '#returns', label: 'Returns & warranty' },
              { href: '#privacy', label: 'Privacy policy' },
              { href: '#terms', label: 'Terms of service' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="btn-press inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-10 space-y-12">
            <section id="returns" className="scroll-mt-24 border-b border-line pb-10">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                7-day replacement &amp; returns
              </h2>
              <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-muted">
                <p>
                  Delivered devices damaged in transit or arriving with a manufacturing defect are
                  eligible for a replacement request within 7 days from delivery through your
                  account Orders tab.
                </p>
                <p>
                  Devices must be returned with original manufacturer packaging, IMEI match, and all
                  in-box accessories. Only one active return request can be open per order.
                </p>
                <p>
                  Shipping is free on orders of ₹1,999 or more, with a flat ₹150 insured delivery
                  fee below ₹1,999.
                </p>
              </div>
            </section>

            <section id="privacy" className="scroll-mt-24 border-b border-line pb-10">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                Privacy policy
              </h2>
              <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-muted">
                <p>
                  We store only the account, shipping address, and order history records required to
                  fulfill purchases, provide invoices, and process returns.
                </p>
                <p>
                  Session cookies use CSRF token protection for state-changing requests. Demo
                  checkout payments are simulated locally on the server and do not transmit card
                  credentials to any external payment network.
                </p>
              </div>
            </section>

            <section id="terms" className="scroll-mt-24 pb-4">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                Terms of service
              </h2>
              <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-muted">
                <p>
                  Prices are displayed in Indian Rupees (INR). Product availability, variant stock
                  counts, and active status are validated at checkout.
                </p>
                <p>
                  Manufacturer warranty claims follow the respective brand&apos;s authorized service
                  terms inside India.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
