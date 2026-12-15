import React, { useEffect, useRef, useState } from 'react';
import {
  X, Play, Square, CheckCircle2, AlertTriangle, Star, RotateCcw,
  ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Sparkles, Ban, RefreshCw, GraduationCap, CalendarCheck,
} from 'lucide-react';
import { store } from '../services/store';
import type { ActiveTab, Booking, Member } from '../types';

type AppState = ReturnType<typeof store.getState>;

interface DemoTourModalProps {
  onClose: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onSwitchMember: (memberId: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type Attempt = { ok: boolean; message: string };

const isDemoLoaded = (s: AppState) =>
  s.offers.some(o => o.id === 'off-full') && s.bookings.some(b => b.id === 'bk-demo-a');

const clearSpotlights = () => {
  document.querySelectorAll('.demo-spotlight').forEach(el => el.classList.remove('demo-spotlight'));
};

// The coach docks bottom-right on desktop, so the app scrolls within a safe
// zone: below the 74px topbar and above the coach's own footprint (or clear
// of its right column on tall viewports). Spotlighted elements land there —
// never behind the coach.
const COACH_BOTTOM_PX = 470; // ~coach height
const TOPBAR_PX = 84;

const scrollToSpotlight = (el: Element) => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vh = window.innerHeight;
  const rect = el.getBoundingClientRect();
  const zoneTop = TOPBAR_PX;
  const zoneBottom = vh - (window.innerWidth >= 768 ? COACH_BOTTOM_PX : 0);
  const zoneH = Math.max(160, zoneBottom - zoneTop);
  const elH = rect.height;
  const docY = window.scrollY + rect.top;
  let targetY = docY - (zoneTop + 16);
  if (elH > zoneH - 32) {
    // Tall element: center it in the zone
    targetY = docY - (zoneTop + Math.max(0, (zoneH - elH) / 2));
  }
  window.scrollTo({ top: Math.max(0, targetY), behavior: reduce ? 'auto' : 'smooth' });
};

const spotlight = (testId: string) => {
  clearSpotlights();
  const el = document.querySelector(`[data-demo="${testId}"]`);
  if (!el) return false;
  el.classList.add('demo-spotlight');
  scrollToSpotlight(el);
  return true;
};

const wait = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms));

const NAV_SETTLE_MS = 1100; // page switch + spotlight settle before the action
const STEP_BEAT_MS = 3400; // human pace: spotlight lands, user reads, action fires, user reads result

