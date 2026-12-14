export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Music'
  | 'Academics'
  | 'Productivity';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  bio: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTime: number;
  endTime: number;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number;
  slots: TimeSlot[];
  ratingSum: number;
  ratingCount: number;
  createdAt: number;
}

export interface Booking {
  id: string;
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  slotId: string;
  mentorId: string;
  mentorName: string;
  learnerId: string;
  learnerName: string;
  startTime: number;
  endTime: number;
  creditCost: number;
  status: BookingStatus;
  createdAt: number;
  completedAt: number | null;
  cancelledAt: number | null;
  refundAmount: number | null;
  rating: number | null;
  ratedAt: number | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number;
  bookingId: string;
  offerId: string;
  offerTitle: string;
  note: string;
  createdAt: number;
}

export interface AppState {
  version: number;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  nextBookingNumber: number;
  nextOfferNumber: number;
  nextLedgerNumber: number;
}

export interface ActionResult {
  ok: boolean;
  state: AppState;
  message: string;
  bookingId?: string;
  offerId?: string;
}

export type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc' | 'slots-desc';

export interface MarketplaceFilters {
  search: string;
  category: string;
  level: string;
  sortBy: SortOption;
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number;
  slotStartTimes: number[];
}
