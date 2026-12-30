import { useRef } from 'react';
import { gsap, useGSAP } from '@/utils/animations';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '@/utils/format';
import { BrandMark } from '@/components/ui/BrandMark';

/**
 * Reusable Swiss GST Tax Invoice sheet with an Awwwards-grade thermal/cotton
 * receipt ejection animation: feeds smoothly downward out of a crisp dark
 * slot lip, reveals printed bands top-to-bottom like fresh ink, and ends in
 * a delicate perforated tear edge (hidden automatically in @media print).
 */
export function TaxInvoiceSheet({ order }) {
  const wrapRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const paper = wrapRef.current?.querySelector('[data-receipt-paper]');
        const slotBar = wrapRef.current?.querySelector('[data-receipt-slot]');
        const printBlocks = gsap.utils.toArray('[data-receipt-print]', wrapRef.current);

        const tl = gsap.timeline();

        // 1. Anodized top paper-feed slot locks in crisp left-to-right
        if (slotBar) {
          tl.fromTo(
            slotBar,
            { scaleX: 0.72, opacity: 0 },
            {
              scaleX: 1,
              opacity: 1,
              duration: 0.34,
              ease: 'silo-curtain',
              clearProps: 'transform,opacity',
            },
            0
          );
        }

        // 2. Receipt paper physically feeds downward out of the slot
        if (paper) {
          tl.fromTo(
            paper,
            {
              clipPath: 'inset(0% 0% 96% 0%)',
              y: -18,
              opacity: 0.85,
              willChange: 'clip-path, transform',
            },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              opacity: 1,
              duration: 0.82,
              ease: 'silo-curtain',
              clearProps: 'clipPath,transform,opacity,willChange',
            },
            0.12
          );
        }

        // 3. Each printed datum row settles softly like fresh ink arriving with the feed
        if (printBlocks.length > 0) {
          tl.fromTo(
            printBlocks,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.44,
              stagger: 0.05,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.22
          );
        }

        return () => tl.kill();
      });
      return () => mm.revert();
    },
    { scope: wrapRef, dependencies: [order?.order_id] }
  );

  if (!order) return null;

  const inv = order.invoice;
  const isIntra = inv?.tax_type === 'intra_state';
  const rows = inv?.items?.length
    ? inv.items
    : (order.items || []).map((it) => ({
        invoice_item_id: it.order_item_id,
        product_name: it.product_name,
        variant_label: formatVariantLabel(it),
        hsn_code: '—',
        quantity: it.quantity,
        unit_price: it.price_per_item,
        taxable_value: it.price_per_item * it.quantity,
        gst_rate: 0,
        cgst_amount: 0,
        sgst_amount: 0,
        igst_amount: 0,
        line_total: it.price_per_item * it.quantity,
      }));

  return (
    <div ref={wrapRef} className="mx-auto w-full max-w-[840px] print:max-w-none">
      {/* Precision Anodized Receipt Feed Slot (screen only) */}
      <div
        data-receipt-slot
        aria-hidden="true"
        className="no-print relative z-10 mx-auto h-3 w-[min(100%,864px)] rounded-full bg-ink shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)] print:hidden"
      >
        <span className="absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/18" />
      </div>

      {/* Paper Receipt Body emerging from directly under the top slot */}
      <div className="relative -mt-1.5 overflow-hidden px-0 sm:px-3 print:mt-0 print:px-0">
        <article
          data-receipt-paper
          className="relative text-ink drop-shadow-[0_22px_36px_rgba(0,0,0,0.12)] print:drop-shadow-none"
        >
          <div className="border-x border-black/[0.07] bg-surface print:border-0">
          {/* Subtle top depth cast straight beneath the anodized slot */}
          <div
            aria-hidden="true"
            className="no-print pointer-events-none h-3 w-full print:hidden"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0) 100%)',
            }}
          />

          <div className="px-6 pt-5 pb-8 sm:px-10 sm:pt-7 sm:pb-10 lg:px-12 print:p-0">
            {/* Masthead */}
            <header
              data-receipt-print
              className="flex flex-col justify-between gap-6 border-b border-ink pb-7 sm:flex-row sm:items-start"
            >
              <div>
                <div className="flex items-center gap-2.5 text-ink">
                  <BrandMark className="h-6 w-6" animate={false} />
                  <span className="font-display text-[20px] font-semibold tracking-[-0.03em]">
                    {inv?.seller_legal_name || 'Silo'}
                  </span>
                </div>
                <p className="mt-2 inline-flex rounded-[6px] bg-canvas px-2.5 py-1 text-[11px] font-semibold tracking-[0.06em] text-ink print:bg-transparent print:px-0">
                  {inv ? 'TAX INVOICE' : 'PURCHASE RECEIPT'}
                </p>
                {inv?.seller_gstin ? (
                  <p className="mt-2 font-mono text-[12px] text-ink">
                    GSTIN: <span className="font-semibold">{inv.seller_gstin}</span>
                    {inv.seller_state ? (
                      <span className="text-ink-muted">
                        {' '}· {inv.seller_state} ({inv.seller_state_code})
                      </span>
                    ) : null}
                  </p>
                ) : (
                  <p className="mt-2 text-[12px] text-ink-subtle">
                    Seller GSTIN pending configuration in Admin Settings.
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right">
                <p className="text-[11px] font-medium text-ink-subtle">Invoice number</p>
                <h1 className="mt-0.5 font-mono text-[20px] font-semibold tracking-[-0.02em] text-ink tabular-nums sm:text-[22px]">
                  {inv ? inv.invoice_number : `INV-${order.order_id}`}
                </h1>
                {inv && (
                  <div className="mt-2 flex flex-wrap gap-1.5 sm:justify-end">
                    <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
                      FY {inv.financial_year}
                    </span>
                    <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink">
                      {isIntra ? 'Intra-state (CGST+SGST)' : 'Inter-state (IGST)'}
                    </span>
                  </div>
                )}
              </div>
            </header>

            {/* 4-Cell Scannable Document Datum Strip */}
            <div
              data-receipt-print
              className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-line py-5 text-[13px] sm:grid-cols-4"
            >
              <div>
                <span className="block text-[11px] font-medium text-ink-subtle">Order ID</span>
                <span className="mt-0.5 block font-mono font-semibold text-ink tabular-nums">
                  #{order.order_id}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-ink-subtle">Invoice date</span>
                <span className="mt-0.5 block text-[12.5px] font-medium text-ink tabular-nums sm:text-[13px]">
                  {formatDate(order.order_date, true)}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-ink-subtle">Place of supply</span>
                <span className="mt-0.5 block font-medium text-ink">
                  {inv?.place_of_supply || 'India'}
                </span>
              </div>
              <div>
                <span className="block text-[11px] font-medium text-ink-subtle">Order status</span>
                <span className="mt-0.5 block font-semibold capitalize text-ink">
                  {order.status}
                </span>
              </div>
            </div>

            {/* Billed To & Payment Summary */}
            <section
              data-receipt-print
              className="grid grid-cols-1 gap-8 border-b border-line py-6 text-[13.5px] sm:grid-cols-2"
            >
              <div>
                <h2 className="text-[11px] font-semibold tracking-[0.06em] text-ink-subtle">
                  BILLED TO
                </h2>
                <p className="mt-2 font-display text-[15px] font-semibold text-ink">
                  {inv?.buyer_business_name || order.buyer_business_name || order.full_name}
                </p>
                {(inv?.buyer_business_name || order.buyer_business_name) && (
                  <p className="mt-0.5 text-[13px] text-ink-muted">Attn: {order.full_name}</p>
                )}
                {(inv?.buyer_gstin || order.buyer_gstin) && (
                  <p className="mt-1 font-mono text-[12.5px] font-medium text-ink">
                    GSTIN: {inv?.buyer_gstin || order.buyer_gstin}
                  </p>
                )}
                <p className="mt-1 text-ink-muted">{order.email}</p>
                {order.phone_number && (
                  <p className="text-ink-muted tabular-nums">{order.phone_number}</p>
                )}
                <p className="mt-2.5 max-w-[38ch] whitespace-pre-line leading-relaxed text-ink-muted">
                  {order.shipping_address}
                </p>
              </div>

              <div className="sm:border-l sm:border-line sm:pl-8">
                <h2 className="text-[11px] font-semibold tracking-[0.06em] text-ink-subtle">
                  PAYMENT DETAILS
                </h2>
                <dl className="mt-2 space-y-1.5 text-[13.5px]">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Method</dt>
                    <dd className="font-medium text-ink">
                      {formatPaymentMethod(order.payment_method)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-ink-muted">Payment status</dt>
                    <dd className="font-semibold capitalize text-ink">{order.payment_status}</dd>
                  </div>
                  {order.coupon_code && (
                    <div className="flex items-center justify-between gap-4">
                      <dt className="text-ink-muted">Coupon</dt>
                      <dd className="font-mono text-[12.5px] font-semibold text-ok">
                        {order.coupon_code}
                      </dd>
                    </div>
                  )}
                </dl>

                {order.emi_summary && (
                  <div className="mt-4 rounded-card border border-line bg-canvas p-3 text-[12px] text-ink-muted tabular-nums">
                    <p className="font-semibold text-ink">{order.emi_summary.label}</p>
                    <p className="mt-0.5">
                      {order.emi_summary.tenure_months} mo ·{' '}
                      {formatINR(order.emi_summary.monthly_emi)}/mo
                      {order.emi_summary.is_no_cost
                        ? ' (No-cost)'
                        : ` (${order.emi_summary.annual_interest_rate}% p.a.)`}
                    </p>
                    <p className="mt-0.5">
                      Fee: {formatINR(order.emi_summary.processing_fee)} · Total:{' '}
                      {formatINR(order.emi_summary.total_payable)}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Mobile Stacked Line Items */}
            <ul
              data-receipt-print
              className="divide-y divide-line border-b border-ink sm:hidden print:hidden"
            >
              {rows.map((item) => (
                <li key={item.invoice_item_id} className="space-y-1.5 py-4 text-[13.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{item.product_name}</p>
                      <p className="text-[12px] text-ink-muted">
                        {item.variant_label} · HSN <span className="font-mono">{item.hsn_code}</span>
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-ink tabular-nums">
                      {formatINR(item.line_total)}
                    </p>
                  </div>
                  {inv && (
                    <p className="text-[11.5px] text-ink-muted tabular-nums">
                      Qty {item.quantity} · Taxable {formatINR(item.taxable_value)} · GST{' '}
                      {item.gst_rate}%:{' '}
                      {isIntra
                        ? `CGST ${formatINR(item.cgst_amount)} + SGST ${formatINR(item.sgst_amount)}`
                        : `IGST ${formatINR(item.igst_amount)}`}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            {/* Tablet / Desktop & Print Swiss Table */}
            <div data-receipt-print className="mt-7 hidden overflow-x-auto sm:block print:block">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-y border-ink bg-canvas text-[11px] font-semibold tracking-[0.04em] text-ink print:bg-transparent">
                    <th className="py-3 pl-3 pr-3">ITEM</th>
                    <th className="px-2 py-3">HSN</th>
                    <th className="px-2 py-3 text-center">QTY</th>
                    <th className="px-2 py-3 text-right">TAXABLE</th>
                    {inv && isIntra ? (
                      <>
                        <th className="px-2 py-3 text-right">CGST</th>
                        <th className="px-2 py-3 text-right">SGST</th>
                      </>
                    ) : inv ? (
                      <th className="px-2 py-3 text-right">IGST</th>
                    ) : null}
                    <th className="py-3 pl-2 pr-3 text-right">TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line border-b border-ink">
                  {rows.map((item) => (
                    <tr key={item.invoice_item_id} className="print-avoid-break">
                      <td className="py-4 pl-3 pr-3">
                        <p className="font-medium text-ink">{item.product_name}</p>
                        <p className="mt-0.5 text-[12px] text-ink-muted">
                          {item.variant_label}
                          {inv ? ` · GST ${item.gst_rate}%` : ''}
                        </p>
                      </td>
                      <td className="px-2 py-4 font-mono text-[12px] text-ink-muted">
                        {item.hsn_code}
                      </td>
                      <td className="px-2 py-4 text-center tabular-nums">{item.quantity}</td>
                      <td className="px-2 py-4 text-right tabular-nums">
                        {formatINR(item.taxable_value)}
                      </td>
                      {inv && isIntra ? (
                        <>
                          <td className="px-2 py-4 text-right tabular-nums">
                            {formatINR(item.cgst_amount)}
                          </td>
                          <td className="px-2 py-4 text-right tabular-nums">
                            {formatINR(item.sgst_amount)}
                          </td>
                        </>
                      ) : inv ? (
                        <td className="px-2 py-4 text-right tabular-nums">
                          {formatINR(item.igst_amount)}
                        </td>
                      ) : null}
                      <td className="py-4 pl-2 pr-3 text-right font-semibold text-ink tabular-nums">
                        {formatINR(item.line_total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Ledger + Legal / Signatory */}
            <div
              data-receipt-print
              className="print-avoid-break mt-7 flex flex-col justify-between gap-8 sm:flex-row"
            >
              <div className="flex max-w-sm flex-col justify-between gap-6">
                <p className="text-[12px] leading-relaxed text-ink-muted">
                  <strong className="text-ink">Note on Input Tax Credit (ITC):</strong> This
                  document records seller and buyer GST details with itemized tax breakup. Actual
                  ITC eligibility depends on applicable GST law and buyer registration conditions.
                </p>

                <div className="border-t border-line pt-4">
                  <div className="flex items-center gap-2 text-ink">
                    <BrandMark className="h-4.5 w-4.5" animate={false} />
                    <span className="text-[12px] font-semibold">
                      {inv?.seller_legal_name || 'Silo'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-subtle">
                    Computer-generated authorized invoice · No physical signature required
                  </p>
                </div>
              </div>

              <dl className="w-full max-w-xs space-y-2 text-[13.5px]">
                <div className="flex justify-between text-ink-muted">
                  <dt>Items subtotal</dt>
                  <dd className="tabular-nums text-ink">{formatINR(order.subtotal)}</dd>
                </div>
                {(order.discount_amount > 0 || inv?.discount_amount > 0) && (
                  <div className="flex justify-between text-ok">
                    <dt>Discount{order.coupon_code ? ` (${order.coupon_code})` : ''}</dt>
                    <dd className="tabular-nums">
                      −{formatINR(order.discount_amount || inv?.discount_amount || 0)}
                    </dd>
                  </div>
                )}
                {inv && (
                  <>
                    <div className="flex justify-between text-ink-muted">
                      <dt>Taxable amount</dt>
                      <dd className="tabular-nums text-ink">{formatINR(inv.taxable_amount)}</dd>
                    </div>
                    {isIntra ? (
                      <>
                        <div className="flex justify-between text-ink-muted">
                          <dt>CGST</dt>
                          <dd className="tabular-nums text-ink">{formatINR(inv.cgst_amount)}</dd>
                        </div>
                        <div className="flex justify-between text-ink-muted">
                          <dt>SGST</dt>
                          <dd className="tabular-nums text-ink">{formatINR(inv.sgst_amount)}</dd>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-ink-muted">
                        <dt>IGST</dt>
                        <dd className="tabular-nums text-ink">{formatINR(inv.igst_amount)}</dd>
                      </div>
                    )}
                  </>
                )}
                <div className="flex justify-between text-ink-muted">
                  <dt>Shipping</dt>
                  <dd className="tabular-nums text-ink">
                    {Number(order.shipping_cost) === 0 ? 'Free' : formatINR(order.shipping_cost)}
                  </dd>
                </div>

                <div className="flex items-baseline justify-between border-y-2 border-ink py-3">
                  <dt className="font-display text-[15px] font-semibold text-ink">Grand total</dt>
                  <dd className="font-display text-[22px] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                    {formatINR(order.total_amount)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          </div>

          {/* Perforated Receipt Tear Edge (outside border-x — zero side ears!) */}
          <div
            aria-hidden="true"
            className="no-print h-3 w-full print:hidden"
            style={{
              backgroundImage:
                'radial-gradient(circle at 9px 0px, #FFFFFF 8.2px, transparent 8.7px)',
              backgroundSize: '18px 12px',
              backgroundRepeat: 'repeat-x',
            }}
          />
        </article>
      </div>
    </div>
  );
}
