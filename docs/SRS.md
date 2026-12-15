# Software Requirements Specification (SRS): SkillSwap

**Student Roll Number:** `2601030018`  
**Version:** 2.0 (Aligned to Actual Codebase)  
**Last Updated:** 2026-12-15

---

## 1. Introduction & Scope
This document specifies the functional and non-functional requirements for **SkillSwap**, a client-side React 19 + TypeScript single-page application (SPA) for peer-to-peer skill exchange. State is managed in `src/services/store.ts` and persisted in browser `localStorage`.

---

## 2. User Classes
- **Learner:** Searches/filters the marketplace, books future slots with credits, cancels sessions under the 2-hour refund policy, and rates completed sessions.
- **Mentor:** Creates skill offers (with draft autosave), monitors incoming bookings, and marks started sessions complete to earn credits.
- **Evaluator / Demo User:** Switches between 4 seeded member personas, runs the 9-step interactive demo tour, exports CSV/JSON data, and edits the student roll number.

---

## 3. Functional Requirements (FR)

| ID | Requirement | Status | Implementation |
|----|-------------|--------|----------------|
| **FR-001** | Display 12+ pre-seeded skill offers with title, category (6), level (3), duration, credit cost (1–5), rating, review count, and open slots. | **Implemented** | `src/data/initialData.ts`, `MarketplaceView.tsx` |
| **FR-002** | Search offers by title/mentor/description/category; filter by category & level; sort by rating or credit cost. | **Implemented** | `MarketplaceView.tsx` |
| **FR-003** | Each member starts with 10 credits (or seeded demo balance). Every credit movement appends an immutable `CreditTransaction` (`booking`, `refund`, `earning`) with timestamp and optional `sessionId`. | **Implemented** | `store.ts`, `WalletView.tsx` |
| **FR-004** | Booking validation in `store.bookSession()`: (1) slot exists & unbooked, (2) no self-booking, (3) sufficient credits, (4) max 3 active `Booked` learner sessions, (5) no time overlap with active bookings, (6) slot is in the future. | **Partially Implemented** *(rules 1–5 in store; rule 6 UI-only)* | `store.ts:425-496`, `OfferDetailModal.tsx` |
| **FR-005** | Cancellation & refund policy: `≥ 2h` before start → 100% refund; `< 2h` before start → `Math.floor(cost * 0.5)` refund; slot reopens immediately. | **Implemented** | `store.ts:499-550`, `SessionsView.tsx` |
| **FR-006** | Mentor completion: only `booking.mentorId` may complete a `Booked` session, and only when `now >= startTime`. Transfers `creditCost` to mentor and increments `sessionsCompletedCount`. | **Implemented** | `store.ts:553-591`, `MentorDeskView.tsx` |
| **FR-007** | Rating system: completed sessions allow at most one rating (`1–5` stars) + optional comment; updates `offer.rating` (rounded to 1 decimal) and `offer.reviewCount`. | **Partially Implemented** *(UI enforces 1–5; store lacks learner ownership & range check)* | `store.ts:594-613`, `SessionsView.tsx` |
| **FR-008** | Offer creation: validates required fields and `creditCost` in `1..5`, creates future time slot(s), increments `skillsOfferedCount`, and autosaves form drafts (`skillswap_offer_draft`). | **Implemented** | `store.ts:616-667, 689-712`, `MentorDeskView.tsx` |
| **FR-009** | Data portability: export member ledger as CSV and export/import full `AppState` as JSON. | **Implemented** | `WalletView.tsx`, `store.ts:670-686` |
| **FR-010** | Demo & personalization: 4-member switcher, 9-step guided demo tour (`buildDemoState()`), reset demo data, light/dark theme toggle, and synced roll number (`2601030018`). | **Partially Implemented** *(footer still shows legacy ID)* | `SidebarLayout.tsx`, `DashboardView.tsx`, `App.tsx` |

---

## 4. Non-Functional Requirements (NFR)
- **NFR-001 [Responsiveness]:** Desktop sidebar (`lg:flex`) + mobile drawer + fixed mobile bottom navigation bar across all 5 views. *(Implemented)*
- **NFR-002 [Visual Performance]:** GPU-composited glassmorphism (`backdrop-filter`), Three.js canvas capped at `devicePixelRatio <= 2`, and `prefers-reduced-motion` guards in CSS and `useGlassTilt.ts`. *(Implemented)*
- **NFR-003 [Persistence & Safety]:** `try/catch` around all `localStorage` reads/writes with safe defaults and JSON structure validation on import. *(Implemented)*
- **NFR-004 [Accessibility]:** Semantic landmarks (`main`, `nav`, `aside`), `aria-current="page"`, `role="tablist"`, `role="dialog"`, `aria-live="polite"` toasts, and accessible focus rings. *(Implemented)*
- **NFR-005 [Time Accuracy]:** Time-sensitive UI indicators (refund preview, completion button state) should refresh periodically rather than freezing `Date.now()` on mount. *(Proposed / Scheduled for Phase 4)*
