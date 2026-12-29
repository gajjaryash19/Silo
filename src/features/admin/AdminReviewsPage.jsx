import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BadgeCheck,
  Check,
  Clock3,
  MessageSquareQuote,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/reviews.php');
      setReviews(res.reviews || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let ratingSum = 0;
    for (const r of reviews) {
      const st = String(r.status || '').toLowerCase();
      if (st === 'pending') pending += 1;
      else if (st === 'approved') approved += 1;
      else if (st === 'rejected') rejected += 1;
      ratingSum += Number(r.rating) || 0;
    }
    const avg = reviews.length > 0 ? (ratingSum / reviews.length).toFixed(1) : '—';
    return { all: reviews.length, pending, approved, rejected, avg };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter !== 'all' && String(r.status || '').toLowerCase() !== filter) return false;
      if (!q) return true;
      return (
        String(r.product_name || '').toLowerCase().includes(q) ||
        String(r.full_name || '').toLowerCase().includes(q) ||
        String(r.email || '').toLowerCase().includes(q) ||
        String(r.comment || '').toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, search]);

  const act = async (reviewId, action) => {
    setBusyId(reviewId);
    try {
      await api.post('/api/admin/reviews.php', { review_id: reviewId, action });
      showToast(action === 'approve' ? 'Review approved' : 'Review rejected', 'success');
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/reviews.php', { review_id: deleteTarget.review_id, action: 'delete' });
      showToast('Review deleted', 'info');
      setDeleteTarget(null);
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = filter !== 'all' || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
      >
        <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
          Reviews
        </h1>
        <p className="mt-1.5 text-[14px] text-ink-muted">
          Moderate verified customer ratings and product comments before publication.
        </p>
      </motion.div>

      {/* 4-Tile KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.button
          type="button"
          onClick={() => setFilter('all')}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex cursor-pointer flex-col justify-between rounded-[24px] bg-black p-5 text-left text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)] transition-transform hover:-translate-y-0.5"
        >
          <span className="flex w-full items-center justify-between text-[12px] font-medium text-white/55">
            <span>Total reviews</span>
            <MessageSquareQuote className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="mt-3">
            <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
              {loading ? '—' : counts.all}
            </p>
            <p className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-white/45 tabular-nums">
              <Star className="h-3 w-3 fill-white/60 text-white/60" aria-hidden="true" />
              {loading ? 'Loading...' : `${counts.avg} avg rating`}
            </p>
          </div>
        </motion.button>

        {[
          { key: 'pending', label: 'Pending review', value: counts.pending, icon: Clock3, pulse: counts.pending > 0 },
          { key: 'approved', label: 'Approved', value: counts.approved, icon: Check, pulse: false },
          { key: 'rejected', label: 'Rejected', value: counts.rejected, icon: X, pulse: false },
        ].map((k, idx) => {
          const Icon = k.icon;
          const active = filter === k.key;
          return (
            <motion.button
              key={k.key}
              type="button"
              onClick={() => setFilter(k.key)}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className={`flex cursor-pointer flex-col justify-between rounded-[24px] border bg-surface p-5 text-left transition-all hover:-translate-y-0.5 ${
                active
                  ? 'border-black shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)]'
                  : 'border-black/[0.06] shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)]'
              }`}
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  {k.pulse && (
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-warn opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-warn" />
                    </span>
                  )}
                  {k.label}
                </span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                {loading ? '—' : k.value}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Moderation Queue */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              const count = counts[f.key] || 0;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="reviews-filter-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                  {(f.key === 'all' || count > 0) && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full shrink-0 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Product, customer, text..."
              aria-label="Search reviews"
              className="h-10 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-9 text-[13.5px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
            />
            <AnimatePresence>
              {search && (
                <motion.button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/[0.08] text-ink-muted hover:bg-black hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2 py-4">
                <div className="h-4 w-48 animate-pulse rounded-md bg-black/[0.06]" />
                <div className="h-3 w-full max-w-lg animate-pulse rounded-md bg-black/[0.04]" />
                <div className="h-3 w-36 animate-pulse rounded-md bg-black/[0.04]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <MessageSquareQuote className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              {hasFilters ? 'No matching reviews' : 'No reviews submitted yet'}
            </p>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing your search or choosing another status.'
                : 'Customer ratings and comments will appear here for moderation.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all reviews
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05]">
            {filtered.map((r, idx) => {
              const isBusy = busyId === r.review_id;
              return (
                <motion.article
                  key={r.review_id}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduceMotion
                      ? { duration: 0.1 }
                      : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.2) }
                  }
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-canvas/45 sm:flex-row sm:items-start sm:px-6"
                >
                  <div className="flex min-w-0 gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-[12px] font-semibold text-ink">
                      {initials(r.full_name)}
                    </span>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="font-display text-[15px] font-semibold text-ink">
                          {r.product_name}
                        </strong>
                        <StatusBadge status={r.status} className="capitalize" />
                        {r.verified_purchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-[11.5px] font-medium text-ok">
                            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Verified
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= r.rating ? 'fill-star text-star' : 'text-black/[0.12]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>

                      <p className="max-w-[68ch] text-[13.5px] leading-relaxed text-ink">
                        {r.comment}
                      </p>
                      <p className="text-[12px] text-ink-muted tabular-nums">
                        {r.full_name} · {r.email} · {formatDate(r.created_at, true)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-13.5 sm:pl-0">
                    {r.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => act(r.review_id, 'approve')}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-ok-soft px-3.5 text-[12.5px] font-semibold text-ok transition-colors hover:bg-ok hover:text-white disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Approve
                      </button>
                    )}
                    {r.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => act(r.review_id, 'reject')}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-warn-soft px-3.5 text-[12.5px] font-semibold text-warn transition-colors hover:bg-warn hover:text-white disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(r)}
                      aria-label={`Delete review by ${r.full_name}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </motion.section>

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
