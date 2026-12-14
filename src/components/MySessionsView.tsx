import { useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, List, Star, AlertCircle } from 'lucide-react';
import { previewCancellationRefund } from '../core/rules';
import type { Booking, BookingStatus, Member } from '../core/types';
import { formatDayHeading, formatRelativeHint, formatSlotRange } from '../core/format';

interface MySessionsViewProps {
  activeMember: Member;
  bookings: Booking[];
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, rating: number) => void;
  onGoToMarketplace: () => void;
}

export function MySessionsView({
  activeMember,
  bookings,
  onCancelBooking,
  onRateBooking,
  onGoToMarketplace,
}: MySessionsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [selectedRatings, setSelectedRatings] = useState<Record<string, number>>({});
  const now = Date.now();

  const filtered = bookings.filter((b) => (statusFilter === 'All' ? true : b.status === statusFilter));

  // Group for calendar view by day
  const groupedByDay = filtered.reduce<Record<string, Booking[]>>((acc, booking) => {
    const dayKey = formatDayHeading(booking.startTime);
    if (!acc[dayKey]) acc[dayKey] = [];
    acc[dayKey].push(booking);
    return acc;
  }, {});

  const statusTextClass: Record<BookingStatus, string> = {
    Booked: 'text-blue-700 dark:text-blue-400',
    Completed: 'text-emerald-700 dark:text-emerald-400',
    Cancelled: 'text-slate-500 dark:text-slate-400',
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08] dark:bg-[#0D1322]">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            My Learning Sessions · {activeMember.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cancel booked sessions (&ge; 2h for 100% refund, &lt; 2h for 50% rounded down) or rate completed ones once.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#070B14]">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`relative h-8 cursor-pointer rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sessions-status-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-[#131C31]"
                    />
                  )}
                  <span className="relative z-10">{status}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#070B14]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {viewMode === 'list' && (
                <motion.span
                  layoutId="sessions-view-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-[#131C31]"
                />
              )}
              <List className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`relative inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'calendar'
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {viewMode === 'calendar' && (
                <motion.span
                  layoutId="sessions-view-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-[#131C31]"
                />
              )}
              <Calendar className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Schedule</span>
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#0D1322]">
          <p className="text-base font-medium text-slate-900 dark:text-slate-100">
            No {statusFilter === 'All' ? '' : statusFilter.toLowerCase() + ' '}sessions found.
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse the Skill Marketplace to book an open slot with a peer mentor.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="mt-4 h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
          >
            Browse Marketplace
          </button>
        </div>
      ) : viewMode === 'calendar' ? (
        <div className="space-y-4">
          {Object.entries(groupedByDay).map(([day, items]) => (
            <section
              key={day}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0D1322]"
            >
              <h3 className="font-display border-b border-slate-100 pb-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                {day}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((b) => (
                  <div key={b.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {b.id} · {formatSlotRange(b.startTime, b.endTime)}
                      </p>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {b.offerTitle} <span className="text-sm font-normal text-slate-500">with {b.mentorName}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {b.creditCost} cr
                      </span>
                      <span className={statusTextClass[b.status]}>{b.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-3" data-testid="my-sessions-list">
          {filtered.map((booking) => {
            const refundPreview = previewCancellationRefund(booking, now);
            const currentPick = selectedRatings[booking.id] ?? 5;

            return (
              <motion.article
                key={booking.id}
                initial={{ opacity: 0.85, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.14, ease: 'easeOut' }}
                data-testid={`session-card-${booking.id}`}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#0D1322]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {booking.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{booking.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusTextClass[booking.status]}`}>
                        {booking.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeHint(booking.startTime, now)}</span>
                    </div>

                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                      {booking.offerTitle}
                    </h3>

                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Mentor: <span className="font-medium text-slate-800 dark:text-slate-100">{booking.mentorName}</span>
                      {' · '}
                      {formatSlotRange(booking.startTime, booking.endTime)}
                      {' · '}
                      <span className="font-mono font-semibold tabular-nums">
                        {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                    </p>
                  </div>

                  {/* Action Zone */}
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {booking.status === 'Booked' && (
                      <div className="flex flex-col items-start gap-1.5 sm:items-end">
                        <button
                          type="button"
                          onClick={() => onCancelBooking(booking.id)}
                          className="h-10 cursor-pointer rounded-lg border border-red-300 bg-white px-4 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap dark:border-red-900/70 dark:bg-slate-950 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Cancel Session ({refundPreview.isFullRefund ? `Full refund: ${refundPreview.refundAmount} cr` : `50% refund: ${refundPreview.refundAmount} cr`})
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <AlertCircle className="h-3 w-3" />
                          {refundPreview.isFullRefund
                            ? 'At least 2h before start: 100% refund'
                            : 'Under 2h before start: 50% rounded down'}
                        </span>
                      </div>
                    )}

                    {booking.status === 'Cancelled' && (
                      <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                        Refunded {booking.refundAmount ?? 0} cr · Slot released
                      </span>
                    )}

                    {booking.status === 'Completed' && booking.rating === null && (
                      <div className="flex flex-wrap items-center gap-2">
                        <label htmlFor={`rate-select-${booking.id}`} className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          Rate session:
                        </label>
                        <select
                          id={`rate-select-${booking.id}`}
                          aria-label={`Select rating for ${booking.offerTitle}`}
                          value={currentPick}
                          onChange={(e) =>
                            setSelectedRatings((prev) => ({
                              ...prev,
                              [booking.id]: Number(e.target.value),
                            }))
                          }
                          className="h-10 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} / 5 Stars
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onRateBooking(booking.id, currentPick)}
                          className="h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          Submit Rating
                        </button>
                      </div>
                    )}

                    {booking.status === 'Completed' && booking.rating !== null && (
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                        <span className="font-mono tabular-nums">Rated {booking.rating}/5</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
