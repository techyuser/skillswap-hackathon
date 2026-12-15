import React, { useState } from 'react';
import type { ActiveTab, Member } from '../types';
import { store } from '../services/store';
import {
  Sparkles,
  Wallet,
  BookOpen,
  Calendar,
  RotateCcw,
  ChevronDown,
  GraduationCap,
  LayoutDashboard
} from 'lucide-react';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentMember: Member;
  allMembers: Member[];
  onRefresh: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentMember,
  allMembers,
  onRefresh
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleMemberChange = (id: string) => {
    store.setCurrentMember(id);
    setIsDropdownOpen(false);
    onRefresh();
  };

  const handleReset = () => {
    if (window.confirm('Reset all demo data and transactions to initial state?')) {
      store.resetData();
      onRefresh();
    }
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-indigo-500/20 shadow-2xl shadow-indigo-950/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

        {/* Brand & Roll Number */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('marketplace')}>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/30 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight bg-gradient-to-r from-white via-indigo-200 to-cyan-300 bg-clip-text text-transparent">
                  SkillSwap
                </span>
                <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                  HACK-2026-SKILLSWAP-09
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">Teach what you know. Learn what you love.</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 p-1.5 rounded-2xl border border-slate-800/80 shadow-inner">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>

          <button
            onClick={() => setActiveTab('marketplace')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
              activeTab === 'marketplace'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Marketplace
          </button>

          <button
            onClick={() => setActiveTab('wallet')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
              activeTab === 'wallet'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Wallet className="w-4 h-4" />
            Wallet & Ledger
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
              activeTab === 'sessions'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <Calendar className="w-4 h-4" />
            My Sessions
          </button>

          <button
            onClick={() => setActiveTab('mentor')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
              activeTab === 'mentor'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Mentor Desk
          </button>
        </nav>

        {/* Member Switcher & Actions */}
        <div className="flex items-center gap-3">

          {/* Credit Balance Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-950/60 border border-indigo-500/30 shadow-inner">
            <Wallet className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-bold text-cyan-300">{currentMember.credits} Credits</span>
          </div>

          {/* Member Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2.5 p-1.5 sm:pr-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 transition-all shadow-md group"
            >
              <img
                src={currentMember.avatar}
                alt={currentMember.name}
                className="w-8 h-8 rounded-lg object-cover border border-indigo-500/30 group-hover:scale-105 transition-transform"
              />
              <div className="text-left hidden lg:block">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  {currentMember.name}
                </div>
                <div className="text-[10px] text-slate-400 truncate max-w-[100px]">{currentMember.role}</div>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-indigo-500/30 rounded-2xl shadow-2xl shadow-indigo-950/80 py-2 z-50 backdrop-blur-2xl">
                <div className="px-4 py-2 border-b border-slate-800">
                  <p className="text-xs font-semibold text-slate-400">Switch Demo Persona</p>
                  <p className="text-[11px] text-indigo-400">Active member changes app state instantly.</p>
                </div>
                <div className="max-h-64 overflow-y-auto py-1">
                  {allMembers.map(member => (
                    <button
                      key={member.id}
                      onClick={() => handleMemberChange(member.id)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-indigo-950/50 ${
                        member.id === currentMember.id ? 'bg-indigo-900/30 border-l-2 border-cyan-400' : ''
                      }`}
                    >
                      <img src={member.avatar} alt={member.name} className="w-9 h-9 rounded-xl object-cover border border-slate-700" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-white truncate">{member.name}</div>
                        <div className="text-xs text-slate-400 truncate">{member.role}</div>
                      </div>
                      <div className="text-xs font-semibold text-cyan-400 bg-cyan-950/50 px-2 py-0.5 rounded-md border border-cyan-500/20">
                        {member.credits} cr
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reset Demo Data Button */}
          <button
            onClick={handleReset}
            title="Reset Demo Data"
            className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-400 hover:text-white hover:border-red-500/40 transition-all shadow-md group"
          >
            <RotateCcw className="w-4 h-4 group-hover:-rotate-90 transition-transform" />
          </button>
        </div>

      </div>

      {/* Mobile Nav Bar */}
      <div className="md:hidden flex items-center justify-around bg-slate-900/90 border-t border-slate-800 py-2 px-4">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center gap-1 text-xs font-medium ${
            activeTab === 'dashboard' ? 'text-cyan-400' : 'text-slate-400'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab('marketplace')}
          className={`flex flex-col items-center gap-1 text-xs font-medium ${
            activeTab === 'marketplace' ? 'text-cyan-400' : 'text-slate-400'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          Marketplace
        </button>
        <button
          onClick={() => setActiveTab('wallet')}
          className={`flex flex-col items-center gap-1 text-xs font-medium ${
            activeTab === 'wallet' ? 'text-cyan-400' : 'text-slate-400'
          }`}
        >
          <Wallet className="w-5 h-5" />
          Wallet
        </button>
        <button
          onClick={() => setActiveTab('sessions')}
          className={`flex flex-col items-center gap-1 text-xs font-medium ${
            activeTab === 'sessions' ? 'text-cyan-400' : 'text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          Sessions
        </button>
        <button
          onClick={() => setActiveTab('mentor')}
          className={`flex flex-col items-center gap-1 text-xs font-medium ${
            activeTab === 'mentor' ? 'text-cyan-400' : 'text-slate-400'
          }`}
        >
          <GraduationCap className="w-5 h-5" />
          Mentor
        </button>
      </div>
    </header>
  );
};
