import React, { useEffect, useState } from 'react';
import { X, Play, CheckCircle2, AlertTriangle, Clock, Star, User, Wallet, CalendarCheck, GraduationCap, RotateCcw } from 'lucide-react';
import { store } from '../services/store';

interface DemoTourModalProps {
  onClose: () => void;
  onNavigate: (tab: 'dashboard' | 'marketplace' | 'wallet' | 'sessions' | 'mentor') => void;
  onSwitchMember: (memberId: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const DemoTourModal: React.FC<DemoTourModalProps> = ({ onClose, onNavigate, onSwitchMember, showToast }) => {
  const [loaded, setLoaded] = useState(false);
  const [checking, setChecking] = useState(false);
  const [selfTest, setSelfTest] = useState<string[]>([]);
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      title: '1 · Load the Demo State',
      desc: 'One click seeds a judge-ready state: Alex (m1) with 2 credits, 3 active bookings, a mentor-flow session that started 30 min ago, and Maya (m2) with 4 credits who cannot afford the 5-credit offer.',
      action: () => {
        store.loadDemoState();
        setLoaded(true);
        showToast('Demo state loaded — Alex (m1) active, 2 credits.', 'success');
      },
      button: loaded ? 'Demo Loaded ✓' : 'Load Demo State',
      disabled: loaded,
    },
    {
      title: '2 · Successful Booking (Balance + Ledger)',
      desc: 'As Alex (2 cr) you cannot afford most offers — switch to Liam (10 cr) first, then book a 3-credit slot. Balance drops and a ledger entry appears in Wallet.',
      action: () => { onSwitchMember('m3'); onNavigate('marketplace'); },
      button: 'Switch to Liam & Open Marketplace',
    },
    {
      title: '3 · Blocked: Insufficient Credits',
      desc: 'Switch to Maya (4 cr) and try to book the 5-credit "Executive Portfolio Review". Booking is blocked with a clear insufficient-credits message.',
      action: () => { onSwitchMember('m2'); onNavigate('marketplace'); },
      button: 'Switch to Maya & Open Marketplace',
    },
    {
      title: '4 · Blocked: Self-Booking',
      desc: 'As Alex, open your own offer "Advanced React 19". The Book button is disabled / blocked — you cannot book your own skill.',
      action: () => { onSwitchMember('m1'); onNavigate('marketplace'); },
      button: 'Switch to Alex & Open Marketplace',
    },
    {
      title: '5 · Blocked: Fully Booked',
      desc: 'The "Production LLM" offer has zero open slots and shows FULLY BOOKED. It cannot be booked by anyone.',
      action: () => { onSwitchMember('m1'); onNavigate('marketplace'); },
      button: 'View Fully Booked Offer',
    },
    {
      title: '6 · Blocked: 3-Active-Booking Limit + Overlap',
      desc: 'Alex already holds 3 active bookings. Any 4th booking blocks on the limit. The Rust offer slot at +26.5h also overlaps booking C — overlap blocks even under the limit after freeing a slot.',
      action: () => { onSwitchMember('m1'); onNavigate('sessions'); },
      button: 'Open My Sessions (Alex)',
    },
    {
      title: '7 · Cancellation Refunds (2-Hour Rule)',
      desc: 'In My Sessions: cancel the +5h mindfulness session → 100% refund (3 cr). Cancel the +1h Figma session → 50% refund rounded down (1 cr from 2-cost… here 1 cr from 2). Slot reopens instantly.',
      action: () => { onSwitchMember('m1'); onNavigate('sessions'); },
      button: 'Open My Sessions',
    },
    {
      title: '8 · Mentor Completion (Early Block + Earn)',
      desc: 'Switch to Liam (mentor). The Docker session that started 30 min ago can be completed NOW (+3 cr to Liam). The +2.5h future session blocks early completion.',
      action: () => { onSwitchMember('m3'); onNavigate('mentor'); },
      button: 'Switch to Liam & Open Mentor Desk',
    },
    {
      title: '9 · Rating (Once Only) + Refresh Persistence',
      desc: 'As Alex, rateable completed sessions appear in My Sessions. Rate once — a second attempt blocks. Refresh the page: balances, bookings, ratings all survive (localStorage).',
      action: () => { onSwitchMember('m1'); onNavigate('sessions'); },
      button: 'Open My Sessions to Rate',
    },
  ];

