import { useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Package,
  QrCode,
  ShieldAlert,
  Truck,
  Users,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import {
  CATEGORIES,
  formatMoney,
  type BankPartner,
  type BrokerLead,
  type CategoryKey,
  type CurrencyCode,
  type DispatchJob,
  type LegalDocument,
  type PosDevice,
  type PromoCampaign,
  type User,
} from '@/lib/types';

interface Props {
  user: User | null;
  currency: CurrencyCode;
  banks: BankPartner[];
  posDevices: PosDevice[];
  promos: PromoCampaign[];
  dispatchJobs: DispatchJob[];
  onDispatchRefresh: () => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type OpsTab = 'taxi' | 'delivery' | 'hiring' | 'brokers' | 'banks_pos' | 'legal';

export function OperationsHub({
  user,
  currency,
  banks,
  posDevices,
  promos,
  dispatchJobs,
  onDispatchRefresh,
  onRequireAuth,
  onNotify,
}: Props) {
  const [tab, setTab] = useState<OpsTab>('taxi');
  const [pickup, setPickup] = useState('Gulberg III, Lahore');
  const [dropoff, setDropoff] = useState('Allama Iqbal Airport');
  const [vehicleOrRole, setVehicleOrRole] = useState('Hybrid Sedan');
  const [distanceKm, setDistanceKm] = useState(14);
  const [title, setTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Broker leads
  const [leads, setLeads] = useState<BrokerLead[]>([]);
  const [clientName, setClientName] = useState('');
  const [dealValuePkr, setDealValuePkr] = useState(120000);
  const [leadCategory, setLeadCategory] = useState<CategoryKey>('housing');

  // Legal docs
  const [legalDocs, setLegalDocs] = useState<LegalDocument[]>([]);

  useEffect(() => {
    apiRequest<{ documents: LegalDocument[] }>('/api/legal')
      .then((res) => setLegalDocs(res.documents))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && tab === 'brokers') {
      apiRequest<{ leads: BrokerLead[] }>('/api/brokers/leads')
        .then((res) => setLeads(res.leads))
        .catch(() => {});
    }
  }, [user, tab]);

  async function createDispatch(type: DispatchJob['type'], defaultTitle: string, defaultRole: string) {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/dispatch', {
        method: 'POST',
        body: JSON.stringify({
          type,
          title: title.trim() || defaultTitle,
          pickup,
          dropoff,
          vehicleOrRole: vehicleOrRole.trim() || defaultRole,
          distanceKm: Number(distanceKm) || 5,
          currency,
        }),
      });
      setTitle('');
      onDispatchRefresh();
      onNotify(`${defaultTitle} dispatched in real time.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create dispatch job', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function advanceDispatch(job: DispatchJob) {
    if (!user) {
      onRequireAuth();
      return;
    }
    const nextMap: Record<DispatchJob['status'], DispatchJob['status']> = {
      requested: 'assigned',
      assigned: 'en_route',
      en_route: 'completed',
      completed: 'completed',
      cancelled: 'cancelled',
    };
    const next = nextMap[job.status];
    try {
      await apiRequest(`/api/dispatch/${job.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      onDispatchRefresh();
      onNotify(`Job ${job.jobNumber} updated to ${next.replace('_', ' ')}.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update status', 'error');
    }
  }

  async function createLead() {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!clientName.trim()) return;
    try {
      const res = await apiRequest<{ lead: BrokerLead }>('/api/brokers/leads', {
        method: 'POST',
        body: JSON.stringify({
          clientName: clientName.trim(),
          category: leadCategory,
          dealValuePkr: Number(dealValuePkr) || 50000,
        }),
      });
      setLeads((prev) => [res.lead, ...prev]);
      setClientName('');
      onNotify('Broker referral lead registered.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add lead', 'error');
    }
  }

  async function acceptLegal(docId: string) {
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      const res = await apiRequest<{ document: LegalDocument }>(`/api/legal/${docId}/accept`, {
        method: 'POST',
      });
      setLegalDocs((prev) => prev.map((d) => (d.id === docId ? res.document : d)));
      onNotify('Agreement digitally accepted and timestamped.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to record acceptance', 'error');
    }
  }

  const tabs: Array<{ id: OpsTab; label: string; icon: typeof Car }> = [
    { id: 'taxi', label: 'Taxi & Rides', icon: Car },
    { id: 'delivery', label: 'Delivery Tracking', icon: Truck },
    { id: 'hiring', label: 'Worker Hiring', icon: Users },
    { id: 'brokers', label: 'Brokers & Referrals', icon: Briefcase },
    { id: 'banks_pos', label: 'Banks & Store POS', icon: CreditCard },
    { id: 'legal', label: 'Legal Center', icon: FileCheck2 },
  ];

  const totalCommission = leads.reduce((sum, l) => sum + l.commissionPkr, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Super App Operations Hub
          </p>
          <h1
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1"
            style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            Rides, Delivery, Hiring, Banking &amp; Legal
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Real-time WebSocket dispatch workflows paired with sandbox payment rails and digital policy consent.
          </p>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {dispatchJobs.length} active jobs · {banks.length} partner banks · {posDevices.length} POS terminals
        </span>
      </div>

      {/* Tab strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-sky-600 text-sky-700 dark:text-sky-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB: TAXI & RIDES */}
      {tab === 'taxi' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Book a Ride / Transfer</h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Pickup Location</label>
                <input
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Drop-off Location</label>
                <input
                  value={dropoff}
                  onChange={(e) => setDropoff(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Vehicle Class</label>
                  <select
                    value={vehicleOrRole}
                    onChange={(e) => setVehicleOrRole(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option>Economy Hatchback</option>
                    <option>Hybrid Sedan</option>
                    <option>Executive SUV</option>
                    <option>Electric Scooter</option>
                    <option>Airport Van</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Distance (km)</label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={distanceKm}
                    onChange={(e) => setDistanceKm(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rk-tabular"
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex justify-between">
                <span className="text-slate-500">Estimated Fare</span>
                <span className="font-bold text-slate-900 dark:text-white rk-tabular">
                  {formatMoney(Math.max(450, distanceKm * 185), currency)}
                </span>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => createDispatch('taxi', `${vehicleOrRole} Ride`, vehicleOrRole)}
                className="w-full py-2.5 rounded-lg rk-gradient text-white font-semibold"
              >
                {submitting ? 'Dispatching…' : 'Confirm Ride Request'}
              </button>
              <p className="text-[11px] text-slate-500">
                Live GPS turn-by-turn routing requires a maps SDK key; status progression is simulated in real time via WebSocket.
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Rides &amp; Airport Transfers</h2>
            {dispatchJobs.filter((j) => j.type === 'taxi').map((job) => (
              <DispatchCard key={job.id} job={job} currency={currency} onAdvance={() => advanceDispatch(job)} />
            ))}
          </div>
        </div>
      )}

      {/* TAB: DELIVERY TRACKING */}
      {tab === 'delivery' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Food, Grocery, Medicine &amp; Package Deliveries
            </h2>
            <div className="flex flex-wrap gap-2">
              {(['food_delivery', 'grocery_delivery', 'medicine_delivery', 'package'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    createDispatch(
                      t,
                      t === 'medicine_delivery'
                        ? 'Express Pharmacy Delivery'
                        : t === 'food_delivery'
                        ? 'Bakery & Hot Food Order'
                        : t === 'grocery_delivery'
                        ? 'Supermarket Express Basket'
                        : 'Same-Day Parcel Courier',
                      'Express Rider'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:border-sky-500"
                >
                  + {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dispatchJobs
              .filter((j) => j.type !== 'taxi' && j.type !== 'worker_hire')
              .map((job) => (
                <DispatchCard key={job.id} job={job} currency={currency} onAdvance={() => advanceDispatch(job)} />
              ))}
          </div>
        </div>
      )}

      {/* TAB: WORKER HIRING */}
      {tab === 'hiring' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Hire Verified Worker</h2>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Job Title / Task</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Emergency AC repair or 2 movers"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Worker Specialty</label>
              <select
                value={vehicleOrRole}
                onChange={(e) => setVehicleOrRole(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Licensed Electrician</option>
                <option>Master Plumber</option>
                <option>Moving Crew (2 Helpers)</option>
                <option>Event Security Guard</option>
                <option>Home Cleaner / Maid</option>
                <option>Private Driver</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Site Address</label>
              <input
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => createDispatch('worker_hire', title.trim() || `${vehicleOrRole} Booking`, vehicleOrRole)}
              className="w-full py-2.5 rounded-lg rk-gradient text-white font-semibold"
            >
              Dispatch Worker
            </button>
          </div>
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Worker Dispatches</h2>
            {dispatchJobs
              .filter((j) => j.type === 'worker_hire')
              .map((job) => (
                <DispatchCard key={job.id} job={job} currency={currency} onAdvance={() => advanceDispatch(job)} />
              ))}
          </div>
        </div>
      )}

      {/* TAB: BROKERS */}
      {tab === 'brokers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Register Referral / Broker Lead</h2>
            {user && (
              <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
                <span className="text-slate-600 dark:text-slate-400">Your Referral Code: </span>
                <strong className="font-mono text-sky-700 dark:text-sky-300">{user.referralCode}</strong>
              </div>
            )}
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Client or company name"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              value={leadCategory}
              onChange={(e) => setLeadCategory(e.target.value as CategoryKey)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={dealValuePkr}
              onChange={(e) => setDealValuePkr(Number(e.target.value))}
              placeholder="Estimated deal value (PKR)"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rk-tabular"
            />
            <button
              type="button"
              onClick={createLead}
              className="w-full py-2.5 rounded-lg rk-gradient text-white font-semibold"
            >
              Add Broker Lead
            </button>
          </div>
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Commission Pipeline</h2>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 rk-tabular">
                Total Potential: {formatMoney(totalCommission, currency)}
              </span>
            </div>
            {!user ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Sign in to view and manage your broker referral leads.
              </div>
            ) : leads.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No broker leads recorded yet.</div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {leads.map((lead) => (
                  <div key={lead.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{lead.clientName}</p>
                      <p className="text-slate-500">
                        {lead.category} · {lead.status.toUpperCase()} · {lead.commissionRatePercent}% rate
                      </p>
                    </div>
                    <div className="text-right rk-tabular">
                      <p className="font-bold text-emerald-700 dark:text-emerald-400">
                        +{formatMoney(lead.commissionPkr, currency)}
                      </p>
                      <p className="text-slate-500">Deal {formatMoney(lead.dealValuePkr, currency)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: BANKS & POS */}
      {tab === 'banks_pos' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {banks.map((bank) => (
              <div
                key={bank.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" style={{ color: bank.accentColor }} />
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{bank.name}</span>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-slate-500">{bank.shortCode}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">{bank.offerTitle}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 rk-tabular">
                  {bank.discountPercent}% discount · {bank.cashbackPercent}% cashback · Max{' '}
                  {formatMoney(bank.maxDiscountPkr, currency)}
                </p>
                <p className="text-[11px] text-slate-400">
                  {bank.country} · Networks: {bank.cardNetworks.join(', ')} · Valid until {bank.validUntil}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-sky-600" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Connected Store POS Devices</h2>
              </div>
              <span className="text-[11px] text-slate-500">Tokenized metadata only · Zero card PAN/PIN stored</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">Store</th>
                    <th className="px-4 py-2.5">Terminal</th>
                    <th className="px-4 py-2.5">Provider</th>
                    <th className="px-4 py-2.5">Capabilities</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {posDevices.map((pos) => (
                    <tr key={pos.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                        {pos.storeName} · <span className="font-normal text-slate-500">{pos.city}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400">{pos.terminalSerial}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{pos.provider}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {[pos.supportsQr && 'QR', pos.supportsContactless && 'NFC'].filter(Boolean).join(' · ')}
                      </td>
                      <td className="px-4 py-3 font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                        {pos.status}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold rk-tabular">
                        {formatMoney(pos.totalVolumePkr, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {promos.map((promo) => (
              <div key={promo.id} className="rounded-xl border border-dashed border-sky-400 dark:border-sky-700 bg-sky-50/60 dark:bg-sky-950/20 p-3.5 text-xs">
                <p className="font-mono font-bold text-sky-700 dark:text-sky-300">{promo.code}</p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{promo.title}</p>
                <p className="text-slate-500 mt-1 rk-tabular">
                  {promo.discountPercent}% off up to {formatMoney(promo.maxDiscountPkr, currency)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: LEGAL CENTER */}
      {tab === 'legal' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Policy templates cover Customer, Vendor, Worker, Broker, and Pharmacy Rx compliance across active jurisdictions. Digital acceptance records timestamped audit proof.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {legalDocs.map((doc) => {
              const accepted = user ? doc.acceptedBy.find((a) => a.userId === user.id) : null;
              return (
                <div
                  key={doc.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                      {doc.audience} · v{doc.version} · {doc.jurisdiction}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{doc.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{doc.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500">
                      {doc.acceptedBy.length} recorded acceptance{doc.acceptedBy.length === 1 ? '' : 's'}
                    </span>
                    {accepted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        Accepted
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => acceptLegal(doc.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                      >
                        Digitally Accept
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function DispatchCard({
  job,
  currency,
  onAdvance,
}: {
  job: DispatchJob;
  currency: CurrencyCode;
  onAdvance: () => void;
}) {
  const Icon =
    job.type === 'taxi' ? Car : job.type === 'worker_hire' ? Users : job.type === 'package' ? Package : Truck;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {job.title} · <span className="font-mono text-xs text-slate-500">{job.jobNumber}</span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {job.pickup} → {job.dropoff}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Assignee: {job.assigneeName} · Status: <strong className="uppercase">{job.status.replace('_', ' ')}</strong>
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-slate-900 dark:text-white rk-tabular">
          {formatMoney(job.farePkr, currency)}
        </span>
        {job.status !== 'completed' && job.status !== 'cancelled' && (
          <button
            type="button"
            onClick={onAdvance}
            className="px-3 py-1.5 rounded-lg border border-sky-600 text-sky-700 dark:text-sky-400 text-xs font-semibold hover:bg-sky-50 dark:hover:bg-sky-950/40"
          >
            Advance
          </button>
        )}
      </div>
    </div>
  );
}
