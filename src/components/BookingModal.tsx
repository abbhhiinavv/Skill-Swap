import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Clock, AlertCircle, CheckCircle2, Calendar } from 'lucide-react';
import type { EnrichedOffer } from '../core/rules';
import { isSlotTaken } from '../core/rules';
import type { Booking, Member } from '../core/types';
import { formatRelativeHint, formatSlotRange } from '../core/format';

interface BookingModalProps {
  item: EnrichedOffer;
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  allBookings: Booking[];
  onClose: () => void;
  onConfirmBooking: (offerId: string, slotId: string) => { ok: boolean; message: string; bookingId?: string };
}

export function BookingModal({
  item,
  activeMember,
  balance,
  activeBookingsCount,
  allBookings,
  onClose,
  onConfirmBooking,
}: BookingModalProps) {
  const now = Date.now();
  const visibleSlots = [...item.offer.slots].sort((a, b) => a.startTime - b.startTime);
  const firstOpen = visibleSlots.find((s) => s.startTime > now && !isSlotTaken(s.id, allBookings));
  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    firstOpen?.id ?? visibleSlots[0]?.id ?? '',
  );
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string; bookingId?: string } | null>(null);

  const isOwnOffer = item.offer.mentorId === activeMember.id;

  const handleBook = () => {
    if (!selectedSlotId) {
      setFeedback({ ok: false, message: 'Please select a time slot first.' });
      return;
    }
    const res = onConfirmBooking(item.offer.id, selectedSlotId);
    setFeedback(res);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0D1322]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-white/[0.08]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {item.offer.category} · {item.offer.level} · {item.offer.durationMinutes} min
            </p>
            <h2
              id="booking-modal-title"
              className="font-display mt-1 text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              {item.offer.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              Mentor: {item.mentorName} ({item.mentorMajor})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Quick Pre-check Summary */}
          <div className="grid grid-cols-3 gap-3 border-b border-slate-100 pb-4 text-sm dark:border-slate-800">
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Session Cost</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {item.offer.creditCost} {item.offer.creditCost === 1 ? 'credit' : 'credits'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Your Balance</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {balance} credits
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Active Bookings</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {activeBookingsCount} / 3
              </span>
            </div>
          </div>

          {isOwnOffer && (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>This is your own offer. Attempting to book it will be blocked by SkillSwap rules.</span>
            </div>
          )}

          {/* Slot Picker */}
          <div>
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Calendar className="h-4 w-4 text-slate-500" />
              <span>Select a time slot</span>
            </h3>
            <div className="mt-2.5 max-h-60 space-y-2 overflow-y-auto pr-1">
              {visibleSlots.map((slot) => {
                const isPast = slot.startTime <= now;
                const taken = isSlotTaken(slot.id, allBookings);
                const selected = selectedSlotId === slot.id;
                const statusLabel = isPast ? 'Past' : taken ? 'Taken' : 'Open';

                return (
                  <label
                    key={slot.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="booking-slot"
                        value={slot.id}
                        checked={selected}
                        onChange={() => {
                          setSelectedSlotId(slot.id);
                          setFeedback(null);
                        }}
                        className="h-4 w-4 accent-blue-600"
                      />
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {formatSlotRange(slot.startTime, slot.endTime)}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>{formatRelativeHint(slot.startTime, now)}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        statusLabel === 'Open'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <AnimatePresence>
            {feedback && (
              <motion.div
                key={feedback.message}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                role={feedback.ok ? 'status' : 'alert'}
                className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${
                  feedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200'
                }`}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <p className="font-medium">{feedback.message}</p>
                  {feedback.bookingId && (
                    <p className="mt-1 font-mono text-xs tabular-nums">
                      Unique Booking ID: <strong>{feedback.bookingId}</strong>
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className={`h-10 cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors ${
              feedback?.ok
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {feedback?.ok ? 'Done' : 'Cancel'}
          </motion.button>
          {!feedback?.ok && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleBook}
              className="h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Confirm Booking ({item.offer.creditCost} cr)
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
