import React, { useMemo, useState } from 'react';
import type { Booking, Member } from '../types';
import { store } from '../services/store';
import { Calendar, Star, XCircle, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface SessionsViewProps {
  bookings: Booking[];
  currentMember: Member;
  onRefresh: () => void;
  showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type SessionsTab = Booking['status'];

const TABS: Array<{ key: SessionsTab; label: string }> = [
  { key: 'Booked', label: 'Upcoming' },
  { key: 'Completed', label: 'Completed' },
  { key: 'Cancelled', label: 'Cancelled' },
];

const statusBadge = (status: Booking['status']) => {
  switch (status) {
    case 'Booked': return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Completed': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Cancelled': return 'bg-red-50 text-red-700 border-red-200';
  }
};

export const SessionsView: React.FC<SessionsViewProps> = ({ bookings, currentMember, onRefresh, showToast }) => {
  const [tab, setTab] = useState<SessionsTab>('Booked');
  const [ratingModalBookingId, setRatingModalBookingId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState<number>(5);
  const [hoverScore, setHoverScore] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [now] = useState(() => Date.now());

  const memberBookings = useMemo(
    () => bookings.filter(b => b.learnerId === currentMember.id),
    [bookings, currentMember.id]
  );

  const counts = useMemo(() => ({
    Booked: memberBookings.filter(b => b.status === 'Booked').length,
    Completed: memberBookings.filter(b => b.status === 'Completed').length,
    Cancelled: memberBookings.filter(b => b.status === 'Cancelled').length,
  }), [memberBookings]);

  const visible = useMemo(() => memberBookings
    .filter(b => b.status === tab)
    .sort((a, b) => {
      const diff = new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      // Upcoming reads soonest-first; history reads most-recent-first
      return tab === 'Booked' ? diff : -diff;
    }), [memberBookings, tab]);

  const refundPreview = (booking: Booking) => {
    const hours = (new Date(booking.startTime).getTime() - now) / 3_600_000;
    return hours >= 2
      ? { pct: 100, amount: booking.creditCost }
      : { pct: 50, amount: Math.floor(booking.creditCost * 0.5) };
  };

  const handleCancel = (booking: Booking) => {
    const { pct, amount } = refundPreview(booking);
    const ok = window.confirm(
      `Cancel "${booking.title}"?\n\nYou will receive a ${pct}% refund (${amount} credits). ` +
      `The slot reopens for other learners immediately.`
    );
    if (!ok) return;
    const res = store.cancelSession(booking.id);
    if (res.success) {
      onRefresh();
      showToast?.(`Session cancelled — ${amount} credits refunded.`, 'success');
    } else {
      showToast?.(res.error ?? 'Failed to cancel session.', 'error');
    }
  };

  const openRating = (bookingId: string) => {
    setRatingModalBookingId(bookingId);
    setRatingScore(5);
    setHoverScore(0);
    setReviewComment('');
    setError(null);
  };

  const handleRateSubmit = (bookingId: string) => {
    const res = store.rateSession(bookingId, ratingScore, reviewComment.trim() || undefined);
    if (res.success) {
      confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 }, colors: ['#4f46e5', '#7c3aed', '#f59e0b'] });
      setRatingModalBookingId(null);
      setReviewComment('');
      onRefresh();
      showToast?.('Thanks — your rating was recorded.', 'success');
    } else {
      setError(res.error || 'Failed to submit rating.');
    }
  };

  const formatWhen = (iso: string) => new Date(iso).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-primary-t font-extrabold text-xl">Your learning sessions</h2>
          <p className="text-muted-t text-sm mt-0.5">
            {counts.Booked} upcoming • {counts.Completed} completed • refunds are ≥2h for 100%, under 2h for 50%
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-indigo-soft text-indigo-t border border-indigo-200">
          Max 3 active bookings
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2" role="tablist" aria-label="Session status">
        {TABS.map(t => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors border ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-sm'
                  : 'bg-surface text-secondary-t border-token hover:text-primary-t hover:border-[var(--border-strong)]'
              }`}
            >
              {t.label}
              <span className={`ml-2 text-[0.7rem] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/25 text-white' : 'bg-subtle text-muted-t'}`}>
                {counts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      {visible.length > 0 ? (
        <div className="space-y-3">
          {visible.map(booking => {
            const isBooked = booking.status === 'Booked';
            const isCompleted = booking.status === 'Completed';
            const refund = isBooked ? refundPreview(booking) : null;
            return (
              <article
                key={booking.id}
                className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm hover:shadow-token-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[0.7rem] font-bold px-2.5 py-1 rounded-full border ${statusBadge(booking.status)}`}>
                      {booking.status}
                    </span>
                    <span className="text-[11px] font-mono text-muted-t truncate">{booking.id}</span>
                    {isBooked && refund && (
                      <span className="text-[11px] font-bold text-cyan-700 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full">
                        Cancel now: {refund.pct}% refund ({refund.amount} cr)
                      </span>
                    )}
                  </div>

                  <h3 className="text-primary-t font-bold text-base mt-2 truncate">{booking.title}</h3>
                  <p className="text-muted-t text-sm mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-500" />
                      {formatWhen(booking.startTime)}
                    </span>
                    <span className="font-bold text-indigo-t">{booking.creditCost} credits</span>
                  </p>

                  {booking.rating ? (
                    <div className="flex flex-wrap items-center gap-2 pt-2.5">
                      <span className="flex items-center gap-0.5" aria-label={`Rated ${booking.rating} of 5`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < (booking.rating ?? 0) ? 'text-amber-400 fill-amber-400' : 'text-[var(--border-strong)]'}`} />
                        ))}
                      </span>
                      {booking.reviewComment && (
                        <p className="text-xs text-secondary-t italic">&ldquo;{booking.reviewComment}&rdquo;</p>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isBooked && (
                    <button
                      type="button"
                      onClick={() => handleCancel(booking)}
                      className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel session
                    </button>
                  )}
                  {isCompleted && !booking.rating && (
                    <button
                      type="button"
                      onClick={() => openRating(booking.id)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-sm hover:shadow-md transition-shadow inline-flex items-center gap-1.5"
                    >
                      <Star className="w-4 h-4 fill-white" />
                      Rate session
                    </button>
                  )}
                  {isCompleted && booking.rating && (
                    <span className="text-xs text-emerald-600 font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Reviewed
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-surface border border-token rounded-2xl p-10 text-center shadow-token-sm">
          <Calendar className="w-10 h-10 text-muted-t mx-auto mb-3" />
          <h3 className="text-primary-t font-bold">
            {tab === 'Booked' ? 'No upcoming sessions' : tab === 'Completed' ? 'No completed sessions yet' : 'Nothing cancelled'}
          </h3>
          <p className="text-muted-t text-sm mt-1 max-w-sm mx-auto">
            {tab === 'Booked'
              ? 'Book a session from the marketplace and it will appear here with its exact time and refund window.'
              : 'Sessions you finish (and rate) will show up here.'}
          </p>
        </div>
      )}

      {/* Rating modal */}
      {ratingModalBookingId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50" role="dialog" aria-modal="true" aria-labelledby="rate-title">
          <div className="modal-in bg-surface border border-token rounded-2xl p-7 max-w-md w-full shadow-xl space-y-5">
            <div>
              <h3 id="rate-title" className="text-primary-t font-extrabold text-xl">Rate your session</h3>
              <p className="text-muted-t text-sm mt-1">Your rating updates the offer&apos;s public average immediately. One rating per session.</p>
            </div>

            <div className="flex items-center justify-center gap-1.5 py-2" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map(star => {
                const filled = star <= (hoverScore || ratingScore);
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={ratingScore === star}
                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                    onClick={() => setRatingScore(star)}
                    onMouseEnter={() => setHoverScore(star)}
                    onMouseLeave={() => setHoverScore(0)}
                    className="p-1 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 rounded-lg transition-transform hover:scale-110"
                  >
                    <Star className={`w-9 h-9 ${filled ? 'text-amber-400 fill-amber-400' : 'text-[var(--border-strong)]'}`} />
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="review-comment" className="text-xs font-bold text-secondary-t">Review comment (optional)</label>
              <textarea
                id="review-comment"
                rows={3}
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                placeholder="What did you learn, and how did the mentor help?"
                className="w-full bg-subtle border border-token rounded-xl p-3 text-sm text-primary-t placeholder:text-muted-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 resize-none"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">{error}</p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRatingModalBookingId(null)}
                className="flex-1 py-2.5 rounded-xl bg-subtle border border-token text-secondary-t font-bold text-sm hover:text-primary-t transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRateSubmit(ratingModalBookingId)}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-sm hover:shadow-md transition-shadow"
              >
                Submit review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
