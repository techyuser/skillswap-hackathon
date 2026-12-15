import React, { useMemo, useState } from 'react';
import type { SkillOffer, Member } from '../types';
import { store } from '../services/store';
import { X, Star, Calendar, Info, ShieldCheck, CheckCircle2, AlertTriangle, Clock, Coins } from 'lucide-react';
import { avatarGradientFor, getInitials } from './SidebarLayout';
import { useNow } from '../hooks/useNow';

interface OfferDetailModalProps {
  offer: SkillOffer;
  currentMember: Member;
  onClose: () => void;
  onSuccess: () => void;
}

const levelBadge = (level: SkillOffer['level']) => {
  switch (level) {
    case 'Beginner': return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'Intermediate': return 'bg-indigo-soft text-indigo-t border-indigo-500/20';
    case 'Advanced': return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20';
  }
};

export const OfferDetailModal: React.FC<OfferDetailModalProps> = ({
  offer,
  currentMember,
  onClose,
  onSuccess,
}) => {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string | null>(null);

  const now = useNow();

  const availableSlots = useMemo(
    () => offer.slots
      .filter(s => !s.isBooked && new Date(s.startTime).getTime() >= now)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    [offer.slots, now]
  );

  const isOwnOffer = offer.mentorId === currentMember.id;
  const canAfford = currentMember.credits >= offer.creditCost;
  const selectedSlot = availableSlots.find(s => s.id === selectedSlotId) ?? null;

  const handleBook = () => {
    if (!selectedSlotId) {
      setError('Please select a time slot to continue.');
      return;
    }
    setIsBooking(true);
    setError(null);

    window.setTimeout(() => {
      const result = store.bookSession(offer.id, selectedSlotId);
      if (result.success) {
        setConfirmedBookingId(result.bookingId ?? null);
        setBookingSuccess(true);
        window.setTimeout(() => {
          onSuccess();
          onClose();
        }, 2200);
      } else {
        setError(result.error || 'Failed to book session.');
      }
      setIsBooking(false);
    }, 600);
  };

  const formatSlot = (iso: string) => {
    const d = new Date(iso);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    };
  };

  if (bookingSuccess) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Booking confirmed">
        <div className="modal-in glass-panel rounded-3xl p-9 max-w-sm w-full text-center shadow-2xl border-emerald-500/30">
          <div className="w-[72px] h-[72px] rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto pop-in">
            <CheckCircle2 className="w-9 h-9 text-emerald-700 dark:text-emerald-400" />
          </div>
          <h3 className="text-primary-t font-extrabold text-xl mt-5">Booking confirmed</h3>
          {confirmedBookingId && (
            <p className="mt-2 inline-block px-3 py-1 rounded-full glass-well text-[11px] font-mono font-bold text-indigo-t">
              Booking ID: {confirmedBookingId}
            </p>
          )}
          <p className="text-secondary-t text-sm mt-2 leading-relaxed">
            <span className="font-bold text-primary-t">{offer.title}</span> is scheduled.
            {selectedSlot && (
              <> {formatSlot(selectedSlot.startTime).day} at {formatSlot(selectedSlot.startTime).time}.</>
            )}
          </p>
          <p className="text-muted-t text-xs mt-4">Taking you to My Sessions…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="offer-title">
      <div className="modal-in glass-panel rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row relative border-white/20">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-xl glass-well text-secondary-t hover:text-primary-t transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: details */}
        <div className="flex-1 min-w-0 p-6 sm:p-8 overflow-y-auto space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full bg-indigo-soft text-indigo-t border border-indigo-500/20">
                {offer.category}
              </span>
              <span className={`text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full border ${levelBadge(offer.level)}`}>
                {offer.level}
              </span>
              {offer.reviewCount === 0 && (
                <span className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full glass-well text-muted-t border border-token">
                  New offer
                </span>
              )}
            </div>
            <h2 id="offer-title" className="text-primary-t font-extrabold text-2xl leading-tight mt-3">{offer.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm"
                style={{ background: avatarGradientFor(offer.mentorId) }}
              >
                {getInitials(offer.mentorName)}
              </span>
              <div>
                <p className="text-sm font-bold text-primary-t">{offer.mentorName}</p>
                {offer.reviewCount > 0 ? (
                  <p className="flex items-center gap-1 text-xs text-amber-500 font-bold tnum">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {offer.rating.toFixed(1)}
                    <span className="text-muted-t font-medium">({offer.reviewCount} reviews)</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted-t">No reviews yet</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div>
                <p className="text-[10px] text-muted-t uppercase tracking-widest font-bold">Duration</p>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-primary-t mt-0.5 tnum">
                  <Clock className="w-4 h-4 text-indigo-500" /> {offer.durationMinutes} minutes
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-t uppercase tracking-widest font-bold">Cost</p>
                <p className="flex items-center gap-1.5 text-sm font-bold text-indigo-t mt-0.5 tnum">
                  <Coins className="w-4 h-4" /> {offer.creditCost} credits
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-primary-t flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-500" /> About this skill
            </h4>
            <p className="text-secondary-t text-sm leading-relaxed whitespace-pre-wrap">{offer.description}</p>
          </div>

          {offer.prerequisites && (
            <div className="glass-well rounded-2xl p-4 space-y-1.5">
              <h4 className="text-xs font-bold text-primary-t uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Prerequisites
              </h4>
              <p className="text-secondary-t text-sm italic">{offer.prerequisites}</p>
            </div>
          )}
        </div>

        {/* Right: booking panel */}
        <div className="w-full md:w-[340px] shrink-0 bg-subtle/50 backdrop-blur-md border-t md:border-t-0 md:border-l border-token p-6 flex flex-col">
          <h4 className="text-sm font-bold text-primary-t flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-500" /> Available slots
          </h4>

          <div className="space-y-2.5 mt-4 overflow-y-auto max-h-64 pr-1 flex-1">
            {availableSlots.length > 0 ? (
              availableSlots.map(slot => {
                const selected = selectedSlotId === slot.id;
                const { day, time } = formatSlot(slot.startTime);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => { setSelectedSlotId(slot.id); setError(null); }}
                    aria-pressed={selected}
                    className={`w-full p-3.5 rounded-xl border text-left transition-all ${
                      selected
                        ? 'bg-surface border-indigo-500 ring-2 ring-indigo-500/25 shadow-md scale-[1.01]'
                        : 'glass-card hover:border-indigo-300'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span>
                        <span className={`block text-xs font-bold ${selected ? 'text-indigo-t' : 'text-muted-t'}`}>{day}</span>
                        <span className={`block text-base font-extrabold font-display tnum ${selected ? 'text-primary-t' : 'text-secondary-t'}`}>{time}</span>
                      </span>
                      <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? 'bg-indigo-600 border-indigo-600' : 'border-token bg-surface'
                      }`}>
                        {selected && <CheckCircle2 className="w-4 h-4 text-white pop-in" />}
                      </span>
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-center">
                <AlertTriangle className="w-6 h-6 text-red-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-red-600 dark:text-red-400">All slots booked</p>
                <p className="text-[11px] text-red-600/80 dark:text-red-400/80 mt-0.5">Check back later for new availability.</p>
              </div>
            )}
          </div>

          <div className="pt-5 mt-5 border-t border-token space-y-3">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold" role="alert">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-px" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs px-0.5">
              <span className="text-muted-t font-semibold">Your balance</span>
              <span className={`font-extrabold tnum ${canAfford ? 'text-indigo-t' : 'text-red-600 dark:text-red-400'}`}>
                {currentMember.credits} credits
              </span>
            </div>

            <button
              type="button"
              disabled={isBooking || isOwnOffer || availableSlots.length === 0 || !canAfford}
              onClick={handleBook}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                isBooking
                  ? 'glass-well text-muted-t cursor-not-allowed border border-token'
                  : isOwnOffer
                    ? 'bg-indigo-soft text-indigo-t border border-indigo-500/20 cursor-not-allowed'
                    : !canAfford
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20 cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 hover:scale-[1.01]'
              }`}
            >
              {isBooking ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Processing…
                </>
              ) : isOwnOffer ? (
                'Cannot book your own offer'
              ) : !canAfford ? (
                'Insufficient credits'
              ) : (
                <>Confirm booking • <span className="tnum">{offer.creditCost} cr</span></>
              )}
            </button>

            <p className="text-[11px] text-center text-muted-t leading-relaxed px-2">
              Booking deducts {offer.creditCost} credits now. Cancel ≥2h before start for a full refund.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
