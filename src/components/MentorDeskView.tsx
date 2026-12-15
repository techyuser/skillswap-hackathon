import React, { useEffect, useMemo, useState } from 'react';
import type { Member, SkillOffer, Booking, Category, SkillLevel } from '../types';
import { store } from '../services/store';
import { Plus, CheckCircle2, Calendar, X, BookOpen, AlertTriangle, Clock, Save } from 'lucide-react';
import { avatarGradientFor, getInitials } from './SidebarLayout';
import confetti from 'canvas-confetti';

interface MentorDeskViewProps {
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  onRefresh: () => void;
  showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const CATEGORIES: Category[] = ['Tech', 'Design', 'AI & Data', 'Music', 'Languages', 'Wellness'];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const statusBadge = (status: Booking['status']) => {
  switch (status) {
    case 'Booked': return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
    case 'Completed': return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'Cancelled': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
  }
};

const inputCls =
  'w-full glass-well rounded-xl px-3.5 py-2.5 text-sm text-primary-t placeholder:text-muted-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400';
const labelCls = 'block text-xs font-bold text-secondary-t mb-1.5';

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  currentMember,
  offers,
  bookings,
  onRefresh,
  showToast,
}) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [now] = useState(() => Date.now());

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
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const draft = store.loadOfferDraft<{
      title?: string; description?: string; prerequisites?: string;
      category?: Category; level?: SkillLevel; durationMinutes?: number; creditCost?: number;
      slotDate?: string; slotTime?: string;
    }>();
    if (draft) {
      if (draft.title) setTitle(draft.title);
      if (draft.description) setDescription(draft.description);
      if (draft.prerequisites) setPrerequisites(draft.prerequisites);
      if (draft.category) setCategory(draft.category);
      if (draft.level) setLevel(draft.level);
      if (draft.durationMinutes) setDurationMinutes(draft.durationMinutes);
      if (draft.creditCost) setCreditCost(draft.creditCost);
      if (draft.slotDate) setSlotDate(draft.slotDate);
      if (draft.slotTime) setSlotTime(draft.slotTime);
    }
  }, [isCreateModalOpen]);

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const timer = setTimeout(() => {
      store.saveOfferDraft({ title, category, level, durationMinutes, creditCost, description, prerequisites, slotDate, slotTime });
      setDraftSavedAt(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }));
    }, 450);
    return () => clearTimeout(timer);
  }, [isCreateModalOpen, title, category, level, durationMinutes, creditCost, description, prerequisites, slotDate, slotTime]);

  const mentorOffers = useMemo(
    () => offers.filter(o => o.mentorId === currentMember.id),
    [offers, currentMember.id]
  );
  const mentorOfferIds = useMemo(() => new Set(mentorOffers.map(o => o.id)), [mentorOffers]);

  const receivedBookings = useMemo(() => bookings
    .filter(b => mentorOfferIds.has(b.offerId))
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    [bookings, mentorOfferIds]);

  const readyCount = receivedBookings.filter(
    b => b.status === 'Booked' && now >= new Date(b.startTime).getTime()
  ).length;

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
      title: title.trim(),
      category,
      level,
      durationMinutes,
      creditCost,
      description: description.trim(),
      prerequisites: prerequisites.trim() || undefined,
      slotTimes: [{ startTime: startDateTime.toISOString(), endTime: endDateTime.toISOString() }],
    });

    if (result.success) {
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, colors: ['#4f46e5', '#7c3aed', '#22d3ee'] });
      store.clearOfferDraft();
      setIsCreateModalOpen(false);
      setTitle('');
      setDescription('');
      setPrerequisites('');
      setSlotDate('');
      setError(null);
      onRefresh();
      showToast?.('Offer published — learners can now book your slot.', 'success');
    } else {
      setError(result.error || 'Failed to create offer.');
    }
  };

  const handleCompleteSession = (booking: Booking) => {
    const res = store.completeSession(booking.id);
    if (res.success) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#059669', '#0891b2', '#4f46e5'] });
      onRefresh();
      showToast?.(`Session completed — ${booking.creditCost} credits earned.`, 'success');
    } else {
      showToast?.(res.error ?? 'Failed to complete session.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-primary-t font-extrabold text-xl">Teach to earn credits</h2>
          <p className="text-muted-t text-sm mt-0.5">
            <span className="tnum">{mentorOffers.length}</span> published offer{mentorOffers.length === 1 ? '' : 's'} • balances only move when a started session is marked complete
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="press px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Skill Offer
        </button>
      </div>

      {/* Ready-to-complete strip */}
      {readyCount > 0 && (
        <div className="flex flex-wrap items-center gap-3 glass-panel bg-emerald-500/10 border-emerald-500/25 rounded-2xl px-5 py-4 shadow-emerald-500/10">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100 flex-1 min-w-[200px]">
            <span className="tnum">{readyCount}</span> session{readyCount === 1 ? ' has' : 's have'} started and can be marked complete to release credits.
          </p>
        </div>
      )}

      {/* Received bookings */}
      <section className="glass-panel rounded-3xl overflow-hidden" aria-label="Incoming bookings">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b border-token">
          <div>
            <h3 className="text-primary-t font-bold text-base">Incoming mentor bookings</h3>
            <p className="text-muted-t text-xs mt-0.5">Learners who booked your offers, soonest first.</p>
          </div>
          <span className="text-[0.72rem] font-bold px-2.5 py-1 rounded-full glass-chip text-indigo-t tnum">
            {receivedBookings.length} bookings
          </span>
        </div>

        {receivedBookings.length > 0 ? (
          <ul className="divide-y divide-[var(--border-color)]">
            {receivedBookings.map(booking => {
              const isBooked = booking.status === 'Booked';
              const isCompleted = booking.status === 'Completed';
              const startMs = new Date(booking.startTime).getTime();
              const canComplete = isBooked && now >= startMs;
              return (
                <li key={booking.id} className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 sm:px-6 py-4 hover:bg-[var(--bg-subtle-glass)] transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[0.7rem] font-bold px-2.5 py-1 rounded-full border backdrop-blur-md ${statusBadge(booking.status)}`}>
                        {booking.status}
                      </span>
                      <span className="text-[11px] font-mono text-muted-t">Learner: {booking.learnerId}</span>
                    </div>
                    <p className="text-primary-t font-bold text-[0.95rem] mt-1.5 truncate">{booking.title}</p>
                    <p className="text-muted-t text-xs mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                        {new Date(booking.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </span>
                      <span className="font-bold text-indigo-t tnum">Earns {booking.creditCost} credits</span>
                    </p>
                  </div>

                  <div className="shrink-0">
                    {isBooked ? (
                      <button
                        type="button"
                        data-demo={`complete-${booking.id}`}
                        onClick={() => handleCompleteSession(booking)}
                        disabled={!canComplete}
                        title={!canComplete ? 'Cannot complete before the scheduled start time' : 'Mark complete to release credits to your wallet'}
                        className={`press px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-1.5 ${
                          canComplete
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25'
                            : 'glass-well text-muted-t cursor-not-allowed'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {canComplete ? 'Complete & Earn' : 'Pending start time'}
                      </button>
                    ) : isCompleted ? (
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Completed & credited
                      </span>
                    ) : (
                      <span className="text-xs text-muted-t font-semibold">Cancelled by learner</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="text-center py-12 px-6">
            <BookOpen className="w-10 h-10 text-muted-t mx-auto mb-3" />
            <p className="text-primary-t font-bold text-sm">No bookings received yet</p>
            <p className="text-muted-t text-xs mt-1">Publish a clear, well-priced offer and learners will book your future slots.</p>
          </div>
        )}
      </section>

      {/* Your offers */}
      <section aria-label="Your published offers">
        <h3 className="text-primary-t font-bold text-base mb-3">
          Your published offers <span className="text-muted-t font-semibold tnum">({mentorOffers.length})</span>
        </h3>
        {mentorOffers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {mentorOffers.map(offer => {
              const open = offer.slots.filter(s => !s.isBooked).length;
              return (
                <article key={offer.id} className="glass-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-t border border-indigo-500/20 backdrop-blur-md">
                      {offer.category}
                    </span>
                    <span className="text-xs font-extrabold text-indigo-t tnum">{offer.creditCost} credits</span>
                  </div>
                  <h4 className="text-primary-t font-bold mt-2.5 leading-snug">{offer.title}</h4>
                  <p className="text-secondary-t text-[0.85rem] leading-relaxed mt-1 line-clamp-2">{offer.description}</p>
                  <div className="flex items-center gap-2 mt-4 pt-3.5 border-t border-token text-xs text-muted-t">
                    <span
                      aria-hidden="true"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[0.62rem] font-bold shrink-0 shadow-sm"
                      style={{ background: avatarGradientFor(offer.mentorId) }}
                    >
                      {getInitials(currentMember.name)}
                    </span>
                    <span className="inline-flex items-center gap-1 tnum"><Clock className="w-3.5 h-3.5" /> {offer.durationMinutes} min</span>
                    <span className="ml-auto font-semibold tnum">{open} open of {offer.slots.length} slots</span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="glass-card rounded-2xl p-8 text-center">
            <p className="text-primary-t font-bold text-sm">You haven&apos;t published an offer yet</p>
            <p className="text-muted-t text-xs mt-1">Create your first 30 or 60-minute offer worth 1–5 credits.</p>
          </div>
        )}
      </section>

      {/* Create offer modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 glass-overlay" role="dialog" aria-modal="true" aria-labelledby="create-offer-title">
          <div className="modal-in glass-modal rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto relative">
            <div className="sticky top-0 border-b border-token px-6 py-4 flex items-start justify-between gap-3 z-10 backdrop-blur-xl bg-[var(--bg-surface-glass-strong)]">
              <div>
                <h3 id="create-offer-title" className="text-primary-t font-extrabold text-lg">Create Skill Offer</h3>
                <p className="text-muted-t text-xs mt-0.5">
                  Share your expertise and earn credits when learners complete your session.
                  {draftSavedAt && <span className="inline-flex items-center gap-1 ml-2 text-emerald-700 dark:text-emerald-400 font-semibold"><Save className="w-3 h-3" /> Draft saved {draftSavedAt}</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Close"
                className="press p-2 rounded-xl glass-well text-secondary-t hover:text-primary-t shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOffer} className="px-6 py-5 space-y-4">
              <div>
                <label htmlFor="offer-title" className={labelCls}>Skill title *</label>
                <input
                  id="offer-title"
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Advanced System Architecture in Node.js"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="offer-category" className={labelCls}>Category</label>
                  <select id="offer-category" value={category} onChange={e => setCategory(e.target.value as Category)} className={inputCls}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="offer-level" className={labelCls}>Level</label>
                  <select id="offer-level" value={level} onChange={e => setLevel(e.target.value as SkillLevel)} className={inputCls}>
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="offer-duration" className={labelCls}>Duration</label>
                  <select id="offer-duration" value={durationMinutes} onChange={e => setDurationMinutes(Number(e.target.value))} className={inputCls}>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="offer-cost" className={labelCls}>Credit cost (1–5)</label>
                  <input
                    id="offer-cost"
                    type="number"
                    min={1}
                    max={5}
                    value={creditCost}
                    onChange={e => setCreditCost(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="offer-desc" className={labelCls}>Description *</label>
                <textarea
                  id="offer-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Outline what participants will learn and practice..."
                  className={`${inputCls} resize-none`}
                />
              </div>

              <div>
                <label htmlFor="offer-prereq" className={labelCls}>Prerequisites (optional)</label>
                <input
                  id="offer-prereq"
                  type="text"
                  value={prerequisites}
                  onChange={e => setPrerequisites(e.target.value)}
                  placeholder="e.g. Basic JavaScript knowledge"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="slot-date" className={labelCls}>Slot date *</label>
                  <input id="slot-date" type="date" required value={slotDate} onChange={e => setSlotDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="slot-time" className={labelCls}>Slot time *</label>
                  <input id="slot-time" type="time" required value={slotTime} onChange={e => setSlotTime(e.target.value)} className={inputCls} />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 backdrop-blur-md text-red-700 dark:text-red-400 text-xs font-semibold flex items-center gap-2" role="alert">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-3 pt-1 pb-1">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="press flex-1 py-2.5 rounded-xl glass-well text-secondary-t font-bold text-sm hover:text-primary-t"
                >
                  Keep editing later
                </button>
                <button
                  type="submit"
                  className="press flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-600/25"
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
