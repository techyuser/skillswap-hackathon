import React, { useState } from 'react';
import type { SkillOffer, Member } from '../types';
import { store } from '../services/store';
import {
  X,
  Clock,
  Coins,
  Star,
  Calendar,
  Info,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface OfferDetailModalProps {
  offer: SkillOffer;
  currentMember: Member;
  onClose: () => void;
  onSuccess: () => void;
}

export const OfferDetailModal: React.FC<OfferDetailModalProps> = ({
  offer,
  currentMember,
  onClose,
  onSuccess
}) => {
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const availableSlots = offer.slots.filter(s => !s.isBooked);
  const isOwnOffer = offer.mentorId === currentMember.id;
  const canAfford = currentMember.credits >= offer.creditCost;

  const handleBook = () => {
    if (!selectedSlotId) {
      setError('Please select a time slot to continue.');
      return;
    }

    setIsBooking(true);
    setError(null);

    // Simulate network delay for UX
    setTimeout(() => {
      const result = store.bookSession(offer.id, selectedSlotId);

      if (result.success) {
        setBookingSuccess(true);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#a855f7', '#22d3ee']
        });
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2500);
      } else {
        setError(result.error || 'Failed to book session.');
      }
      setIsBooking(false);
    }, 800);
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
  };

  if (bookingSuccess) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
        <div className="bg-slate-900 border border-indigo-500/50 rounded-3xl p-10 max-w-sm w-full text-center space-y-6 shadow-2xl">
          <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto border border-emerald-500/50">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-black text-white">Booking Confirmed!</h3>
            <p className="text-slate-400 text-sm">
              Your session for <span className="text-white font-bold">{offer.title}</span> is scheduled.
            </p>
          </div>
          <div className="pt-4">
            <div className="text-xs text-indigo-400 animate-pulse font-semibold">Redirecting to My Sessions...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row relative">

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-950/50 border border-slate-800 text-slate-400 hover:text-white transition-all z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Offer Content */}
        <div className="flex-1 p-6 sm:p-8 overflow-y-auto border-b md:border-b-0 md:border-r border-slate-800 space-y-8">

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-lg bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                {offer.category}
              </span>
              <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                offer.level === 'Beginner' ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30' :
                offer.level === 'Intermediate' ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30' :
                'bg-violet-950/60 text-violet-300 border border-violet-500/30'
              }`}>
                {offer.level}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">{offer.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2.5">
              <img src={offer.mentorAvatar} alt={offer.mentorName} className="w-12 h-12 rounded-2xl object-cover border border-slate-700" />
              <div>
                <p className="text-sm font-bold text-white">{offer.mentorName}</p>
                <div className="flex items-center gap-1 text-xs text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span className="font-bold">{offer.rating}</span>
                  <span className="text-slate-500">({offer.reviewCount} reviews)</span>
                </div>
              </div>
            </div>
            <div className="h-8 w-px bg-slate-800 hidden sm:block" />
            <div className="space-y-1">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Duration</p>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                <Clock className="w-4 h-4 text-indigo-400" />
                {offer.durationMinutes} Minutes
              </div>
            </div>
            <div className="h-8 w-px bg-slate-800 hidden sm:block" />
            <div className="space-y-1">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Cost</p>
              <div className="flex items-center gap-1.5 text-sm font-bold text-cyan-400">
                <Coins className="w-4 h-4" />
                {offer.creditCost} Credits
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-indigo-400" />
                About this skill
              </h4>
              <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-wrap">
                {offer.description}
              </p>
            </div>

            {offer.prerequisites && (
              <div className="bg-slate-950/50 border border-slate-800 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Prerequisites
                </h4>
                <p className="text-slate-400 text-sm italic">{offer.prerequisites}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Panel */}
        <div className="w-full md:w-80 bg-slate-950/40 p-6 sm:p-8 flex flex-col space-y-6">
          <div className="space-y-4 flex-1">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              Available Slots
            </h4>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-2 scrollbar-thin">
              {availableSlots.length > 0 ? (
                availableSlots.map(slot => {
                  const { day, time } = formatDate(slot.startTime);
                  return (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full p-4 rounded-2xl border text-left transition-all group ${
                        selectedSlotId === slot.id
                          ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-500/10'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className={`text-xs font-bold ${selectedSlotId === slot.id ? 'text-indigo-300' : 'text-slate-400'}`}>
                            {day}
                          </p>
                          <p className={`text-base font-black ${selectedSlotId === slot.id ? 'text-white' : 'text-slate-200'}`}>
                            {time}
                          </p>
                        </div>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                          selectedSlotId === slot.id ? 'bg-indigo-500 border-indigo-500' : 'border-slate-800 group-hover:border-slate-600'
                        }`}>
                          {selectedSlotId === slot.id && <CheckCircle2 className="w-4 h-4 text-white" />}
                        </div>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="p-4 rounded-2xl bg-red-950/20 border border-red-500/20 text-center">
                  <AlertTriangle className="w-6 h-6 text-red-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-red-300">All slots booked</p>
                  <p className="text-[10px] text-red-400/80">Check back later for new availability.</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-slate-800">

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-red-300 text-xs animate-in slide-in-from-top-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-500 font-semibold">Your Balance:</span>
                <span className={`font-bold ${canAfford ? 'text-cyan-400' : 'text-red-400'}`}>
                  {currentMember.credits} Credits
                </span>
              </div>
              <button
                disabled={isBooking || isOwnOffer || availableSlots.length === 0 || !canAfford}
                onClick={handleBook}
                className={`w-full py-4 rounded-2xl font-black text-sm tracking-wide transition-all shadow-xl flex items-center justify-center gap-2 ${
                  isBooking ? 'bg-slate-800 text-slate-500 cursor-not-allowed' :
                  isOwnOffer ? 'bg-indigo-950/40 text-indigo-400 border border-indigo-500/30 cursor-not-allowed' :
                  !canAfford ? 'bg-red-950/40 text-red-400 border border-red-500/30 cursor-not-allowed' :
                  'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-600/30 hover:-translate-y-0.5 active:translate-y-0'
                }`}
              >
                {isBooking ? (
                  <>
                    <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </>
                ) : isOwnOffer ? (
                  'Cannot book your own offer'
                ) : !canAfford ? (
                  'Insufficient Credits'
                ) : (
                  <>
                    Confirm Booking
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <p className="text-[10px] text-center text-slate-500 px-4">
                Booking immediately deducts {offer.creditCost} credits. Cancellations ≥ 2h before get full refund.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ChevronRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
  </svg>
);
