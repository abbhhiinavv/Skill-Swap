import type {
  ActionResult,
  AppState,
  Booking,
  CreateOfferInput,
  LedgerEntry,
  MarketplaceFilters,
  Member,
  SkillOffer,
  TimeSlot,
} from './types';

export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const MAX_ACTIVE_BOOKINGS = 3;

export function getMemberById(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberLedger(ledger: LedgerEntry[], memberId: string): LedgerEntry[] {
  return ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Wallet balance is always computed as startingCredits + sum(ledger entries),
 * ensuring the balance and ledger can never drift out of reconciliation.
 */
export function getMemberBalance(member: Member, ledger: LedgerEntry[]): number {
  const delta = ledger
    .filter((entry) => entry.memberId === member.id)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return member.startingCredits + delta;
}

export function getMemberActiveBookingsCount(bookings: Booking[], memberId: string): number {
  return bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked').length;
}

export function isSlotTaken(slotId: string, bookings: Booking[]): boolean {
  return bookings.some((b) => b.slotId === slotId && b.status !== 'Cancelled');
}

export function getOpenSlotsForOffer(
  offer: SkillOffer,
  bookings: Booking[],
  now = Date.now(),
): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.startTime > now && !isSlotTaken(slot.id, bookings))
    .sort((a, b) => a.startTime - b.startTime);
}

export function getAverageRating(offer: SkillOffer): number {
  if (offer.ratingCount <= 0) return 0;
  return Number((offer.ratingSum / offer.ratingCount).toFixed(2));
}

export interface EnrichedOffer {
  offer: SkillOffer;
  mentorName: string;
  mentorMajor: string;
  openSlots: TimeSlot[];
  openSlotsCount: number;
  isFullyBooked: boolean;
  averageRating: number;
}

export function enrichOffers(state: AppState, now = Date.now()): EnrichedOffer[] {
  const memberMap = new Map(state.members.map((m) => [m.id, m]));
  return state.offers.map((offer) => {
    const mentor = memberMap.get(offer.mentorId);
    const openSlots = getOpenSlotsForOffer(offer, state.bookings, now);
    return {
      offer,
      mentorName: mentor?.name ?? 'Unknown Mentor',
      mentorMajor: mentor?.major ?? '',
      openSlots,
      openSlotsCount: openSlots.length,
      isFullyBooked: openSlots.length === 0,
      averageRating: getAverageRating(offer),
    };
  });
}

export function filterAndSortOffers(
  enriched: EnrichedOffer[],
  filters: MarketplaceFilters,
): EnrichedOffer[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = enriched.filter((item) => {
    if (filters.category !== 'All' && item.offer.category !== filters.category) {
      return false;
    }
    if (filters.level !== 'All' && item.offer.level !== filters.level) {
      return false;
    }
    if (query.length > 0) {
      const titleMatch = item.offer.title.toLowerCase().includes(query);
      const mentorMatch = item.mentorName.toLowerCase().includes(query);
      const categoryMatch = item.offer.category.toLowerCase().includes(query);
      if (!titleMatch && !mentorMatch && !categoryMatch) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'cost-asc':
        return a.offer.creditCost - b.offer.creditCost || b.averageRating - a.averageRating;
      case 'cost-desc':
        return b.offer.creditCost - a.offer.creditCost || b.averageRating - a.averageRating;
      case 'slots-desc':
        return b.openSlotsCount - a.openSlotsCount || b.averageRating - a.averageRating;
      case 'rating-desc':
      default:
        return b.averageRating - a.averageRating || a.offer.creditCost - b.offer.creditCost;
    }
  });
}

