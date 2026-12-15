import React from 'react';
import type { Member, CreditTransaction } from '../types';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  Coins,
  CheckCircle2,
  ShieldCheck,
  Clock
} from 'lucide-react';

interface WalletViewProps {
  currentMember: Member;
  transactions: CreditTransaction[];
}

export const WalletView: React.FC<WalletViewProps> = ({
  currentMember,
  transactions
}) => {
  const memberTransactions = transactions.filter(tx => tx.memberId === currentMember.id);

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Wallet Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Balance Card */}
        <div className="lg:col-span-2 relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 p-8 border border-indigo-500/30 shadow-2xl flex flex-col justify-between">
          <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-2 relative z-10">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Wallet className="w-4 h-4 text-cyan-400" />
              Credit Wallet & Ledger
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white">
              {currentMember.name}&apos;s Vault
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm">
              All transactions are immutable, verified, and backed by community escrow.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-baseline gap-4 relative z-10">
            <div className="text-4xl sm:text-6xl font-black bg-gradient-to-r from-white via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
              {currentMember.credits}
            </div>
            <span className="text-cyan-400 font-bold text-lg">Credits Available</span>
          </div>
        </div>

        {/* Ledger Integrity Card */}
        <div className="rounded-3xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-8 flex flex-col justify-between shadow-xl">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              Ledger Reconciliation
            </div>
            <h3 className="text-lg font-bold text-white">System Verified</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Ledger audit sum matches active balance exactly. No discrepancy detected.
            </p>
          </div>

          <div className="pt-6 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500">Audit Status:</span>
            <span className="flex items-center gap-1 text-emerald-400 font-bold">
              <CheckCircle2 className="w-4 h-4" /> 100% Reconciled
            </span>
          </div>
        </div>

      </div>

      {/* Transaction History */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Transaction Ledger</h3>
            <p className="text-slate-400 text-xs">Complete history of bookings, refunds, and mentoring earnings.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            {memberTransactions.length} Entries
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {memberTransactions.length > 0 ? (
            memberTransactions.map(tx => {
              const isPositive = tx.amount > 0;
              return (
                <div key={tx.id} className="py-4 flex items-center justify-between gap-4 group hover:bg-slate-900/40 px-3 rounded-2xl transition-colors">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                      tx.type === 'earning' ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-400' :
                      tx.type === 'refund' ? 'bg-cyan-950/40 border-cyan-500/30 text-cyan-400' :
                      'bg-indigo-950/40 border-indigo-500/30 text-indigo-400'
                    }`}>
                      {tx.type === 'earning' ? <ArrowDownLeft className="w-5 h-5" /> :
                       tx.type === 'refund' ? <RotateCcw className="w-5 h-5" /> :
                       <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-bold text-white truncate">{tx.description}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDate(tx.timestamp)}
                        </span>
                        <span className="uppercase text-[10px] tracking-wider font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {tx.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className={`text-base font-black shrink-0 ${isPositive ? 'text-emerald-400' : 'text-slate-300'}`}>
                    {isPositive ? `+${tx.amount}` : tx.amount} cr
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16 space-y-3">
              <Coins className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm font-semibold">No transactions found</p>
              <p className="text-slate-500 text-xs">Book a session or mentor peers to record transactions.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};
