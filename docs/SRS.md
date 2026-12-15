# Software Requirements Specification (SRS): SkillSwap

## 1. Introduction and Purpose
This document specifies the software requirements for **SkillSwap**, a React-based single-page application (SPA) designed for peer-to-peer skill exchange.

## 2. System Scope
SkillSwap operates entirely client-side using React 19, TypeScript, Tailwind CSS, Lucide React, Framer Motion, and robust LocalStorage persistence with versioned schemas.

## 3. User Classes
- **Learner:** Books sessions using credits, attends sessions, leaves ratings.
- **Mentor:** Creates offers, manages slots, marks sessions complete to earn credits.
- **Admin/Demo Switcher:** Toggles between demo personas to test multi-user dynamics.

## 4. Functional Requirements (FR)
- **FR-001 [Marketplace Discovery]:** The system shall display at least 12 pre-seeded skill offers with title, category, level, duration, credit cost, rating, and open slots.
- **FR-002 [Search and Filter]:** Users shall be able to filter offers by category, skill level, and sort by credit cost or rating, as well as search by title or mentor name.
- **FR-003 [Credit Wallet]:** Each demo member shall start with 10 credits. The ledger shall record all transactions (booking, refund, earning) with immutable timestamps.
- **FR-004 [Booking Engine]:** Users shall be able to book available slots. The system shall enforce:
  1. Sufficient credit balance (cost between 1–5 credits).
  2. No self-booking.
  3. Maximum 3 active bookings per member.
  4. No overlapping active sessions.
  5. Slot is in the future and unassigned.
- **FR-005 [Refund Policy]:** Cancellations ≥ 2 hours before session start receive 100% refund. Cancellations < 2 hours receive 50% refund (rounded down).
- **FR-006 [Mentor Completion]:** Mentors may mark sessions complete only after the scheduled start time. Completion credits the mentor and appends a ledger entry.
- **FR-007 [Rating System]:** Completed sessions permit exactly one rating (1–5 stars) per learner, updating the offer's average rating.

## 5. Non-Functional Requirements (NFR)
- **NFR-001 [Responsiveness]:** Fully responsive design optimized for desktop, tablet, and mobile viewports.
- **NFR-002 [Performance]:** UI state transitions and filtering shall execute in < 50ms.
- **NFR-003 [Persistence]:** All application states shall persist across browser reloads using LocalStorage with error-safe fallbacks.
- **NFR-004 [Accessibility]:** WCAG-conscious contrast ratios and keyboard navigation support.
