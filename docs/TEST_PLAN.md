# QA and Testing Strategy: SkillSwap

## 1. Test Scenarios
1. **Credit Deduction & Balance Verification:** Booking a 3-credit session with 10 credits successfully reduces balance to 7 and creates a negative ledger entry.
2. **Insufficient Credits Guard:** Attempting a 5-credit booking with only 4 credits is blocked with a clear validation error.
3. **Self-Booking Prevention:** Mentors cannot book their own created skill offers.
4. **Active Bookings Cap:** Enforce a maximum of 3 active bookings per member.
5. **Overlapping Session Prevention:** Prevent booking a slot that overlaps with an existing active booking.
6. **Refund Calculation:** 
   - Cancellation ≥ 2 hours before start → 100% refund.
   - Cancellation < 2 hours before start → 50% refund (rounded down).
7. **Mentor Completion & Crediting:** Mentors can complete sessions after start time, transferring credits and appending earning transactions.
8. **Rating Constraints:** Exactly one rating per completed session; updates offer rating average.
9. **Persistence & Member Switcher:** State persists across reloads; member switcher updates all views instantly.
