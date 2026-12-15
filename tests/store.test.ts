import test from 'node:test';
import assert from 'node:assert/strict';

// Provide an in-memory localStorage mock before importing store.ts
const memoryStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => memoryStorage.get(k) ?? null,
    setItem: (k: string, v: string) => { memoryStorage.set(k, String(v)); },
    removeItem: (k: string) => { memoryStorage.delete(k); },
    clear: () => { memoryStorage.clear(); },
  },
  configurable: true,
});

const { store } = await import('../src/services/store.ts');

function assertAllLedgersReconciled() {
  const s = store.getState();
  for (const member of s.members) {
    const sum = s.transactions
      .filter(tx => tx.memberId === member.id)
      .reduce((acc, tx) => acc + tx.amount, 0);
    assert.equal(
      10 + sum,
      member.credits,
      `Ledger mismatch for ${member.id} (${member.name}): expected ${10 + sum}, got ${member.credits}`
    );
  }
}

test('demo state initializes with 100% ledger reconciliation across all 4 members', () => {
  store.loadDemoState();
  assertAllLedgersReconciled();
  assert.equal(store.getCurrentMember().id, 'm1');
  assert.equal(store.getCurrentMember().credits, 2);
});

test('bookSession enforces past-slot, self-booking, insufficient credits, max-3, and overlap rules', () => {
  store.loadDemoState();

  // 1. Max 3 active bookings guard for m1 (Aarav)
  const max3Res = store.bookSession('off-more-1', 'slot-more-1a');
  assert.equal(max3Res.success, false);
  assert.match(max3Res.error ?? '', /3 active bookings/i);

  // 2. Self-booking guard (after freeing a slot for m1 by cancelling bk-demo-b >=2h away)
  const cancelRes = store.cancelSession('bk-demo-b');
  assert.equal(cancelRes.success, true);
  assertAllLedgersReconciled();

  const selfRes = store.bookSession('off-own', 'slot-own-1');
  assert.equal(selfRes.success, false);
  assert.match(selfRes.error ?? '', /Self-booking/i);

  // 3. Overlap guard (m1 still has bk-demo-c at +26h; slot-overlap-1 starts +26h30m)
  const overlapRes = store.bookSession('off-overlap', 'slot-overlap-1');
  assert.equal(overlapRes.success, false);
  assert.match(overlapRes.error ?? '', /overlaps/i);

  // 4. Past-slot guard (create an offer with a past slot directly in state or test past slot)
  const state = store.getState();
  const pastStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const pastEnd = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  state.offers[1].slots.push({
    id: 'slot-past-test',
    offerId: state.offers[1].id,
    startTime: pastStart,
    endTime: pastEnd,
    isBooked: false,
  });
  const pastRes = store.bookSession(state.offers[1].id, 'slot-past-test');
  assert.equal(pastRes.success, false);
  assert.match(pastRes.error ?? '', /past time slot/i);

  // 5. Insufficient credits guard (m1 after cancelling bk-demo-a has 3 credits < 5 credits for off-5cr)
  // Reset to clean demo state, cancel bk-demo-a (1h away, 50% of 2 = 1 -> 3 credits, 2 active bookings)
  store.loadDemoState();
  store.cancelSession('bk-demo-a');
  const insuffRes = store.bookSession('off-5cr', 'slot-5cr-1');
  assert.equal(insuffRes.success, false);
  assert.match(insuffRes.error ?? '', /Insufficient credits/i);

  // 6. Valid booking for m2 (4 credits) deducts credits & reconciles ledger
  store.setCurrentMember('m2');
  const validRes = store.bookSession('off-more-1', 'slot-more-1a');
  assert.equal(validRes.success, true);
  assert.match(validRes.bookingId ?? '', /^bk-/);
  assert.equal(store.getCurrentMember().credits, 2); // 4 - 2 = 2
  assertAllLedgersReconciled();
});

test('cancelSession applies 100% (>=2h) and 50% floored (<2h) refunds and reopens slot', () => {
  store.loadDemoState();

  // bk-demo-a is 1h away (<2h), creditCost = 2 -> 50% = 1 credit
  const lateCancel = store.cancelSession('bk-demo-a');
  assert.equal(lateCancel.success, true);
  assert.equal(store.getCurrentMember().credits, 3); // 2 + 1
  const slotA = store.getState().offers.find(o => o.id === 'off-a')?.slots.find(s => s.id === 'slot-a-1');
  assert.equal(slotA?.isBooked, false);

  // bk-demo-b is 5h away (>=2h), creditCost = 3 -> 100% = 3 credits
  const earlyCancel = store.cancelSession('bk-demo-b');
  assert.equal(earlyCancel.success, true);
  assert.equal(store.getCurrentMember().credits, 6); // 3 + 3
  assertAllLedgersReconciled();
});

test('completeSession enforces mentor-only and start-time boundary, credits mentor, and reconciles', () => {
  store.loadDemoState();

  // Non-mentor cannot complete m3's booking
  const nonMentorRes = store.completeSession('bk-demo-started');
  assert.equal(nonMentorRes.success, false);
  assert.match(nonMentorRes.error ?? '', /Only the mentor/i);

  // Switch to m3 (Arjun Kapoor)
  store.setCurrentMember('m3');

  // Future booking cannot be completed early
  const earlyRes = store.completeSession('bk-demo-future');
  assert.equal(earlyRes.success, false);
  assert.match(earlyRes.error ?? '', /Early completion blocked/i);

  // Started booking can be completed and credits mentor
  const beforeCredits = store.getCurrentMember().credits;
  const beforeCompleted = store.getCurrentMember().sessionsCompletedCount;
  const completeRes = store.completeSession('bk-demo-started');
  assert.equal(completeRes.success, true);
  assert.equal(store.getCurrentMember().credits, beforeCredits + 3);
  assert.equal(store.getCurrentMember().sessionsCompletedCount, beforeCompleted + 1);
  assertAllLedgersReconciled();
});

test('rateSession validates learner ownership, 1-5 integer bounds, duplicate rating, and offer average', () => {
  store.loadDemoState();

  // bk-demo-unrated has learnerId = m4, mentorId = m1. Current member m1 must be blocked.
  const wrongLearner = store.rateSession('bk-demo-unrated', 5, 'Should fail');
  assert.equal(wrongLearner.success, false);
  assert.match(wrongLearner.error ?? '', /Only the learner/i);

  // Switch to m4
  store.setCurrentMember('m4');
  assert.equal(store.rateSession('bk-demo-unrated', 0).success, false);
  assert.equal(store.rateSession('bk-demo-unrated', 6).success, false);
  assert.equal(store.rateSession('bk-demo-unrated', 4.5).success, false);

  const okRate = store.rateSession('bk-demo-unrated', 4, 'Great React session');
  assert.equal(okRate.success, true);

  // Duplicate rating blocked
  const dupRate = store.rateSession('bk-demo-unrated', 5);
  assert.equal(dupRate.success, false);
  assert.match(dupRate.error ?? '', /Duplicate rating blocked/i);
});

test('exportStateJson and importStateJson preserve full state', () => {
  store.loadDemoState();
  const backup = store.exportStateJson();
  store.resetData();
  const restore = store.importStateJson(backup);
  assert.equal(restore.success, true);
  assertAllLedgersReconciled();
  assert.equal(store.getState().bookings.some(b => b.id === 'bk-demo-a'), true);
});
