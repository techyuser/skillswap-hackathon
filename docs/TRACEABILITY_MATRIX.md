# Requirements Traceability Matrix: SkillSwap

**Project:** SkillSwap Peer-to-Peer Skill Exchange  
**Student Roll Number:** `2601030018`  
**Date:** 2026-12-15

---

## 1. Traceability Matrix

| Req ID | Description | Implemented In | Verification / Test | Status | Notes |
|--------|-------------|----------------|---------------------|--------|-------|
| **FR-001** | 12+ pre-seeded offers across 6 categories | `src/data/initialData.ts`, `MarketplaceView.tsx` | TP-11 | ✅ **Implemented** | 12 offers in `buildDemoState()` & `INITIAL_OFFERS` |
| **FR-002** | Search, category/level filter, cost/rating sort | `src/components/MarketplaceView.tsx` | TP-11 | ✅ **Implemented** | All filters + empty-state reset |
| **FR-003** | Credit wallet & `10 + Σ(ledger) = balance` reconciliation | `src/components/WalletView.tsx`, `src/services/store.ts` | TP-10 | ✅ **Implemented** | Live reconciliation card + audit formula |
| **FR-004** | Booking rules (credits, self-book, max 3, overlap, future slot) | `store.ts:bookSession`, `OfferDetailModal.tsx` | TP-01..06 | ⚠️ **Partial** | Past-slot guard currently UI-only; adding to store in Phase 4 |
| **FR-005** | Cancellation refund (`≥2h` 100%, `<2h` 50% floor) & slot reopen | `store.ts:cancelSession`, `SessionsView.tsx` | TP-07 | ✅ **Implemented** | Live preview + confirmation dialog |
| **FR-006** | Mentor completion after start time + earning credit | `store.ts:completeSession`, `MentorDeskView.tsx` | TP-08 | ✅ **Implemented** | Ready-to-complete banner + start-time gate |
| **FR-007** | Single 1–5 star rating per completed session + avg update | `store.ts:rateSession`, `SessionsView.tsx` | TP-09 | ⚠️ **Partial** | Adding learner-ownership & `1..5` check to store in Phase 4 |
| **FR-008** | Offer creation with `1–5` credit cost + draft autosave | `store.ts:createOffer`, `MentorDeskView.tsx` | TP-13 | ✅ **Implemented** | 450ms debounced `skillswap_offer_draft` |
| **FR-009** | CSV ledger export + full JSON backup & restore | `WalletView.tsx`, `store.ts` | TP-12 | ✅ **Implemented** | Validates JSON structure on restore |
| **FR-010** | 4-member switcher, 9-step guided demo tour, reset data | `SidebarLayout.tsx`, `store.ts:buildDemoState` | TP-14 | ✅ **Implemented** | Real store calls + element spotlights |
| **FR-011** | Three.js interactive 3D hero scene | `SkillSwap3DScene.tsx`, `DashboardView.tsx` | Visual | ✅ **Implemented** | 18 nodes, neighbor lines, 2 torus rings |
| **FR-012** | Light/Dark theme persistence (no FOUC) | `index.html`, `index.css`, `SidebarLayout.tsx` | TP-15 | ✅ **Implemented** | `skillswap_theme` + `data-theme` |
| **FR-013** | Roll number persistence & sync (`2601030018`) | `SidebarLayout.tsx`, `DashboardView.tsx`, `App.tsx` | TP-15 | ⚠️ **Partial** | `SidebarLayout` updated; `App.tsx` footer synced in Phase 4 |
| **NFR-001** | Responsive desktop/tablet/mobile layouts | `SidebarLayout.tsx`, all views | TP-16 | ✅ **Implemented** | Sidebar + mobile drawer + bottom nav |
| **NFR-005** | Live clock refresh for time-gated UI | All views | — | 🔄 **Scheduled (Phase 4)** | Replacing frozen `useState(() => Date.now())` |

---

## 2. Resolved Documentation Inconsistencies
- Replaced legacy `HACK-2026-SKILLSWAP-09` references with `2601030018`.
- Updated persona names to match `initialData.ts` / `store.ts` (`Aarav Mehta`, `Dr. Ananya Iyer`, `Arjun Kapoor`, `Priya Sharma`).
- Removed references to non-existent `src/services/domain.ts` and `Navbar.tsx`; mapped accurately to `src/services/store.ts` and `src/components/SidebarLayout.tsx`.
- Added previously undocumented features: Three.js hero, CSV export, JSON backup/restore, draft autosave, 9-step guided demo, theme persistence, and roll number sync.
- Aligned `DATA_MODEL.md` to all fields in `src/types/index.ts`.
