import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '@/utils/format';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { BrandMark } from '@/components/ui/BrandMark';

export function InvoicePage() {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/api/orders.php?id=${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <LoadingState label="Generating invoice..." />;
  if (error || !order) {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="text-[24px] font-semibold text-ink">Invoice unavailable</h1>
        <p className="mt-2 text-[14px] text-ink-muted">{error || 'Unauthorized or not found.'}</p>
        <Link
          to="/profile?tab=orders"
          className="btn-press mt-6 inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white"
        >
          Back to orders
        </Link>
      </div>
    );
  }

  const inv = order.invoice;
  const isIntra = inv?.tax_type === 'intra_state';
  const rows = inv?.items?.length
    ? inv.items
    : order.items.map((it) => ({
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
    <div className="min-h-screen bg-canvas px-4 py-10 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-5 flex max-w-4xl items-center justify-between gap-3">
        <Link
          to="/profile?tab=orders"
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
        >
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
        >
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <article className="mx-auto max-w-4xl rounded-[4px] border border-line-strong bg-surface p-8 text-ink sm:p-10 print:max-w-none print:border-0 print:p-0">
        <header className="flex flex-col justify-between gap-6 border-b border-black pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2.5 text-ink">
              <BrandMark className="h-5 w-5" animate={false} />
              <span className="text-[18px] font-semibold tracking-tight">
                {inv?.seller_legal_name || 'Silo'}
              </span>
            </div>
            <p className="mt-1.5 text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
              {inv ? 'Tax Invoice' : 'Purchase Receipt'}
            </p>
            {inv?.seller_gstin ? (
              <p className="mt-1 font-mono text-[12px] text-ink">
                GSTIN: {inv.seller_gstin}
                {inv.seller_state ? ` · ${inv.seller_state} (${inv.seller_state_code})` : ''}
              </p>
            ) : (
              <p className="mt-1 text-[11.5px] text-ink-subtle">
                Seller GSTIN pending configuration in Admin Settings.
              </p>
            )}
          </div>
          <div className="text-left sm:text-right">
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] tabular-nums">
              {inv ? inv.invoice_number : `Invoice #${order.order_id}`}
            </h1>
            <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
              Order #{order.order_id} · {formatDate(order.order_date, true)}
            </p>
            {inv && (
              <p className="mt-0.5 text-[12px] text-ink-muted">
                FY {inv.financial_year} · Place of supply: <strong className="text-ink">{inv.place_of_supply}</strong>
              </p>
            )}
            <p className="mt-1 text-[13px] font-medium text-ink">Order status: {order.status}</p>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-1 gap-6 text-[14px] sm:grid-cols-2">
          <div>
            <h2 className="text-[12px] font-medium text-ink-muted">Billed to</h2>
            <p className="mt-1 font-semibold text-ink">
              {inv?.buyer_business_name || order.buyer_business_name || order.full_name}
            </p>
            {(inv?.buyer_business_name || order.buyer_business_name) && (
              <p className="text-[13px] text-ink-muted">Attn: {order.full_name}</p>
            )}
            {(inv?.buyer_gstin || order.buyer_gstin) && (
              <p className="mt-0.5 font-mono text-[12.5px] font-medium text-ink">
                Buyer GSTIN: {inv?.buyer_gstin || order.buyer_gstin}
              </p>
            )}
            <p className="text-ink-muted">{order.email}</p>
            {order.phone_number && <p className="text-ink-muted tabular-nums">{order.phone_number}</p>}
            <p className="mt-2 whitespace-pre-line text-ink-muted">{order.shipping_address}</p>
          </div>
          <div className="sm:text-right">
            <h2 className="text-[12px] font-medium text-ink-muted">Order &amp; payment</h2>
            <p className="mt-1 font-medium text-ink">
              {formatPaymentMethod(order.payment_method)}
            </p>
            <p className="mt-1 text-ink-muted">
              Payment status: <strong className="text-ink">{order.payment_status}</strong>
            </p>
            {order.coupon_code && (
              <p className="mt-1 text-[13px] text-ink-muted">
                Coupon applied: <strong className="font-mono text-ink">{order.coupon_code}</strong>
              </p>
            )}
            {order.emi_summary && (
              <div className="mt-2 rounded-lg bg-canvas p-2.5 text-left text-[12px] text-ink-muted sm:ml-auto sm:max-w-xs sm:text-right">
                <p className="font-semibold text-ink">{order.emi_summary.label}</p>
                <p className="tabular-nums">
                  {order.emi_summary.tenure_months} mo · {formatINR(order.emi_summary.monthly_emi)}/mo
                  {order.emi_summary.is_no_cost ? ' (No-cost)' : ` (${order.emi_summary.annual_interest_rate}% p.a.)`}
                </p>
                <p className="tabular-nums">
                  Fee: {formatINR(order.emi_summary.processing_fee)} · Total payable: {formatINR(order.emi_summary.total_payable)}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Mobile stacked line items */}
        <ul className="mt-8 divide-y divide-line border-t border-black sm:hidden print:hidden">
          {rows.map((item) => (
            <li key={item.invoice_item_id} className="space-y-1 py-4 text-[13.5px]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{item.product_name}</p>
                  <p className="text-[12px] text-ink-muted">
                    {item.variant_label} · HSN {item.hsn_code}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-ink tabular-nums">
                  {formatINR(item.line_total)}
                </p>
              </div>
              {inv && (
                <p className="text-[12px] text-ink-muted tabular-nums">
                  Qty {item.quantity} · Taxable {formatINR(item.taxable_value)} · GST {item.gst_rate}%:{' '}
                  {isIntra
                    ? `CGST ${formatINR(item.cgst_amount)} + SGST ${formatINR(item.sgst_amount)}`
                    : `IGST ${formatINR(item.igst_amount)}`}
                </p>
              )}
            </li>
          ))}
        </ul>

        {/* Tablet/Desktop & Print table */}
        <div className="mt-8 hidden overflow-x-auto sm:block print:block">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-black text-[11.5px] font-semibold text-ink">
                <th className="py-3 pr-3">Item</th>
                <th className="py-3 px-2">HSN</th>
                <th className="py-3 px-2 text-center">Qty</th>
                <th className="py-3 px-2 text-right">Taxable</th>
                {inv && isIntra ? (
                  <>
                    <th className="py-3 px-2 text-right">CGST</th>
                    <th className="py-3 px-2 text-right">SGST</th>
                  </>
                ) : inv ? (
                  <th className="py-3 px-2 text-right">IGST</th>
                ) : null}
                <th className="py-3 pl-2 text-right">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((item) => (
                <tr key={item.invoice_item_id} className="print-avoid-break">
                  <td className="py-3.5 pr-3">
                    <p className="font-medium text-ink">{item.product_name}</p>
                    <p className="text-[11.5px] text-ink-muted">
                      {item.variant_label}
                      {inv ? ` · GST ${item.gst_rate}%` : ''}
                    </p>
                  </td>
                  <td className="py-3.5 px-2 font-mono text-[12px] text-ink-muted">{item.hsn_code}</td>
                  <td className="py-3.5 px-2 text-center tabular-nums">{item.quantity}</td>
                  <td className="py-3.5 px-2 text-right tabular-nums">
                    {formatINR(item.taxable_value)}
                  </td>
                  {inv && isIntra ? (
                    <>
                      <td className="py-3.5 px-2 text-right tabular-nums">{formatINR(item.cgst_amount)}</td>
                      <td className="py-3.5 px-2 text-right tabular-nums">{formatINR(item.sgst_amount)}</td>
                    </>
                  ) : inv ? (
                    <td className="py-3.5 px-2 text-right tabular-nums">{formatINR(item.igst_amount)}</td>
                  ) : null}
                  <td className="py-3.5 pl-2 text-right font-semibold text-ink tabular-nums">
                    {formatINR(item.line_total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="print-avoid-break mt-6 flex flex-col justify-between gap-6 border-t border-black pt-5 sm:flex-row">
          <p className="max-w-sm text-[11.5px] leading-relaxed text-ink-muted">
            <strong className="text-ink">Note on Input Tax Credit (ITC):</strong> This document records
            seller/buyer GST details and tax breakup. Actual ITC eligibility depends on applicable GST law
            and the buyer&apos;s registration and usage conditions.
          </p>

          <dl className="w-full max-w-xs space-y-2 text-[13.5px]">
            <div className="flex justify-between text-ink-muted">
              <dt>Items subtotal</dt>
              <dd className="tabular-nums text-ink">{formatINR(order.subtotal)}</dd>
            </div>
            {(order.discount_amount > 0 || inv?.discount_amount > 0) && (
              <div className="flex justify-between text-ok">
                <dt>Discount{order.coupon_code ? ` (${order.coupon_code})` : ''}</dt>
                <dd className="tabular-nums">−{formatINR(order.discount_amount || inv?.discount_amount || 0)}</dd>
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
            <div className="flex justify-between border-t border-line-strong pt-2.5 text-[16px] font-semibold text-ink">
              <dt>Grand total</dt>
              <dd className="tabular-nums">{formatINR(order.total_amount)}</dd>
            </div>
          </dl>
        </div>
      </article>
    </div>
  );
}
