# Product Requirements Document (PRD): SkillSwap

**Student Roll Number:** `2601030018`  
**Version:** 2.0 (Aligned to Actual Codebase)  
**Last Updated:** 2026-12-15

---

## 1. Product Overview
**SkillSwap** is a peer-to-peer micro-learning marketplace where students and community members exchange knowledge using a standardized virtual time-credit economy. Instead of monetary payments, members teach what they know (earning credits upon completed sessions) and learn what they love (spending 1–5 credits per session).

- **Tagline:** *Teach What You Know. Learn What You Love.*
- **Roll Number:** `2601030018`

---

## 2. Problem Statement
Traditional online learning platforms are expensive, rigid, and transactional. Informal peer mentoring lacks reliable scheduling, accountability, credit escrow, and fair value exchange. Campus communities need a transparent mechanism to trade niche skills with deterministic rules and zero hidden credit creation.

---

## 3. Vision & Measurable Success Criteria
- **100% Credit Ledger Reconciliation:** For every member, `10 + Σ(ledger entries) === member.credits`.
- **Zero Business-Rule Violations:** Enforce credit sufficiency, no self-booking, max 3 active learner bookings, no overlapping active time slots, and time-gated mentor completion.
- **Instant Multi-Persona Evaluation:** Sub-second switching across 4 demo members (`Aarav Mehta`, `Dr. Ananya Iyer`, `Arjun Kapoor`, `Priya Sharma`) without sign-in friction.
- **Rich Marketplace Depth:** 12+ pre-seeded offers across 6 categories (`Tech`, `Design`, `AI & Data`, `Music`, `Languages`, `Wellness`).

---

## 4. Target Personas
1. **Aarav Mehta (`m1`) — Full Stack & AI Dev:** Active learner & mentor; in demo state holds 2 credits and 3 active bookings to exercise credit/cap/overlap/refund rules.
2. **Dr. Ananya Iyer (`m2`) — UX Architect & Design Lead:** High-demand design mentor; in demo state holds 4 credits to demonstrate the 5-credit insufficient-balance guard.
3. **Arjun Kapoor (`m3`) — Rust & Systems Engineer:** Systems & music mentor; exercises mentor completion and early-completion blocking.
4. **Priya Sharma (`m4`) — Data Scientist & AI Researcher:** AI & wellness/language mentor; exercises completed-session rating flows.

---

## 5. Feature Inventory & Implementation Status

### 5.1 Implemented Features
1. **Overview & Home (`DashboardView.tsx`):**
   - Interactive **Three.js 3D Hero** (`SkillSwap3DScene.tsx`) with 18 floating physical-material network nodes, nearest-neighbor connection lines, dual orbital torus rings, and pointer-tracked parallax.
   - **Editable Student Roll Number Card** synced in real time with the Sidebar badge via `rollStorage` (`localStorage` key `skillswap_roll_number` + `skillswap:roll-changed` custom event, defaulting to `2601030018`).
   - **Hackathon Evaluation Banner** with one-click `Load demo data only` (`store.loadDemoState()`) and live demo-status indicator.
   - **4 KPI Cards:** Active Member Balance, Marketplace Offers, Open Future Slots (next 7 days), Completed Exchanges.
   - **Personal Highlights:** Upcoming Sessions agenda, Personalized Recommendations (ranked by prior category affinity + rating), Top Mentors leaderboard, and Featured Offers.
2. **Skill Marketplace (`MarketplaceView.tsx` + `OfferDetailModal.tsx`):**
   - Real-time search across title, mentor name, description, and category.
   - Category tabs (6 categories + All), Skill Level filter (`Beginner`, `Intermediate`, `Advanced`), and 4 sort modes (rating desc/asc, credits asc/desc).
   - Offer detail modal with available future slots, balance preview, atomic booking confirmation, and error feedback.
3. **Credit Wallet (`WalletView.tsx`):**
   - Live balance hero with Earned / Spent / Refunded breakdown.
   - Automated **Ledger Reconciliation Card** verifying `10 + Σ(ledger) = balance`.
   - Filterable transaction ledger (`All`, `Bookings`, `Earnings`, `Refunds`).
   - **CSV Ledger Export** (`skillswap-ledger-<memberId>.csv`).
   - **Full JSON Database Backup & Restore** (`exportStateJson` / `importStateJson`).
4. **My Sessions (`SessionsView.tsx`):**
   - Tabbed view (`Upcoming`, `Completed`, `Cancelled`) with live counts.
   - Live refund preview (`≥ 2h` before start → `100%` refund; `< 2h` → `50%` rounded down via `Math.floor`).
   - One-click cancellation that reopens the time slot and records a `refund` transaction.
   - 1–5 star **Rating Modal** with optional review comment (one rating per completed session; recalculates offer average).
5. **Mentor Desk (`MentorDeskView.tsx`):**
   - **Create Skill Offer Modal** with `localStorage` **Offer Draft Autosave** (`skillswap_offer_draft`, debounced 450ms).
   - Ready-to-complete alert banner when booked sessions pass their start time.
   - Incoming mentor bookings list with time-gated `Complete & Earn` action (blocks before scheduled start time).
   - Published offers summary grid.
6. **Shell, Demo Engine & Preferences (`SidebarLayout.tsx` + `App.tsx`):**
   - **Demo Member Switcher** (4 personas) with live sidebar badge updates.
   - **9-Step Guided Demo Tour** (`Start Demo` button in top bar) that executes real store actions (`loadDemoState`, booking, block assertions, cancellation pause, completion, rating) with element spotlights.
   - **Theme Persistence** (`skillswap_theme`, Light/Dark mode with FOUC-prevention script in `index.html`).
   - **Toast Notification System** and `Reset Demo Data` action (preserves roll number).

### 5.2 Partially Implemented Features
- **Store-Level Input Hardening:** Past-slot filtering and rating range `1–5` are enforced in the UI, but `store.bookSession()` does not yet reject past slots at the store level, and `store.rateSession()` does not yet verify learner ownership or clamp `1–5` ratings.
- **Live Time-Sensitive UI Refresh:** Views currently snapshot `Date.now()` on mount rather than ticking periodically, which can leave refund previews or completion readiness stale if a tab stays open across a time boundary.
- **Card Tilt Micro-Interaction:** `useGlassTilt` hook exists in `src/hooks/useGlassTilt.ts` and is imported in `DashboardView.tsx`, but is not yet attached to cards.
- **Footer & Copy Alignment:** `App.tsx` footer still displays `HACK-2026-SKILLSWAP-09`, and `DashboardView.tsx` mentions `"Alex"` and `"7 skill categories"` instead of `"Aarav"` and `"6 skill categories"`.

### 5.3 Proposed / Future Improvements (Out of Scope for Client-Only MVP)
- **Automated Test Suite (Unit & E2E):** Formal Vitest unit suite for all `store.ts` business rules and Playwright E2E verification.
- **Real-Time Multi-User Backend:** Server-side database, authentication, optimistic locking for concurrent slot bookings, and WebRTC/video room integration.
- **Calendar & Social Extras:** `.ics` calendar export, offer bookmarking, and mentor-learner direct messaging.
