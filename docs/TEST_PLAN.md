# QA and Test Plan: SkillSwap

**Student Roll Number:** `2601030018`  
**Version:** 2.0 (Aligned to Actual Codebase)  
**Last Updated:** 2026-12-15

---

## 1. Business Logic & Domain Test Cases (`store.ts`)

| ID | Scenario | Expected Behavior | Status |
|----|----------|-------------------|--------|
| **TP-01** | **Booking & Credit Deduction** | Booking a `3`-credit future slot deducts `3` from learner (`10 → 7`), marks `slot.isBooked = true`, creates `Booking` (`status: 'Booked'`), and prepends negative `booking` transaction. | **Implemented** |
| **TP-02** | **Insufficient Credits Guard** | Attempting a `5`-credit offer with `4` credits fails with `"Insufficient credits..."` and leaves state unchanged. | **Implemented** |
| **TP-03** | **Self-Booking Prevention** | Booking an offer where `offer.mentorId === currentMember.id` fails with `"Self-booking violation..."`. | **Implemented** |
| **TP-04** | **Active Bookings Cap (Max 3)** | A learner with `3` active `Booked` sessions is blocked on the 4th booking attempt. | **Implemented** |
| **TP-05** | **Overlapping Session Prevention** | Booking a slot whose `[startTime, endTime)` overlaps any active learner booking fails with `"Schedule conflict..."`. | **Implemented** |
| **TP-06** | **Past-Slot Booking Guard** | Store-level `bookSession()` rejects slots whose `startTime <= Date.now()`. | **Scheduled (Phase 4)** |
| **TP-07** | **Cancellation Refund Tiers** | Cancelling `≥ 2h` before `startTime` refunds `100%`; `< 2h` refunds `Math.floor(creditCost * 0.5)`; reopens slot and appends `refund` transaction. | **Implemented** |
| **TP-08** | **Mentor Completion & Time Gate** | Only `booking.mentorId` can complete; `now < startTime` is blocked (`"Early completion blocked..."`); `now >= startTime` sets `Completed`, credits mentor, increments `sessionsCompletedCount`, and appends `earning` transaction. | **Implemented** |
| **TP-09** | **Rating Constraints** | Completed session allows one rating (`1–5` integer); updates `offer.rating` (1 decimal) and `offer.reviewCount`. Learner ownership & `1–5` bounds enforced in store. | **Partial → Hardening in Phase 4** |
| **TP-10** | **Ledger Reconciliation Invariant** | Across all 4 demo members and after every mutation, `10 + Σ(tx.amount) === member.credits`. | **Implemented** |

---

## 2. UI, Persistence & Feature Test Cases

| ID | Feature | Verification Steps | Status |
|----|---------|-------------------|--------|
| **TP-11** | **Marketplace Search, Filter & Sort** | Filter by each of the 6 categories, 3 levels, search query, and 4 sort orders; verify counts and empty state. | **Implemented** |
| **TP-12** | **CSV Export & JSON Backup/Restore** | Export CSV in `WalletView`; export JSON backup, reset data, restore JSON backup, and verify full state restoration. | **Implemented** |
| **TP-13** | **Offer Draft Autosave** | Type in Mentor Desk `Create Skill Offer` modal, close without submitting, reopen, and verify draft fields are restored. | **Implemented** |
| **TP-14** | **9-Step Guided Demo Tour** | Click `Start Demo`, verify `buildDemoState()` loads, follow spotlighted steps across modules, verify `Reset Demo Data`. | **Implemented** |
| **TP-15** | **Theme & Roll Number Sync** | Toggle Light/Dark theme and reload; edit roll number to `2601030018` in Dashboard and verify immediate sync in Sidebar & reload persistence. | **Implemented** |
| **TP-16** | **Responsive Desktop & Mobile** | Verify sidebar on `≥1024px`, mobile drawer + bottom nav on `<1024px`, and zero horizontal overflow. | **Implemented** |