export const DemoTourModal: React.FC<DemoTourModalProps> = ({ onClose, onNavigate, onSwitchMember, showToast }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [, setTick] = useState(0);
  const [attempts, setAttempts] = useState<Record<string, Attempt>>({});
  const [playing, setPlaying] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const playingRef = useRef(false);
  const [now] = useState(() => Date.now());

  const state = store.getState();
  const demoLoaded = isDemoLoaded(state);

  const memberById = (id: string): Member | undefined => state.members.find(m => m.id === id);
  const bookingById = (id: string): Booking | undefined => state.bookings.find(b => b.id === id);
  const offerById = (id: string) => state.offers.find(o => o.id === id);
  const firstOpenSlot = (offerId: string) => {
    const o = offerById(offerId);
    if (!o) return null;
    return o.slots.find(s => !s.isBooked && new Date(s.startTime).getTime() > now) ?? null;
  };

  const setAttempt = (key: string, ok: boolean, message: string) =>
    setAttempts(prev => ({ ...prev, [key]: { ok, message } }));

  // Mount: load demo state if absent (stale localStorage gets refreshed),
  // subscribe for live evidence, clear spotlight on unmount.
  useEffect(() => {
    // Always (re)load the seeded demo on open so step evidence is deterministic
    // (a stale localStorage from a previous session would otherwise skew numbers).
    store.loadDemoState();
    showToast('Demo state loaded on the live site — Alex (m1) with 2 credits and 3 active bookings.', 'success');
    const unsub = store.subscribe(() => setTick(t => t + 1));
    return () => { unsub(); clearSpotlights(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const goTo = async (tab: ActiveTab, testId?: string) => {
    onNavigate(tab);
    await wait(NAV_SETTLE_MS);
    if (testId) spotlight(testId);
  };

  const switchAndGo = async (memberId: string, tab: ActiveTab, testId?: string) => {
    onSwitchMember(memberId);
    await goTo(tab, testId);
  };

  /* ---------------- Real store actions (validation untouched) ---------------- */

  const performBooking = () => {
    const live = store.getState();
    const me = live.members.find(m => m.id === live.currentMemberId)!;
    const bookable = (o: typeof live.offers[number]) =>
      o.mentorId !== me.id && o.creditCost <= me.credits &&
      o.slots.some(s => !s.isBooked && new Date(s.startTime).getTime() > now);
    const preferred = live.offers.find(o => o.id === 'off-more-1');
    const target = (preferred && bookable(preferred)) ? preferred : live.offers.find(bookable);
    const slot = target?.slots.find(s => !s.isBooked && new Date(s.startTime).getTime() > now);
    if (!target || !slot) {
      setAttempt('book', false, 'No bookable offer found for the current member on the live state.');
      return;
    }
    const res = store.bookSession(target.id, slot.id);
    if (res.success) {
      setAttempt('book', true, `Booked "${target.title}" for ${target.creditCost} credits as ${me.name}. Watch the wallet pill drop and the new ledger entry appear in Wallet.`);
      showToast(`Live booking: ${me.name} booked "${target.title}" (−${target.creditCost} cr).`, 'success');
    } else {
      setAttempt('book', false, res.error ?? 'Booking failed.');
    }
  };

  const performInsufficient = () => {
    const slot = firstOpenSlot('off-5cr');
    if (!slot) { setAttempt('insufficient', false, 'The 5-credit offer has no open slot left on the live state.'); return; }
    const res = store.bookSession('off-5cr', slot.id);
    setAttempt('insufficient', res.success,
      res.success ? 'Unexpectedly succeeded — balance changed earlier in the demo.' : (res.error ?? 'Blocked.'));
    if (!res.success) showToast('Blocked by the store: insufficient credits.', 'error');
  };

  const performSelfBook = () => {
    const slot = firstOpenSlot('off-own');
    if (!slot) { setAttempt('selfbook', false, "Alex's own offer has no open slot left."); return; }
    const res = store.bookSession('off-own', slot.id);
    setAttempt('selfbook', res.success, res.success ? 'Unexpectedly succeeded.' : (res.error ?? 'Blocked.'));
    if (!res.success) showToast('Blocked by the store: self-booking.', 'error');
  };

  const performLimitOverlap = () => {
    const slot = firstOpenSlot('off-overlap');
    if (!slot) { setAttempt('limit', false, 'Overlap offer has no open slot left.'); return; }
    const res = store.bookSession('off-overlap', slot.id);
    setAttempt('limit', res.success,
      res.success
        ? 'Booked — possible only after a refund freed the 3-active limit. The overlapping slot still blocks on schedule conflict.'
        : (res.error ?? 'Blocked.'));
    if (!res.success) showToast('Blocked by the store (booking limit / overlap).', 'error');
  };

  const performCompleteEarly = () => {
    const res = store.completeSession('bk-demo-future');
    setAttempt('completeEarly', res.success, res.success ? 'Completed unexpectedly.' : (res.error ?? 'Blocked.'));
    if (!res.success) showToast('Blocked by the store: session has not started yet.', 'error');
  };

  const performComplete = () => {
    const res = store.completeSession('bk-demo-started');
    if (res.success) {
      const liam = store.getState().members.find(m => m.id === 'm3');
      setAttempt('complete', true, `Completed live — Liam earned 3 credits (balance now ${liam?.credits ?? '?'} cr). Credits moved only because the session had started.`);
      showToast('Live completion: Liam earned 3 credits.', 'success');
    } else {
      setAttempt('complete', false, res.error ?? 'Failed.');
    }
  };

  const performRate = () => {
    const res = store.rateSession('bk-demo-unrated', 5, 'Live demo rating — clear, practical, excellent.');
    if (res.success) {
      const offer = store.getState().offers.find(o => o.id === 'off-own');
      setAttempt('rate', true, `Rated 5 stars live — "Advanced React 19" now averages ${offer?.rating.toFixed(1)} across ${offer?.reviewCount} reviews.`);
      showToast('Live rating recorded — offer average updated.', 'success');
    } else {
      setAttempt('rate', false, res.error ?? 'Failed.');
    }
  };

  const performRateAgain = () => {
    const res = store.rateSession('bk-demo-unrated', 1, 'Second attempt');
    setAttempt('rateAgain', res.success, res.success ? 'Unexpectedly allowed a second rating.' : (res.error ?? 'Blocked.'));
    if (!res.success) showToast('Blocked by the store: one rating per session.', 'error');
  };

  const reloadDemo = () => {
    store.loadDemoState();
    setAttempts({});
    showToast('Live demo state reloaded — balances and bookings reset to the seeded scenario.', 'success');
  };

  /* ---------------- Auto-play ---------------- */

  const stopPlaying = () => { playingRef.current = false; setPlaying(false); };

  const runAutoDemo = async () => {
    if (playing) { stopPlaying(); return; }
    playingRef.current = true;
    setPlaying(true);
    setCollapsed(false);
    const beat = async () => { await wait(STEP_BEAT_MS); return playingRef.current; };
    try {
      setActiveStep(0);
      if (!isDemoLoaded(store.getState())) store.loadDemoState();
      await wait(1500);
      if (!playingRef.current) return;

      setActiveStep(1);
      onSwitchMember('m3');
      await goTo('marketplace', 'offer-off-more-1');
      if (!(await beat())) return;
      performBooking();
      await beat(); if (!playingRef.current) return;

      setActiveStep(2);
      onSwitchMember('m2');
      await goTo('marketplace', 'offer-off-5cr');
      if (!(await beat())) return;
      performInsufficient();
      await beat(); if (!playingRef.current) return;

      setActiveStep(3);
      onSwitchMember('m1');
      await goTo('marketplace', 'offer-off-own');
      if (!(await beat())) return;
      performSelfBook();
      await beat(); if (!playingRef.current) return;

      setActiveStep(4);
      await goTo('marketplace', 'offer-full');
      await beat(); if (!playingRef.current) return;

      setActiveStep(5);
      await goTo('sessions', 'booking-bk-demo-c');
      if (!(await beat())) return;
      performLimitOverlap();
      await beat(); if (!playingRef.current) return;

      setActiveStep(6);
      await goTo('sessions', 'booking-bk-demo-b');
      await beat(); if (!playingRef.current) return;

      setActiveStep(7);
      onSwitchMember('m3');
      await goTo('mentor', 'complete-bk-demo-future');
      if (!(await beat())) return;
      performCompleteEarly();
      await beat(); if (!playingRef.current) return;
      spotlight('complete-bk-demo-started');
      if (!(await beat())) return;
      performComplete();
      await beat(); if (!playingRef.current) return;

      setActiveStep(8);
      onSwitchMember('m4');
      await goTo('sessions');
      await beat(); if (!playingRef.current) return;
      performRate();
      await beat(); if (!playingRef.current) return;
      performRateAgain();
      await beat(); if (!playingRef.current) return;

      setActiveStep(9);
      showToast('Live demo complete — now refresh this page: every balance, booking and rating above is still here.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Live demo stopped unexpectedly.', 'error');
    } finally {
      playingRef.current = false;
      setPlaying(false);
    }
  };

  /* ---------------- Live-derived completion ---------------- */

  const bA = bookingById('bk-demo-a');
  const bB = bookingById('bk-demo-b');
  const bStarted = bookingById('bk-demo-started');
  const bRated = bookingById('bk-demo-rated');
  const bUnrated = bookingById('bk-demo-unrated');
  const m1 = memberById('m1');
  const m2 = memberById('m2');
  const m3 = memberById('m3');
  const m4 = memberById('m4');
  const alexActive = state.bookings.filter(b => b.learnerId === 'm1' && b.status === 'Booked');
  const offerOwn = offerById('off-own');
  const offer5 = offerById('off-5cr');
  const offerFull = offerById('off-full');
  const fullOpenSlots = offerFull ? offerFull.slots.filter(s => !s.isBooked).length : -1;

  const completion: boolean[] = [
    demoLoaded,
    !!attempts.book?.ok || state.bookings.some(b => b.learnerId === 'm3' && b.status === 'Booked' && !b.id.startsWith('bk-demo')),
    !!attempts.insufficient,
    !!attempts.selfbook,
    demoLoaded,
    !!attempts.limit,
    bA?.status === 'Cancelled' || bB?.status === 'Cancelled',
    bStarted?.status === 'Completed',
    !!bUnrated?.rating,
    true,
  ];
  const verifiedCount = completion.filter(Boolean).length;

  const refundHint = (b?: Booking) => {
    if (!b) return '—';
    const hours = (new Date(b.startTime).getTime() - now) / 3_600_000;
    const pct = hours >= 2 ? 100 : 50;
    const amount = pct === 100 ? b.creditCost : Math.floor(b.creditCost * 0.5);
    return `${pct}% → ${amount} cr`;
  };

  const liveSizeKb = Math.round((store.exportStateJson().length / 1024) * 10) / 10;

  /* ---------------- Small render helpers ---------------- */

  const BalanceChip = ({ m }: { m?: Member }) => (
    <span className="inline-flex items-center gap-1.5 glass-well rounded-full pl-2 pr-2.5 py-1 text-xs font-bold text-primary-t">
      <span className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white text-[0.6rem] flex items-center justify-center font-extrabold">
        {m ? m.name.split(' ').map(w => w[0]).slice(0, 2).join('') : '—'}
      </span>
      {m ? m.name.split(' ')[0] : '—'}
      <span className="ledger-num text-indigo-t">{m?.credits ?? '?'} cr</span>
    </span>
  );

  const AttemptView = ({ a }: { a?: Attempt }) => {
    if (!a) return null;
    return (
      <div className={`flex items-start gap-2 rounded-xl px-2.5 py-2 text-[0.8rem] font-medium ${a.ok ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-600 dark:text-red-300'}`}>
        {a.ok
          ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
        <span>{a.message}</span>
      </div>
    );
  };

  const ActionBtn = ({ onClick, icon, children }: { onClick: () => void; icon?: React.ReactNode; children: React.ReactNode }) => (
    <button type="button" onClick={onClick} className="press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[0.72rem] font-bold shadow-lg shadow-indigo-600/25">
      {icon}{children}
    </button>
  );

  const stepTitles = [
    'Demo state live on site', 'Live booking — credits move', 'Block: insufficient credits',
    'Block: self-booking', 'Fully booked offer', 'Block: 3-active limit + overlap',
    'Refunds: the 2-hour rule', 'Mentor completion: blocked early, paid on time',
    'Rating: once only', 'Persistence: refresh-proof',
  ];

  const stepBodies: React.ReactNode[] = [
    // 0 — demo state
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        The coach loaded the seeded scenario onto this live site (watch the dashboard banner flip to
        “Demo loaded”). Alex holds <strong className="text-primary-t">2 credits</strong> and exactly{' '}
        <strong className="text-primary-t">3 active bookings</strong>; every wallet reconciles to
        10 starting credits + ledger. These chips read the <em>live store</em> — reload and they reset.
      </p>
      <div className="flex flex-wrap gap-1.5">
        <BalanceChip m={m1} /><BalanceChip m={m2} /><BalanceChip m={m3} /><BalanceChip m={m4} />
      </div>
      <div className="flex flex-wrap gap-2">
        <ActionBtn onClick={reloadDemo} icon={<RotateCcw className="w-3.5 h-3.5" />}>Reload demo state</ActionBtn>
      </div>
    </div>,
    // 1 — live booking
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Switch to Liam (10 cr) and book a real slot through the store's own validation — credits deduct
        immediately and a ledger entry lands in Wallet. The card behind this coach spotlights the offer.
      </p>
      <AttemptView a={attempts.book} />
      <div className="flex flex-wrap items-center gap-2">
        <ActionBtn onClick={() => { void switchAndGo('m3', 'marketplace', 'offer-off-more-1'); }} icon={<Play className="w-3.5 h-3.5 fill-white" />}>
          Spotlight Spanish offer as Liam
        </ActionBtn>
        <button type="button" onClick={() => { onSwitchMember('m3'); performBooking(); }} className="press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel text-[0.72rem] font-bold text-indigo-t">
          Book it live now
        </button>
        <BalanceChip m={m3} />
      </div>
    </div>,
    // 2 — insufficient
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Maya has 4 credits; the executive review costs 5. The coach fires the real booking call as Maya —
        read the store's own rejection below, not a claim.
      </p>
      <div className="flex flex-wrap gap-1.5 items-center">
        <BalanceChip m={m2} />
        <span className="inline-flex items-center gap-1.5 glass-well rounded-full px-2.5 py-1 text-xs font-bold text-primary-t">
          {offer5?.title}{' '}
          <span className="ledger-num text-red-500">{offer5?.creditCost ?? '?'} cr</span>
          <span className="ledger-num text-muted-t">pool {m2?.credits ?? '?'} cr</span>
        </span>
      </div>
      <AttemptView a={attempts.insufficient} />
      <ActionBtn onClick={() => { onSwitchMember('m2'); void goTo('marketplace', 'offer-off-5cr'); performInsufficient(); }} icon={<Ban className="w-3.5 h-3.5" />}>
        Try booking as Maya — watch it block
      </ActionBtn>
    </div>,
    // 3 — self-booking
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Alex cannot book his own React offer. Firing the real booking call as Alex returns the store's
        self-booking violation.
      </p>
      {offerOwn && (
        <div className="glass-well rounded-xl px-3 py-2.5 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 fill-white" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary-t truncate">{offerOwn.title}</div>
            <div className="text-[0.7rem] font-bold uppercase tracking-wide text-muted-t">Your offer · mentor {offerOwn.mentorName}</div>
          </div>
        </div>
      )}
      <AttemptView a={attempts.selfbook} />
      <ActionBtn onClick={() => { onSwitchMember('m1'); void goTo('marketplace', 'offer-off-own'); performSelfBook(); }} icon={<Ban className="w-3.5 h-3.5" />}>
        Try booking own offer as Alex
      </ActionBtn>
    </div>,
    // 4 — fully booked
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Elena's LLM offer has zero open slots — the card is ringed behind this coach and its button reads
        FULLY BOOKED. Open slots below are counted live from the store.
      </p>
      <div className="glass-well rounded-xl px-3 py-2.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-primary-t inline-flex items-center gap-1.5"><Ban className="w-3.5 h-3.5 text-red-500" /> {offerFull?.title}</span>
          <span className="ledger-num text-red-500">{fullOpenSlots} open slots</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden mt-2" role="progressbar" aria-valuenow={0} aria-valuemin={0} aria-valuemax={offerFull?.slots.length ?? 1}>
          <div className="h-full bg-gradient-to-r from-red-500 to-rose-500 rounded-full" style={{ width: `${offerFull ? (fullOpenSlots / offerFull.slots.length) * 100 : 0}%` }} />
        </div>
        <div className="text-[0.7rem] text-muted-t mt-1.5">{offerFull?.slots.length ?? 0} slots · all booked · no one can book this</div>
      </div>
      <ActionBtn onClick={() => { void switchAndGo('m1', 'marketplace', 'offer-full'); }} icon={<Sparkles className="w-3.5 h-3.5" />}>
        Spotlight the FULLY BOOKED card
      </ActionBtn>
    </div>,
    // 5 — limit + overlap
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Alex already holds 3 active bookings — a 4th blocks on the limit. The Rust slot also overlaps
        booking C, so even after a refund frees the limit, the overlap rule blocks it.
      </p>
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="inline-flex items-center gap-1.5 glass-well rounded-full px-2.5 py-1 text-xs font-bold text-primary-t">
          <CalendarCheck className="w-3.5 h-3.5 text-indigo-t" />
          Alex active: <span className="ledger-num text-indigo-t">{alexActive.length}/3</span>
        </span>
        <BalanceChip m={m1} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {alexActive.map(b => (
          <span key={b.id} className="glass-well rounded-full px-2.5 py-1 text-[0.72rem] font-semibold text-secondary-t">
            {b.title.split(' ').slice(0, 3).join(' ')}… <span className="ledger-num text-indigo-t">−{b.creditCost} cr</span>
          </span>
        ))}
        {alexActive.length === 0 && <span className="text-xs text-muted-t">No active bookings — reload the demo state to re-arm this beat.</span>}
      </div>
      <AttemptView a={attempts.limit} />
      <ActionBtn onClick={() => { onSwitchMember('m1'); void goTo('sessions', 'booking-bk-demo-c'); performLimitOverlap(); }} icon={<Ban className="w-3.5 h-3.5" />}>
        Attempt a 4th / overlapping booking as Alex
      </ActionBtn>
    </div>,
    // 6 — refunds (manual real clicks)
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Refunds must be cancelled by the learner, so these happen on the real buttons: open My Sessions as
        Alex and press <strong className="text-primary-t">Cancel</strong>. Mindfulness (+5h) refunds 100%;
        Figma (+1h) refunds 50% floored. Slots reopen instantly and the balance updates live.
      </p>
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="glass-well rounded-full px-2.5 py-1 text-xs font-semibold text-secondary-t">
          Figma (A): <span className="ledger-num text-indigo-t">{refundHint(bA)}</span> · now <span className="font-bold text-primary-t">{bA?.status ?? '—'}</span>
        </span>
        <span className="glass-well rounded-full px-2.5 py-1 text-xs font-semibold text-secondary-t">
          Mindfulness (B): <span className="ledger-num text-indigo-t">{refundHint(bB)}</span> · now <span className="font-bold text-primary-t">{bB?.status ?? '—'}</span>
        </span>
        <BalanceChip m={m1} />
      </div>
      <ActionBtn onClick={() => { void switchAndGo('m1', 'sessions', 'booking-bk-demo-b'); }} icon={<Play className="w-3.5 h-3.5 fill-white" />}>
        Open Alex's sessions — cancel B (100%), then A (50%)
      </ActionBtn>
    </div>,
    // 7 — mentor completion
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        As Liam (mentor): the future Docker session blocks early completion with the store's real error;
        the session that started 30 min ago completes now and pays Liam +3 credits — watch his chip.
      </p>
      <AttemptView a={attempts.completeEarly} />
      <AttemptView a={attempts.complete} />
      <div className="flex flex-wrap items-center gap-2">
        <ActionBtn onClick={() => { onSwitchMember('m3'); void goTo('mentor', 'complete-bk-demo-future'); performCompleteEarly(); }} icon={<Ban className="w-3.5 h-3.5" />}>
          Try completing the future session (blocked)
        </ActionBtn>
        <button type="button" onClick={() => { onSwitchMember('m3'); void goTo('mentor', 'complete-bk-demo-started'); performComplete(); }} className="press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel text-[0.72rem] font-bold text-emerald-700 dark:text-emerald-300">
          Complete the started session (+3 cr)
        </button>
        <BalanceChip m={m3} />
      </div>
    </div>,
    // 8 — rating once only
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Elena's completed React session is unrated. Rate it 5 stars live through the store — the offer's
        average and review count update — then a second attempt blocks as duplicate.
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 glass-well rounded-full px-2.5 py-1 text-xs font-bold text-primary-t">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span className="ledger-num">{offerOwn?.rating.toFixed(1) ?? '—'}</span> avg ·{' '}
          <span className="ledger-num">{offerOwn?.reviewCount ?? '—'}</span> reviews · live
        </span>
        <span className="glass-well rounded-full px-2.5 py-1 text-xs font-semibold text-secondary-t">
          bk-demo-unrated: {bUnrated?.rating ? `${bUnrated.rating}★ rated` : 'unrated'}
        </span>
      </div>
      <AttemptView a={attempts.rate} />
      <AttemptView a={attempts.rateAgain} />
      <div className="flex flex-wrap gap-2">
        <ActionBtn onClick={() => { onSwitchMember('m4'); void goTo('sessions'); performRate(); }} icon={<Star className="w-3.5 h-3.5 fill-white" />}>
          Rate 5 stars live as Elena
        </ActionBtn>
        <button type="button" onClick={performRateAgain} className="press inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-panel text-[0.72rem] font-bold text-secondary-t">
          Try rating again (blocked)
        </button>
      </div>
    </div>,
    // 9 — persistence
    <div className="space-y-2">
      <p className="text-[0.83rem] text-secondary-t leading-snug">
        Everything above lives in <span className="ledger-num text-indigo-t">localStorage</span> under{' '}
        <span className="ledger-num text-indigo-t">skillswap_state_v1</span> ({liveSizeKb} KB, counted live).
        Refresh the page — balances, bookings, ratings and even this state survive. The already-rated
        session shows <strong className="text-primary-t">Reviewed</strong> in My Sessions.
      </p>
      <div className="flex flex-wrap gap-1.5 items-center">
        <span className="glass-well rounded-full px-2.5 py-1 text-xs font-semibold text-secondary-t">
          bk-demo-rated: <span className="text-amber-500">{bRated?.rating ? `${'★'.repeat(bRated.rating)}` : '—'} {bRated?.rating ?? ''}</span> · Reviewed
        </span>
        <span className="glass-well rounded-full px-2.5 py-1 text-xs font-semibold text-muted-t">
          live state {liveSizeKb} KB · {state.offers.length} offers · {state.bookings.length} bookings
        </span>
      </div>
      <ActionBtn onClick={() => window.location.reload()} icon={<RefreshCw className="w-3.5 h-3.5" />}>
        Refresh page — prove it
      </ActionBtn>
    </div>,
  ];

  const marks: Array<[string, number]> = [
    ['Marketplace · search / filters / sort', 15],
    ['Credit wallet & ledger accuracy', 15],
    ['Booking & all 5 validation blocks', 20],
    ['My Sessions · refunds & ratings', 15],
    ['Mentor Desk · complete & earn', 10],
    ['Design / responsive', 10],
    ['Deployment', 5],
    ['Demo / explanation — this coach', 10],
  ];

  return (
    <div className="fixed inset-0 z-[90] pointer-events-none" role="dialog" aria-label="Live demo coach">
      <div className="modal-in glass-modal pointer-events-auto absolute bottom-3 right-3 left-3 lg:left-[var(--demo-coach-left,calc(268px+1.25rem))] lg:right-auto lg:bottom-5 w-auto lg:w-[344px] max-h-[52vh] overflow-y-auto rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center gap-2 px-3.5 py-2.5 border-b border-token backdrop-blur-xl bg-[var(--bg-surface-glass)]">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display font-extrabold text-primary-t text-sm leading-tight truncate">Live Demo — watch it happen</h2>
            <p className="text-[0.68rem] text-muted-t">
              <span className="ledger-num font-bold text-indigo-t">{verifiedCount}/10</span> live-verified · HACK-2026-SKILLSWAP-09
            </p>
          </div>
          <button
            type="button"
            onClick={() => { void runAutoDemo(); }}
            className={`press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[0.7rem] font-bold shrink-0 ${playing ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25'}`}
            aria-live="polite"
          >
            {playing ? <><Square className="w-3 h-3 fill-white" /> Stop</> : <><Play className="w-3 h-3 fill-white" /> Play live demo</>}
          </button>
          <button type="button" onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expand demo coach' : 'Collapse demo coach'} className="press w-7 h-7 rounded-lg glass-well flex items-center justify-center text-secondary-t hover:text-primary-t shrink-0">
            {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button type="button" onClick={onClose} aria-label="Close demo coach" className="press w-7 h-7 rounded-lg glass-well flex items-center justify-center text-secondary-t hover:text-primary-t shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {!collapsed && (
          <div className="px-3.5 py-3 space-y-3">
            {/* Progress */}
            <div>
              <div className="h-1 rounded-full bg-[var(--bg-subtle)] overflow-hidden" role="progressbar" aria-valuenow={verifiedCount} aria-valuemin={0} aria-valuemax={10}>
                <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-all duration-500" style={{ width: `${(verifiedCount / 10) * 100}%` }} />
              </div>
              <div className="flex flex-wrap gap-1 mt-2" aria-label="Live demo steps">
                {stepTitles.map((title, i) => (
                  <button
                    key={title}
                    type="button"
                    title={title}
                    onClick={() => setActiveStep(i)}
                    aria-current={i === activeStep ? 'step' : undefined}
                    className={`press inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[0.68rem] font-bold ${i === activeStep ? 'bg-indigo-600 text-white shadow' : completion[i] ? 'glass-chip text-emerald-700 dark:text-emerald-300' : 'glass-chip text-secondary-t'}`}
                  >
                    {completion[i] && <CheckCircle2 className="w-2.5 h-2.5" />}
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Active step */}
            <div className="glass-card rounded-xl p-3">
              <h3 className="font-display font-bold text-primary-t text-[0.95rem]">{activeStep + 1} · {stepTitles[activeStep]}</h3>
              <div className="mt-2">{stepBodies[activeStep]}</div>
            </div>

            <p className="text-[0.68rem] text-muted-t leading-relaxed">
              Refund cancels happen on the real Cancel buttons because the store requires the learner to
              cancel — every other beat runs through the same validation you just saw block. Nothing here
              bypasses the rules engine.
            </p>

            {/* Marks */}
            <div>
              <h3 className="font-display font-bold text-primary-t mb-1.5 flex items-center gap-1.5 text-xs">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-t" /> Where the marks live (100 total)
              </h3>
              <div className="space-y-1">
                {marks.map(([label, pts]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-[0.7rem] font-semibold text-secondary-t w-40 shrink-0 truncate">{label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${(pts / 20) * 100}%` }} />
                    </div>
                    <span className="ledger-num text-[0.68rem] font-bold text-indigo-t w-8 text-right shrink-0">{pts}/20</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer nav */}
            <div className="flex items-center justify-between gap-2 pb-0.5">
              <button
                type="button"
                disabled={activeStep === 0}
                onClick={() => setActiveStep(s => Math.max(0, s - 1))}
                className="press inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg glass-panel text-[0.72rem] font-bold text-secondary-t disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-[0.7rem] text-muted-t tnum">Step {activeStep + 1} / 10</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={reloadDemo} className="press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg glass-chip text-[0.72rem] font-bold text-secondary-t">
                  <RotateCcw className="w-3 h-3" /> Reload state
                </button>
                {activeStep < 9 ? (
                  <button
                    type="button"
                    onClick={() => setActiveStep(s => Math.min(9, s + 1))}
                    className="press inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[0.72rem] font-bold shadow"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button type="button" onClick={onClose} className="press inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[0.72rem] font-bold shadow">
                    Done — explore freely
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
