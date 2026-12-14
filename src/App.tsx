import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { Header, type ActiveTab } from './components/Header';
import { HeroOverview } from './components/HeroOverview';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { MySessionsView } from './components/MySessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  enrichOffers,
  getLearnerBookings,
  getMemberActiveBookingsCount,
  getMemberBalance,
  getMemberById,
  getMemberLedger,
  getMentorBookings,
  getMentorLeaderboard,
  getRecommendedOffers,
  rateBooking,
} from './core/rules';
import {
  loadState,
  loadThemePreference,
  resetDemoState,
  saveState,
  saveThemePreference,
} from './core/storage';
import type { AppState, CreateOfferInput } from './core/types';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [banner, setBanner] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId) ?? state.members[0],
    [state],
  );

  const balance = useMemo(
    () => getMemberBalance(activeMember, state.ledger),
    [activeMember, state.ledger],
  );

  const memberLedger = useMemo(
    () => getMemberLedger(state.ledger, activeMember.id),
    [state.ledger, activeMember.id],
  );

  const activeBookingsCount = useMemo(
    () => getMemberActiveBookingsCount(state.bookings, activeMember.id),
    [state.bookings, activeMember.id],
  );

  const enrichedOffers = useMemo(() => enrichOffers(state), [state]);
  const openOffersCount = useMemo(
    () => enrichedOffers.filter((o) => !o.isFullyBooked).length,
    [enrichedOffers],
  );

  const recommendedOffers = useMemo(
    () => getRecommendedOffers(state, activeMember.id),
    [state, activeMember.id],
  );

  const learnerBookings = useMemo(
    () => getLearnerBookings(state, activeMember.id),
    [state, activeMember.id],
  );

  const mentorBookings = useMemo(
    () => getMentorBookings(state, activeMember.id),
    [state, activeMember.id],
  );

  const mentorPendingCount = useMemo(
    () => mentorBookings.filter((b) => b.status === 'Booked').length,
    [mentorBookings],
  );

  const mentorOffers = useMemo(
    () => enrichedOffers.filter((o) => o.offer.mentorId === activeMember.id),
    [enrichedOffers, activeMember.id],
  );

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const handleSwitchMember = (memberId: string) => {
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    const nextMember = state.members.find((m) => m.id === memberId);
    setBanner({
      ok: true,
      message: `Switched active member to ${nextMember?.name ?? memberId}.`,
    });
  };

  const handleResetDemo = () => {
    const fresh = resetDemoState(Date.now());
    setState(fresh);
    setBanner({ ok: true, message: 'Demo data restored to initial state (10 starting credits per member).' });
  };

  const handleBookSlot = (offerId: string, slotId: string) => {
    const res = bookSession(state, {
      learnerId: activeMember.id,
      offerId,
      slotId,
    });
    if (res.ok) {
      setState(res.state);
      setBanner({ ok: true, message: res.message });
    }
    return { ok: res.ok, message: res.message, bookingId: res.bookingId };
  };

  const handleCancelBooking = (bookingId: string) => {
    const res = cancelBooking(state, { bookingId, learnerId: activeMember.id });
    if (res.ok) {
      setState(res.state);
    }
    setBanner({ ok: res.ok, message: res.message });
  };

  const handleRateBooking = (bookingId: string, rating: number) => {
    const res = rateBooking(state, { bookingId, learnerId: activeMember.id, rating });
    if (res.ok) {
      setState(res.state);
    }
    setBanner({ ok: res.ok, message: res.message });
  };

  const handleCompleteBooking = (bookingId: string) => {
    const res = completeBooking(state, { bookingId, mentorId: activeMember.id });
    if (res.ok) {
      setState(res.state);
    }
    setBanner({ ok: res.ok, message: res.message });
  };

  const handleCreateOffer = (input: CreateOfferInput) => {
    const res = createOffer(state, activeMember.id, input);
    if (res.ok) {
      setState(res.state);
      setBanner({ ok: true, message: res.message });
    }
    return { ok: res.ok, message: res.message };
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
        <Header
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setBanner(null);
          }}
          members={state.members}
          activeMemberId={activeMember.id}
          onSwitchMember={handleSwitchMember}
          ledger={state.ledger}
          activeBookingsCount={activeBookingsCount}
          mentorPendingCount={mentorPendingCount}
        />

        <HeroOverview
          activeMember={activeMember}
          balance={balance}
          activeBookingsCount={activeBookingsCount}
          openOffersCount={openOffersCount}
          totalOffersCount={enrichedOffers.length}
          onResetDemo={handleResetDemo}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        />

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          <AnimatePresence>
            {banner && (
              <motion.div
                key={banner.message}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                role={banner.ok ? 'status' : 'alert'}
                data-testid="global-banner"
                className={`mb-6 flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
                  banner.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {banner.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span className="font-medium">{banner.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  aria-label="Dismiss message"
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md opacity-70 hover:opacity-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            key={activeTab}
            initial={{ opacity: 0.85, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
          >
            {activeTab === 'marketplace' && (
              <MarketplaceView
                enrichedOffers={enrichedOffers}
                recommendedOffers={recommendedOffers}
                activeMember={activeMember}
                balance={balance}
                activeBookingsCount={activeBookingsCount}
                allBookings={state.bookings}
                onBookSlot={handleBookSlot}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletView
                activeMember={activeMember}
                balance={balance}
                ledgerEntries={memberLedger}
              />
            )}

            {activeTab === 'sessions' && (
              <MySessionsView
                activeMember={activeMember}
                bookings={learnerBookings}
                onCancelBooking={handleCancelBooking}
                onRateBooking={handleRateBooking}
                onGoToMarketplace={() => setActiveTab('marketplace')}
              />
            )}

            {activeTab === 'mentor' && (
              <MentorDeskView
                activeMember={activeMember}
                mentorBookings={mentorBookings}
                mentorOffers={mentorOffers}
                leaderboard={leaderboard}
                onCompleteBooking={handleCompleteBooking}
                onCreateOffer={handleCreateOffer}
              />
            )}
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
