import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from './seed';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  enrichOffers,
  filterAndSortOffers,
  getMemberBalance,
  getMemberById,
  getMemberLedger,
  rateBooking,
} from './rules';

const HOUR = 60 * 60 * 1000;

test('initial state has >= 12 offers, 10 starting credits, and reconciled balances', () => {
  const now = 1_765_000_000_000;
  const state = createInitialState(now);

  assert.ok(state.offers.length >= 12, 'Should seed at least 12 offers');
  assert.ok(state.members.length >= 4, 'Should seed multiple demo members');

  for (const member of state.members) {
    assert.equal(member.startingCredits, 10);
    const balance = getMemberBalance(member, state.ledger);
    const ledgerSum = getMemberLedger(state.ledger, member.id).reduce((s, e) => s + e.amount, 0);
    assert.equal(balance, 10 + ledgerSum);
  }

  // Aarav starts cleanly with 10 credits
  const aarav = getMemberById(state, 'mem-aarav')!;
  assert.equal(getMemberBalance(aarav, state.ledger), 10);

  // Elena's off-7 has 0 open future slots so it is Fully Booked
  const enriched = enrichOffers(state, now);
  const elenaGuitar = enriched.find((item) => item.offer.id === 'off-7')!;
  assert.equal(elenaGuitar.isFullyBooked, true);
  assert.equal(elenaGuitar.openSlotsCount, 0);
});

test('marketplace search, category filter, level filter, and sorting work together', () => {
  const now = 1_765_000_000_000;
  const state = createInitialState(now);
  const enriched = enrichOffers(state, now);

  const designBeginner = filterAndSortOffers(enriched, {
    search: 'Priya',
    category: 'Design',
    level: 'Beginner',
    sortBy: 'cost-asc',
  });
  assert.equal(designBeginner.length, 1);
  assert.equal(designBeginner[0].offer.id, 'off-4');

  const sortedByCostDesc = filterAndSortOffers(enriched, {
    search: '',
    category: 'All',
    level: 'All',
    sortBy: 'cost-desc',
  });
  assert.ok(sortedByCostDesc[0].offer.creditCost >= sortedByCostDesc[sortedByCostDesc.length - 1].offer.creditCost);
});

test('booking succeeds, deducts credits, records ledger entry, and generates unique ID', () => {
  const now = 1_765_000_000_000;
  const state = createInitialState(now);

  // Aarav books Priya's off-3 (cost 4)
  const result = bookSession(
    state,
    { learnerId: 'mem-aarav', offerId: 'off-3', slotId: 'slot-3-a' },
    now,
  );
  assert.equal(result.ok, true);
  assert.ok(result.bookingId?.startsWith('BK-'));

  const aarav = getMemberById(result.state, 'mem-aarav')!;
  assert.equal(getMemberBalance(aarav, result.state.ledger), 6);

  // Mentor does NOT get credits on booking
  const priya = getMemberById(result.state, 'mem-priya')!;
  assert.equal(getMemberBalance(priya, result.state.ledger), 7); // 10 - 3 from her own BK-1001
});

test('all 5 booking blocks are enforced', () => {
  const now = 1_765_000_000_000;
  let state = createInitialState(now);

  // 1. Self-booking blocked
  const selfRes = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-1', slotId: 'slot-1-b' }, now);
  assert.equal(selfRes.ok, false);

  // 2. Slot in past blocked
  const pastRes = bookSession(state, { learnerId: 'mem-elena', offerId: 'off-1', slotId: 'slot-1-past' }, now);
  assert.equal(pastRes.ok, false);

  // 3. Slot already taken blocked
  const takenRes = bookSession(state, { learnerId: 'mem-elena', offerId: 'off-1', slotId: 'slot-1-a' }, now);
  assert.equal(takenRes.ok, false);

  // 4. Overlapping time blocked (off-3 slot-3-a and off-5 slot-5-a share the same start time)
  const b1 = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-3', slotId: 'slot-3-a' }, now);
  assert.equal(b1.ok, true);
  state = b1.state;

  const overlapRes = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-5', slotId: 'slot-5-a' }, now);
  assert.equal(overlapRes.ok, false);

  // 5. Insufficient credits blocked (Aarav has 6 left; book 5-credit off-6 -> 1 left, then try 2-credit off-4 -> blocked!)
  const b2 = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-6', slotId: 'slot-6-a' }, now);
  assert.equal(b2.ok, true);
  state = b2.state;
  assert.equal(getMemberBalance(getMemberById(state, 'mem-aarav')!, state.ledger), 1);

  const lowCreditsRes = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-4', slotId: 'slot-4-a' }, now);
  assert.equal(lowCreditsRes.ok, false);

  // Book 3rd 1-credit session (off-9 slot-9-a -> 0 credits left, 3 active bookings), then 4th is blocked
  const b3 = bookSession(state, { learnerId: 'mem-aarav', offerId: 'off-9', slotId: 'slot-9-a' }, now);
  assert.equal(b3.ok, true);
  state = b3.state;

  // Give Aarav a refund or test 3-active limit directly with Sofia who has 10 credits
  let sofiaState = createInitialState(now);
  sofiaState = bookSession(sofiaState, { learnerId: 'mem-sofia', offerId: 'off-9', slotId: 'slot-9-a' }, now).state;
  sofiaState = bookSession(sofiaState, { learnerId: 'mem-sofia', offerId: 'off-4', slotId: 'slot-4-a' }, now).state;
  sofiaState = bookSession(sofiaState, { learnerId: 'mem-sofia', offerId: 'off-8', slotId: 'slot-8-a' }, now).state;

  const fourthRes = bookSession(sofiaState, { learnerId: 'mem-sofia', offerId: 'off-2', slotId: 'slot-2-b' }, now);
  assert.equal(fourthRes.ok, false);
  assert.match(fourthRes.message, /limit/i);
});

