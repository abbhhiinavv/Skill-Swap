import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Star,
  ArrowUpRight,
  SlidersHorizontal,
  Code2,
  Layers,
  Languages,
  Music,
  BookOpen,
  CalendarCheck,
} from 'lucide-react';
import type { EnrichedOffer } from '../core/rules';
import { filterAndSortOffers } from '../core/rules';
import type { Booking, MarketplaceFilters, Member, SkillCategory, SortOption } from '../core/types';
import { BookingModal } from './BookingModal';

interface MarketplaceViewProps {
  enrichedOffers: EnrichedOffer[];
  recommendedOffers: EnrichedOffer[];
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  allBookings: Booking[];
  onBookSlot: (offerId: string, slotId: string) => { ok: boolean; message: string; bookingId?: string };
}

const CATEGORIES = ['All', 'Programming', 'Design', 'Languages', 'Music', 'Academics', 'Productivity'];
const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

const CATEGORY_ICON: Record<SkillCategory, typeof Code2> = {
  Programming: Code2,
  Design: Layers,
  Languages: Languages,
  Music: Music,
  Academics: BookOpen,
  Productivity: CalendarCheck,
};

const CATEGORY_TINT: Record<SkillCategory, string> = {
  Programming: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  Design: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
  Languages: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  Music: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Academics: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  Productivity: 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function MarketplaceView({
  enrichedOffers,
  recommendedOffers,
  activeMember,
  balance,
  activeBookingsCount,
  allBookings,
  onBookSlot,
}: MarketplaceViewProps) {
  const [filters, setFilters] = useState<MarketplaceFilters>({
    search: '',
    category: 'All',
    level: 'All',
    sortBy: 'rating-desc',
  });
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);

  const visibleOffers = filterAndSortOffers(enrichedOffers, filters);
  const selectedItem = enrichedOffers.find((o) => o.offer.id === selectedOfferId) ?? null;

  const hasActiveFilters =
    filters.search.trim() !== '' || filters.category !== 'All' || filters.level !== 'All';

  return (
    <div className="space-y-8">
      {/* Personalized Recommendations Strip */}
      {recommendedOffers.length > 0 && (
        <section aria-labelledby="recommended-heading">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="recommended-heading"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              Recommended for {activeMember.name}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Matched to your session history &amp; top peer ratings
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {recommendedOffers.map((item, idx) => {
              const Icon = CATEGORY_ICON[item.offer.category];
              return (
                <motion.div
                  key={item.offer.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2 }}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 via-white to-white p-4 transition-colors duration-150 hover:border-blue-400 dark:border-blue-500/25 dark:bg-gradient-to-br dark:from-blue-950/35 dark:via-[#0D1322] dark:to-[#0D1322] dark:hover:border-blue-400/50"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105 ${CATEGORY_TINT[item.offer.category]}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.offer.category} · <span className="font-mono tabular-nums">{item.offer.creditCost} cr</span>
                      </p>
                      <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                        {item.offer.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.mentorName} · {item.openSlotsCount} open
                      </p>
                    </div>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setSelectedOfferId(item.offer.id)}
                    aria-label={`Book recommended offer ${item.offer.title}`}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-white/[0.12] dark:bg-[#131C31] dark:text-slate-100 dark:hover:bg-blue-600 dark:hover:border-blue-600 dark:hover:text-white"
                  >
                    <span>Slots</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Category, Level, and Sort Bar */}
      <section
        aria-label="Filter skill offers"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-white/[0.08] dark:bg-[#0D1322] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <label htmlFor="marketplace-search" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Search skill or mentor
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="marketplace-search"
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                placeholder="Search title or mentor (e.g. TypeScript, Priya)..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-white/[0.12] dark:bg-[#070B14] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/[0.12] dark:bg-[#070B14] dark:text-slate-100"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-level" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Level
            </label>
            <select
              id="filter-level"
              value={filters.level}
              onChange={(e) => setFilters((f) => ({ ...f, level: e.target.value }))}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/[0.12] dark:bg-[#070B14] dark:text-slate-100"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="sort-offers" className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Sort by
            </label>
            <select
              id="sort-offers"
              value={filters.sortBy}
              onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value as SortOption }))}
              className="mt-1.5 h-10 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-white/[0.12] dark:bg-[#070B14] dark:text-slate-100"
            >
              <option value="rating-desc">Rating: Highest First</option>
              <option value="cost-asc">Credit Cost: Low to High</option>
              <option value="cost-desc">Credit Cost: High to Low</option>
              <option value="slots-desc">Most Open Slots</option>
            </select>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Showing{' '}
              <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-100">
                {visibleOffers.length}
              </strong>{' '}
              of <span className="font-mono tabular-nums">{enrichedOffers.length}</span> skill offers
            </span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters({ search: '', category: 'All', level: 'All', sortBy: filters.sortBy })}
              className="cursor-pointer font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Marketplace Grid */}
      <section aria-labelledby="marketplace-list-heading">
        <div className="mb-4 flex items-baseline justify-between">
          <h2
            id="marketplace-list-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Available Skill Offers
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            1-on-1 peer sessions · 1 to 5 credits
          </span>
        </div>

        {visibleOffers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-white/[0.08] dark:bg-[#0D1322]">
            <p className="text-base font-medium text-slate-900 dark:text-slate-100">
              No skill offers match your current filters.
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try clearing the search query or switching category and level filters.
            </p>
            <button
              type="button"
              onClick={() => setFilters({ search: '', category: 'All', level: 'All', sortBy: 'rating-desc' })}
              className="mt-4 h-10 cursor-pointer rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700"
            >
              Show All Offers
            </button>
          </div>
        ) : (
          <div
            data-testid="marketplace-grid"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleOffers.map((item) => {
              const isOwn = item.offer.mentorId === activeMember.id;
              const Icon = CATEGORY_ICON[item.offer.category];
              return (
                <motion.article
                  key={item.offer.id}
                  data-testid={`offer-card-${item.offer.id}`}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-slate-300 hover:shadow-md dark:border-white/[0.08] dark:bg-[#0D1322] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] dark:hover:border-blue-500/35 dark:hover:shadow-lg dark:hover:shadow-black/30"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${CATEGORY_TINT[item.offer.category]}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      {/* Zero-pill metadata line */}
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {item.offer.category} · {item.offer.level} · {item.offer.durationMinutes} min
                      </p>
                    </div>

                    <h3 className="font-display mt-3 text-base font-bold leading-snug text-slate-900 dark:text-white">
                      {item.offer.title}
                    </h3>

                    <div className="mt-2 flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 font-mono text-[10px] font-bold text-slate-700 dark:bg-white/[0.08] dark:text-slate-200"
                      >
                        {getInitials(item.mentorName)}
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Mentor:{' '}
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {item.mentorName}
                        </span>
                        {isOwn ? ' (You)' : ''}
                      </p>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.offer.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                        <span className="font-mono font-semibold tabular-nums">
                          {item.offer.ratingCount > 0 ? item.averageRating.toFixed(1) : 'New'}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          ({item.offer.ratingCount})
                        </span>
                      </div>

                      <div className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {item.offer.creditCost} {item.offer.creditCost === 1 ? 'credit' : 'credits'}
                      </div>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-3">
                      <span
                        className={`text-xs font-semibold ${
                          item.isFullyBooked
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {item.isFullyBooked
                          ? 'Fully Booked'
                          : `${item.openSlotsCount} open ${item.openSlotsCount === 1 ? 'slot' : 'slots'}`}
                      </span>

                      <motion.button
                        type="button"
                        disabled={item.isFullyBooked}
                        whileTap={item.isFullyBooked ? undefined : { scale: 0.96 }}
                        onClick={() => setSelectedOfferId(item.offer.id)}
                        className={`h-10 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          item.isFullyBooked
                            ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-500'
                            : isOwn
                            ? 'cursor-pointer border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/[0.12] dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800'
                            : 'cursor-pointer bg-blue-600 text-white shadow-xs shadow-blue-600/20 hover:bg-blue-500'
                        }`}
                      >
                        {item.isFullyBooked
                          ? 'Fully Booked'
                          : isOwn
                          ? 'Your Offer'
                          : 'Book Session'}
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      <AnimatePresence>
        {selectedItem && (
          <BookingModal
            item={selectedItem}
            activeMember={activeMember}
            balance={balance}
            activeBookingsCount={activeBookingsCount}
            allBookings={allBookings}
            onClose={() => setSelectedOfferId(null)}
            onConfirmBooking={onBookSlot}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
