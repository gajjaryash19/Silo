import { useEffect, useState } from 'react';
import { Check, X, Trash2, Star, BadgeCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

const FILTERS = ['all', 'pending', 'approved', 'rejected'];

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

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
    if (action === 'delete' && !window.confirm('Delete this review permanently?')) return;
    try {
      const res = await api.post('/api/admin/reviews.php', { review_id: reviewId, action });
      showToast(res.message, 'success');
      load(filter);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reviews</h1>
          <p className="text-sm text-slate-500">Moderate customer ratings and feedback.</p>
        </div>
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === f ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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
          <div className="rounded-2xl border border-slate-200/80 bg-white py-14 text-center text-sm text-slate-500">
            No reviews found.
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.review_id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-slate-900">{r.product_name}</strong>
                  <StatusBadge status={r.status} />
                  {r.verified_purchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${n <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                    />
                  ))}
                </div>
                <p className="text-sm text-slate-600">{r.comment}</p>
                <p className="text-xs text-slate-400">
                  By {r.full_name} ({r.email}) · {formatDate(r.created_at, true)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {r.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => act(r.review_id, 'approve')}
                    title="Approve"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
                {r.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => act(r.review_id, 'reject')}
                    title="Reject"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => act(r.review_id, 'delete')}
                  title="Delete"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