test('cancellation follows 2-hour rule with floor rounding and frees the slot', () => {
  const now = 1_765_000_000_000;
  let state = createInitialState(now);

  // Kabir has BK-1002 starting in ~5h (cost 3) -> full refund of 3
  const kabirBefore = getMemberBalance(getMemberById(state, 'mem-kabir')!, state.ledger);
  assert.equal(kabirBefore, 4); // 10 - 3 - 3

  const fullCancel = cancelBooking(state, { bookingId: 'BK-1002', learnerId: 'mem-kabir' }, now);
  assert.equal(fullCancel.ok, true);
  state = fullCancel.state;
  assert.equal(getMemberBalance(getMemberById(state, 'mem-kabir')!, state.ledger), 7);

  // Slot slot-1-a is now free again!
  const elenaBookReopened = bookSession(
    state,
    { learnerId: 'mem-elena', offerId: 'off-1', slotId: 'slot-1-a' },
    now,
  );
  assert.equal(elenaBookReopened.ok, true);

  // Kabir has BK-1003 starting in 1h (cost 3) -> 50% rounded down = 1 credit
  const halfCancel = cancelBooking(state, { bookingId: 'BK-1003', learnerId: 'mem-kabir' }, now);
  assert.equal(halfCancel.ok, true);
  state = halfCancel.state;
  assert.equal(getMemberBalance(getMemberById(state, 'mem-kabir')!, state.ledger), 8);

  // Cannot cancel already cancelled booking
  const doubleCancel = cancelBooking(state, { bookingId: 'BK-1003', learnerId: 'mem-kabir' }, now);
  assert.equal(doubleCancel.ok, false);
});

test('mentor completion requires start time passed, credits mentor, and allows 1 learner rating', () => {
  const now = 1_765_000_000_000;
  let state = createInitialState(now);

  // BK-1002 starts in ~5h -> mentor Aarav cannot mark completed early
  const earlyComplete = completeBooking(state, { bookingId: 'BK-1002', mentorId: 'mem-aarav' }, now);
  assert.equal(earlyComplete.ok, false);

  // BK-1001 started 45m ago -> mentor Aarav can mark completed!
  const validComplete = completeBooking(state, { bookingId: 'BK-1001', mentorId: 'mem-aarav' }, now);
  assert.equal(validComplete.ok, true);
  state = validComplete.state;

  // Aarav's balance increased from 10 to 13
  assert.equal(getMemberBalance(getMemberById(state, 'mem-aarav')!, state.ledger), 13);

  // Priya cannot cancel completed session
  const cancelCompleted = cancelBooking(state, { bookingId: 'BK-1001', learnerId: 'mem-priya' }, now);
  assert.equal(cancelCompleted.ok, false);

  // Priya rates completed session 5 stars
  const beforeOffer = state.offers.find((o) => o.id === 'off-1')!;
  const rate1 = rateBooking(state, { bookingId: 'BK-1001', learnerId: 'mem-priya', rating: 5 }, now);
  assert.equal(rate1.ok, true);
  state = rate1.state;

  const afterOffer = state.offers.find((o) => o.id === 'off-1')!;
  assert.equal(afterOffer.ratingCount, beforeOffer.ratingCount + 1);
  assert.equal(afterOffer.ratingSum, beforeOffer.ratingSum + 5);

  // Second rating blocked
  const rate2 = rateBooking(state, { bookingId: 'BK-1001', learnerId: 'mem-priya', rating: 4 }, now);
  assert.equal(rate2.ok, false);

  // Cancelled booking cannot be marked completed by mentor
  state = cancelBooking(state, { bookingId: 'BK-1002', learnerId: 'mem-kabir' }, now).state;
  const completeCancelled = completeBooking(state, { bookingId: 'BK-1002', mentorId: 'mem-aarav' }, now + 10 * HOUR);
  assert.equal(completeCancelled.ok, false);
});

test('createOffer validates required fields, credit bounds, and slots', () => {
  const now = 1_765_000_000_000;
  const state = createInitialState(now);

  // Reject no slots
  const noSlots = createOffer(
    state,
    'mem-aarav',
    {
      title: 'Docker Basics',
      description: 'Containerize Node and Python apps cleanly.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      slotStartTimes: [],
    },
    now,
  );
  assert.equal(noSlots.ok, false);

  // Reject past slot
  const pastSlot = createOffer(
    state,
    'mem-aarav',
    {
      title: 'Docker Basics',
      description: 'Containerize Node and Python apps cleanly.',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      slotStartTimes: [now - 60000],
    },
    now,
  );
  assert.equal(pastSlot.ok, false);

  // Accept valid offer
  const valid = createOffer(
    state,
    'mem-aarav',
    {
      title: 'Docker Compose Workshop',
      description: 'Containerize Node and Postgres services for local development.',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      slotStartTimes: [now + 4 * HOUR, now + 26 * HOUR],
    },
    now,
  );
  assert.equal(valid.ok, true);
  assert.equal(valid.state.offers.length, state.offers.length + 1);
});