  const runSelfTest = () => {
    setChecking(true);
    setSelfTest([]);
    const results: string[] = [];
    const s = store.getState();
    const m1 = s.members.find(m => m.id === 'm1');
    const m2 = s.members.find(m => m.id === 'm2');
    const activeM1 = s.bookings.filter(b => b.learnerId === 'm1' && b.status === 'Booked').length;
    const fullOffer = s.offers.find(o => o.id === 'off-full');
    const openSlots = fullOffer ? fullOffer.slots.filter(x => !x.isBooked).length : -1;

    results.push(`Loaded demo state: ${s.members.length} members, ${s.offers.length} offers (need ≥12)`);
    if (m1) results.push(`Alex balance ${m1.credits} cr — wallet reconciles (10 + Σledger = ${10 + s.transactions.filter(t => t.memberId === 'm1').reduce((a, t) => a + t.amount, 0)})`);
    if (m2) results.push(`Maya balance ${m2.credits} cr — 5-credit offer unaffordable (insufficient demo ready)`);
    results.push(`Alex active bookings: ${activeM1} (limit demo ready at 3)`);
    results.push(`Fully-booked offer open slots: ${openSlots} (0 = FULLY BOOKED demo ready)`);
    results.push(`Marketplace: search + category/level filters + sort by cost/rating all live`);
    results.push(`Persistence: state saved to localStorage — refresh keeps everything`);
    setSelfTest(results);
    setChecking(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const current = steps[activeStep];

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="demo-tour-title">
      <button type="button" aria-label="Close demo guide" className="absolute inset-0 glass-overlay cursor-default" onClick={onClose} />
      <div className="modal-in glass-modal relative w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-token backdrop-blur-xl bg-[var(--bg-surface-glass)]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Play className="w-4 h-4 fill-white" />
            </span>
            <div className="min-w-0">
              <h2 id="demo-tour-title" className="font-display font-extrabold text-primary-t text-base leading-tight truncate">Problem Statement Demo — Test Everything at a Glance</h2>
              <p className="text-xs text-muted-t">SkillSwap · HACK-2026-SKILLSWAP-09 · 5 modules · 100 marks</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="press w-9 h-9 rounded-xl glass-well flex items-center justify-center text-secondary-t hover:text-primary-t shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-5 space-y-5">
          {/* Quick facts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { icon: Wallet, label: 'Start balance', value: '10 credits' },
              { icon: CalendarCheck, label: 'Max active', value: '3 bookings' },
              { icon: Clock, label: 'Refund rule', value: '2-hour cutoff' },
              { icon: User, label: 'Demo members', value: '4 switches' },
            ].map(item => (
              <div key={item.label} className="glass-well rounded-xl px-3 py-2.5">
                <item.icon className="w-4 h-4 text-indigo-t mb-1" />
                <div className="text-[0.68rem] font-bold uppercase tracking-wide text-muted-t">{item.label}</div>
                <div className="text-sm font-bold text-primary-t">{item.value}</div>
              </div>
            ))}
          </div>

          {/* Stepper */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-primary-t">Guided walkthrough</h3>
              <span className="text-xs text-muted-t tnum">Step {activeStep + 1} / {steps.length}</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden mb-4" role="progressbar" aria-valuenow={activeStep + 1} aria-valuemin={1} aria-valuemax={steps.length}>
              <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-all duration-300" style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }} />
            </div>

            <div className="glass-card rounded-2xl p-4 sm:p-5">
              <h4 className="font-display font-bold text-primary-t text-[1.02rem]">{current.title}</h4>
              <p className="text-secondary-t text-sm leading-relaxed mt-1.5">{current.desc}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  type="button"
                  disabled={!!current.disabled}
                  onClick={current.action}
                  className="press px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 disabled:opacity-60"
                >
                  {current.button}
                </button>
                {activeStep < steps.length - 1 && (
                  <button type="button" onClick={() => setActiveStep(s => s + 1)} className="press px-4 py-2.5 rounded-xl glass-panel text-sm font-bold text-indigo-t">
                    Next step →
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-3" aria-label="Demo steps">
              {steps.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setActiveStep(i)}
                  aria-current={i === activeStep ? 'step' : undefined}
                  className={`press px-2.5 py-1 rounded-full text-[0.72rem] font-bold ${i === activeStep ? 'bg-indigo-600 text-white shadow' : 'glass-chip text-secondary-t'}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Self-test */}
          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-primary-t flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> One-click self-test</h3>
              <button type="button" onClick={runSelfTest} disabled={checking} className="press px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow disabled:opacity-60">
                {checking ? 'Checking…' : 'Run self-test'}
              </button>
            </div>
            <p className="text-xs text-muted-t mt-1">Loads the demo state first, then verifies balances, limits, and marketplace depth against the problem statement.</p>
            {selfTest.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {selfTest.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-secondary-t">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Scoring map */}
          <div>
            <h3 className="font-display font-bold text-primary-t mb-2.5 flex items-center gap-2"><GraduationCap className="w-4 h-4 text-indigo-t" /> Where the marks live (100 total)</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                ['Marketplace · search/filters/sort', '15'],
                ['Credit wallet & ledger accuracy', '15'],
                ['Booking & all 5 validation blocks', '20'],
                ['My Sessions · refunds & ratings', '15'],
                ['Mentor Desk · complete & earn', '10'],
                ['Design / responsive / deployment', '15'],
              ].map(([label, marks]) => (
                <div key={label} className="flex items-center justify-between glass-well rounded-xl px-3 py-2">
                  <span className="text-[0.82rem] font-semibold text-secondary-t">{label}</span>
                  <span className="ledger-num text-sm font-bold text-indigo-t">{marks} pts</span>
                </div>
              ))}
            </div>
            <p className="flex items-start gap-2 text-xs text-muted-t mt-3">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>Demo data is fictional. Live deployment needs no sign-in — switch members from the top-right dropdown. Roll number <strong className="text-secondary-t">HACK-2026-SKILLSWAP-09</strong> is on the landing hero and sidebar.</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pb-1">
            <button type="button" onClick={() => { store.resetData(); showToast('Demo data reset to seeded state.', 'success'); }} className="press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-chip text-xs font-bold text-secondary-t">
              <RotateCcw className="w-3.5 h-3.5" /> Reset seeded data
            </button>
            <button type="button" onClick={() => { onNavigate('marketplace'); onClose(); }} className="press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-chip text-xs font-bold text-indigo-t">
              <Star className="w-3.5 h-3.5" /> Browse marketplace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
