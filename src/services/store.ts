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
    members: INITIAL_MEMBERS,
    currentMemberId: 'm1', // Default to Alex Chen
    offers: INITIAL_OFFERS,
    bookings: INITIAL_BOOKINGS,
    transactions: INITIAL_TRANSACTIONS,
  };
};

let state: AppState = loadInitialState();
const listeners = new Set<() => void>();

const persist = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state', e);
  }
  listeners.forEach(listener => listener());
};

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
      members: INITIAL_MEMBERS,
      currentMemberId: 'm1',
      offers: INITIAL_OFFERS,
      bookings: INITIAL_BOOKINGS,
      transactions: INITIAL_TRANSACTIONS,
    };
    persist();
  },

  // Business Logic: Book Session
  bookSession(offerId: string, slotId: string): { success: boolean; error?: string } {
    const currentMember = this.getCurrentMember();
    const offer = state.offers.find(o => o.id === offerId);
    if (!offer) return { success: false, error: 'Offer not found.' };

    const slot = offer.slots.find(s => s.id === slotId);
    if (!slot || slot.isBooked) return { success: false, error: 'Selected time slot is unavailable or already booked.' };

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

    const bookingId = `bk-${Date.now()}`;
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
      id: `tx-${Date.now()}`,
      memberId: currentMember.id,
      type: 'booking',
      amount: -offer.creditCost,
      description: `Booked: ${offer.title}`,
      timestamp: new Date().toISOString(),
      sessionId: bookingId,
    };
    state.transactions.unshift(newTx);

    persist();
    return { success: true };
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
        id: `tx-ref-${Date.now()}`,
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
        id: `tx-earn-${Date.now()}`,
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

    const offerId = `off-${Date.now()}`;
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
