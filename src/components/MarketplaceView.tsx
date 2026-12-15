import React, { useState, useMemo } from 'react';
import type { SkillOffer, Category, SkillLevel, Member } from '../types';
import {
  Search,
  Star,
  Clock,
  Coins
} from 'lucide-react';

const ChevronRight = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
  </svg>
);

interface MarketplaceViewProps {
  offers: SkillOffer[];
  currentMember: Member;
  onSelectOffer: (offer: SkillOffer) => void;
}

const CATEGORIES: Category[] = ['Tech', 'Design', 'AI & Data', 'Music', 'Languages', 'Wellness'];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  offers,
  currentMember,
  onSelectOffer
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'cost-asc' | 'cost-desc'>('rating');

  const filteredOffers = useMemo(() => {
    return offers.filter(offer => {
      const matchesSearch =
        offer.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        offer.mentorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        offer.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = selectedCategory === 'All' || offer.category === selectedCategory;
      const matchesLevel = selectedLevel === 'All' || offer.level === selectedLevel;

      return matchesSearch && matchesCategory && matchesLevel;
    }).sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'cost-asc') return a.creditCost - b.creditCost;
      if (sortBy === 'cost-desc') return b.creditCost - a.creditCost;
      return 0;
    });
  }, [offers, searchQuery, selectedCategory, selectedLevel, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 p-8 sm:p-12 border border-indigo-500/30 shadow-2xl">
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold tracking-wide uppercase">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Decentralized Peer Micro-Learning
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Teach what you know.<br />
            <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-violet-400 bg-clip-text text-transparent">
              Learn what you love.
            </span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Exchange skills with expert peers across technology, AI, design, and more. Use credits earned from teaching to master new horizons.
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">

          {/* Search Input */}
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search skills, mentors, or keywords..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Level Filter & Sort */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={selectedLevel}
              onChange={e => setSelectedLevel(e.target.value)}
              className="bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Levels</option>
              {LEVELS.map(lvl => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="rating">Top Rated</option>
              <option value="cost-asc">Credits: Low to High</option>
              <option value="cost-desc">Credits: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('All')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'All'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                : 'bg-slate-950/60 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-950/60 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Offers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOffers.map(offer => {
          const availableSlotsCount = offer.slots.filter(s => !s.isBooked).length;
          const isFullyBooked = availableSlotsCount === 0;
          const isOwnOffer = offer.mentorId === currentMember.id;

          return (
            <div
              key={offer.id}
              onClick={() => onSelectOffer(offer)}
              className="group relative bg-slate-900/60 hover:bg-slate-900/90 border border-slate-800 hover:border-indigo-500/50 rounded-3xl p-6 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">

                {/* Header: Category & Level */}
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-lg bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                    {offer.category}
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    offer.level === 'Beginner' ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30' :
                    offer.level === 'Intermediate' ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30' :
                    'bg-violet-950/60 text-violet-300 border border-violet-500/30'
                  }`}>
                    {offer.level}
                  </span>
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-2">
                  {offer.title}
                </h3>

                {/* Description */}
                <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                  {offer.description}
                </p>

                {/* Mentor Info */}
                <div className="flex items-center gap-3 pt-2 border-t border-slate-800/80">
                  <img
                    src={offer.mentorAvatar}
                    alt={offer.mentorName}
                    className="w-9 h-9 rounded-xl object-cover border border-slate-700"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{offer.mentorName}</p>
                    <div className="flex items-center gap-1 text-xs text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="font-bold">{offer.rating}</span>
                      <span className="text-slate-500">({offer.reviewCount})</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Footer: Duration, Cost, Availability */}
              <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    {offer.durationMinutes}m
                  </span>
                  <span className="flex items-center gap-1 font-bold text-cyan-400">
                    <Coins className="w-3.5 h-3.5" />
                    {offer.creditCost} Credits
                  </span>
                </div>

                <div>
                  {isFullyBooked ? (
                    <span className="px-2.5 py-1 rounded-lg bg-red-950/60 border border-red-500/30 text-red-400 text-[11px] font-semibold">
                      Fully Booked
                    </span>
                  ) : isOwnOffer ? (
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-[11px] font-semibold">
                      Your Offer
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
                      Book Slot <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {filteredOffers.length === 0 && (
        <div className="text-center py-20 bg-slate-900/40 border border-slate-800 rounded-3xl space-y-4">
          <svg className="w-12 h-12 text-slate-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <h3 className="text-lg font-bold text-white">No skill offers found</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Try adjusting your search criteria or category filters to explore available peer mentoring sessions.
          </p>
        </div>
      )}

    </div>
  );
};
