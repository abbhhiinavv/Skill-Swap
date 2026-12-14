import { motion } from 'motion/react';
import type { Member } from '../core/types';
import { getMemberBalance } from '../core/rules';
import type { LedgerEntry } from '../core/types';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  members: Member[];
  activeMemberId: string;
  onSwitchMember: (memberId: string) => void;
  ledger: LedgerEntry[];
  activeBookingsCount: number;
  mentorPendingCount: number;
}

export function Header({
  activeTab,
  onSelectTab,
  members,
  activeMemberId,
  onSwitchMember,
  ledger,
  activeBookingsCount,
  mentorPendingCount,
}: HeaderProps) {
  const navItems: { id: ActiveTab; label: string; count?: number }[] = [
    { id: 'marketplace', label: 'Marketplace' },
    { id: 'wallet', label: 'Credit Wallet' },
    { id: 'sessions', label: 'My Sessions', count: activeBookingsCount },
    { id: 'mentor', label: 'Mentor Desk', count: mentorPendingCount },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#070B14]/85">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => onSelectTab('marketplace')}
          className="font-display cursor-pointer text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-white"
        >
          SkillSwap
        </motion.button>

        {/* Zone 2: Single-line Navigation Links (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative cursor-pointer py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    ({item.count})
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="header-active-tab-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Member Switcher */}
        <div className="flex items-center shrink-0">
          <label htmlFor="member-switcher" className="sr-only">
            Switch demo member
          </label>
          <select
            id="member-switcher"
            aria-label="Switch demo member"
            value={activeMemberId}
            onChange={(e) => onSwitchMember(e.target.value)}
            className="h-10 max-w-[210px] cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/[0.12] dark:bg-[#0D1322] dark:text-slate-100 dark:hover:border-white/25 sm:max-w-[250px]"
          >
            {members.map((member) => {
              const bal = getMemberBalance(member, ledger);
              return (
                <option key={member.id} value={member.id}>
                  {member.name} · {bal} cr
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Mobile Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-4 gap-1 border-t border-slate-100 px-2 py-1 md:hidden dark:border-slate-800/80"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const shortLabel =
            item.id === 'wallet'
              ? 'Wallet'
              : item.id === 'sessions'
              ? 'Sessions'
              : item.id === 'mentor'
              ? 'Mentor'
              : 'Market';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[38px] cursor-pointer rounded-md px-1.5 py-1 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {shortLabel}
              {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
