# SkillSwap — Peer Skill Exchange & Time-Credit Platform

> **Teach What You Know. Learn What You Love.**  
> **Live App:** https://skillswap-hackathon-nu.vercel.app/  
> **Student Roll Number:** `2601030018`

SkillSwap is a client-side peer-to-peer micro-learning marketplace where students teach skills they know and learn skills they need using virtual **time credits** instead of money. Every booking, refund, and mentor earning is recorded in an immutable ledger that reconciles against each member's live wallet balance.

---

## Core Modules

1. **Overview & Home (`DashboardView.tsx` + `SkillSwap3DScene.tsx`)**
   - Smooth full-screen splash overlay (`SplashOverlay.tsx`) on site open
   - Interactive Three.js 3D network hero (lazy-loaded) with pointer-tracked parallax
   - Editable Student Roll Number card (`2601030018`) synced in real time with the sidebar and footer
   - Live KPIs, category distribution visualization, upcoming sessions agenda, category-based recommendations, and top-mentors leaderboard

2. **Skill Marketplace (`MarketplaceView.tsx` + `OfferDetailModal.tsx`)**
   - 12+ pre-seeded offers across 6 categories (`Tech`, `Design`, `AI & Data`, `Music`, `Languages`, `Wellness`) and 3 levels (`Beginner`, `Intermediate`, `Advanced`)
   - Real-time search (title, mentor, description, category), category/level filters, and sorting by rating or credit cost
   - Atomic booking modal with slot selection, balance preview, and unique booking ID confirmation (`bk-...`)

3. **Credit Wallet (`WalletView.tsx`)**
   - Every member starts with **10 credits**
   - Live reconciliation card verifying `10 + Σ(ledger entries) === balance`
   - Filterable transaction ledger (`Bookings`, `Earnings`, `Refunds`), **CSV ledger export**, and **full JSON backup & restore**

4. **My Sessions (`SessionsView.tsx`)**
   - Tabbed view (`Upcoming`, `Completed`, `Cancelled`) with mentor names, booking IDs, and live refund previews
   - **2-hour cancellation policy:** `≥ 2h` before start → `100%` refund; `< 2h` → `50%` rounded down (`Math.floor`), immediately reopening the slot
   - Single `1–5` star rating + optional review comment per completed session, updating the offer's average rating

5. **Mentor Desk (`MentorDeskView.tsx`)**
   - Create Skill Offer modal with `localStorage` draft autosave (`skillswap_offer_draft`)
   - Incoming bookings sorted by start time with learner names and time-gated **Complete & Earn** action

---

## Business Rules & Guardrails (`src/services/store.ts`)

- **5 Booking Guards:** Blocks bookings when (1) insufficient credits (`1–5`), (2) slot is booked or in the past, (3) learner already has 3 active `Booked` sessions, (4) slot overlaps an existing active booking, or (5) learner attempts to book their own offer.
- **No Premature Mentor Earnings:** Credits are deducted from the learner on booking and transferred to the mentor only when the session is marked `Completed` after its scheduled start time. `Cancelled` sessions cannot be completed.
- **No Sign-In Required:** Instant switching across 4 demo personas (`Aarav Mehta`, `Dr. Ananya Iyer`, `Arjun Kapoor`, `Priya Sharma`), Light/Dark theme persistence, and `Reset Demo Data`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Three.js
- **State & Persistence:** Centralized store (`src/services/store.ts`) with browser `localStorage` persistence and `React.lazy` route/3D code-splitting
- **Testing & Quality:** `node:test` + `rolldown` domain test suite (`tests/store.test.ts`), `oxlint`, and `tsc -b`

---

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run all 14 self-test scenarios
npm test

# Run linter
npm run lint

# Build production bundle
npm run build
```

---

## Project Documentation (`docs/`)

- [Product Requirements Document (PRD)](docs/PRD.md)
- [Software Requirements Specification (SRS)](docs/SRS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Data Models](docs/DATA_MODEL.md)
- [Test Plan](docs/TEST_PLAN.md)
- [Traceability Matrix](docs/TRACEABILITY_MATRIX.md)
- [Final Release Audit](docs/FINAL_RELEASE_AUDIT.md)
