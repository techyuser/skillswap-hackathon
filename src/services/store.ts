import type { Member, SkillOffer, Booking, CreditTransaction, TimeSlot } from '../types';
import { INITIAL_MEMBERS, INITIAL_OFFERS, INITIAL_BOOKINGS, INITIAL_TRANSACTIONS } from '../data/initialData';

const STORAGE_KEY = 'skillswap_state_v1';

interface AppState {
  members: Member[];
  currentMemberId: string;
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: CreditTransaction[];
}

const loadInitialState = (): AppState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.members && parsed.offers) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load state from localStorage', e);
  }
  return {
    members: structuredClone(INITIAL_MEMBERS),
    currentMemberId: 'm1', // Default to Aarav Mehta
    offers: structuredClone(INITIAL_OFFERS),
    bookings: structuredClone(INITIAL_BOOKINGS),
    transactions: structuredClone(INITIAL_TRANSACTIONS),
  };
};

let state: AppState = loadInitialState();
const listeners = new Set<() => void>();

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++seq}`;

const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state', e);
  }
  listeners.forEach(listener => listener());
};

/**
 * Demo seeder: builds a deterministic, judge-ready state that exercises
 * every problem-statement scenario at a glance.
 *
 * Actors (relative to current member m1 Aarav Mehta):
 *  - m1 (Aarav)  — 2 credits, 3 active bookings (one within 1h = 50% refund,
 *                  one 5h away = 100% refund, one future), 1 completed unrated,
 *                  1 completed rated. Self-offer present for self-book block.
 *  - m2 (Ananya) — 4 credits (insufficient for the 5-credit offer found in
 *                  marketplace), owns the 5-credit offer.
 *  - m3 (Arjun)  — mentor for the app-created offer used in completion flow.
 *
 * All balances reconcile: credits = 10 + sum(ledger) for every member.
 * All slot times are computed from the real current date so the 2-hour
 * cancellation rule and "mentor completion after start" checks behave
 * correctly at demo time.
 */
export function buildDemoState(): AppState {
  const hoursFromNow = (h: number, minuteOffset = 0) => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + minuteOffset);
    d.setHours(d.getHours() + h, d.getMinutes(), 0, 0);
    return d.toISOString();
  };
  const iso = (isoStr: string, addMinutes: number) => {
    const d = new Date(isoStr);
    d.setMinutes(d.getMinutes() + addMinutes);
    return d.toISOString();
  };

  const demoOfferId = 'off-demo';

  // --- Slots (all relative to real now) ---
  // m1 active bookings:
  //  A: starts in 1h  (50% refund demo if cancelled)
  //  B: starts in 5h  (100% refund demo if cancelled)
  //  C: starts in 26h (safe future booking, also overlaps-tested slot sibling)
  const slotAStart = hoursFromNow(1);
  const slotBStart = hoursFromNow(5);
  const slotCStart = hoursFromNow(26);

  // Completed & ready to complete slots:
  const startedSlotStart = hoursFromNow(0, -30); // 30 min ago — mentor can complete NOW
  const futureSlotStart = hoursFromNow(2, 30);   // not yet started — early complete must block

  // Overlapping pair for the overlap block (m1 booking C = +26h, 60m)
  const overlapStart = iso(slotCStart, 30); // starts 30m into booking C

  const members: Member[] = [
    {
      id: 'm1', name: 'Aarav Mehta', role: 'Full Stack & AI Dev',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      credits: 2,
      bio: 'Building neural agents and scalable distributed systems.',
      skillsOfferedCount: 2, sessionsCompletedCount: 2,
    },
    {
      id: 'm2', name: 'Dr. Ananya Iyer', role: 'UX Architect & Design Lead',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      credits: 4,
      bio: 'Design systems fanatic and accessibility advocate.',
      skillsOfferedCount: 2, sessionsCompletedCount: 2,
    },
    {
      id: 'm3', name: 'Arjun Kapoor', role: 'Rust & Systems Engineer',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      credits: 10,
      bio: 'Low-level performance optimizer and embedded systems hacker.',
      skillsOfferedCount: 2, sessionsCompletedCount: 1,
    },
    {
      id: 'm4', name: 'Priya Sharma', role: 'Data Scientist & AI Researcher',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      credits: 10,
      bio: 'Machine learning researcher focusing on NLP and LLMs.',
      skillsOfferedCount: 2, sessionsCompletedCount: 1,
    },
  ];

  const offers: SkillOffer[] = [
    // --- m1's own offer (self-booking block) ---
    {
      id: 'off-own', mentorId: 'm1', mentorName: 'Aarav Mehta',
      mentorAvatar: members[0].avatar,
      title: 'Advanced React 19 & Concurrent Mode Mastery',
      category: 'Tech', level: 'Advanced', durationMinutes: 60, creditCost: 3,
      rating: 4.9, reviewCount: 14,
      description: 'Deep dive into React 19 actions, useOptimistic, and concurrent rendering.',
      prerequisites: 'Solid React hooks and TypeScript.',
      createdAt: hoursFromNow(-48),
      slots: [
        { id: 'slot-own-1', offerId: 'off-own', startTime: hoursFromNow(30), endTime: iso(hoursFromNow(30), 60), isBooked: false },
        { id: 'slot-own-2', offerId: 'off-own', startTime: hoursFromNow(54), endTime: iso(hoursFromNow(54), 60), isBooked: false },
      ],
    },
    // --- 5-credit offer (insufficient-credits block for m2 with 4cr / m1 with 2cr) ---
    {
      id: 'off-5cr', mentorId: 'm2', mentorName: 'Dr. Ananya Iyer',
      mentorAvatar: members[1].avatar,
      title: 'Executive Portfolio & Design Systems Review',
      category: 'Design', level: 'Advanced', durationMinutes: 60, creditCost: 5,
      rating: 4.9, reviewCount: 8,
      description: 'One-on-one executive review of your portfolio and design system roadmap.',
      prerequisites: 'Existing portfolio link.',
      createdAt: hoursFromNow(-36),
      slots: [
        { id: 'slot-5cr-1', offerId: 'off-5cr', startTime: hoursFromNow(8), endTime: iso(hoursFromNow(8), 60), isBooked: false },
      ],
    },
    // --- Fully booked offer (no open slots) ---
    {
      id: 'off-full', mentorId: 'm4', mentorName: 'Priya Sharma',
      mentorAvatar: members[3].avatar,
      title: 'Production LLM Prompt Engineering & RAG Pipelines',
      category: 'AI & Data', level: 'Advanced', durationMinutes: 60, creditCost: 4,
      rating: 4.8, reviewCount: 19,
      description: 'Advanced prompt architectures, vector embeddings, and RAG systems.',
      prerequisites: 'Python basics and API usage.',
      createdAt: hoursFromNow(-72),
      slots: [
        { id: 'slot-full-1', offerId: 'off-full', startTime: hoursFromNow(10), endTime: iso(hoursFromNow(10), 60), isBooked: true, bookedByMemberId: 'm3' },
        { id: 'slot-full-2', offerId: 'off-full', startTime: hoursFromNow(34), endTime: iso(hoursFromNow(34), 60), isBooked: true, bookedByMemberId: 'm2' },
      ],
    },
    // --- Overlap offer: slot overlaps m1 booking C (+26h, 60m) ---
    {
      id: 'off-overlap', mentorId: 'm3', mentorName: 'Arjun Kapoor',
      mentorAvatar: members[2].avatar,
      title: 'Rust Memory Safety & Zero-Cost Abstractions',
      category: 'Tech', level: 'Advanced', durationMinutes: 60, creditCost: 2,
      rating: 4.9, reviewCount: 11,
      description: 'Ownership, lifetimes, and fearless concurrency in Rust.',
      prerequisites: 'C/C++ background.',
      createdAt: hoursFromNow(-24),
      slots: [
        { id: 'slot-overlap-1', offerId: 'off-overlap', startTime: overlapStart, endTime: iso(overlapStart, 60), isBooked: false },
        { id: 'slot-overlap-2', offerId: 'off-overlap', startTime: hoursFromNow(50), endTime: iso(hoursFromNow(50), 60), isBooked: false },
      ],
    },
    // --- Mentor-completion offer (m3 mentors m1) ---
    {
      id: demoOfferId, mentorId: 'm3', mentorName: 'Arjun Kapoor',
      mentorAvatar: members[2].avatar,
      title: 'Docker, Kubernetes & Cloud Native Deployment',
      category: 'Tech', level: 'Intermediate', durationMinutes: 60, creditCost: 3,
      rating: 4.7, reviewCount: 20,
      description: 'Containerize applications securely and manage Kubernetes scaling.',
      prerequisites: 'Linux command line basics.',
      createdAt: hoursFromNow(-20),
      slots: [
        { id: 'slot-demo-started', offerId: demoOfferId, startTime: startedSlotStart, endTime: iso(startedSlotStart, 60), isBooked: true, bookedByMemberId: 'm4' },
        { id: 'slot-demo-future', offerId: demoOfferId, startTime: futureSlotStart, endTime: iso(futureSlotStart, 60), isBooked: true, bookedByMemberId: 'm4' },
      ],
    },
    // --- m1's three active booking offers ---
    {
      id: 'off-a', mentorId: 'm2', mentorName: 'Dr. Ananya Iyer',
      mentorAvatar: members[1].avatar,
      title: 'Figma Auto-Layout & Design Systems Architecture',
      category: 'Design', level: 'Intermediate', durationMinutes: 45, creditCost: 2,
      rating: 5.0, reviewCount: 22,
      description: 'Bulletproof component libraries and token-driven design systems.',
      prerequisites: 'Basic Figma familiarity.',
      createdAt: hoursFromNow(-60),
      slots: [
        { id: 'slot-a-1', offerId: 'off-a', startTime: slotAStart, endTime: iso(slotAStart, 45), isBooked: true, bookedByMemberId: 'm1' },
        { id: 'slot-a-2', offerId: 'off-a', startTime: hoursFromNow(28), endTime: iso(hoursFromNow(28), 45), isBooked: false },
      ],
    },
    {
      id: 'off-b', mentorId: 'm4', mentorName: 'Priya Sharma',
      mentorAvatar: members[3].avatar,
      title: 'Mindfulness & Deep Work Protocols for Engineers',
      category: 'Wellness', level: 'Beginner', durationMinutes: 30, creditCost: 3,
      rating: 5.0, reviewCount: 31,
      description: 'Science-backed focus techniques for high-output creators.',
      prerequisites: 'None.',
      createdAt: hoursFromNow(-55),
      slots: [
        { id: 'slot-b-1', offerId: 'off-b', startTime: slotBStart, endTime: iso(slotBStart, 30), isBooked: true, bookedByMemberId: 'm1' },
      ],
    },
    {
      id: 'off-c', mentorId: 'm2', mentorName: 'Dr. Ananya Iyer',
      mentorAvatar: members[1].avatar,
      title: 'Cinematic Micro-Interactions & Framer Motion',
      category: 'Design', level: 'Intermediate', durationMinutes: 45, creditCost: 3,
      rating: 4.7, reviewCount: 16,
      description: 'Physics-based springs, layout animations, and fluid transitions.',
      prerequisites: 'Basic CSS and React.',
      createdAt: hoursFromNow(-50),
      slots: [
        { id: 'slot-c-1', offerId: 'off-c', startTime: slotCStart, endTime: iso(slotCStart, 60), isBooked: true, bookedByMemberId: 'm1' },
        { id: 'slot-c-2', offerId: 'off-c', startTime: hoursFromNow(30), endTime: iso(hoursFromNow(30), 45), isBooked: false },
      ],
    },
    // --- Additional marketplace depth (12+ offers total) ---
    {
      id: 'off-more-1', mentorId: 'm4', mentorName: 'Priya Sharma',
      mentorAvatar: members[3].avatar,
      title: 'Conversational Spanish for Tech Professionals',
      category: 'Languages', level: 'Beginner', durationMinutes: 45, creditCost: 2,
      rating: 4.9, reviewCount: 25,
      description: 'Practical vocabulary and conversational confidence for remote teams.',
      prerequisites: 'None.',
      createdAt: hoursFromNow(-40),
      slots: [
        { id: 'slot-more-1a', offerId: 'off-more-1', startTime: hoursFromNow(12), endTime: iso(hoursFromNow(12), 45), isBooked: false },
        { id: 'slot-more-1b', offerId: 'off-more-1', startTime: hoursFromNow(52), endTime: iso(hoursFromNow(52), 45), isBooked: false },
      ],
    },
    {
      id: 'off-more-2', mentorId: 'm3', mentorName: 'Arjun Kapoor',
      mentorAvatar: members[2].avatar,
      title: 'Acoustic Fingerstyle Guitar Fundamentals',
      category: 'Music', level: 'Beginner', durationMinutes: 45, creditCost: 2,
      rating: 4.8, reviewCount: 9,
      description: 'Thumb independence and alternating bass patterns on acoustic guitar.',
      prerequisites: 'Own an acoustic guitar.',
      createdAt: hoursFromNow(-38),
      slots: [
        { id: 'slot-more-2a', offerId: 'off-more-2', startTime: hoursFromNow(16), endTime: iso(hoursFromNow(16), 45), isBooked: false },
      ],
    },
    {
      id: 'off-more-3', mentorId: 'm1', mentorName: 'Aarav Mehta',
      mentorAvatar: members[0].avatar,
      title: 'GraphQL API Architecture & Federation in Node.js',
      category: 'Tech', level: 'Intermediate', durationMinutes: 60, creditCost: 3,
      rating: 4.6, reviewCount: 12,
      description: 'Robust schemas, N+1 fixes, and federated microservices.',
      prerequisites: 'Node.js and REST experience.',
      createdAt: hoursFromNow(-30),
      slots: [
        { id: 'slot-more-3a', offerId: 'off-more-3', startTime: hoursFromNow(20), endTime: iso(hoursFromNow(20), 60), isBooked: false },
      ],
    },
    {
      id: 'off-more-4', mentorId: 'm2', mentorName: 'Dr. Ananya Iyer',
      mentorAvatar: members[1].avatar,
      title: 'UX Research Methods: User Interviews & Affinity Mapping',
      category: 'Design', level: 'Beginner', durationMinutes: 45, creditCost: 2,
      rating: 4.8, reviewCount: 18,
      description: 'Qualitative research and actionable synthesis mapping.',
      prerequisites: 'Curiosity about user behavior.',
      createdAt: hoursFromNow(-28),
      slots: [
        { id: 'slot-more-4a', offerId: 'off-more-4', startTime: hoursFromNow(32), endTime: iso(hoursFromNow(32), 45), isBooked: false },
      ],
    },
  ];

  const bookings: Booking[] = [
    // m1 active x3 (limit reached — 4th booking must block)
    {
      id: 'bk-demo-a', offerId: 'off-a', slotId: 'slot-a-1',
      learnerId: 'm1', mentorId: 'm2',
      title: 'Figma Auto-Layout & Design Systems Architecture',
      creditCost: 2, startTime: slotAStart, endTime: iso(slotAStart, 45),
      status: 'Booked', createdAt: hoursFromNow(-2),
    },
    {
      id: 'bk-demo-b', offerId: 'off-b', slotId: 'slot-b-1',
      learnerId: 'm1', mentorId: 'm4',
      title: 'Mindfulness & Deep Work Protocols for Engineers',
      creditCost: 3, startTime: slotBStart, endTime: iso(slotBStart, 30),
      status: 'Booked', createdAt: hoursFromNow(-2),
    },
    {
      id: 'bk-demo-c', offerId: 'off-c', slotId: 'slot-c-1',
      learnerId: 'm1', mentorId: 'm2',
      title: 'Cinematic Micro-Interactions & Framer Motion',
      creditCost: 3, startTime: slotCStart, endTime: iso(slotCStart, 60),
      status: 'Booked', createdAt: hoursFromNow(-2),
    },
    // Completed + rated (rate-once demo)
    {
      id: 'bk-demo-rated', offerId: 'off-c', slotId: 'slot-c-past',
      learnerId: 'm1', mentorId: 'm2',
      title: 'Cinematic Micro-Interactions & Framer Motion',
      creditCost: 3, startTime: hoursFromNow(-26), endTime: iso(hoursFromNow(-26), 45),
      status: 'Completed', rating: 5, reviewComment: 'Excellent session — springs finally clicked.',
      createdAt: hoursFromNow(-28),
    },
    // Mentor flow (learner m4, NOT m1 — so m1 holds exactly 3 active bookings):
    // already started (completable NOW as m3) + future (early-complete blocks)
    {
      id: 'bk-demo-started', offerId: demoOfferId, slotId: 'slot-demo-started',
      learnerId: 'm4', mentorId: 'm3',
      title: 'Docker, Kubernetes & Cloud Native Deployment',
      creditCost: 3, startTime: startedSlotStart, endTime: iso(startedSlotStart, 60),
      status: 'Booked', createdAt: hoursFromNow(-3),
    },
    {
      id: 'bk-demo-future', offerId: demoOfferId, slotId: 'slot-demo-future',
      learnerId: 'm4', mentorId: 'm3',
      title: 'Docker, Kubernetes & Cloud Native Deployment',
      creditCost: 3, startTime: futureSlotStart, endTime: iso(futureSlotStart, 60),
      status: 'Booked', createdAt: hoursFromNow(-3),
    },
    // Completed + unrated (rate-now demo: learner m4 rates mentor m1's own offer)
    {
      id: 'bk-demo-unrated', offerId: 'off-own', slotId: 'slot-own-past',
      learnerId: 'm4', mentorId: 'm1',
      title: 'Advanced React 19 & Concurrent Mode Mastery',
      creditCost: 3, startTime: hoursFromNow(-50), endTime: iso(hoursFromNow(-50), 60),
      status: 'Completed',
      createdAt: hoursFromNow(-52),
    },
  ];

  // Ledger must reconcile: balance = 10 + sum(entries) for every member.
  // (onboarding is the implicit 10 in the reconciliation formula, so it is
  //  NOT also listed as a ledger entry — WalletView computes 10 + sum(ledger).)
  const transactions: CreditTransaction[] = [
    // m1: 10 -2(A) -3(B) -3(C) -3(rated) +3(earnings for unrated) = 2
    { id: 'tx-demo-m1-0', memberId: 'm1', type: 'earning', amount: 3, description: 'Completed Session (Mentor): Advanced React 19 & Concurrent Mode Mastery', timestamp: hoursFromNow(-49), sessionId: 'bk-demo-unrated' },
    { id: 'tx-demo-m1-1', memberId: 'm1', type: 'booking', amount: -2, description: 'Booked: Figma Auto-Layout & Design Systems Architecture', timestamp: hoursFromNow(-2), sessionId: 'bk-demo-a' },
    { id: 'tx-demo-m1-2', memberId: 'm1', type: 'booking', amount: -3, description: 'Booked: Mindfulness & Deep Work Protocols for Engineers', timestamp: hoursFromNow(-2), sessionId: 'bk-demo-b' },
    { id: 'tx-demo-m1-3', memberId: 'm1', type: 'booking', amount: -3, description: 'Booked: Cinematic Micro-Interactions & Framer Motion', timestamp: hoursFromNow(-2), sessionId: 'bk-demo-c' },
    { id: 'tx-demo-m1-6', memberId: 'm1', type: 'booking', amount: -3, description: 'Booked: Cinematic Micro-Interactions & Framer Motion', timestamp: hoursFromNow(-28), sessionId: 'bk-demo-rated' },
    // m2: 10 -11(prior bookings) +3(mentor earning for bk-demo-rated) +2(prior mentor earning) = 4 (insufficient-credits demo)
    { id: 'tx-demo-m2-0', memberId: 'm2', type: 'booking', amount: -11, description: 'Prior bookings (seeded demo balance)', timestamp: hoursFromNow(-24) },
    { id: 'tx-demo-m2-1', memberId: 'm2', type: 'earning', amount: 3, description: 'Completed Session (Mentor): Cinematic Micro-Interactions & Framer Motion', timestamp: hoursFromNow(-26), sessionId: 'bk-demo-rated' },
    { id: 'tx-demo-m2-2', memberId: 'm2', type: 'earning', amount: 2, description: 'Completed Session (Mentor): Prior mentee session', timestamp: hoursFromNow(-30) },
    // m3: 10 + 0 = 10 (mentor for the completion flow — completes +3 on demo)
    // m4: 10 -3(started) -3(future) -3(unrated) +9(prior earnings) = 10
    { id: 'tx-demo-m4-1', memberId: 'm4', type: 'booking', amount: -3, description: 'Booked: Docker, Kubernetes & Cloud Native Deployment', timestamp: hoursFromNow(-3), sessionId: 'bk-demo-started' },
    { id: 'tx-demo-m4-2', memberId: 'm4', type: 'booking', amount: -3, description: 'Booked: Docker, Kubernetes & Cloud Native Deployment', timestamp: hoursFromNow(-3), sessionId: 'bk-demo-future' },
    { id: 'tx-demo-m4-3', memberId: 'm4', type: 'booking', amount: -3, description: 'Booked: Advanced React 19 & Concurrent Mode Mastery', timestamp: hoursFromNow(-52), sessionId: 'bk-demo-unrated' },
    { id: 'tx-demo-m4-0', memberId: 'm4', type: 'earning', amount: 9, description: 'Completed Session (Mentor): Prior mentee sessions', timestamp: hoursFromNow(-60) },
  ];

  return {
    members,
    currentMemberId: 'm1',
    offers,
    bookings,
    transactions,
  };
}

export const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getState(): AppState {
    return state;
  },

  getCurrentMember(): Member {
    return state.members.find(m => m.id === state.currentMemberId) || state.members[0];
  },

  setCurrentMember(memberId: string) {
    state.currentMemberId = memberId;
    persist();
  },

  resetData() {
    state = {
      members: structuredClone(INITIAL_MEMBERS),
      currentMemberId: 'm1',
      offers: structuredClone(INITIAL_OFFERS),
      bookings: structuredClone(INITIAL_BOOKINGS),
      transactions: structuredClone(INITIAL_TRANSACTIONS),
    };
    persist();
  },

  loadDemoState() {
    state = buildDemoState();
    persist();
  },

  // Business Logic: Book Session
  bookSession(offerId: string, slotId: string): { success: boolean; bookingId?: string; error?: string } {
    const currentMember = this.getCurrentMember();
    const offer = state.offers.find(o => o.id === offerId);
    if (!offer) return { success: false, error: 'Offer not found.' };

    const slot = offer.slots.find(s => s.id === slotId);
    if (!slot || slot.isBooked) return { success: false, error: 'Selected time slot is unavailable or already booked.' };

    if (new Date(slot.startTime).getTime() <= Date.now()) {
      return { success: false, error: 'Cannot book a past time slot.' };
    }

    if (offer.mentorId === currentMember.id) {
      return { success: false, error: 'Self-booking violation: You cannot book your own skill offer.' };
    }

    if (currentMember.credits < offer.creditCost) {
      return { success: false, error: `Insufficient credits. You need ${offer.creditCost} credits but have ${currentMember.credits}.` };
    }

    // Check active bookings count (max 3 active)
    const activeBookings = state.bookings.filter(b => b.learnerId === currentMember.id && b.status === 'Booked');
    if (activeBookings.length >= 3) {
      return { success: false, error: 'Active booking limit reached: You cannot have more than 3 active bookings simultaneously.' };
    }

    // Check overlapping sessions
    const newStart = new Date(slot.startTime).getTime();
    const newEnd = new Date(slot.endTime).getTime();
    for (const b of activeBookings) {
      const bStart = new Date(b.startTime).getTime();
      const bEnd = new Date(b.endTime).getTime();
      if (Math.max(newStart, bStart) < Math.min(newEnd, bEnd)) {
        return { success: false, error: 'Schedule conflict: This slot overlaps with another active booking.' };
      }
    }

    // Execute Booking
    slot.isBooked = true;
    slot.bookedByMemberId = currentMember.id;

    const bookingId = nextId('bk');
    const newBooking: Booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      learnerId: currentMember.id,
      mentorId: offer.mentorId,
      title: offer.title,
      creditCost: offer.creditCost,
      startTime: slot.startTime,
      endTime: slot.endTime,
      status: 'Booked',
      createdAt: new Date().toISOString(),
    };

    state.bookings.unshift(newBooking);

    // Deduct credits from learner
    currentMember.credits -= offer.creditCost;

    // Create ledger transaction
    const newTx: CreditTransaction = {
      id: nextId('tx'),
      memberId: currentMember.id,
      type: 'booking',
      amount: -offer.creditCost,
      description: `Booked: ${offer.title}`,
      timestamp: new Date().toISOString(),
      sessionId: bookingId,
    };
    state.transactions.unshift(newTx);

    persist();
    return { success: true, bookingId };
  },

  // Business Logic: Cancel Session & Refund
  cancelSession(bookingId: string): { success: boolean; error?: string } {
    const booking = state.bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found.' };
    if (booking.status !== 'Booked') return { success: false, error: 'Only active bookings can be cancelled.' };

    const currentMember = this.getCurrentMember();
    if (booking.learnerId !== currentMember.id) {
      return { success: false, error: 'Unauthorized cancellation.' };
    }

    // Calculate refund
    const nowTime = new Date().getTime();
    const startTime = new Date(booking.startTime).getTime();
    const hoursUntilStart = (startTime - nowTime) / (1000 * 60 * 60);

    let refundAmount = 0;
    if (hoursUntilStart >= 2) {
      refundAmount = booking.creditCost; // 100% refund
    } else {
      refundAmount = Math.floor(booking.creditCost * 0.5); // 50% refund rounded down
    }

    booking.status = 'Cancelled';

    // Reopen slot
    const offer = state.offers.find(o => o.id === booking.offerId);
    if (offer) {
      const slot = offer.slots.find(s => s.id === booking.slotId);
      if (slot) {
        slot.isBooked = false;
        slot.bookedByMemberId = undefined;
      }
    }

    // Refund credits if > 0
    if (refundAmount > 0) {
      currentMember.credits += refundAmount;
      const refundTx: CreditTransaction = {
        id: nextId('tx-ref'),
        memberId: currentMember.id,
        type: 'refund',
        amount: refundAmount,
        description: `Refund (${hoursUntilStart >= 2 ? '100%' : '50%'}): ${booking.title}`,
        timestamp: new Date().toISOString(),
        sessionId: booking.id,
      };
      state.transactions.unshift(refundTx);
    }

    persist();
    return { success: true };
  },

  // Business Logic: Complete Session (Mentor)
  completeSession(bookingId: string): { success: boolean; error?: string } {
    const booking = state.bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found.' };
    if (booking.status !== 'Booked') return { success: false, error: 'Session is not active.' };

    const currentMember = this.getCurrentMember();
    if (booking.mentorId !== currentMember.id) {
      return { success: false, error: 'Only the mentor can complete this session.' };
    }

    const startTime = new Date(booking.startTime).getTime();
    const nowTime = new Date().getTime();
    if (nowTime < startTime) {
      return { success: false, error: 'Early completion blocked: You cannot complete a session before its scheduled start time.' };
    }

    booking.status = 'Completed';

    // Credit the mentor
    const mentor = state.members.find(m => m.id === booking.mentorId);
    if (mentor) {
      mentor.credits += booking.creditCost;
      mentor.sessionsCompletedCount += 1;

      const earnTx: CreditTransaction = {
        id: nextId('tx-earn'),
        memberId: mentor.id,
        type: 'earning',
        amount: booking.creditCost,
        description: `Completed Session (Mentor): ${booking.title}`,
        timestamp: new Date().toISOString(),
        sessionId: booking.id,
      };
      state.transactions.unshift(earnTx);
    }

    persist();
    return { success: true };
  },

  // Business Logic: Rate Session
  rateSession(bookingId: string, rating: number, comment?: string): { success: boolean; error?: string } {
    const booking = state.bookings.find(b => b.id === bookingId);
    if (!booking) return { success: false, error: 'Booking not found.' };
    if (booking.status !== 'Completed') return { success: false, error: 'Can only rate completed sessions.' };

    const currentMember = this.getCurrentMember();
    if (booking.learnerId !== currentMember.id) {
      return { success: false, error: 'Only the learner who attended this session can rate it.' };
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { success: false, error: 'Rating must be a whole number between 1 and 5.' };
    }
    if (booking.rating) return { success: false, error: 'Duplicate rating blocked: This session has already been rated.' };

    booking.rating = rating;
    booking.reviewComment = comment;

    // Update offer average rating
    const offer = state.offers.find(o => o.id === booking.offerId);
    if (offer) {
      const currentTotalScore = offer.rating * offer.reviewCount;
      offer.reviewCount += 1;
      offer.rating = Number(((currentTotalScore + rating) / offer.reviewCount).toFixed(1));
    }

    persist();
    return { success: true };
  },

  // Business Logic: Create Offer
  createOffer(data: {
    title: string;
    category: any;
    level: any;
    durationMinutes: number;
    creditCost: number;
    description: string;
    prerequisites?: string;
    slotTimes: { startTime: string; endTime: string }[];
  }): { success: boolean; error?: string } {
    const currentMember = this.getCurrentMember();
    if (!data.title || !data.description || data.slotTimes.length === 0) {
      return { success: false, error: 'Invalid or missing required offer fields or time slots.' };
    }

    if (data.creditCost < 1 || data.creditCost > 5) {
      return { success: false, error: 'Credit cost must be between 1 and 5.' };
    }

    const offerId = nextId('off');
    const slots: TimeSlot[] = data.slotTimes.map((st, idx) => ({
      id: `slot-${offerId}-${idx}`,
      offerId,
      startTime: st.startTime,
      endTime: st.endTime,
      isBooked: false,
    }));

    const newOffer: SkillOffer = {
      id: offerId,
      mentorId: currentMember.id,
      mentorName: currentMember.name,
      mentorAvatar: currentMember.avatar,
      title: data.title,
      category: data.category,
      level: data.level,
      durationMinutes: data.durationMinutes,
      creditCost: data.creditCost,
      rating: 5.0,
      reviewCount: 0,
      description: data.description,
      prerequisites: data.prerequisites,
      slots,
      createdAt: new Date().toISOString(),
    };

    state.offers.unshift(newOffer);
    currentMember.skillsOfferedCount += 1;

    persist();
    return { success: true };
  },

  // Modern Persistence: Export / Import Full Local Database (JSON Backup)
  exportStateJson(): string {
    return JSON.stringify(state, null, 2);
  },

  importStateJson(jsonStr: string): { success: boolean; error?: string } {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.offers) || !Array.isArray(parsed.bookings) || !Array.isArray(parsed.transactions)) {
        return { success: false, error: 'Invalid JSON backup structure.' };
      }
      state = parsed as AppState;
      persist();
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Failed to parse JSON backup file.' };
    }
  },

  // Modern Persistence: Auto-Save Offer Creation Drafts
  saveOfferDraft(draft: unknown) {
    try {
      localStorage.setItem('skillswap_offer_draft', JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  },

  loadOfferDraft<T = unknown>(): T | null {
    try {
      const saved = localStorage.getItem('skillswap_offer_draft');
      return saved ? (JSON.parse(saved) as T) : null;
    } catch {
      return null;
    }
  },

  clearOfferDraft() {
    try {
      localStorage.removeItem('skillswap_offer_draft');
    } catch {
      /* ignore */
    }
  },
};