export function bookSession(
  state: AppState,
  params: { learnerId: string; offerId: string; slotId: string },
  now = Date.now(),
): ActionResult {
  const learner = getMemberById(state, params.learnerId);
  if (!learner) {
    return { ok: false, state, message: 'Selected member account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === params.offerId);
  if (!offer) {
    return { ok: false, state, message: 'Selected skill offer could not be found.' };
  }

  const mentor = getMemberById(state, offer.mentorId);

  // Rule 5: Block self-booking
  if (offer.mentorId === learner.id) {
    return {
      ok: false,
      state,
      message: 'You cannot book your own skill offer. Switch to another member to test booking this session.',
    };
  }

  const slot = offer.slots.find((s) => s.id === params.slotId);
  if (!slot) {
    return { ok: false, state, message: 'Selected time slot does not exist on this offer.' };
  }

  // Rule 2: Block past or taken slots
  if (slot.startTime <= now) {
    return {
      ok: false,
      state,
      message: 'Slot unavailable: this time slot is already in the past.',
    };
  }

  if (isSlotTaken(slot.id, state.bookings)) {
    return {
      ok: false,
      state,
      message: 'Slot unavailable: another learner has already booked this time slot.',
    };
  }

  const activeBookings = state.bookings.filter(
    (b) => b.learnerId === learner.id && b.status === 'Booked',
  );

  // Rule 3: Max 3 active bookings per learner
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      state,
      message: `Booking limit reached: you already hold ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Rule 4: No overlapping active sessions for the learner
  const overlapping = activeBookings.find(
    (b) => slot.startTime < b.endTime && b.startTime < slot.endTime,
  );
  if (overlapping) {
    return {
      ok: false,
      state,
      message: `Schedule conflict: this slot overlaps with "${overlapping.offerTitle}" (${overlapping.id}).`,
    };
  }

  // Rule 1: Sufficient credits
  const balance = getMemberBalance(learner, state.ledger);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      state,
      message: `Not enough credits: "${offer.title}" costs ${offer.creditCost} credits, and you have ${balance}.`,
    };
  }

  const bookingId = `BK-${state.nextBookingNumber}`;
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    slotId: slot.id,
    mentorId: offer.mentorId,
    mentorName: mentor?.name ?? 'Mentor',
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: now,
    completedAt: null,
    cancelledAt: null,
    refundAmount: null,
    rating: null,
    ratedAt: null,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learner.id,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    note: `Booked session with ${mentor?.name ?? 'Mentor'}`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
    nextBookingNumber: state.nextBookingNumber + 1,
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    bookingId,
    message: `Booking confirmed! Reference ID: ${bookingId}. ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted from your wallet.`,
  };
}

export function previewCancellationRefund(booking: Booking, now = Date.now()): {
  isFullRefund: boolean;
  refundAmount: number;
  hoursRemaining: number;
} {
  const msRemaining = booking.startTime - now;
  const isFullRefund = msRemaining >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);
  return {
    isFullRefund,
    refundAmount,
    hoursRemaining: msRemaining / (60 * 60 * 1000),
  };
}

export function cancelBooking(
  state: AppState,
  params: { bookingId: string; learnerId: string },
  now = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) {
    return { ok: false, state, message: 'Booking record not found.' };
  }

  if (booking.learnerId !== params.learnerId) {
    return { ok: false, state, message: 'Only the learner who booked this session can cancel it.' };
  }

  if (booking.status === 'Completed') {
    return { ok: false, state, message: 'Cannot cancel a session that has already been completed.' };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, state, message: 'This booking has already been cancelled.' };
  }

  const { isFullRefund, refundAmount } = previewCancellationRefund(booking, now);
  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const updatedBookings = state.bookings.map((b) =>
    b.id === booking.id
      ? {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt: now,
          refundAmount,
        }
      : b,
  );

  const refundEntry: LedgerEntry = {
    id: ledgerId,
    memberId: booking.learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    offerId: booking.offerId,
    offerTitle: booking.offerTitle,
    note: isFullRefund
      ? `Full refund (${refundAmount} cr) — cancelled at least 2h before start`
      : `50% rounded-down refund (${refundAmount} cr) — cancelled under 2h before start`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    bookings: updatedBookings,
    ledger: [refundEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    bookingId: booking.id,
    message: isFullRefund
      ? `Booking ${booking.id} cancelled. Full refund of ${refundAmount} credit${refundAmount === 1 ? '' : 's'} credited and slot reopened.`
      : `Booking ${booking.id} cancelled under the 2-hour window. Refunded ${refundAmount} credit${refundAmount === 1 ? '' : 's'} (50% rounded down) and slot reopened.`,
  };
}

export function completeBooking(
  state: AppState,
  params: { bookingId: string; mentorId: string },
  now = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) {
    return { ok: false, state, message: 'Booking record not found.' };
  }

  if (booking.mentorId !== params.mentorId) {
    return { ok: false, state, message: 'Only the session mentor can mark this session completed.' };
  }

  if (booking.status === 'Cancelled') {
    return { ok: false, state, message: 'Not allowed: a cancelled session cannot be marked completed.' };
  }

  if (booking.status === 'Completed') {
    return { ok: false, state, message: 'This session has already been marked completed.' };
  }

  if (now < booking.startTime) {
    return {
      ok: false,
      state,
      message: 'Not allowed: a session can only be marked completed after its scheduled start time.',
    };
  }

  const ledgerId = `LED-${state.nextLedgerNumber}`;

  const updatedBookings = state.bookings.map((b) =>
    b.id === booking.id
      ? {
          ...b,
          status: 'Completed' as const,
          completedAt: now,
        }
      : b,
  );

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: booking.mentorId,
    type: 'earning',
    amount: booking.creditCost,
    bookingId: booking.id,
    offerId: booking.offerId,
    offerTitle: booking.offerTitle,
    note: `Earned ${booking.creditCost} cr teaching ${booking.learnerName}`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    bookings: updatedBookings,
    ledger: [earningEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    bookingId: booking.id,
    message: `Session ${booking.id} marked completed! ${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'} earned and added to your wallet.`,
  };
}

export function rateBooking(
  state: AppState,
  params: { bookingId: string; learnerId: string; rating: number },
  now = Date.now(),
): ActionResult {
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) {
    return { ok: false, state, message: 'Booking record not found.' };
  }

  if (booking.learnerId !== params.learnerId) {
    return { ok: false, state, message: 'Only the learner who attended can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return { ok: false, state, message: 'You can only rate a session after it is marked Completed.' };
  }

  if (booking.rating !== null) {
    return { ok: false, state, message: 'Rating blocked: you have already rated this session once.' };
  }

  if (!Number.isInteger(params.rating) || params.rating < 1 || params.rating > 5) {
    return { ok: false, state, message: 'Please select a valid rating between 1 and 5.' };
  }

  const updatedBookings = state.bookings.map((b) =>
    b.id === booking.id
      ? {
          ...b,
          rating: params.rating,
          ratedAt: now,
        }
      : b,
  );

  const updatedOffers = state.offers.map((offer) =>
    offer.id === booking.offerId
      ? {
          ...offer,
          ratingSum: offer.ratingSum + params.rating,
          ratingCount: offer.ratingCount + 1,
        }
      : offer,
  );

  const nextState: AppState = {
    ...state,
    bookings: updatedBookings,
    offers: updatedOffers,
  };

  return {
    ok: true,
    state: nextState,
    bookingId: booking.id,
    message: `Submitted ${params.rating}/5 rating for "${booking.offerTitle}". Average rating updated.`,
  };
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  now = Date.now(),
): ActionResult {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, state, message: 'Mentor account not found.' };
  }

  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 3) {
    return { ok: false, state, message: 'Offer title must be at least 3 characters long.' };
  }

  if (description.length < 10) {
    return { ok: false, state, message: 'Please provide a brief description (at least 10 characters).' };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return { ok: false, state, message: 'Credit cost must be a whole number between 1 and 5.' };
  }

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return { ok: false, state, message: 'Session duration must be 30 or 60 minutes.' };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return { ok: false, state, message: 'Add at least one valid future time slot before publishing.' };
  }

  const validStarts = [...input.slotStartTimes].sort((a, b) => a - b);
  for (let i = 0; i < validStarts.length; i++) {
    const start = validStarts[i];
    if (!Number.isFinite(start) || start <= now) {
      return { ok: false, state, message: 'All time slots must be in the future.' };
    }
    if (i > 0) {
      const prevEnd = validStarts[i - 1] + input.durationMinutes * 60 * 1000;
      if (start < prevEnd) {
        return { ok: false, state, message: 'Time slots on the same offer cannot overlap each other.' };
      }
    }
  }

  const offerId = `off-${state.nextOfferNumber}`;
  const slots: TimeSlot[] = validStarts.map((start, idx) => ({
    id: `slot-${state.nextOfferNumber}-${idx + 1}`,
    startTime: start,
    endTime: start + input.durationMinutes * 60 * 1000,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId: mentor.id,
    title,
    description,
    category: input.category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    slots,
    ratingSum: 0,
    ratingCount: 0,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferNumber: state.nextOfferNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    offerId,
    message: `Published "${title}" with ${slots.length} open slot${slots.length === 1 ? '' : 's'}.`,
  };
}

export function getMentorBookings(state: AppState, mentorId: string): Booking[] {
  return state.bookings
    .filter((b) => b.mentorId === mentorId)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getLearnerBookings(state: AppState, learnerId: string): Booking[] {
  return state.bookings
    .filter((b) => b.learnerId === learnerId)
    .sort((a, b) => a.startTime - b.startTime);
}

export function getRecommendedOffers(
  state: AppState,
  memberId: string,
  now = Date.now(),
): EnrichedOffer[] {
  const bookedCategories = new Set(
    state.bookings
      .filter((b) => b.learnerId === memberId)
      .map((b) => b.category),
  );

  const enriched = enrichOffers(state, now).filter(
    (item) => item.offer.mentorId !== memberId && !item.isFullyBooked,
  );

  if (bookedCategories.size === 0) {
    return enriched.sort((a, b) => b.averageRating - a.averageRating).slice(0, 3);
  }

  const matched = enriched.filter((item) => bookedCategories.has(item.offer.category));
  const fallback = enriched.filter((item) => !bookedCategories.has(item.offer.category));

  return [
    ...matched.sort((a, b) => b.averageRating - a.averageRating),
    ...fallback.sort((a, b) => b.averageRating - a.averageRating),
  ].slice(0, 3);
}

export interface MentorRank {
  memberId: string;
  name: string;
  major: string;
  completedSessions: number;
  creditsEarned: number;
  averageRating: number;
}

export function getMentorLeaderboard(state: AppState): MentorRank[] {
  return state.members
    .map((m) => {
      const completed = state.bookings.filter(
        (b) => b.mentorId === m.id && b.status === 'Completed',
      );
      const earned = state.ledger
        .filter((e) => e.memberId === m.id && e.type === 'earning')
        .reduce((sum, e) => sum + e.amount, 0);
      const mentorOffers = state.offers.filter((o) => o.mentorId === m.id);
      const totalRatingSum = mentorOffers.reduce((s, o) => s + o.ratingSum, 0);
      const totalRatingCount = mentorOffers.reduce((s, o) => s + o.ratingCount, 0);
      const avg = totalRatingCount > 0 ? Number((totalRatingSum / totalRatingCount).toFixed(2)) : 0;

      return {
        memberId: m.id,
        name: m.name,
        major: m.major,
        completedSessions: completed.length,
        creditsEarned: earned,
        averageRating: avg,
      };
    })
    .sort(
      (a, b) =>
        b.completedSessions - a.completedSessions ||
        b.creditsEarned - a.creditsEarned ||
        b.averageRating - a.averageRating,
    );
}

export function buildLedgerCsv(member: Member, ledgerEntries: LedgerEntry[]): string {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = [
    ['Entry ID', 'Date', 'Type', 'Amount (Credits)', 'Booking ID', 'Skill Offer', 'Note'].join(','),
    ...ledgerEntries.map((entry) =>
      [
        escape(entry.id),
        escape(new Date(entry.createdAt).toISOString()),
        escape(entry.type),
        escape(entry.amount > 0 ? `+${entry.amount}` : entry.amount),
        escape(entry.bookingId),
        escape(entry.offerTitle),
        escape(entry.note),
      ].join(','),
    ),
  ];
  rows.push(
    [
      escape('SUMMARY'),
      escape(new Date().toISOString()),
      escape('reconciliation'),
      escape(getMemberBalance(member, ledgerEntries)),
      escape('-'),
      escape(member.name),
      escape(`Starting ${member.startingCredits} + ledger net`),
    ].join(','),
  );
  return rows.join('\n');
}
