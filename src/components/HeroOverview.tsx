import { useState } from 'react';
import { motion } from 'motion/react';
import { Moon, RotateCcw, Sun, Clock } from 'lucide-react';
import type { Member } from '../core/types';
import { AnimatedCounter } from './AnimatedCounter';

export const PERMANENT_ROLL_NUMBER = '2601040063';

interface HeroOverviewProps {
  activeMember: Member;
  balance: number;
  activeBookingsCount: number;
  openOffersCount: number;
  totalOffersCount: number;
  onResetDemo: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroOverview({
  activeMember,
  balance,
  activeBookingsCount,
  openOffersCount,
  totalOffersCount,
  onResetDemo,
  theme,
  onToggleTheme,
}: HeroOverviewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      aria-label="Platform overview"
      className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#090E1A]"
    >
      {/* Subtle studio radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_15%_-15%,rgba(37,99,235,0.08),transparent)] dark:bg-[radial-gradient(ellipse_75%_60%_at_15%_-15%,rgba(59,130,246,0.16),transparent)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-8">
        {/* 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            className="flex flex-col justify-center gap-6 lg:col-span-7"
          >
            <div className="space-y-4">
              {/* Top-left permanent Roll Number highlight */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <div
                  data-testid="permanent-roll-number"
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 shadow-xs dark:border-blue-400/40 dark:bg-blue-500/15 dark:text-blue-200"
                >
                  <span>Roll No:</span>
                  <strong className="font-mono text-sm font-bold tracking-wide tabular-nums text-blue-950 dark:text-white">
                    {PERMANENT_ROLL_NUMBER}
                  </strong>
                </div>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>Peer Skill Exchange &amp; Time-Credit Platform</span>
              </div>

              <h1 className="font-display max-w-xl text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl dark:text-white">
                Teach one hour. Learn one hour. Keep every credit honest.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
                Signed in as{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {activeMember.name}
                </span>{' '}
                ({activeMember.major}, {activeMember.year}) — {activeMember.bio}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-white/[0.12] dark:bg-[#0D1322] dark:text-slate-200 dark:hover:bg-slate-800/80"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onResetDemo}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-white/[0.12] dark:bg-[#0D1322] dark:text-slate-200 dark:hover:bg-slate-800/80"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Demo</span>
              </motion.button>
            </div>
          </motion.div>

          {/* Right Hero Focal Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            className="lg:col-span-5"
          >
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg lg:h-full dark:border-white/[0.1]">
              {!imgFailed ? (
                <>
                  <img
                    src="/src/assets/images/hero_skill_exchange_1797240018692.jpg"
                    alt="Minimalist peer learning workspace with laptop, guitar neck, drafting compass, and time-credit hourglass"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14]/70 via-transparent to-transparent"
                  />
                </>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#0D1322] to-blue-950/60 p-6 text-center text-slate-200">
                  <Clock className="h-10 w-10 text-blue-400" />
                  <p className="font-display mt-3 text-base font-semibold">1 Hour Taught = 1 Hour Earned</p>
                  <p className="mt-1 text-xs text-slate-400">Reconciled peer time-credit ledger</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI Strip Below Hero Split */}
        <motion.dl
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05, ease: EASE_OUT_EXPO }}
          className="mt-7 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4 sm:p-5 dark:border-white/[0.08] dark:bg-[#0D1322]/90 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
        >
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Wallet Balance</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter value={balance} />{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">credits</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Bookings</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter value={activeBookingsCount} />{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/ 3 max</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Open Skill Offers</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              <AnimatedCounter value={openOffersCount} />{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">/ {totalOffersCount}</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Cancellation Rule</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              100% &ge; 2h · 50% &lt; 2h
            </dd>
          </div>
        </motion.dl>
      </div>
    </section>
  );
}
