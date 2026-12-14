import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Trash2, CheckCircle2, AlertCircle, Trophy } from 'lucide-react';
import type { EnrichedOffer, MentorRank } from '../core/rules';
import type {
  Booking,
  CreateOfferInput,
  Member,
  SessionDuration,
  SkillCategory,
  SkillLevel,
} from '../core/types';
import { formatRelativeHint, formatSlotRange, toDatetimeLocalValue } from '../core/format';

interface MentorDeskViewProps {
  activeMember: Member;
  mentorBookings: Booking[];
  mentorOffers: EnrichedOffer[];
  leaderboard: MentorRank[];
  onCompleteBooking: (bookingId: string) => void;
  onCreateOffer: (input: CreateOfferInput) => { ok: boolean; message: string };
}

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Productivity',
];
const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export function MentorDeskView({
  activeMember,
  mentorBookings,
  mentorOffers,
  leaderboard,
  onCompleteBooking,
  onCreateOffer,
}: MentorDeskViewProps) {
  const now = Date.now();
  const defaultSlot = toDatetimeLocalValue(now + 24 * 60 * 60 * 1000);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<string>('3');
  const [slotInput, setSlotInput] = useState<string>(defaultSlot);
  const [slotStartTimes, setSlotStartTimes] = useState<number[]>([]);
  const [formFeedback, setFormFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleAddSlot = () => {
    setFormFeedback(null);
    if (!slotInput) {
      setFormFeedback({ ok: false, message: 'Pick a date and time before adding a slot.' });
      return;
    }
    const parsed = new Date(slotInput).getTime();
    if (!Number.isFinite(parsed)) {
      setFormFeedback({ ok: false, message: 'Invalid date/time format for slot.' });
      return;
    }
    if (parsed <= Date.now()) {
      setFormFeedback({ ok: false, message: 'Time slots must be scheduled in the future.' });
      return;
    }
    if (slotStartTimes.includes(parsed)) {
      setFormFeedback({ ok: false, message: 'That exact start time is already added.' });
      return;
    }
    setSlotStartTimes((prev) => [...prev, parsed].sort((a, b) => a - b));
  };

  const handleQuickAddOffset = (hoursAhead: number) => {
    setFormFeedback(null);
    const target = Math.ceil((Date.now() + hoursAhead * 60 * 60 * 1000) / (15 * 60 * 1000)) * (15 * 60 * 1000);
    if (!slotStartTimes.includes(target)) {
      setSlotStartTimes((prev) => [...prev, target].sort((a, b) => a - b));
    }
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCost = Number(creditCost);
    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost: Number.isInteger(parsedCost) ? parsedCost : -1,
      slotStartTimes,
    });
    setFormFeedback(res);
    if (res.ok) {
      setTitle('');
      setDescription('');
      setSlotStartTimes([]);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Column: Incoming Mentor Bookings + Mentor Offers */}
      <div className="space-y-6 lg:col-span-7">
        <section
          aria-labelledby="mentor-bookings-heading"
          className="rounded-xl border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#0D1322]"
        >
          <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <h2 id="mentor-bookings-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Sessions Booked on Your Offers · {activeMember.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sorted by start time. Mark a session Completed after its start time to receive credits.
            </p>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No learner bookings on your offers yet.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Create a new offer on the right or switch to another member to book one of your open slots.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800" data-testid="mentor-bookings-list">
              {mentorBookings.map((booking) => {
                const canCompleteByTime = now >= booking.startTime;
                return (
                  <div
                    key={booking.id}
                    data-testid={`mentor-booking-${booking.id}`}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                          {booking.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            booking.status === 'Completed'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : booking.status === 'Booked'
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeHint(booking.startTime, now)}</span>
                      </div>
                      <h3 className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {booking.offerTitle}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Learner: <span className="font-medium">{booking.learnerName}</span> ·{' '}
                        {formatSlotRange(booking.startTime, booking.endTime)} ·{' '}
                        <span className="font-mono font-semibold tabular-nums">{booking.creditCost} cr</span>
                      </p>
                    </div>

                    <div className="shrink-0">
                      {booking.status === 'Booked' ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => onCompleteBooking(booking.id)}
                          className={`h-10 cursor-pointer rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                            canCompleteByTime
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          Mark Completed (+{booking.creditCost} cr)
                        </motion.button>
                      ) : booking.status === 'Completed' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          Paid Out (+{booking.creditCost} cr)
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Cancelled (Cannot complete)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Mentor's Published Offers */}
        <section
          aria-labelledby="your-offers-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0D1322]"
        >
          <h2 id="your-offers-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            Your Published Offers ({mentorOffers.length})
          </h2>
          {mentorOffers.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              You haven&apos;t published any skill offers yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {mentorOffers.map((item) => (
                <div key={item.offer.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">{item.offer.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.offer.category} · {item.offer.level} · {item.offer.durationMinutes} min ·{' '}
                      <span className="font-mono tabular-nums">{item.offer.creditCost} cr</span>
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      item.isFullyBooked
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {item.isFullyBooked ? 'Fully Booked' : `${item.openSlotsCount} open slots`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Optional Enhancement: Top Mentors Leaderboard */}
        <section
          aria-labelledby="leaderboard-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0D1322]"
        >
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <h2 id="leaderboard-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Top Mentors Leaderboard
            </h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-4">Mentor</th>
                  <th className="py-2 px-3 text-right">Completed</th>
                  <th className="py-2 px-3 text-right">Earned</th>
                  <th className="py-2 pl-3 text-right">Avg Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {leaderboard.map((row, index) => (
                  <tr key={row.memberId}>
                    <td className="py-2.5 pr-4">
                      <span className="font-mono text-xs text-slate-400 mr-2">{index + 1}.</span>
                      <span className="font-medium text-slate-900 dark:text-slate-100">{row.name}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.completedSessions}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{row.creditsEarned} cr
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.averageRating > 0 ? row.averageRating.toFixed(1) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Right Column: Create New Offer Form */}
      <div className="lg:col-span-5">
        <section
          aria-labelledby="create-offer-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0D1322]"
        >
          <h2 id="create-offer-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            Create a New Skill Offer
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Set credit cost (1–5), duration (30 or 60 min), and at least one upcoming time slot.
          </p>

          <form onSubmit={handleSubmitOffer} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="offer-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Docker & Local Dev Containers"
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="offer-description" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                id="offer-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will the learner walk away able to do?"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-level" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-duration" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) as SessionDuration)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div>
                <label htmlFor="offer-cost" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={1}
                  max={5}
                  value={creditCost}
                  onChange={(e) => setCreditCost(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Time Slots Builder */}
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <label htmlFor="slot-datetime-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Add Open Time Slots
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="slot-datetime-input"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Slot</span>
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(4)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +4 hours
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(24)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +1 day
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(48)}
                  className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  +2 days
                </button>
              </div>

              {slotStartTimes.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  <AnimatePresence>
                    {slotStartTimes.map((start) => (
                      <motion.li
                        key={start}
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 12 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {formatSlotRange(start, start + durationMinutes * 60 * 1000)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSlotStartTimes((prev) => prev.filter((t) => t !== start))}
                          aria-label="Remove slot"
                          className="cursor-pointer text-slate-400 transition-colors hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              ) : (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No slots added yet. At least 1 future time slot is required.
                </p>
              )}
            </div>

            <AnimatePresence>
              {formFeedback && (
                <motion.div
                  key={formFeedback.message}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  role={formFeedback.ok ? 'status' : 'alert'}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                    formFeedback.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200'
                  }`}
                >
                  {formFeedback.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>{formFeedback.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              className="h-10 w-full cursor-pointer rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Publish Skill Offer
            </motion.button>
          </form>
        </section>
      </div>
    </div>
  );
}
