import React, { useMemo, useRef, useState } from 'react';
import type { Member, CreditTransaction } from '../types';
import { store } from '../services/store';
import { Wallet, ArrowDownLeft, ArrowUpRight, RotateCcw, Download, ShieldCheck, Coins, Database, FileJson, Upload } from 'lucide-react';

interface WalletViewProps {
  currentMember: Member;
  transactions: CreditTransaction[];
  showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type TxFilter = 'All' | 'booking' | 'earning' | 'refund';

const FILTERS: Array<{ key: TxFilter; label: string }> = [
  { key: 'All', label: 'All activity' },
  { key: 'booking', label: 'Bookings' },
  { key: 'earning', label: 'Earnings' },
  { key: 'refund', label: 'Refunds' },
];

const typeLabel = (t: CreditTransaction['type']) =>
  t === 'booking' ? 'Booking' : t === 'earning' ? 'Earning' : 'Refund';

export const WalletView: React.FC<WalletViewProps> = ({ currentMember, transactions, showToast }) => {
  const [filter, setFilter] = useState<TxFilter>('All');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const memberTransactions = useMemo(
    () => transactions.filter(tx => tx.memberId === currentMember.id),
    [transactions, currentMember.id]
  );

  const visible = useMemo(
    () => (filter === 'All' ? memberTransactions : memberTransactions.filter(tx => tx.type === filter)),
    [memberTransactions, filter]
  );

  // Live totals from the append-only ledger (never stored separately)
  const totals = useMemo(() => {
    let earned = 0, spent = 0, refunded = 0;
    for (const tx of memberTransactions) {
      if (tx.type === 'earning') earned += tx.amount;
      else if (tx.type === 'refund') refunded += tx.amount;
      else if (tx.type === 'booking') spent += Math.abs(tx.amount);
    }
    return { earned, spent, refunded };
  }, [memberTransactions]);

  const ledgerSum = memberTransactions.reduce((s, tx) => s + tx.amount, 0);
  // Balance starts at 10 and every mutation flows through the ledger, so
  // 10 + ledgerSum must equal the member's live credit balance.
  const reconciled = 10 + ledgerSum === currentMember.credits;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['Transaction ID', 'Type', 'Credits', 'Date and time', 'Related booking', 'Description']];
    for (const tx of memberTransactions) {
      rows.push([
        tx.id,
        typeLabel(tx.type),
        tx.type === 'booking' ? String(tx.amount) : `+${tx.amount}`,
        new Date(tx.timestamp).toISOString(),
        tx.sessionId ?? '',
        tx.description,
      ]);
    }
    const csv = rows.map(r => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${currentMember.id}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast?.('Ledger exported as CSV.', 'success');
  };

  const exportDatabase = () => {
    const jsonStr = store.exportStateJson();
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-database-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast?.('Full database backup downloaded as JSON.', 'success');
  };

