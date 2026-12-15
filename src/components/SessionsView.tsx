import React, { useMemo, useState } from 'react';
import type { Booking, Member } from '../types';
import { store } from '../services/store';
import { Calendar, Star, XCircle, CheckCircle2, User } from 'lucide-react';
import { useNow } from '../hooks/useNow';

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
    case 'Booked': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
    case 'Completed': return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'Cancelled': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
  }
};

export const SessionsView: React.FC<SessionsViewProps> = ({ bookings, currentMember, onRefresh, showToast }) => {
  const [tab, setTab] = useState<SessionsTab>('Booked');
  const [ratingModalBookingId, setRatingModalBookingId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState<number>(5);
  const [hoverScore, setHoverScore] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const now = useNow();

  const memberBookings = useMemo(
    () => bookings.filter(b => b.learnerId === currentMember.id),
    [bookings, currentMember.id]
  );

  const mentorNameById = useMemo(
    () => new Map(store.getState().members.map(m => [m.id, m.name])),
    []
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
            <span className="tnum">{counts.Booked} upcoming • {counts.Completed} completed</span> • refunds are ≥2h for 100%, under 2h for 50%
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full glass-chip text-indigo-t">
          Max 3 active bookings
        </span>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 glass-panel rounded-2xl p-1.5" role="tablist" aria-label="Session status">
        {TABS.map(t => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={`press px-4 py-2 rounded-xl text-sm font-bold border ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md shadow-indigo-600/25'
                  : 'text-secondary-t border-transparent hover:text-primary-t'
              }`}
            >
              {t.label}
              <span className={`ml-2 text-[0.7rem] px-1.5 py-0.5 rounded-full tnum ${active ? 'bg-white/25 text-white' : 'bg-[var(--bg-subtle-glass)] text-muted-t'}`}>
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
                data-demo={`booking-${booking.id}`}
                className="glass-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-0 bottom-0 w-1 ${
                    isBooked ? 'bg-gradient-to-b from-indigo-500 to-violet-500' :
                    isCompleted ? 'bg-gradient-to-b from-emerald-500 to-teal-500' :
                    'bg-gradient-to-b from-red-400 to-rose-500'
                  }`}
                />
                <div className="flex-1 min-w-0 pl-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[0.7rem] font-bold px-2.5 py-1 rounded-full border backdrop-blur-md ${statusBadge(booking.status)}`}>
                      {booking.status}
                    </span>
                    <span className="text-[11px] font-mono text-muted-t truncate">{booking.id}</span>
                    {isBooked && refund && (
                      <span className="text-[11px] font-bold text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 backdrop-blur-md px-2 py-0.5 rounded-full tnum">
                        Cancel now: {refund.pct}% refund ({refund.amount} cr)
                      </span>
                    )}
                  </div>

                  <h3 className="text-primary-t font-bold text-base mt-2 truncate">{booking.title}</h3>
                  <p className="text-muted-t text-sm mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-4 h-4 text-violet-500" />
                      Mentor: {mentorNameById.get(booking.mentorId) ?? booking.mentorId}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-500" />
                      {formatWhen(booking.startTime)}
                    </span>
                    <span className="font-bold text-indigo-t tnum">{booking.creditCost} credits</span>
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
                      className="press px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 backdrop-blur-md text-red-700 dark:text-red-400 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel session
                    </button>
                  )}
                  {isCompleted && !booking.rating && (
                    <button
                      type="button"
                      onClick={() => openRating(booking.id)}
                      className="press px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 inline-flex items-center gap-1.5"
                    >
                      <Star className="w-4 h-4 fill-white" />
                      Rate session
                    </button>
                  )}
                  {isCompleted && booking.rating && (
                    <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Reviewed
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-10 text-center">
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 glass-overlay" role="dialog" aria-modal="true" aria-labelledby="rate-title">
          <div className="modal-in glass-modal rounded-3xl p-7 max-w-md w-full space-y-5">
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
                    className="p-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 rounded-xl transition-transform hover:scale-125 hover:-translate-y-0.5"
                  >
                    <Star className={`w-9 h-9 drop-shadow-sm ${filled ? 'text-amber-400 fill-amber-400' : 'text-[var(--border-strong)]'}`} />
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
                className="w-full glass-well rounded-xl p-3 text-sm text-primary-t placeholder:text-muted-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 resize-none"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-xl px-3 py-2" role="alert">{error}</p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRatingModalBookingId(null)}
                className="press flex-1 py-2.5 rounded-xl glass-well text-secondary-t font-bold text-sm hover:text-primary-t"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRateSubmit(ratingModalBookingId)}
                className="press flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/25"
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
