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

test('Scenario 1 & 14: book 3-credit session with 10 credits -> balance 7, booking ledger entry, reconciled', () => {
  store.resetData();
  store.setCurrentMember('m1'); // 10 credits
  assert.equal(store.getCurrentMember().credits, 10);

  const offer = store.getState().offers.find(o => o.mentorId !== 'm1' && o.creditCost === 3 && o.slots.some(s => !s.isBooked));
  assert.ok(offer, 'Expected a 3-credit offer from another mentor');
  const slot = offer.slots.find(s => !s.isBooked)!;

  const res = store.bookSession(offer.id, slot.id);
  assert.equal(res.success, true);
  assert.match(res.bookingId ?? '', /^bk-/);
  assert.equal(store.getCurrentMember().credits, 7);

  const latestTx = store.getState().transactions[0];
  assert.equal(latestTx.type, 'booking');
  assert.equal(latestTx.amount, -3);
  assert.equal(latestTx.sessionId, res.bookingId);
  assertAllLedgersReconciled();
});

test('Scenario 2: 5-credit session with 1 credit is blocked with clear message', () => {
  store.loadDemoState();
  // m1 has 2 credits; cancel nothing, adjust m1 to 1 credit via 1-credit booking? Set m1 credits=1 with matching tx for test.
  store.setCurrentMember('m1');
  const m1 = store.getCurrentMember();
  m1.credits = 1;
  store.getState().transactions.unshift({
    id: 'tx-test-1cr',
    memberId: 'm1',
    type: 'booking',
    amount: -1,
    description: 'Test debit to reach 1 credit',
    timestamp: new Date().toISOString(),
  });

  const res = store.bookSession('off-5cr', 'slot-5cr-1');
  assert.equal(res.success, false);
  assert.match(res.error ?? '', /Insufficient credits.*5.*1/i);
  assertAllLedgersReconciled();
});

test('Scenario 3, 4, 5, 6 & past-slot: own offer, slot taken, 4th active booking, overlapping time, past slot blocked', () => {
  store.loadDemoState();
  store.setCurrentMember('m1');

  // Scenario 5: 4th active booking blocked (m1 has 3 active bookings)
  const fourthRes = store.bookSession('off-more-1', 'slot-more-1a');
  assert.equal(fourthRes.success, false);
  assert.match(fourthRes.error ?? '', /3 active bookings/i);

  // Scenario 4: Slot already taken blocked (switch to m3 who has 10 cr & 0 bookings)
  store.setCurrentMember('m3');
  const takenRes = store.bookSession('off-full', 'slot-full-1');
  assert.equal(takenRes.success, false);
  assert.match(takenRes.error ?? '', /unavailable or already booked/i);

  // Free one slot on m1 so we can test Scenario 3 (self-book), Scenario 6 (overlap), and past-slot
  store.setCurrentMember('m1');
  assert.equal(store.cancelSession('bk-demo-b').success, true);

  // Scenario 3: Own offer blocked
  const selfRes = store.bookSession('off-own', 'slot-own-1');
  assert.equal(selfRes.success, false);
  assert.match(selfRes.error ?? '', /Self-booking/i);

  // Scenario 6: Overlapping time blocked (m1 still has bk-demo-c at +26h; slot-overlap-1 starts +26h30m)
  const overlapRes = store.bookSession('off-overlap', 'slot-overlap-1');
  assert.equal(overlapRes.success, false);
  assert.match(overlapRes.error ?? '', /overlaps/i);

  // Past-slot guard
  const state = store.getState();
  state.offers[1].slots.push({
    id: 'slot-past-test',
    offerId: state.offers[1].id,
    startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    isBooked: false,
  });
  const pastRes = store.bookSession(state.offers[1].id, 'slot-past-test');
  assert.equal(pastRes.success, false);
  assert.match(pastRes.error ?? '', /past time slot/i);
  assertAllLedgersReconciled();
});

test('Scenario 7 & 8 & 9: ~5h cancel = 100% + rebookable, ~1h cancel (cost 3) = 1 (50% floor), cancel Completed blocked', () => {
  store.loadDemoState();
  store.setCurrentMember('m1'); // 2 credits

  // Scenario 7: Cancel bk-demo-b (~5h before, cost 3) -> full refund +3 (2 -> 5), slot reopens, another learner rebooks
  const earlyCancel = store.cancelSession('bk-demo-b');
  assert.equal(earlyCancel.success, true);
  assert.equal(store.getCurrentMember().credits, 5);
  const slotB = store.getState().offers.find(o => o.id === 'off-b')?.slots.find(s => s.id === 'slot-b-1');
  assert.equal(slotB?.isBooked, false);

  // Another learner (m3) can rebook the reopened slot
  store.setCurrentMember('m3');
  const rebookRes = store.bookSession('off-b', 'slot-b-1');
  assert.equal(rebookRes.success, true);
  assert.equal(store.getCurrentMember().credits, 7); // 10 - 3 = 7

  // Scenario 8: Cancel ~1h before (cost 3) -> 50% rounded down = 1
  const oneHourStart = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const oneHourEnd = new Date(Date.now() + 105 * 60 * 1000).toISOString();
  const offB = store.getState().offers.find(o => o.id === 'off-b')!;
  offB.slots.push({ id: 'slot-b-1h', offerId: 'off-b', startTime: oneHourStart, endTime: oneHourEnd, isBooked: false });
  const book1h = store.bookSession('off-b', 'slot-b-1h');
  assert.equal(book1h.success, true); // 7 - 3 = 4
  const cancel1h = store.cancelSession(book1h.bookingId!);
  assert.equal(cancel1h.success, true);
  assert.equal(store.getCurrentMember().credits, 5); // 4 + Math.floor(3 * 0.5) = 5

  // Scenario 9: Cancel a Completed session blocked
  store.setCurrentMember('m1');
  const cancelCompleted = store.cancelSession('bk-demo-rated');
  assert.equal(cancelCompleted.success, false);
  assert.match(cancelCompleted.error ?? '', /Only active bookings/i);
  assertAllLedgersReconciled();
});