  const importDatabase = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;
      const result = store.importStateJson(text);
      if (result.success) {
        showToast?.('Database backup restored successfully.', 'success');
        // Force re-sync by reloading view state via parent listener (persist notifies subscribers)
      } else {
        showToast?.(result.error ?? 'Failed to import backup.', 'error');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.onerror = () => {
      showToast?.('Failed to read backup file.', 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* Balance + integrity */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 hero-banner relative overflow-hidden rounded-2xl p-7 shadow-md">
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-indigo-200 text-[0.72rem] font-bold uppercase tracking-[0.14em]">
              <Wallet className="w-4 h-4" />
              Credit Wallet
            </div>
            <h2 className="text-white font-extrabold text-2xl mt-2">{currentMember.name}&apos;s balance</h2>
            <p className="text-indigo-100/85 text-sm mt-1">
              Credits move only through booked, completed, and refunded sessions — every change is a ledger entry.
            </p>
            <div className="flex flex-wrap items-baseline gap-3 mt-6">
              <span className="font-display text-5xl font-extrabold text-white">{currentMember.credits}</span>
              <span className="text-indigo-100 font-bold">{currentMember.credits === 1 ? 'Credit' : 'Credits'} available</span>
            </div>
            <div className="flex flex-wrap gap-2 mt-5">
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-white text-xs font-bold">
                Earned {totals.earned} cr
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-white text-xs font-bold">
                Spent {totals.spent} cr
              </span>
              <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/25 text-white text-xs font-bold">
                Refunded {totals.refunded} cr
              </span>
            </div>
          </div>
        </div>

        <div className="bg-surface border border-token rounded-2xl p-6 shadow-token-sm flex flex-col">
          <div className="flex items-center gap-2 text-emerald-700 text-[0.72rem] font-bold uppercase tracking-[0.14em]">
            <ShieldCheck className="w-4 h-4" />
            Ledger reconciliation
          </div>
          <h3 className="text-primary-t font-bold text-lg mt-2">{reconciled ? 'System verified' : 'Check needed'}</h3>
          <p className="text-secondary-t text-sm leading-relaxed mt-1.5 flex-1">
            Starting balance (10) + earnings − bookings + refunds must equal the live balance.
            {reconciled
              ? ' The ledger reconciles exactly — no hidden credit creation.'
              : ' The numbers differ; reset demo data to restore the seeded ledger.'}
          </p>
          <div className="pt-4 mt-4 border-t border-token flex items-center justify-between text-sm">
            <span className="text-muted-t font-semibold">Audit status</span>
            <span className={`font-bold ${reconciled ? 'text-emerald-600' : 'text-red-600'}`}>
              {reconciled ? '100% reconciled' : 'Mismatch detected'}
            </span>
          </div>
          <p className="text-[0.72rem] text-muted-t mt-1">
            10 + ({ledgerSum >= 0 ? '+' : ''}{ledgerSum}) = {10 + ledgerSum} cr vs live {currentMember.credits} cr
          </p>
        </div>
      </div>

      {/* Ledger */}
      <div className="bg-surface border border-token rounded-2xl shadow-token-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-token">
          <div>
            <h3 className="text-primary-t font-bold text-base">Transaction ledger</h3>
            <p className="text-muted-t text-xs mt-0.5">Immutable history of bookings, refunds, and mentoring earnings.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[0.72rem] font-bold px-2.5 py-1 rounded-full bg-indigo-soft text-indigo-t border border-indigo-200">
              {visible.length} entries
            </span>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-subtle text-secondary-t text-xs font-bold border border-token hover:text-indigo-t hover:border-indigo-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={exportDatabase}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-subtle text-secondary-t text-xs font-bold border border-token hover:text-indigo-t hover:border-indigo-300 transition-colors"
            >
              <FileJson className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-subtle text-secondary-t text-xs font-bold border border-token hover:text-indigo-t hover:border-indigo-300 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={importDatabase}
              aria-label="Restore database backup"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 px-5 sm:px-6 py-3 border-b border-token overflow-x-auto" role="tablist" aria-label="Transaction filter">
          {FILTERS.map(f => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent'
                    : 'bg-subtle text-secondary-t border-token hover:text-primary-t'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {visible.length > 0 ? (
          <ul className="divide-y divide-[var(--border-color)]">
            {visible.map(tx => {
              const positive = tx.amount > 0;
              return (
                <li key={tx.id} className="flex items-center gap-4 px-5 sm:px-6 py-4 hover:bg-subtle transition-colors">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    tx.type === 'earning'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      : tx.type === 'refund'
                        ? 'bg-cyan-50 border-cyan-200 text-cyan-600'
                        : 'bg-indigo-soft border-indigo-200 text-indigo-t'
                  }`}>
                    {tx.type === 'earning' ? <ArrowDownLeft className="w-5 h-5" /> :
                     tx.type === 'refund' ? <RotateCcw className="w-5 h-5" /> :
                     <ArrowUpRight className="w-5 h-5" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-primary-t truncate">{tx.description}</p>
                    <p className="text-xs text-muted-t mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{formatDate(tx.timestamp)}</span>
                      <span className="font-bold uppercase tracking-wide text-[10px] px-1.5 py-0.5 rounded bg-subtle border border-token text-secondary-t">
                        {typeLabel(tx.type)}
                      </span>
                      {tx.sessionId && <span className="font-mono text-[11px]">{tx.sessionId}</span>}
                    </p>
                  </div>
                  <span className={`text-base font-extrabold shrink-0 ${positive ? 'text-emerald-600' : 'text-secondary-t'}`}>
                    {positive ? `+${tx.amount}` : tx.amount} cr
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="text-center py-14 px-6">
            <Coins className="w-10 h-10 text-muted-t mx-auto mb-3" />
            <p className="text-primary-t font-bold text-sm">No transactions in this view</p>
            <p className="text-muted-t text-xs mt-1">Book a session, complete a mentoring session, or cancel a booking to record ledger entries.</p>
          </div>
        )}
      </div>

      {/* Database Backup Card */}
      <div className="bg-surface border border-token rounded-2xl p-6 shadow-token-sm flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
        <div className="flex gap-4">
          <span className="w-11 h-11 rounded-xl bg-indigo-soft border border-indigo-200 flex items-center justify-center text-indigo-t shrink-0">
            <Database className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-primary-t font-bold text-sm">Full database backup (JSON)</h3>
            <p className="text-muted-t text-xs mt-1 leading-relaxed max-w-lg">
              All members, offers, bookings, and ledger entries are saved locally in your browser (LocalStorage).
              Export a complete JSON backup to move your demo state to another browser or device, or restore a previously exported backup.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={exportDatabase}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold shadow-sm hover:shadow-md transition-shadow"
          >
            <Download className="w-4 h-4" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface border border-token text-secondary-t text-xs font-bold hover:border-indigo-300 hover:text-indigo-t transition-colors"
          >
            <Upload className="w-4 h-4" />
            Restore Backup
          </button>
        </div>
      </div>
    </div>
  );
};
