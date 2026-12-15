import React, { useMemo, useRef, useState } from 'react';
import type { Member, SkillOffer, Booking, CreditTransaction, ActiveTab } from '../types';
import { Star, ArrowRight } from 'lucide-react';
import { avatarGradientFor, getInitials } from './SidebarLayout';

interface DashboardViewProps {
  currentMember: Member;
  offers: SkillOffer[];
  allMembers: Member[];
  bookings: Booking[];
  transactions: CreditTransaction[];
  setActiveTab: (tab: ActiveTab) => void;
  onSelectOffer: (offer: SkillOffer) => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ROLL_KEY = 'skillswap_roll_number';

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentMember,
  offers,
  allMembers,
  bookings,
  setActiveTab,
  onSelectOffer,
  showToast,
}) => {
  const [now] = useState(() => Date.now());
  const [rollNumber, setRollNumber] = useState<string>(() => {
    try { return localStorage.getItem(ROLL_KEY) ?? '260101002666'; } catch { return '260101002666'; }
  });
  const [tempRoll, setTempRoll] = useState<string>(() => {
    try { return localStorage.getItem(ROLL_KEY) ?? '260101002666'; } catch { return '260101002666'; }
  });
  const rollInputRef = useRef<HTMLInputElement>(null);

  // ---- KPIs (all computed from live state) ----
  const openFutureSlots = useMemo(() => {
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    return offers.reduce((count, offer) => count + offer.slots.filter(slot => {
      if (slot.isBooked) return false;
      const start = new Date(slot.startTime).getTime();
      return start >= now && start <= now + sevenDays;
    }).length, 0);
  }, [offers, now]);

  const completedExchanges = bookings.filter(b => b.status === 'Completed').length;

  // ---- Upcoming: learner-only, Booked, sorted by start ----
  const upcomingSessions = useMemo(() => bookings
    .filter(b => b.learnerId === currentMember.id && b.status === 'Booked')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 4), [bookings, currentMember.id]);

  // ---- Recommendations: rank by categories the member previously booked, then by rating ----
  const { recommendedSkills, hasHistory } = useMemo(() => {
    const myBookings = bookings.filter(b => b.learnerId === currentMember.id && b.status !== 'Cancelled');
    const offerById = new Map(offers.map(o => [o.id, o]));
    const catCount: Record<string, number> = {};
    myBookings.forEach(b => {
      const o = offerById.get(b.offerId);
      if (o) catCount[o.category] = (catCount[o.category] ?? 0) + 1;
    });
    const bookedOfferIds = new Set(myBookings.filter(b => b.status === 'Booked').map(b => b.offerId));
    const ranked = offers
      .filter(o => o.mentorId !== currentMember.id && !bookedOfferIds.has(o.id) && o.slots.some(s => !s.isBooked))
      .sort((a, b) => ((catCount[b.category] ?? 0) - (catCount[a.category] ?? 0)) || (b.rating - a.rating))
      .slice(0, 3);
    return { recommendedSkills: ranked, hasHistory: Object.keys(catCount).length > 0 };
  }, [offers, bookings, currentMember.id]);

  // ---- Top mentors: ranked by completed sessions taught (leaderboard) ----
  const topMentors = useMemo(() => {
    const tally: Record<string, number> = {};
    bookings.filter(b => b.status === 'Completed').forEach(b => { tally[b.mentorId] = (tally[b.mentorId] ?? 0) + 1; });
    return allMembers
      .map(m => ({ member: m, completed: tally[m.id] ?? 0 }))
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 5);
  }, [allMembers, bookings]);

  // ---- Featured top-rated offers ----
  const featuredOffers = useMemo(() => [...offers]
    .filter(o => o.slots.some(s => !s.isBooked))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 3), [offers]);

  const formatRelative = (iso: string) => {
    const diffMs = new Date(iso).getTime() - now;
    const absMin = Math.round(Math.abs(diffMs) / 60000);
    if (absMin < 1) return diffMs >= 0 ? 'starting now' : 'just started';
    if (absMin < 60) return diffMs >= 0 ? `in ${absMin}m` : `${absMin}m ago`;
    const hours = Math.floor(absMin / 60);
    const mins = absMin % 60;
    if (hours < 24) return diffMs >= 0 ? `in ${mins ? `${hours}h ${mins}m` : `${hours}h`}` : `${hours}h ago`;
    const days = Math.floor(hours / 24);
    const rem = hours % 24;
    return diffMs >= 0 ? `in ${rem ? `${days}d ${rem}h` : `${days}d`}` : `${days}d ago`;
  };

  const openSlotsOf = (o: SkillOffer) => o.slots.filter(s => !s.isBooked).length;

  const handleSaveRoll = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tempRoll.trim();
    if (!clean) {
      showToast('Please enter a roll number.', 'error');
      rollInputRef.current?.focus();
      return;
    }
    if (clean.length > 24) {
      showToast('Roll number is too long (max 24 characters).', 'error');
      return;
    }
    try { localStorage.setItem(ROLL_KEY, clean); } catch { /* ignore */ }
    setRollNumber(clean);
    showToast(`Roll number saved: ${clean}.`, 'success');
  };

  return (
    <div className="space-y-6">

      {/* ================= HERO ================= */}
      <section className="hero-banner relative overflow-hidden rounded-2xl p-8 lg:p-11 shadow-md" aria-label="SkillSwap Introduction">
        <div className="relative z-10 grid lg:grid-cols-[1.6fr_1fr] gap-8 items-center">
          <div>
            <span className="inline-block px-3.5 py-1.5 rounded-full bg-white/10 border border-white/25 text-[0.78rem] font-semibold text-white">
              Peer-to-Peer Time-Credit Skill Exchange
            </span>
            <h2 className="text-white font-extrabold leading-[1.08] mt-4 text-[clamp(1.8rem,3.1vw,2.6rem)]">
              Teach What You Know.<br />Learn What You Love.
            </h2>
            <p className="text-indigo-100/90 text-[0.95rem] leading-relaxed mt-3 max-w-xl">
              Trade knowledge with fellow students using fair virtual time credits. Teach a 30 or 60-minute session to earn credits, then spend them to master new skills across campus.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => setActiveTab('marketplace')}
                className="px-5 py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-sm shadow hover:bg-indigo-50 transition-colors"
              >
                Explore Skill Marketplace
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mentor')}
                className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/35 text-white font-bold text-sm backdrop-blur-sm hover:bg-white/20 transition-colors"
              >
                Open Mentor Desk
              </button>
            </div>
          </div>

          {/* Editable roll card */}
          <form onSubmit={handleSaveRoll} className="flex flex-col gap-2.5" autoComplete="off" noValidate>
            <label htmlFor="roll-input" className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-indigo-100">
              Student Roll Number
            </label>
            <input
              id="roll-input"
              ref={rollInputRef}
              type="text"
              maxLength={24}
              value={tempRoll}
              onChange={e => setTempRoll(e.target.value)}
              aria-describedby="roll-hint"
              className="roll-input w-full bg-white/[0.95] text-[#1e1b4b] border-2 border-transparent rounded-xl px-3.5 py-3 text-[1.35rem] font-extrabold tracking-wide font-display shadow-inner"
            />
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <button type="submit" className="px-3.5 py-2 rounded-lg bg-white text-indigo-700 text-[0.8rem] font-bold shadow hover:bg-indigo-50 transition-colors">
                Save roll number
              </button>
              <span id="roll-hint" className="text-[0.78rem] text-white/85">
                {rollNumber === tempRoll.trim()
                  ? 'Replace the placeholder with your own roll number.'
                  : 'Unsaved changes — press Save to keep them.'}
              </span>
            </div>
          </form>
        </div>
      </section>

      {/* ================= KPI GRID ================= */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Platform Snapshot">
        <div className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <div className="text-[0.78rem] font-semibold text-muted-t">Active Member Balance</div>
          <div className="font-display text-[1.7rem] font-extrabold text-indigo-600 mt-1">{currentMember.credits} Credits</div>
          <div className="text-[0.8rem] text-muted-t mt-0.5">{currentMember.name} • Starts with 10 cr</div>
        </div>
        <div className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <div className="text-[0.78rem] font-semibold text-muted-t">Marketplace Offers</div>
          <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1">{offers.length}</div>
          <div className="text-[0.8rem] text-muted-t mt-0.5">Across 7 skill categories</div>
        </div>
        <div className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <div className="text-[0.78rem] font-semibold text-muted-t">Open Future Slots</div>
          <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1">{openFutureSlots}</div>
          <div className="text-[0.8rem] text-muted-t mt-0.5">Bookable within the next 7 days</div>
        </div>
        <div className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <div className="text-[0.78rem] font-semibold text-muted-t">Completed Exchanges</div>
          <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1">{completedExchanges}</div>
          <div className="text-[0.8rem] text-muted-t mt-0.5">Verified peer learning sessions</div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="grid md:grid-cols-3 gap-4" aria-label="How SkillSwap Works">
        {[
          { n: '1', title: 'Offer a Skill & Set Time Slots', body: 'Publish 30 or 60-minute mentoring offers worth 1–5 credits from your Mentor Desk with open future time slots.' },
          { n: '2', title: 'Book Atomically with Credits', body: 'Credits are deducted on booking and held safely—never transferred until the session starts and is marked Completed.' },
          { n: '3', title: 'Complete, Earn & Rate', body: 'Mentors earn credits upon completion. Learners rate sessions 1–5 stars, updating marketplace rankings immediately.' },
        ].map(step => (
          <article key={step.n} className="bg-surface border border-token rounded-2xl p-6 shadow-token-sm hover:shadow-token-md transition-shadow">
            <span className="inline-flex w-8 h-8 items-center justify-center rounded-lg bg-indigo-soft text-indigo-t text-sm font-extrabold font-display mb-3.5">{step.n}</span>
            <h3 className="text-primary-t font-bold text-[1.05rem] mb-2">{step.title}</h3>
            <p className="text-secondary-t text-[0.9rem] leading-relaxed">{step.body}</p>
          </article>
        ))}
      </section>

      {/* ================= HOME PANELS ================= */}
      <section className="grid md:grid-cols-3 gap-4" aria-label="Personal highlights">

        {/* Upcoming sessions agenda */}
        <article className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <h3 className="text-primary-t font-bold text-base mb-3.5">Upcoming sessions</h3>
          {upcomingSessions.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {upcomingSessions.map(b => {
                const d = new Date(b.startTime);
                return (
                  <li key={b.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl bg-subtle">
                    <div className="w-11 h-12 rounded-[10px] shrink-0 bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex flex-col items-center justify-center leading-none">
                      <strong className="text-[1.05rem] font-extrabold">{d.getDate()}</strong>
                      <span className="text-[0.66rem] opacity-90 mt-0.5">{d.toLocaleString(undefined, { month: 'short' })}</span>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <strong className="text-[0.9rem] text-primary-t truncate">{b.title}</strong>
                      <small className="text-muted-t text-[0.78rem] truncate">
                        {d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} • {formatRelative(b.startTime)}
                      </small>
                    </div>
                    <span className="shrink-0 text-[0.72rem] font-bold px-2 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">{b.creditCost} cr</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-t text-[0.88rem] p-3.5 text-center bg-subtle rounded-xl">No upcoming sessions. Book one from the marketplace.</p>
          )}
        </article>

        {/* Recommendations */}
        <article className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <h3 className="text-primary-t font-bold text-base mb-3.5">{hasHistory ? 'Recommended from your bookings' : 'Popular right now'}</h3>
          {recommendedSkills.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {recommendedSkills.map(o => (
                <li key={o.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl bg-subtle">
                  <div className="flex-1 min-w-0">
                    <strong className="block text-[0.9rem] text-primary-t truncate">{o.title}</strong>
                    <small className="text-muted-t text-[0.78rem]">
                      {o.category} • {o.mentorName} • {o.rating.toFixed(1)}★
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectOffer(o)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-surface border border-token text-xs font-bold text-indigo-t hover:border-indigo-300 hover:shadow-sm transition-all"
                  >
                    {o.creditCost} cr
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-t text-[0.88rem] p-3.5 text-center bg-subtle rounded-xl">No open offers match right now.</p>
          )}
        </article>

        {/* Top mentors leaderboard */}
        <article className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm">
          <h3 className="text-primary-t font-bold text-base mb-3.5">Top mentors</h3>
          <ul className="flex flex-col gap-2.5">
            {topMentors.map(({ member, completed }, i) => (
              <li key={member.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl bg-subtle">
                <span className={`w-6 h-6 rounded-full shrink-0 grid place-items-center text-[0.78rem] font-bold ${i === 0 ? 'bg-amber-100 text-amber-800' : 'bg-indigo-soft text-indigo-t'}`}>{i + 1}</span>
                <span
                  aria-hidden="true"
                  className="w-[30px] h-[30px] rounded-full shrink-0 flex items-center justify-center text-white text-[0.72rem] font-bold"
                  style={{ background: avatarGradientFor(member.id) }}
                >
                  {getInitials(member.name)}
                </span>
                <span className="flex-1 font-semibold text-[0.9rem] text-primary-t truncate">{member.name}</span>
                <span className="text-[0.8rem] text-muted-t shrink-0">{completed} {completed === 1 ? 'session' : 'sessions'}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* ================= TOP-RATED OFFERS ================= */}
      <section aria-label="Top-Rated Peer Skill Offers">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h2 className="text-primary-t font-extrabold text-xl">Top-Rated Peer Skill Offers</h2>
            <p className="text-muted-t text-sm">Jump straight into a session or browse all {offers.length} offers in the marketplace.</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('marketplace')}
            className="px-4 py-2 rounded-lg bg-surface border border-token text-sm font-bold text-indigo-t hover:border-indigo-300 hover:shadow-sm transition-all inline-flex items-center gap-1.5"
          >
            View All Offers <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {featuredOffers.map(offer => {
            const isOwner = offer.mentorId === currentMember.id;
            const open = openSlotsOf(offer);
            return (
              <article key={offer.id} className="bg-surface border border-token rounded-2xl p-5 shadow-token-sm hover:shadow-token-md transition-shadow flex flex-col">
                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded-full bg-indigo-soft text-indigo-t border border-indigo-200">{offer.category}</span>
                  <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">{offer.level}</span>
                  <span className="ml-auto text-[0.72rem] font-semibold text-muted-t">{open} open {open === 1 ? 'slot' : 'slots'}</span>
                </div>
                <h3 className="text-primary-t font-bold text-[1.02rem] leading-snug">{offer.title}</h3>
                <p className="text-secondary-t text-[0.88rem] leading-relaxed mt-1.5 line-clamp-2 flex-1">{offer.description}</p>

                <div className="flex items-center gap-2.5 mt-4">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[0.7rem] font-bold shrink-0"
                    style={{ background: avatarGradientFor(offer.mentorId) }}
                  >
                    {getInitials(offer.mentorName)}
                  </span>
                  <span className="text-sm font-semibold text-primary-t truncate">{offer.mentorName}</span>
                  {offer.reviewCount > 0 && (
                    <span className="ml-auto flex items-center gap-1 text-sm font-bold text-amber-500 shrink-0">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {offer.rating.toFixed(1)}
                      <span className="text-muted-t font-medium">({offer.reviewCount})</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <div className="bg-subtle rounded-xl px-3 py-2.5">
                    <span className="block text-[0.7rem] font-semibold text-muted-t">Duration</span>
                    <strong className="text-sm text-primary-t">{offer.durationMinutes} min</strong>
                  </div>
                  <div className="bg-subtle rounded-xl px-3 py-2.5">
                    <span className="block text-[0.7rem] font-semibold text-muted-t">Cost</span>
                    <strong className="text-sm text-primary-t">{offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isOwner}
                  onClick={() => onSelectOffer(offer)}
                  className={`mt-4 w-full py-2.5 rounded-lg text-sm font-bold transition-colors ${
                    isOwner
                      ? 'bg-subtle text-muted-t cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm hover:shadow-md'
                  }`}
                >
                  {isOwner ? 'Your Offer' : 'Book Session'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default DashboardView;
