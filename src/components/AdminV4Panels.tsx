import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  type CountryProfile,
  type CurrencyCode,
  type Deal,
  type FinanceSummary,
  type FraudAlert,
  type FxState,
  type Review,
  type SupportTicket,
} from '@/lib/types';

export type AdminV4Tab = 'countries' | 'deals' | 'finance' | 'reviews' | 'tickets' | 'fraud';

interface AdminV4PanelsProps {
  tab: AdminV4Tab;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onToast: (msg: string) => void;
  onRefreshParent: () => void;
}

export function AdminV4Panels({
  tab,
  currency,
  rates,
  onToast,
  onRefreshParent,
}: AdminV4PanelsProps) {
  const [countries, setCountries] = useState<CountryProfile[]>([]);
  const [fxState, setFxState] = useState<FxState | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [finance, setFinance] = useState<FinanceSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);

  const loadTab = useCallback(async () => {
    try {
      if (tab === 'countries') {
        const res = await apiRequest<{ countries: CountryProfile[]; fxState: FxState }>('/api/pricing/rates');
        setCountries(res.countries);
        setFxState(res.fxState);
      } else if (tab === 'deals') {
        const res = await apiRequest<{ deals: Deal[] }>('/api/deals?includeInactive=true');
        setDeals(res.deals);
      } else if (tab === 'finance') {
        const res = await apiRequest<FinanceSummary>('/api/finance/summary');
        setFinance(res);
      } else if (tab === 'reviews') {
        const res = await apiRequest<{ reviews: Review[] }>('/api/reviews?includeHidden=true');
        setReviews(res.reviews);
      } else if (tab === 'tickets') {
        const res = await apiRequest<{ tickets: SupportTicket[] }>('/api/support/tickets');
        setTickets(res.tickets);
      } else if (tab === 'fraud') {
        const res = await apiRequest<{ alerts: FraudAlert[] }>('/api/admin/fraud-alerts');
        setAlerts(res.alerts);
      }
    } catch (err) {
      onToast((err as Error).message);
    }
  }, [tab, onToast]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  async function refreshFx() {
    try {
      const res = await apiRequest<{ fxState: FxState }>('/api/pricing/rates/refresh', { method: 'POST' });
      setFxState(res.fxState);
      onToast(`FX rates updated (${res.fxState.providerLabel}).`);
      onRefreshParent();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function updateCountry(c: CountryProfile, patch: Partial<CountryProfile>) {
    try {
      await apiRequest(`/api/admin/countries/${c.code}`, { method: 'PATCH', body: JSON.stringify(patch) });
      onToast(`Updated ${c.name} settings.`);
      loadTab();
      onRefreshParent();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function toggleDeal(d: Deal) {
    try {
      await apiRequest(`/api/deals/${d.id}`, { method: 'PATCH', body: JSON.stringify({ active: !d.active }) });
      onToast(`${d.code} ${d.active ? 'paused' : 'enabled'}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function deleteDeal(d: Deal) {
    try {
      await apiRequest(`/api/deals/${d.id}`, { method: 'DELETE' });
      onToast(`Deleted ${d.code}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function actWithdrawal(id: string, status: 'approved' | 'paid' | 'rejected') {
    try {
      await apiRequest(`/api/admin/withdrawals/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      onToast(`Withdrawal marked ${status}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function moderateReview(id: string, status: Review['status']) {
    try {
      await apiRequest(`/api/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      onToast(`Review marked ${status}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function updateTicket(id: string, status: SupportTicket['status']) {
    try {
      await apiRequest(`/api/admin/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      onToast(`Ticket updated to ${status}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  async function updateAlert(id: string, status: FraudAlert['status']) {
    try {
      await apiRequest(`/api/admin/fraud-alerts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      onToast(`Alert marked ${status}.`);
      loadTab();
    } catch (err) {
      onToast((err as Error).message);
    }
  }

  if (tab === 'countries') {
    return (
      <div className="space-y-4">
        {fxState && (
          <div className="rk-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold">Exchange Rate Source: <span className="text-sky-600 dark:text-sky-400">{fxState.providerLabel}</span></div>
              <div className="text-slate-500 mt-0.5">Last checked: {new Date(fxState.lastUpdatedAt).toLocaleString()}</div>
            </div>
            <button type="button" onClick={refreshFx} className="rk-btn-primary text-xs px-3 py-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Live FX
            </button>
          </div>
        )}
        <div className="rk-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
              <tr>
                <th className="text-left px-4 py-2.5">Country</th>
                <th className="text-left px-4 py-2.5">Currency</th>
                <th className="text-right px-4 py-2.5">Tax %</th>
                <th className="text-right px-4 py-2.5">Service Fee %</th>
                <th className="text-right px-4 py-2.5">Delivery Base</th>
                <th className="text-left px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {countries.map((c) => (
                <tr key={c.code}>
                  <td className="px-4 py-2.5 font-semibold">{c.flag} {c.name}</td>
                  <td className="px-4 py-2.5 font-mono">{c.currency} ({c.symbol})</td>
                  <td className="px-4 py-2.5 text-right rk-tabular">
                    <input
                      type="number"
                      step={0.5}
                      defaultValue={c.taxPercent}
                      onBlur={(e) => updateCountry(c, { taxPercent: Number(e.target.value) })}
                      className="w-16 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 text-right"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right rk-tabular">
                    <input
                      type="number"
                      step={0.5}
                      defaultValue={c.serviceFeePercent}
                      onBlur={(e) => updateCountry(c, { serviceFeePercent: Number(e.target.value) })}
                      className="w-16 h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 text-right"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right rk-tabular">{formatMoney(c.deliveryBasePkr, currency, rates)}</td>
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => updateCountry(c, { active: !c.active })} className={`font-semibold ${c.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (tab === 'deals') {
    return (
      <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {deals.map((d) => (
          <div key={d.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold"><span className="font-mono text-sky-600">{d.code}</span> · {d.title}</div>
              <div className="text-slate-500">{d.type} · {d.discountPercent}% off · {d.applicableCountries.join(', ')} · {d.redemptions}/{d.maxRedemptions} used</div>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => toggleDeal(d)} className={`font-semibold ${d.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                {d.active ? 'Active (Pause)' : 'Paused (Enable)'}
              </button>
              <button type="button" onClick={() => deleteDeal(d)} className="text-slate-400 hover:text-rose-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tab === 'finance' && finance) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rk-surface rounded-xl p-4"><div className="text-slate-500">Revenue</div><div className="text-lg font-extrabold rk-tabular mt-1">{formatMoney(finance.completedRevenuePkr, currency, rates)}</div></div>
          <div className="rk-surface rounded-xl p-4"><div className="text-slate-500">Commissions</div><div className="text-lg font-extrabold rk-tabular mt-1">{formatMoney(finance.platformCommissionsPkr, currency, rates)}</div></div>
          <div className="rk-surface rounded-xl p-4"><div className="text-slate-500">Deposits Held</div><div className="text-lg font-extrabold rk-tabular mt-1">{formatMoney(finance.depositsHeldPkr, currency, rates)}</div></div>
          <div className="rk-surface rounded-xl p-4"><div className="text-slate-500">Pending Payouts</div><div className="text-lg font-extrabold rk-tabular mt-1">{formatMoney(finance.pendingWithdrawalsPkr, currency, rates)}</div></div>
        </div>
        <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          <div className="px-5 py-3 font-bold text-sm">Withdrawal Requests ({finance.withdrawals.length})</div>
          {finance.withdrawals.map((w) => (
            <div key={w.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono font-bold">{w.requestNumber} · {w.userName} ({w.userRole})</div>
                <div className="text-slate-500">{w.payoutMethod} · {w.accountMask} · Locked {w.currency} {w.amountInCurrency.toLocaleString()}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold uppercase text-slate-500 mr-2">{w.status}</span>
                {(w.status === 'pending' || w.status === 'approved') && (
                  <>
                    <button type="button" onClick={() => actWithdrawal(w.id, 'paid')} className="text-emerald-600 font-semibold">Mark Paid</button>
                    <button type="button" onClick={() => actWithdrawal(w.id, 'rejected')} className="text-rose-600 font-semibold">Reject</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'reviews') {
    return (
      <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {reviews.map((r) => (
          <div key={r.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold">{r.listingTitle} · <span className="font-mono text-sky-600">{r.transactionRef}</span></div>
              <div className="text-slate-500">{r.reviewerName} → {r.providerName} · {r.ratingOverall}★ · &ldquo;{r.comment}&rdquo;</div>
            </div>
            <select value={r.status} onChange={(e) => moderateReview(r.id, e.target.value as Review['status'])} className="h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
              <option value="approved">approved</option>
              <option value="flagged">flagged</option>
              <option value="hidden">hidden</option>
            </select>
          </div>
        ))}
      </div>
    );
  }

  if (tab === 'tickets') {
    return (
      <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
        {tickets.map((t) => (
          <div key={t.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold"><span className="font-mono text-sky-600">{t.ticketNumber}</span> · {t.subject}</div>
              <div className="text-slate-500">{t.userName} ({t.userRole}) · {t.category} · Priority: {t.priority} · {t.messages.length} msg(s)</div>
            </div>
            <select value={t.status} onChange={(e) => updateTicket(t.id, e.target.value as SupportTicket['status'])} className="h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
              <option value="open">open</option>
              <option value="in_progress">in_progress</option>
              <option value="resolved">resolved</option>
              <option value="closed">closed</option>
            </select>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
      {alerts.length === 0 ? (
        <div className="p-6 text-slate-500">No fraud or security alerts logged.</div>
      ) : (
        alerts.map((a) => (
          <div key={a.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className={`w-4 h-4 shrink-0 mt-0.5 ${a.severity === 'high' ? 'text-rose-600' : 'text-amber-500'}`} />
              <div>
                <div className="font-bold font-mono">{a.code} · {a.severity.toUpperCase()}</div>
                <div className="text-slate-500">{a.actorName} — {a.detail}</div>
              </div>
            </div>
            <select value={a.status} onChange={(e) => updateAlert(a.id, e.target.value as FraudAlert['status'])} className="h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2">
              <option value="open">open</option>
              <option value="reviewed">reviewed</option>
              <option value="dismissed">dismissed</option>
              <option value="escalated">escalated</option>
            </select>
          </div>
        ))
      )}
    </div>
  );
}
