import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ActiveTab, Member } from '../types';
import { store } from '../services/store';
import { Home, Search, Wallet, Calendar, PenSquare, RotateCcw, Sun, Moon, Zap, X, CheckCircle2, Info, AlertTriangle, Play, Square } from 'lucide-react';

export interface DemoStatus {
  /** 0-based index of the beat currently shown */
  step: number;
  /** e.g. 'Booked Spanish Conversation (−2 cr)' or 'Blocked: self-booking' */
  message: string;
  kind: 'running' | 'done' | 'waiting';
}

interface SidebarLayoutProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentMember: Member;
  allMembers: Member[];
  onRefresh: () => void;
  children: React.ReactNode;
  offersCount: number;
  walletBalance: number;
  activeSessionsCount: number;
  mentorOffersCount: number;
  toast?: { id: string; message: string; type: 'success' | 'error' | 'info' } | null;
  onClearToast?: () => void;
}

export const VIEW_META: Record<ActiveTab, { title: string; subtitle: string }> = {
  dashboard:   { title: 'Overview & Home', subtitle: 'Teach What You Know. Learn What You Love.' },
  marketplace: { title: 'Skill Marketplace', subtitle: 'Browse peer offers, filter by skill level, and book open slots.' },
  wallet:      { title: 'Credit Wallet', subtitle: 'Track earnings, bookings, refunds, and ledger integrity.' },
  sessions:    { title: 'My Sessions', subtitle: 'Manage upcoming, completed, and cancelled learning sessions.' },
  mentor:      { title: 'Mentor Desk', subtitle: 'Publish skill offers and mark started sessions completed.' },
};

