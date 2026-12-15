export type Category = 'Tech' | 'Design' | 'AI & Data' | 'Music' | 'Languages' | 'Wellness';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Member {
  id: string;
  name: string;
  role: string;
  avatar: string;
  credits: number;
  bio: string;
  skillsOfferedCount: number;
  sessionsCompletedCount: number;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO string
  endTime: string;
  isBooked: boolean;
  bookedByMemberId?: string;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorAvatar: string;
  title: string;
  category: Category;
  level: SkillLevel;
  durationMinutes: number;
  creditCost: number; // 1 to 5
  rating: number;
  reviewCount: number;
  description: string;
  prerequisites?: string;
  slots: TimeSlot[];
  createdAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  title: string;
  creditCost: number;
  startTime: string;
  endTime: string;
  status: 'Booked' | 'Completed' | 'Cancelled';
  rating?: number;
  reviewComment?: string;
  createdAt: string;
}

export interface CreditTransaction {
  id: string;
  memberId: string;
  type: 'booking' | 'refund' | 'earning';
  amount: number; // positive for earning/refund, negative for booking
  description: string;
  timestamp: string;
  sessionId?: string;
}

export type ActiveTab = 'dashboard' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';
