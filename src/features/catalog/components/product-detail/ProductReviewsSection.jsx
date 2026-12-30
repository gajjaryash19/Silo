import { motion } from 'motion/react';
import { BadgeCheck, Star } from 'lucide-react';
import { SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { formatDate } from '@/utils/format';

export function ProductReviewsSection({
  reviews,
  avgRating,
  ratingCounts,
  rating,
  setRating,
  hoverRating,
  setHoverRating,
  comment,
  setComment,
  reviewError,
  setReviewError,
  reviewSubmitted,
  submittingReview,
  onSubmitReview,
  reduceMotion,
}) {
  const totalReviews = reviews.length;

  return (
    <section id="reviews" className="mt-20 scroll-mt-12 border-t border-line pt-14">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-[clamp(1.6rem,2.6vw,2.15rem)] font-semibold tracking-[-0.03em] text-ink">
            Customer reviews
          </h2>

          {totalReviews > 0 && (
            <div className="mt-6 flex flex-col gap-6 rounded-plinth bg-surface p-6 ring-1 ring-black/[0.06] sm:flex-row sm:items-center">
              <div className="shrink-0">
                <p className="font-display text-[44px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                  {Number(avgRating).toFixed(1)}
                </p>
                <p className="mt-2 text-[13px] text-ink-muted tabular-nums">
                  {totalReviews} verified review{totalReviews === 1 ? '' : 's'}
                </p>
              </div>
              <div className="flex-1 space-y-2">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const pct = totalReviews ? ratingCounts[stars] / totalReviews : 0;
                  return (
                    <div key={stars} className="flex items-center gap-3 text-[13px]">
                      <span className="w-6 shrink-0 font-medium text-ink-muted tabular-nums">{stars}★</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunk">
                        <div
                          className="h-full w-full origin-left rounded-full bg-star-fill transition-transform duration-500 ease-out"
                          style={{ transform: `scaleX(${pct})` }}
                        />
                      </div>
                      <span className="w-6 shrink-0 text-right text-ink-muted tabular-nums">{ratingCounts[stars]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {totalReviews === 0 ? (
            <div className="mt-6 flex min-h-[296px] flex-col items-center justify-center rounded-plinth border border-dashed border-line-strong bg-surface/65 px-8 py-14 text-center">
              <div className="flex items-center gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-4.5 w-4.5 text-line-strong" strokeWidth={1.6} />
                ))}
              </div>
              <p className="mt-4 font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
                No reviews yet
              </p>
              <p className="mt-1.5 max-w-[34ch] text-[14px] leading-relaxed text-ink-muted">
                Be the first owner to share how this device performs day to day.
              </p>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-line rounded-plinth bg-surface px-6 ring-1 ring-black/[0.06]">
              {reviews.map((rev) => (
                <article key={rev.review_id} className="py-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-ink">{rev.full_name}</span>
                      {rev.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verified purchase
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-ink-subtle tabular-nums">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${n <= rev.rating ? 'fill-star-fill text-star-fill' : 'text-line-strong'}`}
                      />
                    ))}
                  </div>
                  <p className="mt-2.5 max-w-[64ch] text-[14px] leading-relaxed text-ink-muted">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-6 lg:col-span-5">
          <form
            onSubmit={onSubmitReview}
            className="rounded-plinth bg-surface p-6 shadow-(--shadow-card) ring-1 ring-black/[0.06] sm:p-7"
          >
            <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">
              Write a review
            </h3>
            <p className="mt-1 text-[13px] text-ink-muted">
              Submissions are moderated before appearing publicly.
            </p>

            {reviewSubmitted && (
              <p role="status" className="mt-4 rounded-[12px] bg-ok-soft px-3.5 py-2.5 text-[13px] font-medium text-ok">
                Submitted. Awaiting moderation before appearing publicly.
              </p>
            )}
            {reviewError && (
              <p role="alert" className="mt-4 rounded-[12px] bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger">
                {reviewError}
              </p>
            )}

            <div className="mt-5">
              <span className="mb-1.5 block text-[13px] font-medium text-ink">Rating</span>
              <div className="flex items-center gap-0.5" onMouseLeave={() => setHoverRating(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHoverRating(n)}
                    onClick={() => setRating(n)}
                    whileTap={reduceMotion ? undefined : { scale: 0.85 }}
                    transition={SPRING_GLASS_BOUNCE}
                    aria-label={`Rate ${n} stars`}
                    className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-sunk"
                  >
                    <Star
                      className={`h-5.5 w-5.5 transition-colors ${
                        n <= (hoverRating || rating) ? 'fill-star-fill text-star-fill' : 'text-line-strong'
                      }`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="review-comment" className="mb-1.5 block text-[13px] font-medium text-ink">
                Your review
              </label>
              <textarea
                id="review-comment"
                rows={4}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (reviewError) setReviewError('');
                }}
                placeholder="Share how the device performs day to day (min 10 characters)."
                className="w-full rounded-card border border-line-strong bg-canvas/50 p-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>

            <motion.button
              type="submit"
              disabled={submittingReview}
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              transition={SPRING_GLASS_BOUNCE}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-obsidian text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-60"
            >
              {submittingReview ? 'Submitting...' : 'Submit review'}
            </motion.button>
          </form>
        </div>
      </div>
    </section>
  );
}
