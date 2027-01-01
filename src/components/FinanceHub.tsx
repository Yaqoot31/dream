import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  FileText,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/api';
import {
  CURRENCY_SYMBOLS,
  formatMoney,
  type CurrencyCode,
  type FinanceSummary,
  type LockedInvoice,
  type User,
} from '@/lib/types';

interface FinanceHubProps {
  user: User | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function FinanceHub({
  user,
  currency,
  rates,
  onRequireAuth,
  onNotify,
}: FinanceHubProps) {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<LockedInvoice | null>(null);

  // Withdrawal form
  const [wdAmount, setWdAmount] = useState(5000);
  const [wdMethod, setWdMethod] = useState<'bank_transfer' | 'mobile_wallet' | 'stripe_connect'>('bank_transfer');
  const [wdMask, setWdMask] = useState('PK00****1234');

  // Refund form
  const [refCode, setRefCode] = useState('');
  const [refReason, setRefReason] = useState('');

  const loadFinance = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiRequest<FinanceSummary>('/api/finance/summary');
      setSummary(res);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, onNotify]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance]);

  if (!user) {
    return (
      <div className="rk-container py-16">
        <div className="max-w-lg mx-auto rk-surface rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-600 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            Funds, Escrow &amp; Financial Ledger
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sign in to view verified available balances, escrow deposits, withdrawal requests, refund tracking, and immutable locked-currency invoices.
          </p>
          <button type="button" onClick={onRequireAuth} className="rk-btn-primary">
            Sign In to Open Wallet
          </button>
        </div>
      </div>
    );
  }

  async function submitWithdrawal(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/finance/withdrawals', {
        method: 'POST',
        body: JSON.stringify({
          amountPkr: Number(wdAmount),
          currency,
          payoutMethod: wdMethod,
          accountMask: wdMask,
        }),
      });
      onNotify('Withdrawal request submitted and locked from verified funds.', 'success');
      loadFinance();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ status: string }>('/api/finance/refunds', {
        method: 'POST',
        body: JSON.stringify({ reference: refCode.trim(), reason: refReason.trim() }),
      });
      setRefCode('');
      setRefReason('');
      onNotify(
        res.status === 'refunded'
          ? 'Refund completed in locked transaction currency.'
          : 'Refund request ticket opened for admin review.',
        'success'
      );
      loadFinance();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  async function openInvoice(ref: string) {
    try {
      const res = await apiRequest<{ invoice: LockedInvoice }>(`/api/finance/invoice/${encodeURIComponent(ref)}`);
      setInvoice(res.invoice);
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  function downloadInvoiceTxt(inv: LockedInvoice) {
    const sym = CURRENCY_SYMBOLS[inv.lockedCurrency] || '';
    const lines = [
      `RENT KR — IMMUTABLE INVOICE`,
      `Reference: ${inv.reference}`,
      `Issued: ${new Date(inv.issuedAt).toLocaleString()}`,
      `Customer: ${inv.customer}`,
      `Provider: ${inv.provider}`,
      `Country: ${inv.countryCode}`,
      `Locked Currency: ${inv.lockedCurrency} (Rate: ${inv.lockedExchangeRate} per PKR)`,
      `----------------------------------------`,
      `Subtotal (PKR): ${inv.subtotalPkr.toLocaleString()}`,
      `Deposit (PKR): ${inv.depositPkr.toLocaleString()}`,
      `Platform Fee (PKR): ${inv.platformFeePkr.toLocaleString()}`,
      `Tax (${inv.taxPercent}%): ${inv.taxAmountPkr.toLocaleString()}`,
      `Discounts (PKR): -${(inv.bankDiscountPkr + inv.promoDiscountPkr).toLocaleString()}`,
      `Final Locked Total: ${sym}${inv.totalInLockedCurrency.toLocaleString()} (PKR ${inv.totalPkr.toLocaleString()})`,
      `Status: ${inv.status.toUpperCase()}`,
      `----------------------------------------`,
      inv.immutableNote,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${inv.reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rk-container py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Funds &amp; Financial Management
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Verified Ledger &amp; Locked Invoices
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Sandbox verified ledger — withdrawals are restricted strictly to verified available balance.
          </p>
        </div>
        <button type="button" onClick={loadFinance} disabled={loading} className="rk-btn-secondary text-xs px-3 py-2">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Ledger
        </button>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Verified Available', val: formatMoney(summary.verifiedAvailablePkr, currency, rates), tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Pending Escrow', val: formatMoney(summary.pendingEscrowPkr, currency, rates), tone: 'text-amber-600 dark:text-amber-400' },
              { label: 'Completed Revenue', val: formatMoney(summary.completedRevenuePkr, currency, rates), tone: 'text-slate-900 dark:text-white' },
              { label: 'Commissions / Refunds', val: `${formatMoney(summary.platformCommissionsPkr, currency, rates)} / ${formatMoney(summary.refundsTotalPkr, currency, rates)}`, tone: 'text-slate-900 dark:text-white' },
            ].map((k) => (
              <div key={k.label} className="rk-surface rounded-2xl p-4">
                <div className="text-xs text-slate-500">{k.label}</div>
                <div className={`text-lg font-extrabold rk-tabular mt-1 ${k.tone}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Withdrawal request */}
            <form onSubmit={submitWithdrawal} className="rk-surface rounded-2xl p-5 space-y-3 text-xs">
              <div className="font-bold text-sm text-slate-900 dark:text-white">Request Verified Withdrawal</div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Amount (PKR)</label>
                  <input type="number" min={1000} value={wdAmount} onChange={(e) => setWdAmount(Number(e.target.value))} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Method</label>
                  <select value={wdMethod} onChange={(e) => setWdMethod(e.target.value as typeof wdMethod)} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="mobile_wallet">Mobile Wallet</option>
                    <option value="stripe_connect">Global Payout (Sandbox)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Account Reference</label>
                  <input value={wdMask} onChange={(e) => setWdMask(e.target.value)} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono" />
                </div>
              </div>
              <button type="submit" className="rk-btn-primary text-xs">Submit Withdrawal Request</button>
            </form>

            {/* Refund request */}
            <form onSubmit={submitRefund} className="rk-surface rounded-2xl p-5 space-y-3 text-xs">
              <div className="font-bold text-sm text-slate-900 dark:text-white">Request Booking Refund</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Booking Invoice Ref</label>
                  <input required value={refCode} onChange={(e) => setRefCode(e.target.value.toUpperCase())} placeholder="RKR-2027-1001" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Reason</label>
                  <input required value={refReason} onChange={(e) => setRefReason(e.target.value)} placeholder="Schedule change or item issue" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
              </div>
              <button type="submit" className="rk-btn-secondary text-xs">Submit Refund Request</button>
            </form>
          </div>

          {/* Country-wise breakdown */}
          {summary.byCountry.length > 0 && (
            <div className="rk-surface rounded-2xl p-5 space-y-3">
              <div className="font-bold text-sm">Country-Wise Transaction Volume</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {summary.byCountry.map((c) => (
                  <div key={c.countryCode} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="font-bold">{c.countryCode} · {c.currency}</div>
                    <div className="text-slate-500 mt-0.5">{c.count} txn(s)</div>
                    <div className="font-bold rk-tabular mt-1">{formatMoney(c.volumePkr, currency, rates)}</div>
                    <div className="text-[11px] text-slate-500">Tax: {formatMoney(c.taxPkr, currency, rates)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Invoices & Ledger */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rk-surface rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                Bookings &amp; Orders (Locked Invoices)
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-80 overflow-y-auto">
                {[...summary.bookings.map((b) => ({ ref: b.invoiceNumber, title: b.listingTitle, totalPkr: b.totalPkr, status: b.status, lockedCurrency: b.lockedCurrency || b.currency })),
                  ...summary.orders.map((o) => ({ ref: o.orderNumber, title: `Unified Order (${o.items.length} items)`, totalPkr: o.finalTotalPkr, status: o.fulfillmentStatus, lockedCurrency: o.lockedCurrency || o.currency }))].map((row) => (
                  <div key={row.ref} className="px-5 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-sky-700 dark:text-sky-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> {row.ref}
                      </div>
                      <div className="text-slate-500 truncate">{row.title} · {row.status}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold rk-tabular">{formatMoney(row.totalPkr, currency, rates)}</span>
                      <button type="button" onClick={() => openInvoice(row.ref)} className="text-sky-600 font-semibold hover:underline flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Invoice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rk-surface rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                Transaction Ledger ({summary.transactions.length})
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-80 overflow-y-auto">
                {summary.transactions.map((tx) => (
                  <div key={tx.id} className="px-5 py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold capitalize">{tx.type.replace('_', ' ')} · <span className="font-mono text-[11px] text-slate-500">{tx.reference}</span></div>
                      <div className="text-slate-500 truncate">{tx.description}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold rk-tabular">{formatMoney(tx.amountPkr, currency, rates)}</div>
                      <div className="text-[11px] text-slate-400 capitalize">{tx.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Locked Invoice Modal */}
      <Dialog open={!!invoice} onOpenChange={(o) => !o && setInvoice(null)}>
        <DialogContent className="sm:max-w-lg bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-mono">
              <Lock className="w-4 h-4 text-emerald-600" /> {invoice?.reference}
            </DialogTitle>
            <DialogDescription>
              {invoice?.immutableNote}
            </DialogDescription>
          </DialogHeader>
          {invoice && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div><span className="text-slate-500">Customer:</span> <strong>{invoice.customer}</strong></div>
                <div><span className="text-slate-500">Provider:</span> <strong>{invoice.provider}</strong></div>
                <div><span className="text-slate-500">Country:</span> <strong>{invoice.countryCode}</strong></div>
                <div><span className="text-slate-500">Locked Currency:</span> <strong>{invoice.lockedCurrency}</strong></div>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl rk-tabular">
                <div className="flex justify-between px-4 py-2"><span>Subtotal</span><span>Rs. {invoice.subtotalPkr.toLocaleString()}</span></div>
                <div className="flex justify-between px-4 py-2"><span>Deposit</span><span>Rs. {invoice.depositPkr.toLocaleString()}</span></div>
                <div className="flex justify-between px-4 py-2"><span>Platform Fee</span><span>Rs. {invoice.platformFeePkr.toLocaleString()}</span></div>
                <div className="flex justify-between px-4 py-2"><span>Tax ({invoice.taxPercent}%)</span><span>Rs. {invoice.taxAmountPkr.toLocaleString()}</span></div>
                <div className="flex justify-between px-4 py-2 text-emerald-600"><span>Discounts</span><span>−Rs. {(invoice.bankDiscountPkr + invoice.promoDiscountPkr).toLocaleString()}</span></div>
                <div className="flex justify-between px-4 py-2.5 font-extrabold text-sm bg-slate-50 dark:bg-slate-800/60">
                  <span>Locked Total</span>
                  <span>{CURRENCY_SYMBOLS[invoice.lockedCurrency]}{invoice.totalInLockedCurrency.toLocaleString()} ({invoice.lockedCurrency})</span>
                </div>
              </div>
              <button type="button" onClick={() => downloadInvoiceTxt(invoice)} className="rk-btn-primary w-full text-xs">
                <ArrowDownToLine className="w-4 h-4" /> Download Locked Invoice (.txt)
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
