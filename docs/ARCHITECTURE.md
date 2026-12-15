# System Architecture: SkillSwap

**Student Roll Number:** `2601030018`  
**Version:** 2.0 (Aligned to Actual Codebase)  
**Last Updated:** 2026-12-15

---

## 1. Architecture Overview
SkillSwap is a client-side SPA built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, **Three.js**, and **Lucide React**. It follows a unidirectional store-subscription pattern with `localStorage` persistence.

```
┌──────────────────────────────────────────────────────────────────────┐
│                       Presentation Layer (src/components/)           │
│  App.tsx ─► SidebarLayout.tsx (Nav, Member Switcher, Theme, Tour)   │
│               ├── DashboardView.tsx (+ SkillSwap3DScene.tsx)         │
│               ├── MarketplaceView.tsx (+ OfferDetailModal.tsx)       │
│               ├── WalletView.tsx (Ledger, CSV, JSON Backup/Restore)  │
│               ├── SessionsView.tsx (Tabs, Refund Preview, Rating)    │
│               └── MentorDeskView.tsx (Bookings, Create Offer Drafts) │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ calls & subscribes
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   State & Domain Layer (src/services/store.ts)       │
│  • Single mutable AppState + pub/sub listeners                       │
│  • bookSession / cancelSession / completeSession / rateSession       │
│  • createOffer / buildDemoState / exportStateJson / importStateJson  │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ persists & hydrates
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     Browser LocalStorage Layer                       │
│  • skillswap_state_v1           (AppState JSON)                      │
│  • skillswap_roll_number        (Student Roll Number: 2601030018)    │
│  • skillswap_theme              ('light' | 'dark')                   │
│  • skillswap_offer_draft        (Autosaved Mentor Desk form draft)   │
│  • skillswap_demo_banner_dismissed ('1' when dismissed)              │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 2. Key Architectural Details

### 2.1 Styling & Theme System (`index.html`, `src/index.css`)
- **FOUC Prevention:** An inline `<script>` in `index.html` sets `document.documentElement.dataset.theme` from `skillswap_theme` before first paint.
- **Tailwind v4 Layers:** Custom tokens (`--bg-app`, `--glass-fill`, `--indigo-600`, etc.) live in `:root` and `[data-theme="dark"]`, paired with `@custom-variant dark` and `@layer components` utilities (`.glass-panel`, `.glass-card`, `.glass-well`, `.hero-banner-3d`, `.aurora-bg`).

### 2.2 Cross-Component Roll Number Sync
- `rollStorage` in `src/components/SidebarLayout.tsx` is the single source of truth (default `2601030018`).
- Updates dispatch `window.dispatchEvent(new CustomEvent('skillswap:roll-changed', { detail: v }))` and listen to `storage` events so the Dashboard roll card and Sidebar badge stay synchronized in real time.

### 2.3 3D Hero Visualization (`src/components/SkillSwap3DScene.tsx`)
- Renders 18 `MeshPhysicalMaterial` spheres, nearest-neighbor `LineSegments`, and 2 `TorusGeometry` rings inside a transparent `WebGLRenderer`, with smooth pointer-lerped rotation and resize/unmount cleanup.

### 2.4 Core Domain Flows
- **Booking:** `Available Future Slot` → `store.bookSession` (slot open, future, non-self, sufficient credits, `< 3` active bookings, no overlap) → `slot.isBooked = true` + `Booking` created + learner credits deducted + negative `CreditTransaction` appended.
- **Cancellation:** `Booked` → `store.cancelSession` → `≥ 2h` = 100% refund / `< 2h` = `Math.floor(50%)` → `status = 'Cancelled'` + slot reopened + `refund` transaction appended.
- **Completion:** `Booked` (with `now >= startTime`) → `store.completeSession` (mentor-only) → `status = 'Completed'` + mentor credits increased + `earning` transaction appended.
- **Ledger Invariant:** `10 + Σ(tx.amount for member) === member.credits` across all seeded, demo, and user-driven flows.

---

## 3. Proposed Architectural Improvements
- **Shared Live Clock Hook:** Replace mount-frozen `useState(() => Date.now())` across views with a shared `useNow()` hook so time-gated UI stays accurate.
- **Automated Domain Test Suite:** Add a unit test runner for `store.ts` invariants and edge cases.