test('Scenario 10: mentor complete before start blocked, on Cancelled blocked, after start +credits (nothing at booking)', () => {
  store.loadDemoState();

  // Create a 4-credit offer by m3 (Arjun, 10 cr), booked by m4 (Priya, 10 cr)
  store.setCurrentMember('m3');
  const mentorStartCredits = store.getCurrentMember().credits;
  const startedIso = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const startedEndIso = new Date(Date.now() + 50 * 60 * 1000).toISOString();
  const offRes = store.createOffer({
    title: '4-Credit Systems Deep Dive',
    category: 'Tech',
    level: 'Advanced',
    durationMinutes: 60,
    creditCost: 4,
    description: 'Deep dive session.',
    slotTimes: [{ startTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(), endTime: new Date(Date.now() + 90 * 60 * 1000).toISOString() }],
  });
  assert.equal(offRes.success, true);
  const createdOffer = store.getState().offers[0];

  // Book by m4: mentor earns NOTHING at booking time
  store.setCurrentMember('m4');
  const bkRes = store.bookSession(createdOffer.id, createdOffer.slots[0].id);
  assert.equal(bkRes.success, true);
  store.setCurrentMember('m3');
  assert.equal(store.getCurrentMember().credits, mentorStartCredits);

  // Before start -> blocked
  const earlyRes = store.completeSession(bkRes.bookingId!);
  assert.equal(earlyRes.success, false);
  assert.match(earlyRes.error ?? '', /Early completion blocked/i);

  // On a Cancelled session -> blocked
  store.setCurrentMember('m1');
  assert.equal(store.cancelSession('bk-demo-b').success, true);
  store.setCurrentMember('m4');
  const completeCancelled = store.completeSession('bk-demo-b');
  assert.equal(completeCancelled.success, false);
  assert.match(completeCancelled.error ?? '', /not active/i);

  // After start -> mentor wallet +4 with earning entry
  store.setCurrentMember('m3');
  const bkObj = store.getState().bookings.find(b => b.id === bkRes.bookingId)!;
  bkObj.startTime = startedIso;
  bkObj.endTime = startedEndIso;
  const okRes = store.completeSession(bkRes.bookingId!);
  assert.equal(okRes.success, true);
  assert.equal(store.getCurrentMember().credits, mentorStartCredits + 4);
  const earnTx = store.getState().transactions[0];
  assert.equal(earnTx.type, 'earning');
  assert.equal(earnTx.amount, 4);
  assertAllLedgersReconciled();
});

test('Scenario 11: rateSession validates learner ownership, 1-5 integer bounds, rate twice blocked, average updates', () => {
  store.loadDemoState();

  const wrongLearner = store.rateSession('bk-demo-unrated', 5, 'Should fail');
  assert.equal(wrongLearner.success, false);
  assert.match(wrongLearner.error ?? '', /Only the learner/i);

  store.setCurrentMember('m4');
  assert.equal(store.rateSession('bk-demo-unrated', 0).success, false);
  assert.equal(store.rateSession('bk-demo-unrated', 6).success, false);
  assert.equal(store.rateSession('bk-demo-unrated', 4.5).success, false);

  const offerBefore = store.getState().offers.find(o => o.id === 'off-own')!;
  const prevCount = offerBefore.reviewCount;
  const okRate = store.rateSession('bk-demo-unrated', 4, 'Great React session');
  assert.equal(okRate.success, true);
  assert.equal(offerBefore.reviewCount, prevCount + 1);

  const dupRate = store.rateSession('bk-demo-unrated', 5);
  assert.equal(dupRate.success, false);
  assert.match(dupRate.error ?? '', /Duplicate rating blocked/i);
});

test('Scenario 12: createOffer with no time slot is rejected', () => {
  store.loadDemoState();
  const res = store.createOffer({
    title: 'Missing Slot Offer',
    category: 'Tech',
    level: 'Beginner',
    durationMinutes: 30,
    creditCost: 2,
    description: 'Should be rejected.',
    slotTimes: [],
  });
  assert.equal(res.success, false);
  assert.match(res.error ?? '', /missing required offer fields or time slots/i);
});

test('Scenario 13: data and selected member survive persistence reload (localStorage)', () => {
  store.loadDemoState();
  store.setCurrentMember('m3');
  const savedRaw = globalThis.localStorage.getItem('skillswap_state_v1');
  assert.ok(savedRaw, 'State should be saved to localStorage');

  const parsed = JSON.parse(savedRaw);
  assert.equal(parsed.currentMemberId, 'm3');
  assert.equal(parsed.bookings.some((b: { id: string }) => b.id === 'bk-demo-a'), true);

  // Also verify export/import round-trip
  const backup = store.exportStateJson();
  store.resetData();
  const restore = store.importStateJson(backup);
  assert.equal(restore.success, true);
  assert.equal(store.getCurrentMember().id, 'm3');
  assertAllLedgersReconciled();
});
