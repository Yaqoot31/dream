import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Database,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Settings,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  Globe2,
  TicketPercent,
  Wallet,
  Star,
  LifeBuoy,
  ShieldAlert,
} from 'lucide-react';
import { AdminImageQaPanel } from './AdminImageQaPanel';
import { AdminV4Panels, type AdminV4Tab } from './AdminV4Panels';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '@/lib/api';
import {
  CATEGORIES,
  formatMoney,
  isStaffRole,
  type AuditLog,
  type BankPartner,
  type Booking,
  type CategoryKey,
  type CurrencyCode,
  type DirectOffer,
  type Listing,
  type PaymentOrder,
  type PosDevice,
  type PromoCampaign,
  type RoleKey,
  type RoleRecord,
  type SystemSettings,
  type User,
} from '@/lib/types';

interface AdminPanelProps {
  user: User | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  liveAuditVersion: number;
  onOpenAdminAuth: () => void;
  onSettingsUpdated: (s: SystemSettings) => void;
  onRefreshParent: () => void;
}

type AdminSection =
  | 'overview'
  | 'countries'
  | 'deals'
  | 'finance'
  | 'reviews'
  | 'tickets'
  | 'fraud'
  | 'banks'
  | 'pos'
  | 'promos'
  | 'orders'
  | 'users'
  | 'roles'
  | 'listings'
  | 'images'
  | 'bookings'
  | 'audit'
  | 'settings'
  | 'health';

interface OverviewData {
  kpis: {
    totalUsers: number;
    totalListings: number;
    pendingListings: number;
    totalBookings: number;
    disputedCount: number;
    totalGmvPkr: number;
    totalRevenuePkr: number;
    activeEscrowPkr: number;
    wsConnections: number;
    uptimeSeconds: number;
  };
  categoryBreakdown: Array<{ category: string; listings: number; bookings: number; volumePkr: number }>;
  monthlyTrend: Array<{ month: string; bookings: number; gmvK: number; users: number }>;
  settings: SystemSettings;
}

interface HealthData {
  status: string;
  uptimeSeconds: number;
  wsConnections: number;
  database: { engine: string; users: number; listings: number; bookings: number; auditLogs: number };
  memoryMb: { rss: number; heapUsed: number };
}

interface IntegrationItem {
  id: string;
  name: string;
  layer: string;
  status: string;
  detail: string;
}

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'countries', label: 'Countries & FX', icon: Globe2 },
  { id: 'deals', label: 'Deals & Offers', icon: TicketPercent },
  { id: 'finance', label: 'Finance & Payouts', icon: Wallet },
  { id: 'reviews', label: 'Reviews & Scores', icon: Star },
  { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
  { id: 'fraud', label: 'Fraud & Security', icon: ShieldAlert },
  { id: 'banks', label: 'Bank Partners', icon: Building2 },
  { id: 'pos', label: 'Store POS Devices', icon: QrCode },
  { id: 'promos', label: 'Promo Campaigns', icon: Tag },
  { id: 'orders', label: 'Orders & Offers', icon: CheckCircle2 },
  { id: 'users', label: 'Users & Accounts', icon: Users },
  { id: 'roles', label: 'Roles & RBAC (8)', icon: KeyRound },
  { id: 'listings', label: 'Listings Moderation', icon: BookOpen },
  { id: 'images', label: 'Image QA & Assets', icon: ImageIcon },
  { id: 'bookings', label: 'Bookings & Disputes', icon: AlertTriangle },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
  { id: 'settings', label: 'Platform Settings', icon: Settings },
  { id: 'health', label: 'Health & Integrations', icon: Activity },
];

