import { Link } from 'react-router-dom';
import { ArrowUpRight, FileText, RotateCcw } from 'lucide-react';
import { Drawer } from '@lucasmarkes/hairline/react';
import { formatDate, formatINR, formatPaymentMethod } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SearchField } from '@/components/ui/SearchField';

const ORDER_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'In progress' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'closed', label: 'Cancelled / Returned' },
];

const LINEAR_STEPS = ['Pending', 'Processing', 'Shipping', 'Delivered'];
const NON_LINEAR_STATUSES = ['cancelled', 'rejected', 'return processing', 'returned'];

function getStepIndex(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'pending') return 0;
  if (s === 'processing' || s === 'accepted') return 1;
  if (s === 'shipping' || s === 'out for delivery') return 2;
  if (s === 'delivered' || s === 'completed') return 3;
  return -1;
}

export function AccountOrdersPanel({
  orders,
  filteredOrders,
  loadingData,
  orderFilter,
  setOrderFilter,
  orderQuery,
  setOrderQuery,
  activeReturnOrderIds,
  onRequestReturn,
  onViewReturns,
}) {
  return (
    <div>
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
            Orders
          </h2>
          <p className="mt-1 text-[14px] text-ink-muted">
            Track fulfillment, download GST invoices, or initiate replacements.
          </p>
        </div>

        {orders.length > 0 && (
          <SearchField
            value={orderQuery}
            onChange={setOrderQuery}
            placeholder="Order # or status"
            ariaLabel="Search orders"
            className="w-full sm:w-56"
          />
        )}
      </div>

      {orders.length > 0 && (
        <div className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {ORDER_FILTERS.map((f) => {
            const selected = orderFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderFilter(f.id)}
                className={`btn-press min-h-8.5 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  selected ? 'bg-obsidian text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      )}

      {loadingData ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-plinth bg-canvas" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-plinth bg-canvas py-14 text-center">
          <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty orders drawer" />
          <p className="mt-3 text-[16px] font-semibold text-ink">No orders yet</p>
          <p className="mt-1 max-w-[34ch] text-[14px] text-ink-muted">
            Your confirmed devices, GST invoices, and tracking progress will appear here.
          </p>
          <Link
            to="/products"
            className="btn-press mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-obsidian px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            <span>Explore catalog</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="mt-8 rounded-plinth bg-canvas px-6 py-12 text-center">
          <p className="text-[14px] text-ink-muted">No orders match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setOrderFilter('all');
              setOrderQuery('');
            }}
            className="mt-3 text-[13px] font-semibold text-brand hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-line">
          {filteredOrders.map((ord) => {
            const lowerStatus = String(ord.status || '').toLowerCase();
            const nonLinear = NON_LINEAR_STATUSES.includes(lowerStatus);
            const stepIdx = getStepIndex(ord.status);
            const hasActiveReturn = activeReturnOrderIds.has(Number(ord.order_id));

            return (
              <article key={ord.order_id} className="py-6 first:pt-2 last:pb-1">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink tabular-nums">
                        Order #{ord.order_id}
                      </span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <p className="mt-1 text-[13px] text-ink-muted tabular-nums">
                      {formatDate(ord.order_date, true)} · {formatPaymentMethod(ord.payment_method)} ·{' '}
                      {ord.total_items} item{Number(ord.total_items) === 1 ? '' : 's'}
                    </p>
                    <p className="mt-2 font-display text-[20px] font-semibold tracking-[-0.025em] text-ink tabular-nums">
                      {formatINR(ord.total_amount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/orders/${ord.order_id}/invoice`}
                      className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-canvas"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Invoice</span>
                    </Link>
                    {lowerStatus === 'delivered' && !hasActiveReturn && (
                      <button
                        type="button"
                        onClick={() => onRequestReturn(ord)}
                        className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-warn/30 bg-warn-soft px-4 text-[13px] font-medium text-warn hover:bg-warn/15"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Request return</span>
                      </button>
                    )}
                    {hasActiveReturn && (
                      <button
                        type="button"
                        onClick={onViewReturns}
                        className="btn-press inline-flex min-h-10 items-center rounded-full bg-surface-sunk px-4 text-[13px] font-medium text-ink hover:bg-line-strong/30"
                      >
                        View return
                      </button>
                    )}
                  </div>
                </div>

                {nonLinear ? (
                  <p className="mt-4 rounded-card bg-canvas px-4 py-3 text-[13px] text-ink-muted">
                    Status: <strong className="text-ink">{ord.status}</strong>. Check the invoice or Returns tab for full details.
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-4 gap-2.5" aria-label="Order progress">
                    {LINEAR_STEPS.map((label, idx) => {
                      const done = idx <= stepIdx;
                      return (
                        <div key={label}>
                          <div className={`h-1.5 w-full rounded-full ${done ? 'bg-obsidian' : 'bg-surface-sunk'}`} />
                          <p className={`mt-2 text-[12px] font-medium ${done ? 'text-ink' : 'text-ink-subtle'}`}>
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
