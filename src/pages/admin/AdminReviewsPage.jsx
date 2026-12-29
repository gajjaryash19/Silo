import { useEffect, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

const FILTERS = ['all', 'pending', 'approved', 'rejected'];

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async (s = filter) => {
    setLoading(true);
    try {
      const qs = s !== 'all' ? `?status=${encodeURIComponent(s)}` : '';
      const res = await api.get(`/api/admin/reviews.php${qs}`);
      setReviews(res.reviews || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const act = async (reviewId, action) => {
    try {
      await api.post('/api/admin/reviews.php', { review_id: reviewId, action });
      showToast(action === 'approve' ? 'Review approved' : 'Review rejected', 'success');
      load(filter);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/reviews.php', { review_id: deleteTarget.review_id, action: 'delete' });
      showToast('Review deleted', 'info');
      setDeleteTarget(null);
      load(filter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Reviews</h1>
          <p className="text-[14px] text-ink-muted">Moderate customer ratings and comments.</p>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-[13px] font-medium capitalize transition-colors ${
                filter === f ? 'bg-ink text-white' : 'bg-surface border border-line text-ink-muted hover:text-ink'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <LoadingState label="Loading reviews..." />
        ) : reviews.length === 0 ? (
          <div className="rounded-[10px] border border-line bg-surface py-14 text-center text-[14px] text-ink-muted">
            No reviews found.
          </div>
        ) : (
          reviews.map((r) => (
            <article
              key={r.review_id}
              className="flex flex-col justify-between gap-4 rounded-[10px] border border-line bg-surface p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-[15px] text-ink">{r.product_name}</strong>
                  <StatusBadge status={r.status} />
                  {r.verified_purchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-medium text-ok">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified purchase
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${n <= r.rating ? 'fill-star text-star' : 'text-line-strong'}`}
                    />
                  ))}
                </div>
                <p className="max-w-[68ch] text-[14px] text-ink-muted">{r.comment}</p>
                <p className="text-[12px] text-ink-subtle tabular-nums">
                  {r.full_name} ({r.email}), {formatDate(r.created_at, true)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {r.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => act(r.review_id, 'approve')}
                    className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] bg-ok-soft px-4 text-[13px] font-semibold text-ok hover:bg-ok/15"
                  >
                    Approve
                  </button>
                )}
                {r.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => act(r.review_id, 'reject')}
                    className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] bg-warn-soft px-4 text-[13px] font-semibold text-warn hover:bg-warn/15"
                  >
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] bg-danger-soft px-4 text-[13px] font-semibold text-danger hover:bg-danger/15"
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete review permanently?"
        description={`Removes ${deleteTarget?.full_name || 'this customer'}'s review for ${deleteTarget?.product_name || 'this product'}.`}
        confirmLabel="Delete review"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