export function AdminPanel({
  user,
  currency,
  rates,
  liveAuditVersion,
  onOpenAdminAuth,
  onSettingsUpdated,
  onRefreshParent,
}: AdminPanelProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [listingCatFilter, setListingCatFilter] = useState<string>('all');
  const [listingSearch, setListingSearch] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [offers, setOffers] = useState<DirectOffer[]>([]);
  const [banks, setBanks] = useState<BankPartner[]>([]);
  const [posDevices, setPosDevices] = useState<PosDevice[]>([]);
  const [promos, setPromos] = useState<PromoCampaign[]>([]);
  const [audits, setAudits] = useState<AuditLog[]>([]);
  const [settingsForm, setSettingsForm] = useState<SystemSettings | null>(null);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [auditSearch, setAuditSearch] = useState('');

  // Bank creation form
  const [newBankName, setNewBankName] = useState('');
  const [newBankCode, setNewBankCode] = useState('');
  const [newBankDiscount, setNewBankDiscount] = useState(12);

  // POS creation form
  const [newPosStore, setNewPosStore] = useState('');
  const [newPosSerial, setNewPosSerial] = useState('');
  const [newPosCity, setNewPosCity] = useState('Karachi');

  // Promo creation form
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoTitle, setNewPromoTitle] = useState('');
  const [newPromoPct, setNewPromoPct] = useState(10);

  const loadAll = useCallback(async () => {
    if (!user || !isStaffRole(user.role)) return;
    setLoading(true);
    try {
      const [ov, us, ro, li, bk, or, of, bn, ps, pr, au, se, he, integ] = await Promise.all([
        apiRequest<OverviewData>('/api/admin/overview'),
        apiRequest<{ users: User[] }>('/api/admin/users'),
        apiRequest<{ roles: RoleRecord[] }>('/api/admin/roles'),
        apiRequest<{ listings: Listing[] }>('/api/listings?includeAll=true&limit=100'),
        apiRequest<{ bookings: Booking[] }>('/api/bookings'),
        apiRequest<{ orders: PaymentOrder[] }>('/api/orders'),
        apiRequest<{ offers: DirectOffer[] }>('/api/offers'),
        apiRequest<{ banks: BankPartner[] }>('/api/banks'),
        apiRequest<{ devices: PosDevice[] }>('/api/pos'),
        apiRequest<{ promos: PromoCampaign[] }>('/api/promos'),
        apiRequest<{ auditLogs: AuditLog[] }>('/api/admin/audit-logs'),
        apiRequest<{ settings: SystemSettings }>('/api/admin/settings'),
        apiRequest<HealthData>('/api/health'),
        apiRequest<{ integrations: IntegrationItem[] }>('/api/admin/integrations'),
      ]);
      setOverview(ov);
      setUsers(us.users);
      setRoles(ro.roles);
      setListings(li.listings);
      setBookings(bk.bookings);
      setOrders(or.orders);
      setOffers(of.offers);
      setBanks(bn.banks);
      setPosDevices(ps.devices);
      setPromos(pr.promos);
      setAudits(au.auditLogs);
      setSettingsForm(se.settings);
      setHealth(he);
      setIntegrations(integ.integrations);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll, liveAuditVersion]);

  if (!user || !isStaffRole(user.role)) {
    return (
      <div className="rk-container py-16">
        <div className="max-w-lg mx-auto rk-surface rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Administrator Governance Console
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Access to Bank Partners, Store POS Devices, Promos, 8-Role RBAC, Rx Listings Moderation, Audit Logs, and live platform settings requires an administrator session.
          </p>
          <button type="button" onClick={onOpenAdminAuth} className="rk-btn-primary">
            <ShieldCheck className="w-4 h-4" /> Sign In / Setup Admin
          </button>
        </div>
      </div>
    );
  }

  async function updateUser(id: string, patch: Partial<{ role: RoleKey; status: 'active' | 'suspended'; govIdVerified: boolean }>) {
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setToast('User account updated.');
      loadAll();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function togglePermission(role: RoleRecord, perm: keyof RoleRecord['permissions']) {
    try {
      await apiRequest(`/api/admin/roles/${role.key}`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: { ...role.permissions, [perm]: !role.permissions[perm] } }),
      });
      setToast(`Updated ${role.label} permissions.`);
      loadAll();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function updateListingStatus(id: string, status: Listing['status']) {
    try {
      await apiRequest(`/api/listings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setToast(`Listing status updated to ${status}.`);
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function deleteListing(id: string) {
    try {
      await apiRequest(`/api/listings/${id}`, { method: 'DELETE' });
      setToast('Listing deleted.');
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function addBank(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/banks', {
        method: 'POST',
        body: JSON.stringify({
          name: newBankName,
          shortCode: newBankCode.toUpperCase(),
          country: 'International',
          offerTitle: `${newBankDiscount}% instant card discount`,
          discountPercent: Number(newBankDiscount),
          cashbackPercent: 2,
          minSpendPkr: 2000,
          maxDiscountPkr: 15000,
          eligibleCategories: CATEGORIES.map((c) => c.key) as CategoryKey[],
        }),
      });
      setNewBankName('');
      setNewBankCode('');
      setToast('Partner bank added.');
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function toggleBank(b: BankPartner) {
    try {
      await apiRequest(`/api/admin/banks/${b.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !b.active }),
      });
      setToast(`${b.name} ${b.active ? 'paused' : 'activated'}.`);
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function addPosDevice(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/pos', {
        method: 'POST',
        body: JSON.stringify({
          storeName: newPosStore,
          terminalSerial: newPosSerial.toUpperCase(),
          model: 'RentKr SmartPOS Mini',
          provider: 'Rent Kr Acquire (Sandbox)',
          country: 'Pakistan',
          city: newPosCity,
          supportsQr: true,
          supportsContactless: true,
        }),
      });
      setNewPosStore('');
      setNewPosSerial('');
      setToast('Store POS terminal registered.');
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function cyclePosStatus(d: PosDevice) {
    const next = d.status === 'online' ? 'maintenance' : d.status === 'maintenance' ? 'offline' : 'online';
    try {
      await apiRequest(`/api/admin/pos/${d.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setToast(`POS ${d.terminalSerial} set to ${next}.`);
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function addPromo(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify({
          code: newPromoCode.toUpperCase(),
          title: newPromoTitle,
          discountPercent: Number(newPromoPct),
          maxDiscountPkr: 10000,
          minSpendPkr: 1000,
          eligibleCategories: CATEGORIES.map((c) => c.key) as CategoryKey[],
        }),
      });
      setNewPromoCode('');
      setNewPromoTitle('');
      setToast('Promo campaign created.');
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function updateBooking(id: string, status: Booking['status']) {
    try {
      await apiRequest(`/api/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setToast(`Booking moved to ${status}.`);
      loadAll();
      onRefreshParent();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      const res = await apiRequest<{ settings: SystemSettings }>('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(settingsForm),
      });
      setSettingsForm(res.settings);
      onSettingsUpdated(res.settings);
      setToast('Platform settings saved and synced live.');
      loadAll();
    } catch (err) {
      setToast((err as Error).message);
    }
  }

  const filteredListings = listings.filter((l) => {
    if (listingCatFilter !== 'all' && l.category !== listingCatFilter) return false;
    if (listingSearch.trim()) {
      const hay = `${l.title} ${l.sku} ${l.city} ${l.storeName}`.toLowerCase();
      if (!hay.includes(listingSearch.trim().toLowerCase())) return false;
    }
    return true;
  });

  const filteredAudits = audits.filter((a) =>
    `${a.actorName} ${a.action} ${a.detail} ${a.resource}`.toLowerCase().includes(auditSearch.toLowerCase())
  );

  return (
    <div className="rk-container py-6">
      <div className="grid lg:grid-cols-[240px_1fr] gap-6 items-start">
        <aside className="rk-surface rounded-2xl p-3 space-y-1 lg:sticky lg:top-24">
          <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-200 dark:border-slate-800 mb-2">
            Admin Console · {user.role.replace('_', ' ')}
          </div>
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active ? 'bg-sky-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <div className="space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Administration / {NAV_ITEMS.find((n) => n.id === section)?.label}</p>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </h2>
            </div>
            <button type="button" onClick={loadAll} disabled={loading} className="rk-btn-secondary text-xs px-3 py-2">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>

          {toast && (
            <div className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/60 px-4 py-2 text-xs font-medium text-sky-900 dark:text-sky-200 flex items-center justify-between">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)} className="underline">Dismiss</button>
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total GMV', value: formatMoney(overview.kpis.totalGmvPkr, currency, rates) },
                  { label: 'Platform Revenue', value: formatMoney(overview.kpis.totalRevenuePkr, currency, rates) },
                  { label: 'Banks / POS', value: `${banks.length} / ${posDevices.length}` },
                  { label: 'Users / Listings', value: `${overview.kpis.totalUsers} / ${overview.kpis.totalListings}` },
                ].map((k) => (
                  <div key={k.label} className="rk-surface rounded-xl p-4">
                    <div className="text-xs text-slate-500">{k.label}</div>
                    <div className="text-xl font-extrabold rk-tabular mt-1 text-slate-900 dark:text-white">{k.value}</div>
                  </div>
                ))}
              </div>
              <div className="grid lg:grid-cols-2 gap-5">
                <div className="rk-surface rounded-2xl p-5">
                  <h3 className="text-sm font-bold mb-4">GMV Growth Trend (PKR K)</h3>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview.monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="gmvK" stroke="#0284c7" fill="#0284c7" fillOpacity={0.18} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="rk-surface rounded-2xl p-5">
                  <h3 className="text-sm font-bold mb-4">Listings by Category (13 Verticals)</h3>
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.categoryBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} />
                        <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="listings" fill="#0284c7" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* BANKS */}
          {section === 'banks' && (
            <div className="space-y-5">
              <form onSubmit={addBank} className="rk-surface rounded-2xl p-4 grid sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="block font-semibold mb-1">Bank Name</label>
                  <input required value={newBankName} onChange={(e) => setNewBankName(e.target.value)} placeholder="e.g. Citibank" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Short Code</label>
                  <input required value={newBankCode} onChange={(e) => setNewBankCode(e.target.value)} placeholder="CITI" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 uppercase" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Discount %</label>
                  <input type="number" min={1} max={50} value={newBankDiscount} onChange={(e) => setNewBankDiscount(Number(e.target.value))} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular" />
                </div>
                <button type="submit" className="rk-btn-primary h-9 text-xs"><Plus className="w-3.5 h-3.5" /> Add Bank Partner</button>
              </form>
              <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {banks.map((b) => (
                  <div key={b.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{b.name} <span className="font-mono text-xs text-slate-500">({b.shortCode})</span></div>
                      <div className="text-slate-500">{b.offerTitle} · {b.discountPercent}% off · {b.cashbackPercent}% cashback · {b.country}</div>
                    </div>
                    <button type="button" onClick={() => toggleBank(b)} className={`font-semibold ${b.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {b.active ? 'Active (Pause)' : 'Paused (Enable)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* POS DEVICES */}
          {section === 'pos' && (
            <div className="space-y-5">
              <form onSubmit={addPosDevice} className="rk-surface rounded-2xl p-4 grid sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="block font-semibold mb-1">Store Name</label>
                  <input required value={newPosStore} onChange={(e) => setNewPosStore(e.target.value)} placeholder="Pharmacy / Mart Name" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Terminal Serial</label>
                  <input required value={newPosSerial} onChange={(e) => setNewPosSerial(e.target.value)} placeholder="RKR-POS-005" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 uppercase" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">City</label>
                  <input required value={newPosCity} onChange={(e) => setNewPosCity(e.target.value)} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
                <button type="submit" className="rk-btn-primary h-9 text-xs"><Plus className="w-3.5 h-3.5" /> Register POS</button>
              </form>
              <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {posDevices.map((d) => (
                  <div key={d.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{d.storeName} · <span className="font-mono text-xs">{d.terminalSerial}</span></div>
                      <div className="text-slate-500">{d.city} · {d.provider} · Vol {formatMoney(d.totalVolumePkr, currency, rates)}</div>
                    </div>
                    <button type="button" onClick={() => cyclePosStatus(d)} className="font-semibold uppercase text-sky-600 hover:underline">
                      {d.status} (Cycle)
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PROMOS */}
          {section === 'promos' && (
            <div className="space-y-5">
              <form onSubmit={addPromo} className="rk-surface rounded-2xl p-4 grid sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="block font-semibold mb-1">Promo Code</label>
                  <input required value={newPromoCode} onChange={(e) => setNewPromoCode(e.target.value)} placeholder="SUMMER20" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 uppercase" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Title</label>
                  <input required value={newPromoTitle} onChange={(e) => setNewPromoTitle(e.target.value)} placeholder="Summer Launch Offer" className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Discount %</label>
                  <input type="number" min={1} max={50} value={newPromoPct} onChange={(e) => setNewPromoPct(Number(e.target.value))} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular" />
                </div>
                <button type="submit" className="rk-btn-primary h-9 text-xs"><Plus className="w-3.5 h-3.5" /> Create Promo</button>
              </form>
              <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {promos.map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-300">{p.code}</span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="font-semibold">{p.title}</span>
                    </div>
                    <span className="rk-tabular text-slate-500">{p.discountPercent}% off · {p.redemptions}/{p.maxRedemptions} used</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS & OFFERS */}
          {section === 'orders' && (
            <div className="grid lg:grid-cols-2 gap-5">
              <div className="rk-surface rounded-2xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">Unified Orders ({orders.length})</div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {orders.length === 0 ? <div className="p-6 text-slate-500">No unified orders yet.</div> : orders.map((o) => (
                    <div key={o.id} className="px-5 py-3 flex justify-between gap-2">
                      <div><div className="font-mono font-bold">{o.orderNumber}</div><div className="text-slate-500">{o.customerName} · {o.paymentMethod} · {o.fulfillmentStatus}</div></div>
                      <div className="font-bold rk-tabular">{formatMoney(o.finalTotalPkr, currency, rates)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rk-surface rounded-2xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">Direct Offers ({offers.length})</div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {offers.length === 0 ? <div className="p-6 text-slate-500">No offers yet.</div> : offers.map((of) => (
                    <div key={of.id} className="px-5 py-3 flex justify-between gap-2">
                      <div><div className="font-semibold">{of.listingTitle}</div><div className="text-slate-500">{of.buyerName} · {of.status.toUpperCase()}</div></div>
                      <div className="font-bold rk-tabular">{formatMoney(of.offeredPricePkr, currency, rates)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* USERS */}
          {section === 'users' && (
            <div className="rk-surface rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="text-left px-4 py-3">Name / Email</th>
                    <th className="text-left px-4 py-3">Role</th>
                    <th className="text-right px-4 py-3">Trust</th>
                    <th className="text-left px-4 py-3">Gov ID</th>
                    <th className="text-left px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3"><div className="font-semibold">{u.name}</div><div className="text-slate-500">{u.email} · {u.city}</div></td>
                      <td className="px-4 py-3">
                        <select value={u.role} onChange={(e) => updateUser(u.id, { role: e.target.value as RoleKey })} className="h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs">
                          <option value="customer">customer</option>
                          <option value="vendor">vendor</option>
                          <option value="broker">broker</option>
                          <option value="driver">driver</option>
                          <option value="worker">worker</option>
                          <option value="moderator">moderator</option>
                          <option value="admin">admin</option>
                          {user.role === 'super_admin' && <option value="super_admin">super_admin</option>}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right rk-tabular font-semibold">{u.verification.trustScore}/100</td>
                      <td className="px-4 py-3"><button type="button" onClick={() => updateUser(u.id, { govIdVerified: !u.verification.govIdVerified })} className="font-semibold text-sky-600 hover:underline">{u.verification.govIdVerified ? 'Verified' : 'Approve'}</button></td>
                      <td className="px-4 py-3"><button type="button" onClick={() => updateUser(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })} className={u.status === 'active' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>{u.status}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ROLES */}
          {section === 'roles' && (
            <div className="rk-surface rounded-2xl overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr>
                    <th className="text-left px-3 py-3">Role</th>
                    {Object.keys(roles[0]?.permissions || {}).map((p) => (
                      <th key={p} className="text-center px-1.5 py-3 whitespace-nowrap">{p}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {roles.map((r) => (
                    <tr key={r.key}>
                      <td className="px-3 py-2.5 font-semibold whitespace-nowrap">{r.label}</td>
                      {(Object.keys(r.permissions) as Array<keyof RoleRecord['permissions']>).map((perm) => (
                        <td key={perm} className="text-center px-1.5 py-2.5">
                          <input type="checkbox" checked={r.permissions[perm]} disabled={user.role !== 'super_admin'} onChange={() => togglePermission(r, perm)} className="w-3.5 h-3.5 accent-sky-600" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* LISTINGS MODERATION */}
          {section === 'listings' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <input value={listingSearch} onChange={(e) => setListingSearch(e.target.value)} placeholder="Search title, SKU, store..." className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs flex-1 min-w-[200px]" />
                <select value={listingCatFilter} onChange={(e) => setListingCatFilter(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                  <option value="all">All Categories</option>
                  {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
              <div className="rk-surface rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                    <tr>
                      <th className="text-left px-4 py-2.5">Listing / SKU</th>
                      <th className="text-left px-4 py-2.5">Category</th>
                      <th className="text-right px-4 py-2.5">Rate</th>
                      <th className="text-left px-4 py-2.5">Status</th>
                      <th className="text-right px-4 py-2.5">Delete</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredListings.slice(0, 40).map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2.5"><div className="font-semibold">{l.title}</div><div className="text-slate-500 font-mono text-[11px]">{l.sku} · {l.city}{l.requiresPrescription ? ' · Rx' : ''}</div></td>
                        <td className="px-4 py-2.5 capitalize">{l.category}</td>
                        <td className="px-4 py-2.5 text-right rk-tabular">{formatMoney(l.pricePerUnitPkr, currency, rates)}/{l.priceUnit}</td>
                        <td className="px-4 py-2.5">
                          <select value={l.status} onChange={(e) => updateListingStatus(l.id, e.target.value as Listing['status'])} className="h-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 text-[11px]">
                            <option value="approved">approved</option>
                            <option value="pending">pending</option>
                            <option value="flagged">flagged</option>
                            <option value="suspended">suspended</option>
                          </select>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button type="button" onClick={() => deleteListing(l.id)} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* IMAGE QA & ASSETS */}
          {section === 'images' && (
            <AdminImageQaPanel
              onToast={setToast}
              onRefreshParent={() => {
                loadAll();
                onRefreshParent();
              }}
            />
          )}

          {/* v4 MANAGEMENT TABS */}
          {(['countries', 'deals', 'finance', 'reviews', 'tickets', 'fraud'] as AdminSection[]).includes(section) && (
            <AdminV4Panels
              tab={section as AdminV4Tab}
              currency={currency}
              rates={rates}
              onToast={setToast}
              onRefreshParent={() => {
                loadAll();
                onRefreshParent();
              }}
            />
          )}

          {/* BOOKINGS */}
          {section === 'bookings' && (
            <div className="rk-surface rounded-2xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <tr><th className="text-left px-4 py-2.5">Invoice</th><th className="text-left px-4 py-2.5">Parties</th><th className="text-right px-4 py-2.5">Total</th><th className="text-left px-4 py-2.5">State</th><th className="text-right px-4 py-2.5">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 font-mono">{b.invoiceNumber}</td>
                      <td className="px-4 py-2.5"><div className="font-semibold">{b.listingTitle}</div><div className="text-slate-500">{b.customerName} → {b.vendorName}</div></td>
                      <td className="px-4 py-2.5 text-right rk-tabular">{formatMoney(b.totalPkr, currency, rates)}</td>
                      <td className="px-4 py-2.5 capitalize">{b.status} · {b.escrowStatus}</td>
                      <td className="px-4 py-2.5 text-right space-x-2">
                        {b.status !== 'completed' && <button onClick={() => updateBooking(b.id, 'completed')} className="text-emerald-600 font-semibold">Release</button>}
                        {b.status !== 'cancelled' && b.escrowStatus === 'held' && <button onClick={() => updateBooking(b.id, 'cancelled')} className="text-rose-600 font-semibold">Refund</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AUDIT */}
          {section === 'audit' && (
            <div className="space-y-3">
              <input value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} placeholder="Filter audit trail..." className="w-full max-w-md h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs" />
              <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredAudits.map((a) => (
                  <div key={a.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">{a.action}</span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="font-medium">{a.actorName} ({a.actorRole})</span>
                      <div className="text-slate-500 mt-0.5">{a.detail}</div>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">{new Date(a.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && settingsForm && (
            <form onSubmit={saveSettings} className="rk-surface rounded-2xl p-6 space-y-4 max-w-2xl text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Platform Tagline</label>
                  <input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Commission %</label>
                  <input type="number" step={0.5} value={settingsForm.commissionPercent} onChange={(e) => setSettingsForm({ ...settingsForm, commissionPercent: Number(e.target.value) })} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Broker Default %</label>
                  <input type="number" step={0.5} value={settingsForm.brokerDefaultPercent} onChange={(e) => setSettingsForm({ ...settingsForm, brokerDefaultPercent: Number(e.target.value) })} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 rk-tabular" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Support Email</label>
                  <input type="email" value={settingsForm.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })} className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3" />
                </div>
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" checked={settingsForm.microRentalEnabled} onChange={(e) => setSettingsForm({ ...settingsForm, microRentalEnabled: e.target.checked })} /> Enable 5-min Micro-Rentals globally</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={settingsForm.maintenanceMode} onChange={(e) => setSettingsForm({ ...settingsForm, maintenanceMode: e.target.checked })} /> Enable Maintenance Mode notice</label>
              <button type="submit" className="rk-btn-primary text-xs"><CheckCircle2 className="w-4 h-4" /> Save &amp; Sync Live Config</button>
            </form>
          )}

          {/* HEALTH */}
          {section === 'health' && (
            <div className="space-y-4">
              {health && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rk-surface rounded-xl p-4"><div className="text-xs text-slate-500 flex items-center gap-1"><Database className="w-3.5 h-3.5" /> Status</div><div className="text-lg font-bold capitalize mt-1 text-emerald-600">{health.status}</div></div>
                  <div className="rk-surface rounded-xl p-4"><div className="text-xs text-slate-500">WS Clients</div><div className="text-lg font-bold rk-tabular mt-1">{health.wsConnections}</div></div>
                  <div className="rk-surface rounded-xl p-4"><div className="text-xs text-slate-500">Listings</div><div className="text-lg font-bold rk-tabular mt-1">{health.database.listings}</div></div>
                  <div className="rk-surface rounded-xl p-4"><div className="text-xs text-slate-500">Memory RSS</div><div className="text-lg font-bold rk-tabular mt-1">{health.memoryMb.rss} MB</div></div>
                </div>
              )}
              <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {integrations.map((item) => (
                  <div key={item.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div><div className="font-semibold">{item.name}</div><div className="text-slate-500">{item.layer} · {item.detail}</div></div>
                    <span className="font-semibold text-sky-700 dark:text-sky-400">{item.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
