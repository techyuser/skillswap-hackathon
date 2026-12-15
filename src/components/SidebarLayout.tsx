import React, { useEffect, useState } from 'react';
import type { ActiveTab, Member } from '../types';
import { store } from '../services/store';
import { Home, Search, Wallet, Calendar, PenSquare, RotateCcw, Sun, Moon, Zap, X, CheckCircle2, Info, AlertTriangle, Play } from 'lucide-react';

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
  onOpenDemo?: () => void;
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
export const rollStorage = {
  get(): string {
    try { return localStorage.getItem(ROLL_STORAGE_KEY) ?? '260101002666'; } catch { return '260101002666'; }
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

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab, setActiveTab, currentMember, allMembers, onRefresh, children,
  offersCount, walletBalance, activeSessionsCount, mentorOffersCount,
  toast, onClearToast, onOpenDemo,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => themeStorage.get());
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rollNumber, setRollNumber] = useState<string>(() => rollStorage.get());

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
      if (e.key === ROLL_STORAGE_KEY) setRollNumber(e.newValue ?? '260101002666');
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
          {onOpenDemo && (
            <button
              type="button"
              onClick={onOpenDemo}
              title="Problem-statement demo — test everything at a glance"
              className="press w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-extrabold shadow-lg shadow-amber-600/30 hover:shadow-amber-600/50"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              Open Demo Guide
            </button>
          )}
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
            {onOpenDemo && (
              <button
                type="button"
                onClick={onOpenDemo}
                title="Problem-statement demo — test everything at a glance"
                className="press inline-flex items-center gap-1.5 px-3 md:px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-white text-[0.82rem] font-extrabold shadow-lg shadow-amber-600/30 hover:shadow-amber-600/50 animate-pulse hover:animate-none"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Demo Guide</span>
              </button>
            )}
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
              className="press hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 tnum"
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
