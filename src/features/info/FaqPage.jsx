import { Link } from 'react-router-dom';

const FAQS = [
  {
    q: 'Why does the IMEI checker also support serial numbers?',
    a: 'IMEI numbers apply to cellular devices (smartphones, cellular tablets, and LTE smartwatches). Wi-Fi tablets, laptops, earbuds, headphones, and smart tags typically use manufacturer serial numbers instead.',
  },
  {
    q: 'How are CGST, SGST, and IGST calculated on my invoice?',
    a: 'When the seller registered state code (configured in Admin Settings) matches the buyer delivery/GST state code, tax splits into equal CGST and SGST. Otherwise, IGST is applied. HSN codes (e.g. 8517, 8471, 8518) are printed per line item.',
  },
  {
    q: 'Does entering my GSTIN automatically guarantee Input Tax Credit (ITC)?',
    a: 'No. Silo issues tax invoices containing your submitted GSTIN and business details, while actual ITC eligibility depends on applicable GST law and your registration/use conditions.',
  },
  {
    q: 'How do No-Cost EMI and Standard EMI plans work?',
    a: 'You can compare monthly instalments, annual interest rates, processing fees, and total payable amounts on product pages, on the /emi planner, and during card checkout before confirming an order.',
  },
  {
    q: 'How long is stock reserved during checkout?',
    a: 'When you enter checkout with items in your bag, Silo holds available stock for 15 minutes. If you leave or the timer expires, reserved units are released automatically for other shoppers.',
  },
  {
    q: 'How can I track an order or raise a warranty request?',
    a: 'Use the Track Order page with your Order ID (and order email if signed out), or open your Account dashboard under Orders / Warranty to download invoices and message support.',
  },
];

export function FaqPage() {
  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap max-w-3xl space-y-8">
        <header>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            Frequently asked questions
          </h1>
          <p className="mt-2 text-[15px] text-ink-muted">
            Clear answers on GST billing, EMI, IMEI/serial checks, shipping, and warranty support.
          </p>
        </header>

        <div className="divide-y divide-line rounded-plinth bg-surface px-6 sm:px-8">
          {FAQS.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="cursor-pointer list-none text-[15.5px] font-semibold text-ink">
                {item.q}
              </summary>
              <p className="mt-2.5 text-[14px] leading-relaxed text-ink-muted">{item.a}</p>
            </details>
          ))}
        </div>

        <p className="text-[14px] text-ink-muted">
          Still need help?{' '}
          <Link to="/contact" className="font-semibold text-brand hover:underline">
            Contact our support team
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
