import React, { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

const SPLASH_KEY = 'skillswap_splash_seen';

interface SplashOverlayProps {
  rollNumber: string;
}

export const SplashOverlay: React.FC<SplashOverlayProps> = ({ rollNumber }) => {
  const [shouldShow] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [exiting, setExiting] = useState(false);
  const [unmounted, setUnmounted] = useState(!shouldShow);

  const dismiss = () => {
    if (exiting) return;
    setExiting(true);
    try {
      sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      /* ignore */
    }
    window.setTimeout(() => {
      setUnmounted(true);
    }, 520);
  };

  useEffect(() => {
    if (!shouldShow) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const autoTimer = window.setTimeout(() => {
      setExiting(true);
      try {
        sessionStorage.setItem(SPLASH_KEY, '1');
      } catch {
        /* ignore */
      }
      window.setTimeout(() => setUnmounted(true), reduced ? 50 : 520);
    }, reduced ? 700 : 2100);

    return () => window.clearTimeout(autoTimer);
  }, [shouldShow]);

  if (unmounted) return null;

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center px-6 overflow-hidden transition-all duration-500 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(65% 55% at 20% 15%, rgba(99, 102, 241, 0.34) 0%, transparent 65%), radial-gradient(55% 50% at 85% 80%, rgba(124, 58, 237, 0.32) 0%, transparent 65%), radial-gradient(45% 45% at 55% 45%, rgba(6, 182, 212, 0.16) 0%, transparent 60%), #060812',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to SkillSwap"
    >
      {/* Subtle animated grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(165, 180, 252, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(165, 180, 252, 0.08) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(circle at center, #000 15%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at center, #000 15%, transparent 72%)',
        }}
      />

      {/* Center showcase */}
      <div className="relative z-10 max-w-md w-full text-center flex flex-col items-center">
        {/* Orbital logo mark */}
        <div className="relative w-24 h-24 flex items-center justify-center splash-logo-in">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-indigo-400/35 splash-orbit"
          />
          <span
            aria-hidden="true"
            className="absolute -inset-2.5 rounded-full border border-violet-400/20 splash-orbit-reverse"
          />
          <span className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-purple-700 text-white flex items-center justify-center shadow-[0_16px_45px_rgba(99,102,241,0.55)] border border-white/25">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17 3l4 4-4 4" />
              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
              <path d="M7 21l-4-4 4-4" />
              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
          </span>
        </div>

        {/* Badge */}
        <div className="mt-7 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-200 splash-up-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          Peer Time-Credit Exchange
        </div>

        {/* Title */}
        <h1 className="mt-4 font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white splash-up-2">
          Skill<span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">Swap</span>
        </h1>

        <p className="mt-2.5 text-sm sm:text-base text-indigo-100/80 font-medium splash-up-3">
          Teach What You Know. Learn What You Love.
        </p>

        {/* Progress bar */}
        <div className="mt-7 w-48 h-1 rounded-full bg-white/10 overflow-hidden splash-up-3" aria-hidden="true">
          <div className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-300 splash-progress" />
        </div>

        {/* Roll number & instant enter */}
        <div className="mt-6 flex flex-col items-center gap-3 splash-up-4">
          <span className="text-[11px] font-mono tracking-[0.16em] uppercase text-indigo-200/75">
            Roll No. {rollNumber}
          </span>
          <button
            type="button"
            onClick={dismiss}
            className="press inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold backdrop-blur-md transition-colors"
          >
            Enter SkillSwap
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
