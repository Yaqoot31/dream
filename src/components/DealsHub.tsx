import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Check, Copy, Plus, Tag, TicketPercent } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  isStaffRole,
  type CurrencyCode,
  type Deal,
  type User,
} from '@/lib/types';

interface DealsHubProps {
  user: User | null;
  countryCode: string;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const DEAL_TYPE_LABELS: Record<Deal['type'], string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  seasonal: 'Seasonal',
  country: 'Country',
  corporate: 'Corporate',
  first_time: 'First-Time',
  referral: 'Referral',
  membership: 'Membership',
  provider: 'Provider',
};

export function DealsHub({
  user,
  countryCode,
  currency,
  rates,
  onRequireAuth,
  onNotify,
}: DealsHubProps) {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [countryOnly, setCountryOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<Deal['type']>('provider');
  const [discountPercent, setDiscountPercent] = useState(12);
  const [minSpendPkr, setMinSpendPkr] = useState(2000);
  const [maxDiscountPkr, setMaxDiscountPkr] = useState(10000);
  const [validUntil, setValidUntil] = useState('2027-12-31');
  const [restrictions, setRestrictions] = useState('Valid once per verified account on eligible categories.');

  const canCreate = Boolean(
    user && (isStaffRole(user.role) || user.role === 'vendor' || user.role === 'broker')
  );

  const loadDeals = useCallback(async () => {
    setLoading(true);
    try {
      const qs = countryOnly ? `?country=${encodeURIComponent(countryCode)}` : '';
      const res = await apiRequest<{ deals: Deal[] }>(`/api/deals${qs}`);
      setDeals(res.deals);
    } catch {
      setDeals([]);
    } finally {
      setLoading(false);
    }
  }, [countryCode, countryOnly]);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  async function handleCopy(deal: Deal) {
    try {
      await navigator.clipboard.writeText(deal.code);
      setCopiedId(deal.id);
      onNotify(`Copied code ${deal.code} — apply it in booking or checkout.`, 'success');
      setTimeout(() => setCopiedId((prev) => (prev === deal.id ? null : prev)), 2200);
    } catch {
      onNotify(`Use code: ${deal.code}`, 'info');
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      await apiRequest('/api/deals', {
        method: 'POST',
        body: JSON.stringify({
          code,
          title,
          description,
          type,
          discountPercent: Number(discountPercent),
          minSpendPkr: Number(minSpendPkr),
          maxDiscountPkr: Number(maxDiscountPkr),
          validUntil: new Date(validUntil).toISOString(),
          applicableCountries: countryOnly ? [countryCode] : ['ALL'],
          restrictions,
        }),
      });
      setCode('');
      setTitle('');
      setDescription('');
      setShowCreate(false);
      onNotify('Offer published and active at checkout.', 'success');
      loadDeals();
    } catch (err) {
      onNotify((err as Error).message, 'error');
    }
  }

  const visibleDeals = deals.filter((d) => typeFilter === 'all' || d.type === typeFilter);

  return (
    <div className="rk-container py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Deals, Offers &amp; Rewards
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Verified Campaigns &amp; Savings
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Server-validated discount codes with explicit minimum spend, country eligibility, redemption limits, and expiry dates. Applied seamlessly in Booking and Unified Cart checkout.
          </p>
        </div>
        {canCreate ? (
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="rk-btn-primary text-xs px-4 py-2.5"
          >
            <Plus className="w-4 h-4" /> {showCreate ? 'Close Form' : 'Create Offer'}
          </button>
        ) : (
          <button type="button" onClick={onRequireAuth} className="rk-btn-secondary text-xs px-4 py-2.5">
            Sign In as Provider to Publish
          </button>
        )}
      </div>

      {showCreate && canCreate && (
        <form onSubmit={handleCreate} className="rk-surface rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Offer Code</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SPRING15"
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 uppercase font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Spring Rental Savings"
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Offer Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Deal['type'])}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2"
            >
              {(Object.keys(DEAL_TYPE_LABELS) as Deal['type'][]).map((k) => (
                <option key={k} value={k}>
                  {DEAL_TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Discount %</label>
            <input
              type="number"
              min={1}
              max={60}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value))}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Min Spend (PKR)</label>
            <input
              type="number"
              min={0}
              value={minSpendPkr}
              onChange={(e) => setMinSpendPkr(Number(e.target.value))}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Max Discount (PKR)</label>
            <input
              type="number"
              min={200}
              value={maxDiscountPkr}
              onChange={(e) => setMaxDiscountPkr(Number(e.target.value))}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Valid Until</label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Eligibility / Restrictions</label>
            <input
              value={restrictions}
              onChange={(e) => setRestrictions(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-semibold mb-1">Description</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain which rentals, bookings, or services qualify."
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="rk-btn-primary h-9 w-full text-xs">
              Publish Offer
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['all', 'daily', 'weekly', 'seasonal', 'country', 'corporate', 'first_time', 'referral', 'membership', 'provider'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                typeFilter === t
                  ? 'bg-sky-600 border-sky-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              {t === 'all' ? 'All Offers' : DEAL_TYPE_LABELS[t as Deal['type']]}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={countryOnly}
            onChange={(e) => setCountryOnly(e.target.checked)}
            className="w-4 h-4 accent-sky-600"
          />
          Match {countryCode} only
        </label>
      </div>

      {/* Offer Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rk-surface rounded-2xl h-48 animate-pulse bg-slate-100 dark:bg-slate-800/50" />
          ))}
        </div>
      ) : visibleDeals.length === 0 ? (
        <div className="rk-surface rounded-2xl p-10 text-center text-sm text-slate-500">
          No active offers match your current filter.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleDeals.map((deal) => (
            <article key={deal.id} className="rk-surface rounded-2xl p-5 flex flex-col justify-between gap-4 border border-slate-200 dark:border-slate-800">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                    {DEAL_TYPE_LABELS[deal.type]} Offer
                  </span>
                  <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 rk-tabular flex items-center gap-1">
                    <TicketPercent className="w-4 h-4" /> {deal.discountPercent}% OFF
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {deal.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {deal.description}
                </p>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div>Min spend: <strong className="rk-tabular">{formatMoney(deal.minSpendPkr, currency, rates)}</strong> · Cap: <strong className="rk-tabular">{formatMoney(deal.maxDiscountPkr, currency, rates)}</strong></div>
                  <div>Regions: <strong>{deal.applicableCountries.join(', ')}</strong> · Used {deal.redemptions}/{deal.maxRedemptions}</div>
                  <div className="flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                    Expires {new Date(deal.validUntil).toLocaleDateString()}
                  </div>
                  <div className="italic">{deal.restrictions}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700">
                  <Tag className="w-3.5 h-3.5 text-sky-600" /> {deal.code}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(deal)}
                  className="rk-btn-primary text-xs px-3 py-1.5"
                >
                  {copiedId === deal.id ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy Code</>}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
