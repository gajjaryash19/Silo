import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Package,
  Printer,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { EASE_OUT, gsap, useGSAP } from '@/utils/animations';
import { formatDate, formatINR, formatPaymentMethod, formatVariantLabel } from '@/utils/format';
import { BrandMark } from '@/components/ui/BrandMark';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { OrderConfirmedHairline } from '@/features/checkout/components/OrderConfirmedHairline';
import { TaxInvoiceSheet } from '@/features/checkout/components/TaxInvoiceSheet';

const NEXT_STEPS = [
  { icon: Check, label: 'Order received', active: true },
  { icon: Package, label: 'Sealed & invoiced', active: false },
  { icon: Truck, label: 'Insured dispatch', active: false },
];

/**
 * Single continuous Awwwards-grade post-order surface:
 *  - Mode 'confirmation': Split architectural receipt card with animated hairline parcel
 *  - Mode 'invoice': Morphs IN PLACE (zero page navigation, zero shutter!) directly
 *    into the thermal-unfolding TaxInvoiceSheet printing downward from its top slot lip.
 */
export function OrderConfirmationStage({ order, initialView = 'confirmation' }) {
  const reduceMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState(initialView);
  const cardRef = useRef(null);

  const isCodPending =
    order &&
    String(order.payment_method || '').toLowerCase() === 'cod' &&
    String(order.payment_status || '').toLowerCase() === 'pending';

  useGSAP(
    () => {
      if (viewMode !== 'confirmation') return undefined;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline();
        tl.fromTo(
          '[data-confirm-line]',
          { yPercent: 112 },
          {
            yPercent: 0,
            duration: 0.72,
            stagger: 0.08,
            ease: 'silo-reveal',
            clearProps: 'transform',
          },
          0.14
        )
          .fromTo(
            '[data-confirm-rule]',
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 0.6,
              ease: 'silo-curtain',
              clearProps: 'transform',
            },
            0.18
          )
          .fromTo(
            '[data-confirm-row]',
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.46,
              stagger: 0.05,
              ease: 'silo-reveal',
              clearProps: 'transform,opacity',
            },
            0.22
          );
        return () => tl.kill();
      });
      return () => mm.revert();
    },
    { scope: cardRef, dependencies: [viewMode, order?.order_id] }
  );

  const openInvoice = () => {
    setViewMode('invoice');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'invoice');
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  const backToConfirmation = () => {
    setViewMode('confirmation');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('view');
      window.history.replaceState(null, '', `${url.pathname}${url.search}`);
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-canvas print:bg-white">
      {/* Morphing Contextual Header — stays pinned while the card transitions in place */}
      <header className="no-print glass-chrome sticky top-0 z-40 border-b border-line">
        <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="justify-self-start">
            <AnimatePresence mode="wait" initial={false}>
              {viewMode === 'invoice' ? (
                <motion.button
                  key="back-btn"
                  type="button"
                  onClick={backToConfirmation}
                  initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -6 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="inline-flex min-h-11 items-center gap-1.5 text-[13.5px] font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden sm:inline">Back to confirmation</span>
                  <span className="sm:hidden">Receipt</span>
                </motion.button>
              ) : (
                <motion.div
                  key="brand-link"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  <Link
                    to="/"
                    className="brand-mark-trigger inline-flex min-h-11 items-center gap-2 text-ink"
                  >
                    <BrandMark className="h-5 w-5" />
                    <span className="font-display text-[16px] font-semibold tracking-[-0.03em]">
                      Silo
                    </span>
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <span className="invisible text-[12.5px] font-medium text-ink-subtle sm:visible">
            {viewMode === 'invoice' ? 'Tax Invoice' : 'Receipt'}
          </span>

          <div className="justify-self-end">
            <AnimatePresence mode="wait" initial={false}>
              {viewMode === 'invoice' ? (
                <motion.button
                  key="print-btn"
                  type="button"
                  onClick={() => window.print()}
                  initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT }}
                  className="btn-dark btn-sm min-h-10 px-4"
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  <span className="hidden sm:inline">Print / Save PDF</span>
                  <span className="sm:hidden">Print</span>
                </motion.button>
              ) : (
                <motion.div
                  key="shop-link"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  <Link to="/products" className="btn-secondary btn-sm">
                    <span>Shop</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Continuous Single-Surface Transition Stage */}
      <main className="wrap flex flex-1 items-start justify-center py-8 sm:py-12 lg:py-16 print:p-0">
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'confirmation' ? (
            <motion.div
              key="confirmation-view"
              ref={cardRef}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      opacity: 0,
                      scale: 0.955,
                      y: -24,
                      transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] },
                    }
              }
              transition={{ duration: 0.42, ease: EASE_OUT }}
              className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-stage border border-line bg-surface shadow-[0_24px_60px_-34px_rgba(0,0,0,0.16)] lg:my-auto lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]"
            >
              {/* LEFT: Hairline Sealed Box Celebration Stage */}
              <div className="flex flex-col justify-between bg-canvas p-7 sm:p-10 lg:border-r lg:border-line">
                <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-ink-subtle">
                  <span>Confirmation</span>
                  {order && (
                    <span className="rounded-full border border-line-strong bg-surface px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-ink tabular-nums">
                      #{order.order_id}
                    </span>
                  )}
                </div>

                <div className="py-6 sm:py-8">
                  <OrderConfirmedHairline />

                  <div className="mt-6 text-center">
                    <h1 className="font-display text-[clamp(1.85rem,3vw,2.4rem)] font-semibold leading-[1.06] tracking-[-0.038em] text-ink">
                      <span className="silo-line-mask">
                        <span data-confirm-line className="inline-block">
                          Order confirmed.
                        </span>
                      </span>
                    </h1>
                    <p className="mx-auto mt-2.5 max-w-[32ch] text-[14px] leading-relaxed text-ink-muted">
                      We received your order and will share dispatch updates within 24 hours.
                    </p>
                  </div>
                </div>

                <div className="border-t border-line pt-5">
                  <div className="grid grid-cols-3 gap-2">
                    {NEXT_STEPS.map(({ icon: Icon, label, active }) => (
                      <div key={label} className="flex flex-col items-center gap-1.5 text-center">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                            active
                              ? 'border-ok/40 bg-ok-soft text-ok'
                              : 'border-line bg-surface text-ink-subtle'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        </span>
                        <span
                          className={`text-[11px] font-medium leading-tight ${
                            active ? 'text-ink' : 'text-ink-subtle'
                          }`}
                        >
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT: Crisp Swiss Hairline Receipt Ledger */}
              <div className="flex flex-col justify-between p-7 sm:p-10">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-4">
                    <h2 className="font-display text-[18px] font-semibold tracking-[-0.025em] text-ink">
                      Order details
                    </h2>
                    {order && <StatusBadge status={order.status} />}
                  </div>

                  <div data-confirm-rule className="silo-rule h-px w-full bg-line-strong" />

                  {order ? (
                    <>
                      {Array.isArray(order.items) && order.items.length > 0 && (
                        <ul className="divide-y divide-line border-b border-line">
                          {order.items.slice(0, 3).map((item) => (
                            <li
                              key={item.order_item_id || `${item.product_id}-${item.variant_id}`}
                              data-confirm-row
                              className="flex items-center gap-3 py-3.5"
                            >
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-control border border-line bg-canvas">
                                {item.image_src ? (
                                  <SmartProductImage
                                    src={item.image_src}
                                    alt={item.product_name}
                                    paddingClass="p-1"
                                    disableZoom
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <Smartphone
                                      className="h-4 w-4 text-ink-subtle"
                                      aria-hidden="true"
                                    />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13.5px] font-medium text-ink">
                                  {item.product_name}
                                </p>
                                <p className="flex items-center gap-1 text-[12px] text-ink-subtle tabular-nums">
                                  <span className="truncate">{formatVariantLabel(item)}</span>
                                  <span className="shrink-0">· Qty {item.quantity}</span>
                                </p>
                              </div>
                              <span className="shrink-0 text-[13.5px] font-semibold text-ink tabular-nums">
                                {formatINR(item.price_per_item * item.quantity)}
                              </span>
                            </li>
                          ))}
                          {order.items.length > 3 && (
                            <li className="py-2.5 text-[12px] text-ink-subtle">
                              +{order.items.length - 3} more item
                              {order.items.length - 3 === 1 ? '' : 's'} shown on invoice
                            </li>
                          )}
                        </ul>
                      )}

                      <dl className="divide-y divide-line text-[13.5px]">
                        <div data-confirm-row className="flex items-center justify-between py-3">
                          <dt className="text-ink-muted">Date</dt>
                          <dd className="text-ink tabular-nums">
                            {formatDate(order.order_date, true)}
                          </dd>
                        </div>
                        <div data-confirm-row className="flex items-center justify-between py-3">
                          <dt className="text-ink-muted">Payment method</dt>
                          <dd className="font-medium text-ink">
                            {formatPaymentMethod(order.payment_method)}
                          </dd>
                        </div>
                        {order.invoice?.invoice_number && (
                          <div data-confirm-row className="flex items-center justify-between py-3">
                            <dt className="text-ink-muted">GST Invoice</dt>
                            <dd className="font-mono text-[12.5px] font-medium text-ink">
                              {order.invoice.invoice_number}
                            </dd>
                          </div>
                        )}
                        {order.coupon_code && order.discount_amount > 0 && (
                          <div
                            data-confirm-row
                            className="flex items-center justify-between py-3 text-ok"
                          >
                            <dt>Coupon ({order.coupon_code})</dt>
                            <dd className="tabular-nums">−{formatINR(order.discount_amount)}</dd>
                          </div>
                        )}
                        {order.emi_summary && (
                          <div
                            data-confirm-row
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <dt className="text-ink-muted">EMI plan</dt>
                            <dd className="text-right text-[12.5px] text-ink tabular-nums">
                              {order.emi_summary.provider_name} · {order.emi_summary.tenure_months}{' '}
                              mo ({formatINR(order.emi_summary.monthly_emi)}/mo)
                            </dd>
                          </div>
                        )}
                        <div
                          data-confirm-row
                          className="flex items-baseline justify-between border-t border-line-strong py-4"
                        >
                          <dt className="font-display text-[15px] font-semibold text-ink">
                            {isCodPending ? 'Total payable' : 'Total paid'}
                          </dt>
                          <dd className="font-display text-[22px] font-semibold tracking-[-0.03em] text-ink tabular-nums">
                            {formatINR(order.total_amount)}
                          </dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p className="py-8 text-[14px] text-ink-muted">
                      Your receipt details are available in your account Orders section.
                    </p>
                  )}
                </div>

                <div className="mt-7 space-y-4">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {order && (
                      <button
                        type="button"
                        onClick={openInvoice}
                        className="btn-secondary btn-lg w-full"
                      >
                        <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>View invoice</span>
                      </button>
                    )}
                    <Link to="/profile?tab=orders" className="btn-primary btn-lg w-full">
                      <span>Track in orders</span>
                    </Link>
                  </div>

                  <p className="flex items-center justify-center gap-1.5 text-[12px] text-ink-subtle">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-ink-muted"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Factory-sealed with official India warranty</span>
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="invoice-view"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      opacity: 0,
                      y: -14,
                      transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
                    }
              }
              transition={{ duration: 0.18 }}
              className="w-full"
            >
              <TaxInvoiceSheet order={order} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
