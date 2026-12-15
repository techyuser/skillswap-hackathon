import React, { useState } from 'react';
import type { Booking, Member } from '../types';
import { store } from '../services/store';
import {
  Calendar,
  Clock,
  Star,
  XCircle,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SessionsViewProps {
  bookings: Booking[];
  currentMember: Member;
  onRefresh: () => void;
}

export const SessionsView: React.FC<SessionsViewProps> = ({
  bookings,
  currentMember,
  onRefresh
}) => {
  const [ratingModalBookingId, setRatingModalBookingId] = useState<string | null>(null);
  const [ratingScore, setRatingScore] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const memberBookings = bookings.filter(b => b.learnerId === currentMember.id);

  const handleCancel = (bookingId: string, startTime: string, creditCost: number) => {
    const nowTime = new Date().getTime();
    const startTimestamp = new Date(startTime).getTime();
    const hoursUntilStart = (startTimestamp - nowTime) / (1000 * 60 * 60);

    const refundMsg = hoursUntilStart >= 2
      ? `You will receive a 100% full refund (${creditCost} credits) since there are more than 2 hours remaining.`
      : `Since there are less than 2 hours remaining, you will receive a 50% refund (${Math.floor(creditCost * 0.5)} credits).`;

    if (window.confirm(`Are you sure you want to cancel this booking?\n\n${refundMsg}`)) {
      const res = store.cancelSession(bookingId);
      if (res.success) {
        onRefresh();
      } else {
        alert(res.error);
      }
    }
  };

  const handleRateSubmit = (bookingId: string) => {
    const res = store.rateSession(bookingId, ratingScore, reviewComment);
    if (res.success) {
      confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 } });
      setRatingModalBookingId(null);
      setReviewComment('');
      onRefresh();
    } else {
      setError(res.error || 'Failed to submit rating.');
    }
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return {
      date: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 border border-indigo-500/30 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
            <Calendar className="w-4 h-4 text-cyan-400" />
            Learner Desk
          </div>
          <h1 className="text-3xl font-black text-white">My Booked Sessions</h1>
          <p className="text-slate-400 text-sm">Track your scheduled learning sessions, manage cancellations, and leave reviews.</p>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-slate-900/80 border border-slate-800 text-cyan-400 font-bold text-sm">
          {memberBookings.filter(b => b.status === 'Booked').length} Active Bookings
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-4">
        {memberBookings.length > 0 ? (
          memberBookings.map(booking => {
            const { date, time } = formatDate(booking.startTime);
            const isBooked = booking.status === 'Booked';
            const isCompleted = booking.status === 'Completed';

            return (
              <div
                key={booking.id}
                className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 group hover:border-indigo-500/40 transition-all"
              >
                <div className="space-y-3 flex-1">

                  {/* Status Badge & ID */}
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      isBooked ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-500/30' :
                      isCompleted ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30' :
                      'bg-red-950/80 text-red-300 border border-red-500/30'
                    }`}>
                      {booking.status}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">ID: {booking.id}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {booking.title}
                  </h3>

                  {/* Date, Time, Cost */}
                  <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      {date} at {time}
                    </span>
                    <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                      <Clock className="w-4 h-4" />
                      {booking.creditCost} Credits
                    </span>
                  </div>

                  {/* Review info if rated */}
                  {booking.rating && (
                    <div className="flex items-center gap-2 pt-2">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: booking.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                        ))}
                      </div>
                      {booking.reviewComment && (
                        <p className="text-xs text-slate-400 italic">&ldquo;{booking.reviewComment}&rdquo;</p>
                      )}
                    </div>
                  )}

                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 w-full md:w-auto justify-end pt-4 md:pt-0 border-t md:border-t-0 border-slate-800">
                  {isBooked && (
                    <button
                      onClick={() => handleCancel(booking.id, booking.startTime, booking.creditCost)}
                      className="px-4 py-2.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-red-300 text-xs font-bold transition-all flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel Session
                    </button>
                  )}

                  {isCompleted && !booking.rating && (
                    <button
                      onClick={() => setRatingModalBookingId(booking.id)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/30 flex items-center gap-2 hover:scale-105"
                    >
                      <Star className="w-4 h-4 fill-white" />
                      Rate Session
                    </button>
                  )}

                  {isCompleted && booking.rating && (
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Reviewed
                    </span>
                  )}
                </div>

              </div>
            );
          })
        ) : (
          <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-3xl space-y-4">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-white">No bookings yet</h3>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              Explore the marketplace and book your first micro-learning session with a community mentor.
            </p>
          </div>
        )}
      </div>

      {/* Rating & Review Modal */}
      {ratingModalBookingId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full space-y-6 shadow-2xl">
            <div className="space-y-2">
              <h3 className="text-2xl font-black text-white">Rate Your Session</h3>
              <p className="text-slate-400 text-xs">Your review helps mentors build reputation and improves community quality.</p>
            </div>

            {/* Stars selection */}
            <div className="flex items-center justify-center gap-2 py-4">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => setRatingScore(star)}
                  className="p-1 focus:outline-none transition-transform hover:scale-110"
                >
                  <Star className={`w-8 h-8 ${star <= ratingScore ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`} />
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300">Review Comment (Optional)</label>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                placeholder="Share what you learned or how the mentor helped..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setRatingModalBookingId(null)}
                className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRateSubmit(ratingModalBookingId)}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm transition-all shadow-lg shadow-indigo-600/30"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
