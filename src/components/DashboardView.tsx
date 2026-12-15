import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { Member, SkillOffer, Booking, CreditTransaction, ActiveTab } from '../types';
import { Star, ArrowRight, Sparkles, ClipboardList, Wallet, CalendarCheck, ShieldCheck, X, CheckCircle2, Clock, User, Layers, Award } from 'lucide-react';
import { avatarGradientFor, getInitials, rollStorage } from './SidebarLayout';
import { useGlassTilt } from '../hooks/useGlassTilt';
import { useNow } from '../hooks/useNow';
import { store } from '../services/store';

const SkillSwap3DScene = lazy(() =>
  import('./SkillSwap3DScene').then(m => ({ default: m.SkillSwap3DScene }))
);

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

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentMember,
  offers,
  allMembers,
  bookings,
  setActiveTab,
  onSelectOffer,
  showToast,
}) => {
  const now = useNow();
  const [rollNumber, setRollNumber] = useState<string>(() => rollStorage.get());
  const [tempRoll, setTempRoll] = useState<string>(() => rollStorage.get());
  const rollInputRef = useRef<HTMLInputElement>(null);
  const tilt = useGlassTilt(6);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState<boolean>(() => {
    try { return localStorage.getItem('skillswap_demo_banner_dismissed') === '1'; } catch { return false; }
  });

  // Keep this card in sync if the roll number is edited anywhere else.
  useEffect(() => {
    const sync = () => {
      const next = rollStorage.get();
      setRollNumber(prev => {
        if (prev !== next) {
          setTempRoll(cur => (cur === prev ? next : cur));
        }
        return next;
      });
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'skillswap_roll_number') sync();
    };
    window.addEventListener('skillswap:roll-changed', sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('skillswap:roll-changed', sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // ---- KPIs ----
  const openFutureSlots = useMemo(() => {
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    return offers.reduce((count, offer) => count + offer.slots.filter(slot => {
      if (slot.isBooked) return false;
      const start = new Date(slot.startTime).getTime();
      return start >= now && start <= now + sevenDays;
    }).length, 0);
  }, [offers, now]);

  const completedExchanges = bookings.filter(b => b.status === 'Completed').length;

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    offers.forEach(o => counts.set(o.category, (counts.get(o.category) ?? 0) + 1));
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [offers]);

  // ---- Demo banner state (live: flips as soon as the demo seed is loaded) ----
  const activeBookings = bookings.filter(b => b.learnerId === currentMember.id && b.status === 'Booked').length;
  const isDemoLoaded = offers.some(o => o.id === 'off-full') && bookings.some(b => b.id === 'bk-demo-a');

  const dismissDemoBanner = () => {
    setDemoBannerDismissed(true);
    try { localStorage.setItem('skillswap_demo_banner_dismissed', '1'); } catch { /* ignore */ }
  };

  const handleLoadDemoOnly = () => {
    store.loadDemoState();
    showToast('Demo state loaded — Aarav (m1) active, 2 credits.', 'success');
  };

  const upcomingSessions = useMemo(() => bookings
    .filter(b => b.learnerId === currentMember.id && b.status === 'Booked')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 4), [bookings, currentMember.id]);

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

  const topMentors = useMemo(() => {
    const tally: Record<string, number> = {};
    bookings.filter(b => b.status === 'Completed').forEach(b => { tally[b.mentorId] = (tally[b.mentorId] ?? 0) + 1; });
    return allMembers
      .map(m => ({ member: m, completed: tally[m.id] ?? 0 }))
      .sort((a, b) => b.completed - a.completed)
      .slice(0, 5);
  }, [allMembers, bookings]);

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
    rollStorage.set(clean);
    setRollNumber(clean);
    showToast(`Roll number saved: ${clean}.`, 'success');
  };

  return (
    <div className="space-y-6">

      {/* ================= HERO WITH 3D CANVAS ================= */}
      <section className="hero-banner-3d relative overflow-hidden rounded-3xl p-8 lg:p-12 shadow-2xl" aria-label="SkillSwap Introduction">
        <div className="absolute inset-0 opacity-90 pointer-events-none" aria-hidden="true">
          <Suspense fallback={null}>
            <SkillSwap3DScene className="w-full h-full" />
          </Suspense>
        </div>
        {/* Legibility veil: keeps canvas energy on the right, copy crisp on the left */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-slate-950/55 via-slate-900/35 to-transparent" aria-hidden="true" />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" aria-hidden="true" />
        <div className="relative z-10 grid lg:grid-cols-[1.6fr_1fr] gap-8 items-center">
          <div>
            <span className="inline-block px-3.5 py-1.5 rounded-full bg-white/10 border border-white/25 text-[0.78rem] font-semibold text-white backdrop-blur-md">
              Peer-to-Peer Time-Credit Skill Exchange
            </span>
            <h2 className="text-white font-extrabold leading-[1.08] mt-4 text-[clamp(1.8rem,3.2vw,2.7rem)] tracking-tight">
              Teach What You Know.<br />
              <span className="bg-gradient-to-r from-indigo-200 via-violet-200 to-cyan-200 bg-clip-text text-transparent">
                Learn What You Love.
              </span>
            </h2>
            <p className="text-indigo-100/90 text-[0.96rem] leading-relaxed mt-3 max-w-xl">
              Trade knowledge with fellow students using fair virtual time credits. Teach a 30 or 60-minute session to earn credits, then spend them to master new skills across campus.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <button
                type="button"
                onClick={() => setActiveTab('marketplace')}
                className="press sheen px-5 py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-sm shadow-lg shadow-indigo-900/30 hover:bg-indigo-50 transition-all hover:scale-[1.02]"
              >
                Explore Skill Marketplace
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mentor')}
                className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/30 text-white font-bold text-sm backdrop-blur-md hover:bg-white/20 transition-all hover:scale-[1.02]"
              >
                Open Mentor Desk
              </button>
            </div>
          </div>

          {/* Editable roll card — clean card with white pill input */}
          <form
            onSubmit={handleSaveRoll}
            className="rounded-3xl p-6 flex flex-col gap-3 shadow-2xl border border-white/25 bg-slate-950/70 backdrop-blur-xl"
            autoComplete="off"
            noValidate
          >
            <label htmlFor="roll-input" className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-indigo-200">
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
              className="roll-input w-full bg-white/[0.95] text-[#1e1b4b] border-2 border-transparent rounded-full px-5 py-3 text-[1.35rem] font-extrabold tracking-wide font-display shadow-inner"
              placeholder="Enter roll number"
            />
            <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
              <button type="submit" className="press px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-[0.8rem] font-bold shadow transition-colors">
                Save roll number
              </button>
              <span id="roll-hint" className="text-[0.78rem] text-indigo-100/80">
                {rollNumber === tempRoll.trim()
                  ? 'Persisted in localStorage.'
                  : 'Unsaved changes — press Save.'}
              </span>
            </div>
          </form>
        </div>
      </section>

      {/* ================= PROBLEM STATEMENT DEMO BANNER ================= */}
      {!demoBannerDismissed && (
        <section aria-label="Evaluator demo" className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-500/[0.08] via-orange-500/[0.06] to-transparent dark:from-amber-500/[0.14] dark:via-orange-500/[0.10] dark:to-transparent backdrop-blur-xl shadow-[0_24px_48px_-16px_rgba(245,158,11,0.22)] p-6 md:p-8">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />
          <button type="button" onClick={dismissDemoBanner} aria-label="Dismiss evaluator demo banner" className="press absolute top-3 right-3 z-20 w-8 h-8 rounded-full glass-well flex items-center justify-center text-secondary-t hover:text-primary-t">
            <X className="w-4 h-4" />
          </button>
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6 pr-8 lg:pr-6">
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white text-[0.7rem] font-extrabold uppercase tracking-wider shadow-md shadow-amber-600/30">
                <Sparkles className="w-3 h-3" />
                Hackathon Evaluation
              </span>
              <h3 className="text-primary-t font-extrabold text-[1.45rem] leading-tight mt-3.5">
                Test the complete Problem Statement in 60 seconds
              </h3>
              <p className="text-secondary-t text-[0.94rem] leading-relaxed mt-2 max-w-2xl">
                One click loads a fully reconciled demo state (Aarav Mehta with 2 credits &amp; 3 active bookings, fully-booked offers, overlap traps, refund windows, and mentor completion flows) and walks you through all 5 modules step-by-step. Perfect for live evaluation at a glance.
              </p>
              <div className="flex items-center gap-2 mt-3 text-[0.82rem] font-semibold" aria-live="polite">
                {isDemoLoaded ? (
                  <><CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" /><span className="text-secondary-t">Demo loaded: <strong className="text-primary-t tnum">{offers.length} offers</strong>, <strong className="text-primary-t tnum">{activeBookings} active bookings</strong> for {currentMember.name}</span></>
                ) : (
                  <><span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" /><span className="text-muted-t">Demo state not loaded yet — current data is the seeded baseline.</span></>
                )}
              </div>
              <div className="flex flex-wrap gap-4 mt-4 text-[0.82rem] font-semibold text-secondary-t">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> 10 + Σledger = Balance</span>
                <span className="inline-flex items-center gap-1.5"><ClipboardList className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> All 5 Booking Blocks</span>
                <span className="inline-flex items-center gap-1.5"><Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" /> 2-Hour Refund Rule</span>
                <span className="inline-flex items-center gap-1.5"><CalendarCheck className="w-4 h-4 text-violet-600 dark:text-violet-400" /> Mentor Completion</span>
              </div>
            </div>
            <div className="shrink-0 flex flex-col gap-2.5 lg:pt-8">
              <button
                type="button"
                onClick={handleLoadDemoOnly}
                className="press w-full lg:w-auto px-5 py-2.5 rounded-2xl glass-panel text-sm font-bold text-indigo-t inline-flex items-center justify-center gap-2"
              >
                <Clock className="w-4 h-4" />
                {isDemoLoaded ? 'Reload demo data' : 'Load demo data only'}
              </button>
              <span className="inline-flex items-center justify-center gap-1.5 text-[0.78rem] text-muted-t font-medium text-center">
                <User className="w-3.5 h-3.5" /> No sign-in — switch members from the top bar
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ================= KPI GRID (Glass) ================= */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Platform Snapshot">
        <div onPointerMove={tilt.onMove} onPointerLeave={tilt.onLeave} className="glass-card tilt-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[0.78rem] font-semibold text-muted-t">Active Member Balance</div>
            <div className="font-display text-[1.7rem] font-extrabold text-indigo-700 dark:text-indigo-400 mt-1 tnum">{currentMember.credits} Credits</div>
            <div className="text-[0.8rem] text-muted-t mt-0.5 truncate">{currentMember.name} • 10 cr initial</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-t shrink-0">
            <Wallet className="w-5 h-5" />
          </span>
        </div>
        <div onPointerMove={tilt.onMove} onPointerLeave={tilt.onLeave} className="glass-card tilt-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[0.78rem] font-semibold text-muted-t">Marketplace Offers</div>
            <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1 tnum">{offers.length}</div>
            <div className="text-[0.8rem] text-muted-t mt-0.5">Across {categoryBreakdown.length} skill categories</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
            <Layers className="w-5 h-5" />
          </span>
        </div>
        <div onPointerMove={tilt.onMove} onPointerLeave={tilt.onLeave} className="glass-card tilt-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[0.78rem] font-semibold text-muted-t">Open Future Slots</div>
            <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1 tnum">{openFutureSlots}</div>
            <div className="text-[0.8rem] text-muted-t mt-0.5">Bookable next 7 days</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </span>
        </div>
        <div onPointerMove={tilt.onMove} onPointerLeave={tilt.onLeave} className="glass-card tilt-card rounded-2xl p-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[0.78rem] font-semibold text-muted-t">Completed Exchanges</div>
            <div className="font-display text-[1.7rem] font-extrabold text-primary-t mt-1 tnum">{completedExchanges}</div>
            <div className="text-[0.8rem] text-muted-t mt-0.5">Verified peer sessions</div>
          </div>
          <span className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <Award className="w-5 h-5" />
          </span>
        </div>
      </section>

      {/* ================= CATEGORY DISTRIBUTION VISUALIZATION ================= */}
      {categoryBreakdown.length > 0 && (
        <section className="glass-panel rounded-2xl p-5" aria-label="Skill category distribution">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-primary-t font-bold text-sm">Marketplace depth by category</h3>
            <span className="text-xs text-muted-t tnum">{offers.length} total offers</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categoryBreakdown.map(({ category, count }) => {
              const pct = Math.round((count / Math.max(offers.length, 1)) * 100);
              return (
                <div key={category} className="glass-well rounded-xl px-3 py-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-primary-t truncate">{category}</span>
                    <span className="text-indigo-t font-bold tnum">{count}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-indigo-500/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                      style={{ width: `${Math.max(pct, 12)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}


      {/* ================= HOW IT WORKS ================= */}
      <section className="grid md:grid-cols-3 gap-4" aria-label="How SkillSwap Works">
        {[
          { n: '1', title: 'Offer a Skill & Set Time Slots', body: 'Publish 30 or 60-minute mentoring offers worth 1–5 credits from your Mentor Desk with open future time slots.' },
          { n: '2', title: 'Book Atomically with Credits', body: 'Credits are deducted on booking and held safely—never transferred until the session starts and is marked Completed.' },
          { n: '3', title: 'Complete, Earn & Rate', body: 'Mentors earn credits upon completion. Learners rate sessions 1–5 stars, updating marketplace rankings immediately.' },
        ].map(step => (
          <article key={step.n} className="glass-card rounded-2xl p-6">
            <span className="inline-flex w-8 h-8 items-center justify-center rounded-lg bg-indigo-soft text-indigo-t text-sm font-extrabold font-display mb-3.5">{step.n}</span>
            <h3 className="text-primary-t font-bold text-[1.05rem] mb-2">{step.title}</h3>
            <p className="text-secondary-t text-[0.9rem] leading-relaxed">{step.body}</p>
          </article>
        ))}
      </section>

      {/* ================= HOME PANELS ================= */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Personal highlights">

        {/* Upcoming sessions agenda */}
        <article className="glass-card rounded-2xl p-5 min-w-0">
          <h3 className="text-primary-t font-bold text-base mb-3.5">Upcoming sessions</h3>
          {upcomingSessions.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {upcomingSessions.map(b => {
                const d = new Date(b.startTime);
                return (
                  <li key={b.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl glass-well">
                    <div className="w-11 h-12 rounded-[10px] shrink-0 bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex flex-col items-center justify-center leading-none shadow-md">
                      <strong className="text-[1.05rem] font-extrabold tnum">{d.getDate()}</strong>
                      <span className="text-[0.66rem] opacity-90 mt-0.5">{d.toLocaleString(undefined, { month: 'short' })}</span>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col">
                      <strong className="text-[0.9rem] text-primary-t truncate">{b.title}</strong>
                      <small className="text-muted-t text-[0.78rem] truncate">
                        {d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} • {formatRelative(b.startTime)}
                      </small>
                    </div>
                    <span className="shrink-0 text-[0.72rem] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 tnum">{b.creditCost} cr</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-t text-[0.88rem] p-3.5 text-center glass-well rounded-xl">No upcoming sessions. Book one from the marketplace.</p>
          )}
        </article>

        {/* Recommendations */}
        <article className="glass-card rounded-2xl p-5 min-w-0">
          <h3 className="text-primary-t font-bold text-base mb-3.5">{hasHistory ? 'Recommended from your bookings' : 'Popular right now'}</h3>
          {recommendedSkills.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {recommendedSkills.map(o => (
                <li key={o.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl glass-well">
                  <div className="flex-1 min-w-0">
                    <strong className="block text-[0.9rem] text-primary-t truncate">{o.title}</strong>
                    <small className="text-muted-t text-[0.78rem]">
                      {o.category} • {o.mentorName} • <span className="tnum">{o.rating.toFixed(1)}★</span>
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectOffer(o)}
                    className="shrink-0 px-3 py-1.5 rounded-lg glass-panel text-xs font-bold text-indigo-t hover:border-indigo-400 transition-all tnum"
                  >
                    {o.creditCost} cr
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-t text-[0.88rem] p-3.5 text-center glass-well rounded-xl">No open offers match right now.</p>
          )}
        </article>

        {/* Top mentors leaderboard */}
        <article className="glass-card rounded-2xl p-5 min-w-0">
          <h3 className="text-primary-t font-bold text-base mb-3.5">Top mentors</h3>
          <ul className="flex flex-col gap-2.5">
            {topMentors.map(({ member, completed }, i) => (
              <li key={member.id} className="flex items-center gap-3 p-2.5 px-3 rounded-xl glass-well">
                <span className={`w-6 h-6 rounded-full shrink-0 grid place-items-center text-[0.78rem] font-bold tnum ${i === 0 ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-indigo-soft text-indigo-t'}`}>{i + 1}</span>
                <span
                  aria-hidden="true"
                  className="w-[30px] h-[30px] rounded-full shrink-0 flex items-center justify-center text-white text-[0.72rem] font-bold shadow-sm"
                  style={{ background: avatarGradientFor(member.id) }}
                >
                  {getInitials(member.name)}
                </span>
                <span className="flex-1 font-semibold text-[0.9rem] text-primary-t truncate">{member.name}</span>
                <span className="text-[0.8rem] text-muted-t shrink-0 tnum">{completed} {completed === 1 ? 'session' : 'sessions'}</span>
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
            className="px-4 py-2 rounded-xl glass-panel text-sm font-bold text-indigo-t hover:border-indigo-400 transition-all inline-flex items-center gap-1.5"
          >
            View All Offers <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {featuredOffers.map(offer => {
            const isOwner = offer.mentorId === currentMember.id;
            const open = openSlotsOf(offer);
            return (
              <article key={offer.id} onPointerMove={tilt.onMove} onPointerLeave={tilt.onLeave} className="glass-card tilt-card rounded-2xl p-5 flex flex-col">
                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <span className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full bg-indigo-soft text-indigo-t border border-indigo-500/20">{offer.category}</span>
                  <span className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">{offer.level}</span>
                  <span className="ml-auto text-[0.72rem] font-semibold text-muted-t tnum">{open} open {open === 1 ? 'slot' : 'slots'}</span>
                </div>
                <h3 className="text-primary-t font-bold text-[1.02rem] leading-snug">{offer.title}</h3>
                <p className="text-secondary-t text-[0.88rem] leading-relaxed mt-1.5 line-clamp-2 flex-1">{offer.description}</p>

                <div className="flex items-center gap-2.5 mt-4">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[0.7rem] font-bold shrink-0 shadow-sm"
                    style={{ background: avatarGradientFor(offer.mentorId) }}
                  >
                    {getInitials(offer.mentorName)}
                  </span>
                  <span className="text-sm font-semibold text-primary-t truncate">{offer.mentorName}</span>
                  {offer.reviewCount > 0 && (
                    <span className="ml-auto flex items-center gap-1 text-sm font-bold text-amber-500 shrink-0 tnum">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {offer.rating.toFixed(1)}
                      <span className="text-muted-t font-medium">({offer.reviewCount})</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <div className="glass-well rounded-xl px-3 py-2.5">
                    <span className="block text-[0.7rem] font-semibold text-muted-t">Duration</span>
                    <strong className="text-sm text-primary-t tnum">{offer.durationMinutes} min</strong>
                  </div>
                  <div className="glass-well rounded-xl px-3 py-2.5">
                    <span className="block text-[0.7rem] font-semibold text-muted-t">Cost</span>
                    <strong className="text-sm text-primary-t tnum">{offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isOwner}
                  onClick={() => onSelectOffer(offer)}
                  className={`mt-4 w-full py-2.5 rounded-xl text-sm font-bold transition-all ${
                    isOwner
                      ? 'glass-well text-muted-t cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 hover:scale-[1.01]'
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
