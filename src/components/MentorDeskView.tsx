import React, { useState } from 'react';
import type { Member, SkillOffer, Booking, Category, SkillLevel } from '../types';
import { store } from '../services/store';
import {
  GraduationCap,
  Plus,
  CheckCircle2,
  Calendar,
  Coins,
  X,
  BookOpen,
  AlertTriangle
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface MentorDeskViewProps {
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  onRefresh: () => void;
}

const CATEGORIES: Category[] = ['Tech', 'Design', 'AI & Data', 'Music', 'Languages', 'Wellness'];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  currentMember,
  offers,
  bookings,
  onRefresh
}) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [now] = useState(() => Date.now());

  // Create Offer Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Tech');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [creditCost, setCreditCost] = useState(3);
  const [description, setDescription] = useState('');
  const [prerequisites, setPrerequisites] = useState('');
  const [slotDate, setSlotDate] = useState('');
  const [slotTime, setSlotTime] = useState('14:00');
  const [error, setError] = useState<string | null>(null);

  const mentorOffers = offers.filter(o => o.mentorId === currentMember.id);
  const mentorOfferIds = new Set(mentorOffers.map(o => o.id));
  const receivedBookings = bookings
    .filter(b => mentorOfferIds.has(b.offerId))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !slotDate) {
      setError('Please fill in all required fields and provide at least one slot date.');
      return;
    }

    const startDateTime = new Date(`${slotDate}T${slotTime}:00`);
    if (isNaN(startDateTime.getTime()) || startDateTime.getTime() <= Date.now()) {
      setError('Slot start time must be valid and in the future.');
      return;
    }

    const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60000);

    const result = store.createOffer({
      title,
      category,
      level,
      durationMinutes,
      creditCost,
      description,
      prerequisites,
      slotTimes: [{ startTime: startDateTime.toISOString(), endTime: endDateTime.toISOString() }]
    });

    if (result.success) {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
      setIsCreateModalOpen(false);
      setTitle('');
      setDescription('');
      setPrerequisites('');
      setSlotDate('');
      setError(null);
      onRefresh();
    } else {
      setError(result.error || 'Failed to create offer.');
    }
  };

  const handleCompleteSession = (bookingId: string) => {
    const res = store.completeSession(bookingId);
    if (res.success) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
      onRefresh();
    } else {
      alert(res.error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 p-8 border border-indigo-500/30 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
            <GraduationCap className="w-4 h-4 text-cyan-400" />
            Mentor Command Center
          </div>
          <h1 className="text-3xl font-black text-white">Mentor Desk</h1>
          <p className="text-slate-400 text-sm">Create expert skill offers, manage time slots, and complete sessions to earn credits.</p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-sm tracking-wide transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2 hover:scale-105 active:scale-100"
        >
          <Plus className="w-5 h-5" />
          Create Skill Offer
        </button>
      </div>

      {/* Received Bookings */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Incoming Mentor Bookings</h3>
            <p className="text-slate-400 text-xs">Bookings received on your published offers, sorted by scheduled start time.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            {receivedBookings.length} Bookings
          </span>
        </div>

        <div className="space-y-4">
          {receivedBookings.length > 0 ? (
            receivedBookings.map(booking => {
              const isBooked = booking.status === 'Booked';
              const isCompleted = booking.status === 'Completed';
              const startTimeMs = new Date(booking.startTime).getTime();
              const canComplete = isBooked && now >= startTimeMs;

              return (
                <div
                  key={booking.id}
                  className="bg-slate-950/50 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        isBooked ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/30' :
                        isCompleted ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30' :
                        'bg-red-950 text-red-300 border border-red-500/30'
                      }`}>
                        {booking.status}
                      </span>
                      <span className="text-xs text-slate-500">Learner ID: {booking.learnerId}</span>
                    </div>

                    <h4 className="text-base font-bold text-white">{booking.title}</h4>

                    <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5 text-slate-200">
                        <Calendar className="w-4 h-4 text-indigo-400" />
                        {new Date(booking.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                        <Coins className="w-4 h-4" />
                        Earns {booking.creditCost} Credits
                      </span>
                    </div>
                  </div>

                  <div>
                    {isBooked ? (
                      <button
                        onClick={() => handleCompleteSession(booking.id)}
                        disabled={!canComplete}
                        title={!canComplete ? "Cannot complete session before start time" : "Mark session complete to receive credits"}
                        className={`px-5 py-2.5 rounded-xl font-bold text-xs tracking-wide transition-all flex items-center gap-2 ${
                          canComplete
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/30 hover:scale-105'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {canComplete ? 'Complete & Earn' : 'Pending Start Time'}
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Completed & Credited
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 space-y-2">
              <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm font-semibold">No bookings received yet</p>
              <p className="text-slate-500 text-xs">Publish high-value skill offers to attract community learners.</p>
            </div>
          )}
        </div>
      </div>

      {/* Your Published Offers */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <h3 className="text-xl font-bold text-white">Your Published Offers ({mentorOffers.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentorOffers.map(offer => (
            <div key={offer.id} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded bg-indigo-950 text-indigo-300 text-xs font-semibold">{offer.category}</span>
                <span className="text-xs font-bold text-cyan-400">{offer.creditCost} Credits</span>
              </div>
              <h4 className="text-base font-bold text-white">{offer.title}</h4>
              <p className="text-xs text-slate-400 line-clamp-2">{offer.description}</p>
              <div className="text-xs text-slate-500 pt-2 border-t border-slate-800 flex items-center justify-between">
                <span>Slots: {offer.slots.length}</span>
                <span>Duration: {offer.durationMinutes}m</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Offer Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl relative">

            <button
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-2xl font-black text-white">Create Skill Offer</h3>
              <p className="text-slate-400 text-xs">Share your expertise and earn credits when learners complete your session.</p>
            </div>

            <form onSubmit={handleCreateOffer} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Skill Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Advanced System Architecture in Node.js"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Level</label>
                  <select
                    value={level}
                    onChange={e => setLevel(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Duration (Minutes)</label>
                  <select
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value={30}>30 Minutes</option>
                    <option value={45}>45 Minutes</option>
                    <option value={60}>60 Minutes</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Credit Cost (1-5)</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={creditCost}
                    onChange={e => setCreditCost(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Detailed outline of what participants will learn..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">Prerequisites (Optional)</label>
                <input
                  type="text"
                  value={prerequisites}
                  onChange={e => setPrerequisites(e.target.value)}
                  placeholder="e.g. Basic JavaScript knowledge"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Slot Date *</label>
                  <input
                    type="date"
                    required
                    value={slotDate}
                    onChange={e => setSlotDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">Slot Time *</label>
                  <input
                    type="time"
                    required
                    value={slotTime}
                    onChange={e => setSlotTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-black text-sm tracking-wide transition-all shadow-xl shadow-indigo-600/30"
                >
                  Publish Skill Offer
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
