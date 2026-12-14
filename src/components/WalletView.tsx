import { motion } from 'motion/react';
import { Download, CheckCircle2 } from 'lucide-react';
import { buildLedgerCsv } from '../core/rules';
import type { LedgerEntry, Member } from '../core/types';
import { formatDateTime } from '../core/format';
import { AnimatedCounter } from './AnimatedCounter';

interface WalletViewProps {
  activeMember: Member;
  balance: number;
  ledgerEntries: LedgerEntry[];
}

export function WalletView({ activeMember, balance, ledgerEntries }: WalletViewProps) {
  const netLedger = ledgerEntries.reduce((sum, e) => sum + e.amount, 0);
  const totalSpent = ledgerEntries
    .filter((e) => e.type === 'booking')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = ledgerEntries
    .filter((e) => e.type === 'refund')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalEarned = ledgerEntries
    .filter((e) => e.type === 'earning')
    .reduce((sum, e) => sum + e.amount, 0);

  const isReconciled = balance === activeMember.startingCredits + netLedger;

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(activeMember, ledgerEntries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `skillswap-ledger-${activeMember.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const typeLabel: Record<LedgerEntry['type'], string> = {
    booking: 'Booking',
    refund: 'Refund',
    earning: 'Earning',
  };

  return (
    <div className="space-y-6">
      {/* Wallet Summary & Reconciliation Card */}
      <section
        aria-label="Wallet balance summary"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-white/[0.08] dark:bg-[#0D1322] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Credit Wallet · {activeMember.name}
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <span
                data-testid="wallet-balance"
                className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-white"
              >
                <AnimatedCounter value={balance} /> credits
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isReconciled
                  ? `Reconciled (${activeMember.startingCredits} start + ${netLedger >= 0 ? `+${netLedger}` : netLedger} net)`
                  : 'Reconciliation mismatch'}
              </span>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleExportCsv}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-white/[0.12] dark:bg-[#131C31] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            <span>Export Ledger CSV</span>
          </motion.button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4 dark:border-white/[0.07]">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Starting Credits</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              +<AnimatedCounter value={activeMember.startingCredits} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Earned Teaching</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              +<AnimatedCounter value={totalEarned} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Refunded</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-blue-700 dark:text-blue-400">
              +<AnimatedCounter value={totalRefunded} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Spent Learning</dt>
            <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              -<AnimatedCounter value={totalSpent} />
            </dd>
          </div>
        </dl>
      </section>

      {/* Transaction Ledger Table */}
      <section
        aria-labelledby="ledger-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/[0.08] dark:bg-[#0D1322]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-white/[0.08]">
          <div>
            <h2 id="ledger-heading" className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Transaction Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every booking, refund, and teaching payout is recorded chronologically.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {ledgerEntries.length} {ledgerEntries.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {ledgerEntries.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No credit transactions yet.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Your starting balance of 10 credits is ready to spend in the Marketplace or grow via Mentor Desk.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-6 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Session &amp; Note</th>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ledgerEntries.map((entry, idx) => (
                  <motion.tr
                    key={entry.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.24), ease: [0.16, 1, 0.3, 1] }}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap dark:text-slate-400">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          entry.type === 'earning'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : entry.type === 'refund'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }
                      >
                        {typeLabel[entry.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {entry.offerTitle}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {entry.note}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap dark:text-slate-300">
                      {entry.bookingId}
                    </td>
                    <td
                      className={`px-6 py-3.5 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                        entry.amount > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : entry.amount < 0
                          ? 'text-red-700 dark:text-red-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
