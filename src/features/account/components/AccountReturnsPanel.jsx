import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Drawer } from '@lucasmarkes/hairline/react';
import { formatDate } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AccountReturnsPanel({ returns, loadingData, onCancelReturn }) {
  return (
    <div>
      <div className="border-b border-line pb-6">
        <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">
          Returns
        </h2>
        <p className="mt-1 text-[14px] text-ink-muted">
          Review active replacement claims, pickup updates, and store notes.
        </p>
      </div>

      {loadingData ? (
        <div className="mt-6 h-28 animate-pulse rounded-plinth bg-canvas" />
      ) : returns.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-plinth bg-canvas py-14 text-center">
          <Drawer className="hairline-on-canvas w-36" intensity={0.55} label="Empty returns drawer" />
          <p className="mt-3 text-[16px] font-semibold text-ink">No return claims</p>
          <p className="mt-1 max-w-[36ch] text-[14px] text-ink-muted">
            Delivered orders are eligible for a 7-day replacement claim directly from your Orders tab.
          </p>
          <Link
            to="/policies#returns"
            className="btn-press mt-6 inline-flex min-h-10.5 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-surface-sunk"
          >
            <span>Read return policy</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-line">
          {returns.map((ret) => (
            <article
              key={ret.return_id}
              className="flex flex-col justify-between gap-4 py-6 first:pt-2 last:pb-1 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-[16px] font-semibold text-ink tabular-nums">
                    Return #{ret.return_id} (Order #{ret.order_id})
                  </span>
                  <StatusBadge status={ret.status} />
                </div>
                <p className="text-[14px] font-medium text-ink">{ret.reason}</p>
                {ret.comments && <p className="text-[14px] text-ink-muted">{ret.comments}</p>}
                {ret.admin_notes && (
                  <p className="mt-2 rounded-card bg-canvas px-4 py-2.5 text-[13px] text-ink-muted">
                    <strong className="text-ink">Store note:</strong> {ret.admin_notes}
                  </p>
                )}
                <p className="text-[12px] text-ink-subtle tabular-nums">
                  Submitted {formatDate(ret.created_at, true)}
                </p>
              </div>
              {ret.status === 'Requested' && (
                <button
                  type="button"
                  onClick={() => onCancelReturn(ret)}
                  className="btn-press inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-danger/30 px-4 text-[13px] font-medium text-danger hover:bg-danger-soft"
                >
                  Cancel request
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
