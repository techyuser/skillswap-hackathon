import React, { useMemo, useState } from 'react';
import type { Member, SkillOffer, Booking, CreditTransaction, Category, SkillLevel } from '../types';
import { store } from '../services/store';
import {
  Sparkles,
  Calendar,
  Coins,
  Star,
  TrendingUp,
  BookOpen,
  Clock,
  Wallet,
  GraduationCap,
  Target,
  Award,
  Users
} from 'lucide-react';
import { Robot3DScene } from './Robot3DScene';
import { AiRobotMentor } from './AiRobotMentor';

interface DashboardViewProps {
  currentMember: Member;
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: CreditTransaction[];
}

const CATEGORY_ICONS: Record<Category, React.ReactNode> = {
  'Tech': <GraduationCap className="w-4 h-4" />,
  'Design': <Sparkles className="w-4 h-4" />,
  'AI & Data': <TrendingUp className="w-4 h-4" />,
  'Music': <Award className="w-4 h-4" />,
  'Languages': <BookOpen className="w-4 h-4" />,
  'Wellness': <Target className="w-4 h-4" />,
};

const LEVEL_COLORS: Record<SkillLevel, string> = {
  'Beginner': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Intermediate': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Advanced': 'bg-red-500/20 text-red-400 border-red-500/30',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentMember,
  offers,
  bookings,
  transactions
}) => {
  const [now] = useState(() => Date.now());
  // Upcoming sessions (next 7 days, booked by current member as learner)
  const upcomingSessions = useMemo(() => {
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    return bookings
      .filter(b => b.learnerId === currentMember.id && b.status === 'Booked')
      .filter(b => {
        const startTime = new Date(b.startTime).getTime();
        return startTime > now && startTime < now + sevenDays;
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 3);
  }, [bookings, currentMember.id, now]);

  // Recent transactions (last 5)
  const recentTransactions = useMemo(() => {
    return transactions
      .filter(t => t.memberId === currentMember.id)
      .slice(0, 5);
  }, [transactions, currentMember.id]);

  // Recommended skills (offers not by current member, not booked, high rating)
  const recommendedSkills = useMemo(() => {
    const myOfferIds = new Set(offers.filter(o => o.mentorId === currentMember.id).map(o => o.id));
    const myBookingOfferIds = new Set(bookings.filter(b => b.learnerId === currentMember.id && b.status !== 'Cancelled').map(b => b.offerId));

    return offers
      .filter(o => !myOfferIds.has(o.id) && !myBookingOfferIds.has(o.id) && o.slots.some(s => !s.isBooked))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);
  }, [offers, bookings, currentMember.id]);

  // Stats
  const totalEarned = transactions
    .filter(t => t.memberId === currentMember.id && t.type === 'earning')
    .reduce((sum, t) => sum + t.amount, 0);

  const activeBookingsCount = bookings.filter(b => b.learnerId === currentMember.id && b.status === 'Booked').length;
  const completedSessionsCount = bookings.filter(b => b.learnerId === currentMember.id && b.status === 'Completed').length;

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTxIcon = (type: string) => {
    switch (type) {
      case 'booking': return <Wallet className="w-4 h-4 text-red-400" />;
      case 'refund': return <Wallet className="w-4 h-4 text-emerald-400" />;
      case 'earning': return <Wallet className="w-4 h-4 text-cyan-400" />;
      default: return <Wallet className="w-4 h-4 text-slate-400" />;
    }
  };

  const getTxColor = (type: string) => {
    switch (type) {
      case 'booking': return 'text-red-400';
      case 'refund': return 'text-emerald-400';
      case 'earning': return 'text-cyan-400';
      default: return 'text-slate-400';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Welcome Section — 3D Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-white/[0.03] backdrop-blur-md p-8 sm:p-10 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
        <div className="absolute -right-32 -top-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-32 -bottom-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-cyan-300 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-3 h-3" />
              Welcome back, {currentMember.name.split(' ')[0]}!
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight leading-[1.05]">
              Learn. Teach.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-violet-200 to-cyan-300">Grow 3-dimensionally.</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              SkillSwap is your peer micro-learning exchange. Spend credits to book live sessions, teach your expertise to earn, and track every transaction in the wallet ledger.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <span className="px-4 py-2 rounded-full bg-indigo-600 text-white text-sm font-bold shadow-lg shadow-indigo-600/30">
                {currentMember.credits} credits available
              </span>
              <span className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-slate-200 text-sm font-medium">
                {currentMember.role}
              </span>
            </div>
            <div className="flex items-center gap-4 pt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-indigo-400" /> {offers.length} live offers</span>
              <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-cyan-400" /> Peer-to-peer</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600/20 via-transparent to-cyan-500/20 rounded-2xl blur-xl" />
            <div className="relative bg-slate-950/60 border border-white/10 rounded-2xl p-2">
              <Robot3DScene />
              <p className="text-center text-[11px] font-mono text-slate-500 pb-2">3D ROBOT UNIT — Move mouse to rotate</p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive AI Robot Mentor */}
      <AiRobotMentor currentMember={currentMember} offers={offers} />

      {/* Stats Grid */}
      <div
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <StatCard
          label="Available Credits"
          value={currentMember.credits}
          icon={<Coins className="w-6 h-6 text-cyan-400" />}
          trend="+0 this week"
          trendColor="text-slate-400"
          className="bg-gradient-to-br from-indigo-950/50 to-violet-950/50 border-indigo-500/30"
        />
        <StatCard
          label="Active Sessions"
          value={activeBookingsCount}
          icon={<Calendar className="w-6 h-6 text-indigo-400" />}
          trend={activeBookingsCount >= 3 ? "Max reached" : `${3 - activeBookingsCount} slots left`}
          trendColor={activeBookingsCount >= 3 ? "text-amber-400" : "text-emerald-400"}
          className="bg-gradient-to-br from-indigo-950/50 to-violet-950/50 border-indigo-500/30"
        />
        <StatCard
          label="Completed"
          value={completedSessionsCount}
          icon={<Award className="w-6 h-6 text-emerald-400" />}
          trend={totalEarned > 0 ? `+${totalEarned} earned` : "Start learning"}
          trendColor={totalEarned > 0 ? "text-emerald-400" : "text-slate-400"}
          className="bg-gradient-to-br from-emerald-950/30 to-emerald-900/20 border-emerald-500/30"
        />
        <StatCard
          label="Skills Offered"
          value={currentMember.skillsOfferedCount}
          icon={<GraduationCap className="w-6 h-6 text-violet-400" />}
          trend={currentMember.skillsOfferedCount > 0 ? "Active mentor" : "Become a mentor"}
          trendColor={currentMember.skillsOfferedCount > 0 ? "text-violet-400" : "text-slate-400"}
          className="bg-gradient-to-br from-violet-950/50 to-purple-950/50 border-violet-500/30"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Upcoming Sessions & Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Sessions */}
          <div
            className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Upcoming Sessions</h3>
                  <p className="text-xs text-slate-400">Next 7 days</p>
                </div>
              </div>
            </div>

            {upcomingSessions.length > 0 ? (
              <div className="space-y-3">
                {upcomingSessions.map((booking) => (
                  <div
                    key={booking.id}
                    className="bg-slate-950/50 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:border-indigo-500/30 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-14 h-14 rounded-xl bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white truncate">{booking.title}</h4>
                        <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(booking.startTime)}
                          </span>
                          <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                            <Coins className="w-3.5 h-3.5" />
                            {booking.creditCost} credits
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-950 text-indigo-300 text-xs font-bold border border-indigo-500/30">
                        Booked
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400 mb-2">No upcoming sessions</p>
                <p className="text-xs text-slate-500 mb-4">Book a session to see it here</p>
                <button
                  onClick={() => store.subscribe(() => {})} // placeholder - nav handled by parent
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  Browse Marketplace
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div
            className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-violet-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Quick Actions</h3>
                <p className="text-xs text-slate-400">Common tasks</p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <QuickActionButton
                icon={<BookOpen className="w-5 h-5" />}
                label="Browse Skills"
                description="Find new sessions"
                color="from-indigo-600 to-violet-600"
                onClick={() => {}}
              />
              <QuickActionButton
                icon={<Wallet className="w-5 h-5" />}
                label="View Wallet"
                description="Check balance & ledger"
                color="from-cyan-600 to-blue-600"
                onClick={() => {}}
              />
              <QuickActionButton
                icon={<Calendar className="w-5 h-5" />}
                label="My Sessions"
                description="Manage bookings"
                color="from-emerald-600 to-teal-600"
                onClick={() => {}}
              />
              <QuickActionButton
                icon={<GraduationCap className="w-5 h-5" />}
                label="Mentor Desk"
                description="Create offers"
                color="from-violet-600 to-purple-600"
                onClick={() => {}}
              />
            </div>
          </div>
        </div>

        {/* Right Column - Recommended & Recent Activity */}
        <div className="space-y-6">
          {/* Recommended Skills */}
          <div
            className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Target className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Recommended for You</h3>
                <p className="text-xs text-slate-400">Based on your interests</p>
              </div>
            </div>

            {recommendedSkills.length > 0 ? (
              <div className="space-y-3">
                {recommendedSkills.map((offer) => (
                  <div
                    key={offer.id}
                    className="bg-slate-950/50 border border-slate-800 rounded-2xl p-4 hover:border-emerald-500/30 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                        {CATEGORY_ICONS[offer.category]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-bold text-white truncate group-hover:text-cyan-400 transition-colors">{offer.title}</h4>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${LEVEL_COLORS[offer.level]}`}>
                            {offer.level}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400" />
                            {offer.rating.toFixed(1)}
                          </span>
                          <span className="flex items-center gap-1 text-cyan-400 font-semibold">
                            <Coins className="w-3 h-3" />
                            {offer.creditCost} cr
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {offer.durationMinutes}min
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Target className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">No recommendations yet</p>
                <p className="text-xs text-slate-500">Browse marketplace to discover skills</p>
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div
            className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Recent Activity</h3>
                <p className="text-xs text-slate-400">Last 5 transactions</p>
              </div>
            </div>

            {recentTransactions.length > 0 ? (
              <div className="space-y-2">
                {recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center">
                        {getTxIcon(tx.type)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white truncate max-w-[200px]">{tx.description}</p>
                        <p className="text-xs text-slate-400">{new Date(tx.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                    </div>
                    <span className={`font-bold text-sm ${getTxColor(tx.type)}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Wallet className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">No recent activity</p>
                <p className="text-xs text-slate-500">Transactions will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  trend: string;
  trendColor: string;
  className: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, trend, trendColor, className }) => (
  <div
    className={`${className} border rounded-2xl p-5 sm:p-6 shadow-lg transition-all duration-300`}
  >
    <div className="flex items-start justify-between">
      <div className="w-11 h-11 rounded-xl flex items-center justify-center">
        {icon}
      </div>
    </div>
    <div className="mt-4 space-y-1">
      <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">{value}</div>
      <div className="text-xs text-slate-400 font-medium">{label}</div>
    </div>
    <div className="mt-3 pt-3 border-t border-slate-800/50 flex items-center justify-between">
      <TrendingUp className={`w-4 h-4 ${trendColor}`} />
      <span className={`text-xs font-semibold ${trendColor}`}>{trend}</span>
    </div>
  </div>
);

interface QuickActionButtonProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  color: string;
  onClick: () => void;
}

const QuickActionButton: React.FC<QuickActionButtonProps> = ({ icon, label, description, color, onClick }) => (
  <button
    onClick={onClick}
    className="group relative overflow-hidden rounded-2xl p-4 border border-slate-800 bg-slate-950/50 hover:border-indigo-500/30 hover:bg-slate-900/50 transition-all duration-300 text-left"
  >
    <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-transparent group-hover:opacity-10 transition-opacity" style={{ background: color }} />
    <div className="relative z-10 space-y-2">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-lg">
        {icon}
      </div>
      <div>
        <p className="font-semibold text-white group-hover:text-cyan-300 transition-colors">{label}</p>
        <p className="text-[11px] text-slate-500">{description}</p>
      </div>
    </div>
  </button>
);

export default DashboardView;