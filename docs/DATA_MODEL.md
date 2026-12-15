# Data Models: SkillSwap

**Student Roll Number:** `2601030018`  
**Source of Truth:** `src/types/index.ts`, `src/services/store.ts`, `src/components/SidebarLayout.tsx`  
**Last Updated:** 2026-12-15

---

## 1. TypeScript Domain Types (`src/types/index.ts`)

### Union Types
```typescript
export type Category = 'Tech' | 'Design' | 'AI & Data' | 'Music' | 'Languages' | 'Wellness';
export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type ActiveTab = 'dashboard' | 'marketplace' | 'wallet' | 'sessions' | 'mentor';
```

### `Member`
```typescript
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
```
- **Seeded Personas:** `m1` Aarav Mehta, `m2` Dr. Ananya Iyer, `m3` Arjun Kapoor, `m4` Priya Sharma.

### `TimeSlot`
```typescript
export interface TimeSlot {
  id: string;
  offerId: string;
  startTime: string; // ISO-8601 timestamp
  endTime: string;   // ISO-8601 timestamp
  isBooked: boolean;
  bookedByMemberId?: string;
}
```

### `SkillOffer`
```typescript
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
  createdAt: string; // ISO-8601 timestamp
}
```

### `Booking`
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
  reviewComment?: string;
  createdAt: string;
}
```

### `CreditTransaction`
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

---

## 2. Application & LocalStorage Schemas

### `AppState` (`skillswap_state_v1`)
```typescript
interface AppState {
  members: Member[];
  currentMemberId: string;
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: CreditTransaction[];
}
```

### Auxiliary LocalStorage Keys
| Key | Format | Default | Owner |
|-----|--------|---------|-------|
| `skillswap_state_v1` | JSON (`AppState`) | `INITIAL_*` | `src/services/store.ts` |
| `skillswap_roll_number` | Plain string | `'2601030018'` | `rollStorage` (`SidebarLayout.tsx`) |
| `skillswap_theme` | `'light' \| 'dark'` | `'light'` | `themeStorage` (`SidebarLayout.tsx` + `index.html`) |
| `skillswap_offer_draft` | JSON (form fields) | `null` | `MentorDeskView.tsx` + `store.ts` |
| `skillswap_demo_banner_dismissed` | `'1'` | unset | `DashboardView.tsx` |
