# Data Models: SkillSwap

## 1. Core Entities & TypeScript Interfaces

### Member
```typescript
export interface Member {
  id: string;
  name: string;
  role: string;
  avatar: string;
  credits: number;
  bio: string;
}
```

### Skill Offer
```typescript
export interface SkillOffer {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorAvatar: string;
  title: string;
  category: 'Tech' | 'Design' | 'AI & Data' | 'Music' | 'Languages' | 'Wellness';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  creditCost: number; // 1 to 5
  rating: number;
  reviewCount: number;
  description: string;
  slots: TimeSlot[];
}
```

### Time Slot
```typescript
export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO string
  endTime: string;
  isBooked: boolean;
  bookedByMemberId?: string;
}
```

### Booking
```typescript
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
  createdAt: string;
}
```

### Credit Transaction
```typescript
export interface CreditTransaction {
  id: string;
  memberId: string;
  type: 'booking' | 'refund' | 'earning';
  amount: number; // positive for earning/refund, negative for booking
  description: string;
  timestamp: string;
  sessionId?: string;
}
```
