import React, { useMemo, useState } from 'react';
import type { SkillOffer, Category, SkillLevel, Member } from '../types';
import { Search, Star, SlidersHorizontal } from 'lucide-react';
import { avatarGradientFor, getInitials } from './SidebarLayout';
import { useNow } from '../hooks/useNow';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  currentMember: Member;
  onSelectOffer: (offer: SkillOffer) => void;
}

const CATEGORIES: Category[] = ['Tech', 'Design', 'AI & Data', 'Music', 'Languages', 'Wellness'];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

type SortBy = 'rating-desc' | 'rating-asc' | 'cost-asc' | 'cost-desc';

const levelBadge = (level: SkillLevel) => {
  switch (level) {
    case 'Beginner': return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    case 'Intermediate': return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
    case 'Advanced': return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20';
  }
};

const categoryAccent = (category: Category) => {
  switch (category) {
    case 'Tech': return 'from-indigo-500 to-blue-500';
    case 'Design': return 'from-violet-500 to-fuchsia-500';
    case 'AI & Data': return 'from-cyan-500 to-indigo-500';
    case 'Music': return 'from-amber-500 to-rose-500';
    case 'Languages': return 'from-emerald-500 to-teal-500';
    case 'Wellness': return 'from-teal-400 to-cyan-500';
  }
};

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({ offers, currentMember, onSelectOffer }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortBy>('rating-desc');

  const now = useNow();

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offers.filter(offer => {
      const matchesSearch =
        !q ||
        offer.title.toLowerCase().includes(q) ||
        offer.mentorName.toLowerCase().includes(q) ||
        offer.description.toLowerCase().includes(q) ||
        offer.category.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'All' || offer.category === selectedCategory;
      const matchesLevel = selectedLevel === 'All' || offer.level === selectedLevel;
      return matchesSearch && matchesCategory && matchesLevel;
    }).sort((a, b) => {
      switch (sortBy) {
        case 'rating-asc': return a.rating - b.rating;
        case 'cost-asc': return a.creditCost - b.creditCost;
        case 'cost-desc': return b.creditCost - a.creditCost;
        case 'rating-desc':
        default: return b.rating - a.rating;
      }
    });
  }, [offers, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const openSlotsOf = (o: SkillOffer) => o.slots.filter(s => !s.isBooked && new Date(s.startTime).getTime() >= now).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-primary-t font-extrabold text-xl">Browse peer offers</h2>
          <p className="text-muted-t text-sm mt-0.5">
            <span className="tnum">{filteredOffers.length}</span> of <span className="tnum">{offers.length}</span> offers • credits deducted on booking, mentors earn on completion
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1.5 rounded-full glass-chip text-indigo-t tnum">
          {currentMember.name} • {currentMember.credits} cr available
        </span>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-t pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search skills, mentors, categories..."
              aria-label="Search offers"
              className="w-full glass-well rounded-xl pl-10 pr-4 py-2.5 text-sm text-primary-t placeholder:text-muted-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-muted-t">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="sr-only">Level</span>
              <select
                value={selectedLevel}
                onChange={e => setSelectedLevel(e.target.value)}
                className="glass-well rounded-xl px-3 py-2.5 text-sm font-semibold text-secondary-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                aria-label="Filter by level"
              >
                <option value="All">All levels</option>
                {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as SortBy)}
              className="glass-well rounded-xl px-3 py-2.5 text-sm font-semibold text-secondary-t focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              aria-label="Sort offers"
            >
              <option value="rating-desc">Top rated</option>
              <option value="rating-asc">Lowest rated</option>
              <option value="cost-asc">Credits: low to high</option>
              <option value="cost-desc">Credits: high to low</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Category filter">
          {['All', ...CATEGORIES].map(cat => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`press px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-lg shadow-indigo-600/25'
                    : 'glass-chip text-secondary-t hover:text-primary-t'
                }`}
              >
                {cat === 'All' ? 'All categories' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      {filteredOffers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOffers.map(offer => {
            const open = openSlotsOf(offer);
            const isOwner = offer.mentorId === currentMember.id;
            const fullyBooked = open === 0;
            return (
              <article
                key={offer.id}
                data-demo={fullyBooked ? 'offer-full' : `offer-${offer.id}`}
                className={`glass-card rounded-2xl p-5 pt-6 flex flex-col relative overflow-hidden ${
                  fullyBooked ? 'opacity-75 saturate-50' : 'hover:-translate-y-0.5'
                }`}
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${categoryAccent(offer.category)} opacity-80`} />
                <div className="flex items-center gap-1.5 flex-wrap mb-3">
                  <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-t border border-indigo-500/20">
                    {offer.category}
                  </span>
                  <span className={`text-[0.7rem] font-bold px-2 py-0.5 rounded-full border ${levelBadge(offer.level)}`}>
                    {offer.level}
                  </span>
                  <span className={`ml-auto text-[0.7rem] font-bold px-2 py-0.5 rounded-full border tnum ${
                    fullyBooked
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                      : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                  }`}>
                    {fullyBooked ? 'FULLY BOOKED' : `${open} open ${open === 1 ? 'slot' : 'slots'}`}
                  </span>
                </div>

                <h3 className="text-primary-t font-bold text-[1.02rem] leading-snug">{offer.title}</h3>
                <p className="text-secondary-t text-[0.88rem] leading-relaxed mt-1.5 line-clamp-3 flex-1">{offer.description}</p>

                <div className="flex items-center gap-2.5 mt-4">
                  <span
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[0.7rem] font-bold shrink-0 shadow-sm"
                    style={{ background: avatarGradientFor(offer.mentorId) }}
                  >
                    {getInitials(offer.mentorName)}
                  </span>
                  <span className="text-sm font-semibold text-primary-t truncate">{offer.mentorName}</span>
                  {offer.reviewCount > 0 ? (
                    <span className="ml-auto flex items-center gap-1 text-sm font-bold text-amber-500 shrink-0 tnum">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      {offer.rating.toFixed(1)}
                      <span className="text-muted-t font-medium">({offer.reviewCount})</span>
                    </span>
                  ) : (
                    <span className="ml-auto text-[0.7rem] font-bold px-2 py-0.5 rounded-full glass-well text-muted-t shrink-0">New offer</span>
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
                  disabled={isOwner || fullyBooked}
                  onClick={() => onSelectOffer(offer)}
                  title={isOwner ? 'You cannot book your own skill offer' : fullyBooked ? 'No open slots' : undefined}
                  className={`press mt-4 w-full py-2.5 rounded-xl text-sm font-bold ${
                    isOwner || fullyBooked
                      ? 'glass-well text-muted-t cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40'
                  }`}
                >
                  {isOwner ? 'Your Offer' : fullyBooked ? 'Fully Booked' : 'Book Session'}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Search className="w-10 h-10 text-muted-t mx-auto mb-3" />
          <h3 className="text-primary-t font-bold">No offers match your filters</h3>
          <p className="text-muted-t text-sm mt-1 max-w-sm mx-auto">
            Try a different search term, category, or level — new peer offers are added from the Mentor Desk.
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); setSelectedLevel('All'); }}
            className="press mt-4 px-4 py-2 rounded-xl glass-chip text-indigo-t text-sm font-bold hover:border-indigo-400"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
};