export const themeStorage = {
  get(): 'light' | 'dark' {
    try { return localStorage.getItem('skillswap_theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  },
  set(t: 'light' | 'dark') {
    try { localStorage.setItem('skillswap_theme', t); } catch { /* ignore */ }
  },
};

/** Shared roll-number persistence — single source of truth for sidebar + dashboard. */
export const ROLL_STORAGE_KEY = 'skillswap_roll_number';
export const DEFAULT_ROLL_NUMBER = '2601030018';
export const rollStorage = {
  get(): string {
    try { return localStorage.getItem(ROLL_STORAGE_KEY) ?? DEFAULT_ROLL_NUMBER; } catch { return DEFAULT_ROLL_NUMBER; }
  },
  set(v: string) {
    try { localStorage.setItem(ROLL_STORAGE_KEY, v); } catch { /* ignore */ }
    try { window.dispatchEvent(new CustomEvent('skillswap:roll-changed', { detail: v })); } catch { /* ignore */ }
  },
};

export const getInitials = (name: string) =>
  name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();

const AVATAR_GRADIENTS: Record<string, string> = {
  m1: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
  m2: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
  m3: 'linear-gradient(135deg, #059669, #0891b2)',
  m4: 'linear-gradient(135deg, #d97706, #e11d48)',
};
export const avatarGradientFor = (id: string) => AVATAR_GRADIENTS[id] ?? 'linear-gradient(135deg, #4f46e5, #7c3aed)';

const NAV: Array<{ tab: ActiveTab; label: string; icon: React.ReactNode; mobileLabel: string }> = [
  { tab: 'dashboard', label: 'Overview & Home', icon: <Home className="w-[18px] h-[18px]" />, mobileLabel: 'Home' },
  { tab: 'marketplace', label: 'Skill Marketplace', icon: <Search className="w-[18px] h-[18px]" />, mobileLabel: 'Market' },
  { tab: 'wallet', label: 'Credit Wallet', icon: <Wallet className="w-[18px] h-[18px]" />, mobileLabel: 'Wallet' },
  { tab: 'sessions', label: 'My Sessions', icon: <Calendar className="w-[18px] h-[18px]" />, mobileLabel: 'Sessions' },
  { tab: 'mentor', label: 'Mentor Desk', icon: <PenSquare className="w-[18px] h-[18px]" />, mobileLabel: 'Mentor' },
];

/* ================= Live demo — top-bar status, no floating window =================
   One button in the status bar starts the tour. It performs the SAME real
   store calls the UI performs (booking, blocks, completion, rating) on the
   seeded demo state, switching members/pages and spot-lighting the real
   element. Progress is a single brief line next to the button. Refund
   cancels are the only manual beat: the store requires the learner to
   cancel, so the demo pauses there and waits for a real click.           */

const DEMO_TOTAL = 9;
const NAV_SETTLE_MS = 1100;
const STEP_BEAT_MS = 3400;

const demoWait = (ms: number) => new Promise<void>(r => window.setTimeout(r, ms));

const clearSpotlights = () => {
  document.querySelectorAll('.demo-spotlight').forEach(el => el.classList.remove('demo-spotlight'));
};

const spotlight = (testId: string): boolean => {
  clearSpotlights();
  const el = document.querySelector(`[data-demo="${testId}"]`);
  if (!el) return false;
  el.classList.add('demo-spotlight');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  return true;
};

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab, setActiveTab, currentMember, allMembers, onRefresh, children,
  offersCount, walletBalance, activeSessionsCount, mentorOffersCount,
  toast, onClearToast,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => themeStorage.get());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rollNumber, setRollNumber] = useState<string>(() => rollStorage.get());
  const [demoStatus, setDemoStatus] = useState<DemoStatus | null>(null);
  const demoRunRef = useRef(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    themeStorage.set(theme);
  }, [theme]);

  // Keep sidebar roll pill in sync with the dashboard hero card in real time.
  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      setRollNumber(typeof detail === 'string' && detail ? detail : rollStorage.get());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === ROLL_STORAGE_KEY) setRollNumber(e.newValue ?? DEFAULT_ROLL_NUMBER);
    };
    window.addEventListener('skillswap:roll-changed', onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('skillswap:roll-changed', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleMemberChange = (id: string) => {
    store.setCurrentMember(id);
    onRefresh();
    setMobileOpen(false);
  };

  const handleReset = () => {
    if (window.confirm('Reset all demo data to the original state? Your roll number is kept. This cannot be undone.')) {
      store.resetData();
      onRefresh();
    }
  };

  /* ---------------- Live demo runner (status-bar status, no window) ---------------- */

  const stopDemo = useCallback(() => {
    demoRunRef.current += 1;
    setDemoStatus(null);
    clearSpotlights();
  }, []);

  useEffect(() => () => { demoRunRef.current += 1; clearSpotlights(); }, []);

  const runDemo = useCallback(async () => {
    const runId = ++demoRunRef.current;
    const alive = () => demoRunRef.current === runId;
    const beat = async () => { await demoWait(STEP_BEAT_MS); return alive(); };

    const say = (step: number, message: string, kind: DemoStatus['kind'] = 'running') => {
      if (alive()) setDemoStatus({ step, message, kind });
    };

    const goTo = async (tab: ActiveTab, testId?: string) => {
      setActiveTab(tab);
      await demoWait(NAV_SETTLE_MS);
      if (!alive()) return;
      if (testId) spotlight(testId);
    };

    const switchTo = (memberId: string) => {
      store.setCurrentMember(memberId);
      onRefresh();
    };

    const firstOpenSlot = (offerId: string) => {
      const offer = store.getState().offers.find(o => o.id === offerId);
      const currentMs = Date.now();
      return offer?.slots.find(s => !s.isBooked && new Date(s.startTime).getTime() > currentMs) ?? null;
    };

    try {
      // 1 · Seeded live state — deterministic, so every number below is real
      store.loadDemoState();
      onRefresh();
      switchTo('m1');
      setActiveTab('dashboard');
      say(0, 'Demo state live — Aarav: 2 cr, 3 active bookings');
      if (!(await beat())) return;

      // 2 · Real booking (Arjun, 10 cr → books a 2-cr offer; ledger + pill update)
      switchTo('m3');
      await goTo('marketplace', 'offer-off-more-1');
      if (!alive()) return;
      {
        const live = store.getState();
        const currentMs = Date.now();
        const me = live.members.find(m => m.id === live.currentMemberId)!;
        const bookable = (o: typeof live.offers[number]) =>
          o.mentorId !== me.id && o.creditCost <= me.credits &&
          o.slots.some(s => !s.isBooked && new Date(s.startTime).getTime() > currentMs);
        const preferred = live.offers.find(o => o.id === 'off-more-1');
        const target = (preferred && bookable(preferred)) ? preferred : live.offers.find(bookable);
        const slot = target?.slots.find(s => !s.isBooked && new Date(s.startTime).getTime() > currentMs);
        if (!target || !slot) {
          say(1, 'No bookable offer for this member right now');
          if (!(await beat())) return;
        } else {
          const res = store.bookSession(target.id, slot.id);
          onRefresh();
          say(1, res.success
            ? `Booked “${target.title}” (−${target.creditCost} cr)`
            : `Booking blocked: ${res.error ?? 'failed'}`);
          if (!(await beat())) return;
        }
      }

      // 3 · Insufficient credits (Aarav m1 has 2 cr vs Dr. Ananya Iyer's 5-cr offer)
      switchTo('m1');
      await goTo('marketplace', 'offer-off-5cr');
      if (!alive()) return;
      {
        const slot = firstOpenSlot('off-5cr');
        const res = slot ? store.bookSession('off-5cr', slot.id) : { success: false, error: 'No open slot left on the 5-cr offer.' };
        say(2, res.success ? '5-cr booking unexpectedly succeeded' : (res.error ?? 'Blocked: insufficient credits'));
        if (!(await beat())) return;
      }

      // 4 · Self-booking (Aarav tries his own offer)
      switchTo('m1');
      await goTo('marketplace', 'offer-off-own');
      if (!alive()) return;
      {
        const slot = firstOpenSlot('off-own');
        const res = slot ? store.bookSession('off-own', slot.id) : { success: false, error: 'No open slot left on your own offer.' };
        say(3, res.success ? 'Self-booking unexpectedly succeeded' : 'Blocked: self-booking');
        if (!(await beat())) return;
      }

      // 5 · Fully booked offer has no open slot to book
      await goTo('marketplace', 'offer-full');
      if (!alive()) return;
      say(4, 'Fully booked — no open slots');
      if (!(await beat())) return;

      // 6 · 3-active limit / overlap (Aarav already has 3 active bookings)
      await goTo('sessions', 'booking-bk-demo-c');
      if (!alive()) return;
      {
        const slot = firstOpenSlot('off-overlap');
        const res = slot ? store.bookSession('off-overlap', slot.id) : { success: false, error: 'No open slot left on the overlap offer.' };
        say(5, res.success
          ? 'Booked after a refund freed a slot'
          : (res.error?.includes('limit') ? 'Blocked: 3 active bookings max' : 'Blocked: schedule overlap'));
        if (!(await beat())) return;
      }

      // 7 · Refund (100% >=2h) + Overlap block now that m1 has 2 active bookings
      await goTo('sessions', 'booking-bk-demo-b');
      if (!alive()) return;
      say(6, 'Cancelling bk-demo-b (5h away) → 100% refund...');
      await demoWait(1400);
      if (!alive()) return;
      {
        const cancelRes = store.cancelSession('bk-demo-b');
        onRefresh();
        say(6, cancelRes.success ? 'Refunded +3 cr (100%) — slot reopened' : (cancelRes.error ?? 'Cancel failed'));
        if (!(await beat())) return;
      }
      {
        const slot = firstOpenSlot('off-overlap');
        const overlapRes = slot ? store.bookSession('off-overlap', slot.id) : { success: false, error: 'No open slot.' };
        say(6, overlapRes.success ? 'Overlap unexpectedly allowed' : 'Blocked: schedule overlap with bk-demo-c');
        if (!(await beat())) return;
      }

      // 8 · Mentor completion: early block, then real completion
      switchTo('m3');
      await goTo('mentor', 'complete-bk-demo-future');
      if (!alive()) return;
      {
        const res = store.completeSession('bk-demo-future');
        say(7, res.success ? 'Completed unexpectedly early' : 'Blocked: session not started yet');
        if (!(await beat())) return;
      }
      spotlight('complete-bk-demo-started');
      say(7, 'Session started — mentor completing bk-demo-started...');
      await demoWait(1400);
      if (!alive()) return;
      {
        const res = store.completeSession('bk-demo-started');
        onRefresh();
        const arjun = store.getState().members.find(m => m.id === 'm3');
        say(7, res.success
          ? `Completed — Arjun +3 cr (${arjun?.credits ?? '?'} cr)`
          : `Completion failed: ${res.error ?? 'unknown'}`);
        if (!(await beat())) return;
      }

      // 9 · Rating: switch to Completed tab, rate once, block second
      switchTo('m4');
      await goTo('sessions');
      if (!alive()) return;
      {
        const completedTab = Array.from(document.querySelectorAll('[role="tab"]')).find(el =>
          el.textContent?.includes('Completed')
        ) as HTMLElement | undefined;
        completedTab?.click();
        await demoWait(350);
        if (!alive()) return;
        spotlight('booking-bk-demo-unrated');
        await demoWait(900);
        if (!alive()) return;

        const res = store.rateSession('bk-demo-unrated', 5, 'Live demo rating — clear, practical, excellent.');
        onRefresh();
        say(8, res.success ? 'Rated 5★ — offer average updated' : `Rating failed: ${res.error ?? 'unknown'}`);
        if (!(await beat())) return;
        const again = store.rateSession('bk-demo-unrated', 1, 'Second attempt');
        say(8, again.success ? 'Second rating unexpectedly allowed' : 'Blocked: one rating per session');
        if (!(await beat())) return;
      }

      // Done — wallet / persistence evidence
      await goTo('wallet');
      if (!alive()) return;
      say(8, 'Done — check Wallet, then refresh: it all persists', 'done');
    } catch {
      if (alive()) setDemoStatus({ step: 0, message: 'Demo stopped unexpectedly', kind: 'done' });
    }
  }, [onRefresh, setActiveTab]);

  const badgeFor = (tab: ActiveTab) => {
    switch (tab) {
      case 'marketplace': return { text: String(offersCount), accent: false };
      case 'wallet': return { text: `${walletBalance} cr`, accent: true };
      case 'sessions': return { text: String(activeSessionsCount), accent: false };
      case 'mentor': return { text: String(mentorOffersCount), accent: false };
      default: return null;
    }
  };

  const meta = VIEW_META[activeTab];

  return (
    <div className="min-h-screen bg-app flex relative">
      {/* Ambient aurora light showing through the glass */}
      <div className="aurora-bg" aria-hidden="true" />

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button aria-label="Close menu" className="fixed inset-0 glass-overlay z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* ============ SIDEBAR ============ */}
      <aside
        className={`glass-panel fixed lg:sticky top-0 left-0 z-50 h-screen w-[268px] shrink-0 flex flex-col rounded-none border-y-0 border-l-0 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Main Navigation"
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-token">
          <button className="flex items-center gap-3 text-left press" onClick={() => { setActiveTab('dashboard'); setMobileOpen(false); }}>
            <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white inline-flex items-center justify-center shadow-lg shadow-indigo-600/30 shrink-0">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17 3l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><path d="M7 21l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
              </svg>
            </span>
            <span className="flex flex-col">
              <strong className="text-[1.08rem] font-extrabold tracking-tight text-primary-t leading-tight">SkillSwap</strong>
              <small className="text-[0.72rem] text-muted-t font-medium">Peer Time-Credit Network</small>
            </span>
          </button>
          <button type="button" className="lg:hidden" aria-label="Close navigation menu" onClick={() => setMobileOpen(false)}>
            <X className="w-5 h-5 text-muted-t" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 flex flex-col gap-1.5" aria-label="Primary">
          {NAV.map(item => {
            const badge = badgeFor(item.tab);
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => { setActiveTab(item.tab); setMobileOpen(false); }}
                aria-current={active ? 'page' : undefined}
                className={`press w-full flex items-center gap-3 px-3.5 py-[11px] rounded-xl text-[0.92rem] text-left border ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600/15 to-violet-600/10 text-indigo-t font-semibold border-indigo-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_4px_14px_-4px_rgba(79,70,229,0.35)] backdrop-blur-md'
                    : 'text-secondary-t font-medium border-transparent hover:bg-[var(--bg-subtle-glass)] hover:text-primary-t hover:shadow-[0_2px_10px_-2px_rgba(15,23,42,0.12)]'
                }`}
              >
                <span className="inline-flex shrink-0">{item.icon}</span>
                <span>{item.label}</span>
                {badge && (
                  <span className={`ml-auto tnum text-[0.74rem] font-semibold px-2 py-0.5 rounded-full glass-chip ${badge.accent ? 'text-indigo-t' : 'text-secondary-t'}`}>
                    {badge.text}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-token flex flex-col gap-2.5">
          <div className="glass-well rounded-xl px-3 py-2.5 flex flex-col gap-0.5" title="Synced with your Dashboard roll card">
            <span className="text-[0.7rem] uppercase tracking-wide text-muted-t font-semibold">Student Roll No.</span>
            <strong className="ledger-num text-[0.92rem] text-indigo-t font-bold break-all">{rollNumber}</strong>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="press w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold text-secondary-t border border-transparent hover:bg-[var(--bg-subtle-glass)] hover:text-primary-t"
          >
            <RotateCcw className="w-[15px] h-[15px]" />
            Reset Demo Data
          </button>
        </div>
      </aside>

      {/* ============ MAIN AREA ============ */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="glass-panel sticky top-0 z-30 h-[74px] rounded-none border-x-0 border-t-0 px-5 lg:px-7 flex items-center justify-between gap-4 shadow-none">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" className="lg:hidden shrink-0" aria-label="Open navigation menu" onClick={() => setMobileOpen(true)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-secondary-t"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-primary-t truncate leading-tight">{meta.title}</h1>
              <p className="text-xs text-muted-t truncate hidden sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live demo: one start button + one-line status in the status bar */}
            <div className="flex items-center gap-2 min-w-0">
              {demoStatus ? (
                <button
                  type="button"
                  onClick={stopDemo}
                  title="Stop the live demo"
                  className="press inline-flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-full bg-red-500 text-white text-[0.82rem] font-extrabold shadow-lg shadow-red-500/30 shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => { void runDemo(); }}
                  title="Run the live problem-statement demo on this site"
                  className="press inline-flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white text-[0.82rem] font-extrabold shadow-lg shadow-amber-600/30 hover:shadow-amber-600/50 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Start demo</span>
                </button>
              )}
              {demoStatus && (
                <span
                  className={`hidden md:inline-flex items-center gap-2 max-w-[300px] px-3 py-1.5 rounded-full glass-well truncate text-[0.76rem] font-semibold ${demoStatus.kind === 'done' ? 'text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : demoStatus.kind === 'waiting' ? 'text-amber-700 dark:text-amber-300 border-amber-500/30' : 'text-secondary-t'}`}
                  role="status"
                  aria-live="polite"
                  title={`${demoStatus.step + 1}/${DEMO_TOTAL} · ${demoStatus.message}`}
                >
                  {demoStatus.kind !== 'done' && (
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${demoStatus.kind === 'waiting' ? 'bg-amber-500 animate-pulse' : 'bg-indigo-500 animate-pulse'}`} aria-hidden="true" />
                  )}
                  <span className="ledger-num font-bold shrink-0">{demoStatus.step + 1}/{DEMO_TOTAL}</span>
                  <span className="truncate">{demoStatus.message}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="press w-10 h-10 rounded-xl glass-well flex items-center justify-center text-secondary-t hover:text-primary-t"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              title="View Credit Wallet"
              className="press sheen hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 tnum"
            >
              <Zap className="w-4 h-4" />
              {walletBalance} {walletBalance === 1 ? 'Credit' : 'Credits'}
            </button>

            <div className="flex items-center gap-2 glass-well rounded-full pl-1 pr-2.5 py-1">
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[0.72rem] font-bold shrink-0"
                style={{ background: avatarGradientFor(currentMember.id) }}
              >
                {getInitials(currentMember.name)}
              </span>
              <div className="relative hidden md:flex items-center">
                <label htmlFor="member-switcher" className="sr-only">Active Demo Member</label>
                <select
                  id="member-switcher"
                  className="member-select"
                  aria-label="Switch Demo Member"
                  value={currentMember.id}
                  onChange={e => handleMemberChange(e.target.value)}
                >
                  {allMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.credits} cr)</option>
                  ))}
                </select>
                <svg className="pointer-events-none absolute right-0.5 w-3.5 h-3.5 text-muted-t" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9" /></svg>
              </div>
              <span className="md:hidden text-xs font-bold text-primary-t max-w-[110px] truncate">{currentMember.name} ({currentMember.credits} cr)</span>
            </div>
          </div>
        </header>

        {demoStatus && (
          <div className="md:hidden px-4 py-2 border-b border-token glass-panel flex items-center gap-2 text-xs font-semibold" role="status" aria-live="polite">
            {demoStatus.kind !== 'done' && (
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse shrink-0" aria-hidden="true" />
            )}
            <span className="ledger-num font-bold text-indigo-t shrink-0">{demoStatus.step + 1}/{DEMO_TOTAL}</span>
            <span className="truncate text-secondary-t">{demoStatus.message}</span>
          </div>
        )}

        <main className="flex-1 px-5 lg:px-8 py-6 lg:py-8 pb-28 lg:pb-10 w-full max-w-[1400px] mx-auto" tabIndex={-1}>
          {children}
        </main>
      </div>

      {/* ============ MOBILE BOTTOM NAV ============ */}
      <nav className="glass-panel fixed bottom-0 inset-x-0 z-40 lg:hidden rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)]" aria-label="Quick Navigation">
        <div className="grid grid-cols-5">
          {NAV.map(item => {
            const active = activeTab === item.tab;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => { setActiveTab(item.tab); setMobileOpen(false); }}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${active ? 'text-indigo-t' : 'text-muted-t'}`}
              >
                <span className={active ? 'bg-indigo-500/15 rounded-lg px-2.5 py-0.5 backdrop-blur-md' : 'px-2.5 py-0.5'}>{item.icon}</span>
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ============ TOAST ============ */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-[60] max-w-sm toast-in" role="status" aria-live="polite">
          <div className={`glass-panel flex items-start gap-2.5 px-4 py-3 rounded-2xl shadow-2xl text-sm font-medium ${
            toast.type === 'success' ? 'border-emerald-500/30 text-emerald-800 dark:text-emerald-200' :
            toast.type === 'error' ? 'border-red-500/30 text-red-800 dark:text-red-200' :
            'border-blue-500/30 text-blue-800 dark:text-blue-200'
          }`}>
            {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> :
             toast.type === 'error' ? <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> :
             <Info className="w-4 h-4 mt-0.5 shrink-0" />}
            <span className="flex-1">{toast.message}</span>
            {onClearToast && (
              <button type="button" aria-label="Dismiss notification" onClick={onClearToast} className="shrink-0 opacity-60 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
