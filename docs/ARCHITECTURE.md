# System Architecture: SkillSwap

## 1. Architecture Overview
SkillSwap is structured around a clean separation of concerns:
- **Presentation Layer:** React components styled with Tailwind CSS v4 and animated with Framer Motion.
- **State & Domain Layer:** Centralized service layer (`src/services/store.ts` and `src/services/domain.ts`) encapsulating all business logic, validation rules, and ledger calculations.
- **Persistence Layer:** LocalStorage wrapper with automatic state hydration, versioning, and reset capabilities.

```
[ UI Components (Views, Modals, Cards) ]
               │
               ▼
[ State & Domain Services (Business Logic, Validation) ]
               │
               ▼
[ LocalStorage Persistence Layer ]
```

## 2. Core Domain Flows
### Booking Lifecycle
`Available Slot` → `Validation (Credits, Overlaps, Max Bookings, Self-Booking)` → `Booking Created` → `Credits Deducted (Ledger Entry)` → `Status: Booked` → `Completed/Cancelled`

### Credit Ledger Reconciliation
`Balance = Initial (10) + Σ(Earnings) - Σ(Bookings) + Σ(Refunds)`
