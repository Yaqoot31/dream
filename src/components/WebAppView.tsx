import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Plus,
  Search,
  Shield,
  ShoppingCart,
  Star,
  Trash2,
  UserCircle,
  Wallet,
  Zap,
} from 'lucide-react';
import { BrandWordmark, CategoryIcon } from './BrandLogo';
import { MapDiscoveryView } from './MapDiscoveryView';
import { SmartImage } from './SmartImage';
import { apiRequest } from '@/lib/api';
import { CATEGORY_TO_VERTICAL } from '@/lib/router';
import {
  CATEGORIES,
  formatMoney,
  PRICE_UNIT_LABELS,
  SUPPORTED_COUNTRIES,
  type BankPartner,
  type Booking,
  type CartItem,
  type CategoryKey,
  type CountryProfile,
  type CurrencyCode,
  type DirectOffer,
  type FxState,
  type Listing,
  type ListingMode,
  type PaginatedListingsResponse,
  type PaymentOrder,
  type PlatformMode,
  type PriceUnit,
  type SystemSettings,
  type User,
  type WalletTransaction,
} from '@/lib/types';

interface WebAppViewProps {
  listings: Listing[];
  bookings: Booking[];
  orders: PaymentOrder[];
  offers: DirectOffer[];
  transactions: WalletTransaction[];
  banks: BankPartner[];
  user: User | null;
  countryCode: string;
  countryProfile?: CountryProfile;
  fxState?: FxState | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  settings: SystemSettings | null;
  onSelectCurrency: (c: CurrencyCode) => void;
  onSelectListing: (l: Listing) => void;
  onAddToCart: (item: CartItem) => void;
  onRequireAuth: () => void;
  onSwitchPlatform: (mode: PlatformMode) => void;
  onNavigate?: (path: string) => void;
  onRefreshData: () => void;
  onUserUpdated: (user: User) => void;
}

const ALL_MODES: Array<{ key: ListingMode | 'all'; label: string }> = [
  { key: 'all', label: 'All Modes' },
  { key: 'rent', label: 'Rent' },
  { key: 'buy', label: 'Buy' },
  { key: 'book', label: 'Book' },
  { key: 'hire', label: 'Hire' },
  { key: 'order', label: 'Order' },
];

export function WebAppView({
  listings: initialListings,
  bookings,
  orders,
  offers,
  transactions,
  banks,
  user,
  countryCode,
  countryProfile,
  fxState,
  currency,
  rates,
  settings,
  onSelectCurrency,
  onSelectListing,
  onAddToCart,
  onRequireAuth,
  onSwitchPlatform,
  onNavigate,
  onRefreshData,
  onUserUpdated,
}: WebAppViewProps) {
  const [subTab, setSubTab] = useState<'marketplace' | 'customer' | 'vendor'>('marketplace');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  // Paginated marketplace query state
  const [category, setCategory] = useState<CategoryKey | 'all'>('all');
  const [subcategory, setSubcategory] = useState('');
  const [country, setCountry] = useState('All Countries');
  const [city, setCity] = useState('All Cities');
  const [university, setUniversity] = useState('');
  const [listingMode, setListingMode] = useState<ListingMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const [tryOnly, setTryOnly] = useState(false);
  const [microOnly, setMicroOnly] = useState(false);
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [page, setPage] = useState(1);

  const [catalogData, setCatalogData] = useState<PaginatedListingsResponse>({
    listings: initialListings,
    total: initialListings.length,
    page: 1,
    limit: 18,
    totalPages: 1,
  });
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Vendor listing creation state
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<CategoryKey>('housing');
  const [newCity, setNewCity] = useState('Karachi');
  const [newPrice, setNewPrice] = useState('25000');
  const [newDeposit, setNewDeposit] = useState('10000');
  const [newUnit, setNewUnit] = useState<PriceUnit>('day');
  const [newTry, setNewTry] = useState(false);
  const [newMicro, setNewMicro] = useState(false);
  const [newRx, setNewRx] = useState(false);
  const [newDesc, setNewDesc] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [portalMessage, setPortalMessage] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', '18');
      qs.set('sort', sort);
      if (category !== 'all') qs.set('category', category);
      if (subcategory) qs.set('subcategory', subcategory);
      if (country !== 'All Countries') qs.set('country', country);
      if (city !== 'All Cities') qs.set('city', city);
      if (university) qs.set('university', university);
      if (listingMode !== 'all') qs.set('mode', listingMode);
      if (search.trim()) qs.set('q', search.trim());
      if (tryOnly) qs.set('tryBeforeBuy', 'true');
      if (microOnly) qs.set('microRental', 'true');
      qs.set('countryCode', countryCode);

      const res = await apiRequest<PaginatedListingsResponse>(`/api/listings?${qs.toString()}`);
      setCatalogData(res);
    } catch {
      // keep previous state
    } finally {
      setLoadingCatalog(false);
    }
  }, [page, sort, category, subcategory, country, city, university, listingMode, search, tryOnly, microOnly, countryCode]);

  useEffect(() => {
    const t = setTimeout(fetchCatalog, 160);
    return () => clearTimeout(t);
  }, [fetchCatalog]);

  function resetPageAnd(fn: () => void) {
    setPage(1);
    fn();
  }

  async function handleTopUp(amountPkr: number) {
    if (!user) return onRequireAuth();
    try {
      const res = await apiRequest<{ balancePkr: number }>('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amountPkr }),
      });
      onUserUpdated({ ...user, walletBalancePkr: res.balancePkr });
      setPortalMessage(`Wallet credited with ${formatMoney(amountPkr, currency, rates)}.`);
      onRefreshData();
    } catch (err) {
      setPortalMessage((err as Error).message);
    }
  }

  async function handleVerifyStep(step: 'phone' | 'email' | 'govId' | 'photo' | 'address') {
    if (!user) return onRequireAuth();
    try {
      const res = await apiRequest<{ user: User }>('/api/auth/verify-step', {
        method: 'POST',
        body: JSON.stringify({ step }),
      });
      onUserUpdated(res.user);
      setPortalMessage(`Trust score upgraded to ${res.user.verification.trustScore}/100.`);
    } catch (err) {
      setPortalMessage((err as Error).message);
    }
  }

  async function handleOfferAction(offerId: string, status: 'accepted' | 'rejected') {
    try {
      await apiRequest(`/api/offers/${offerId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setPortalMessage(`Direct offer ${status}.`);
      onRefreshData();
    } catch (err) {
      setPortalMessage((err as Error).message);
    }
  }

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      await apiRequest('/api/listings', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle,
          category: newCat,
          city: newCity,
          neighborhood: newCity,
          pricePerUnitPkr: Number(newPrice),
          depositPkr: Number(newDeposit),
          priceUnit: newUnit,
          tryBeforeBuy: newTry,
          microRentalSupported: newMicro,
          requiresPrescription: newCat === 'medicines' && newRx,
          description: newDesc,
          imageUrl: newImageUrl.trim() || undefined,
        }),
      });
      setNewTitle('');
      setNewDesc('');
      setNewImageUrl('');
      setPortalMessage('Listing created with a validated unique image asset and queued for admin moderation.');
      onRefreshData();
      fetchCatalog();
    } catch (err) {
      setPortalMessage((err as Error).message);
    }
  }

  async function handleDeleteListing(id: string) {
    try {
      await apiRequest(`/api/listings/${id}`, { method: 'DELETE' });
      onRefreshData();
      fetchCatalog();
    } catch (err) {
      setPortalMessage((err as Error).message);
    }
  }

  const citiesFacet = ['All Cities', ...(catalogData.facets?.cities || ['Karachi', 'Lahore', 'Islamabad', 'Dubai', 'London', 'New York'])];
  const universitiesFacet = catalogData.facets?.universities || [];
  const subcategoriesFacet = catalogData.facets?.subcategories || [];

  return (
    <div className="space-y-12 pb-16">
      {/* Compact Hero */}
      <section className="pt-8 lg:pt-10 rk-container">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-widest text-sky-700 dark:text-sky-400 mb-2">
              {settings?.tagline || 'Rent • Book • Buy • Sell • Hire • Deliver'}
            </p>
            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4"
              style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
            >
              One international super app for{' '}
              <span className="rk-brand-text">everything you need</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed mb-6">
              Browse <strong>{catalogData.total || 525}+ verified listings</strong> across 13 categories — property, vehicles, groceries, bakery, pharmacy, fashion, tech, tools, student hubs &amp; workers — with 5-minute micro-rentals (~$1) and automatic bank partner discounts.
            </p>
            <div className="flex flex-wrap items-center gap-3 mb-7">
              <button
                type="button"
                onClick={() => {
                  if (onNavigate) onNavigate('/marketplace');
                  else {
                    setSubTab('marketplace');
                    document.getElementById('rk-marketplace')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="rk-btn-primary px-5 py-2.5 text-sm"
              >
                Explore Marketplace <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchPlatform('tracking')}
                className="rk-btn-secondary px-5 py-2.5 text-sm"
              >
                Live Tracking &amp; Dispatch
              </button>
              <button
                type="button"
                onClick={() => onSwitchPlatform('deals')}
                className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline px-2"
              >
                View Active Deals →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-6 pt-5 border-t border-slate-200 dark:border-slate-800 max-w-lg">
              <div>
                <div className="text-2xl font-extrabold rk-tabular text-slate-900 dark:text-white">
                  {catalogData.total || 525}+
                </div>
                <div className="text-xs text-slate-500">13 global categories</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold rk-tabular text-slate-900 dark:text-white">
                  5 min
                </div>
                <div className="text-xs text-slate-500">Micro-rentals (~$1)</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold rk-tabular text-slate-900 dark:text-white">
                  {banks.length} Banks
                </div>
                <div className="text-xs text-slate-500">Auto checkout offers</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
            <SmartImage
              src="/hero-person.jpg"
              fallbackSrc="/api/media/fallback-housing.svg"
              alt="Rent Kr international super app"
              priority
              containerClassName="w-full h-full min-h-[260px]"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
              <div className="text-xs text-sky-300 font-semibold">
                10 Global Currencies · Privacy-Safe Discovery
              </div>
              <div className="text-base font-bold leading-snug">
                Unified Cart combines rentals, groceries, medicines, rides &amp; services with bank card savings.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bank Partner Offers Strip */}
      {banks.length > 0 && (
        <section className="rk-container">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <CreditCard className="w-4 h-4 text-sky-600" />
              Partner Bank Discounts at Checkout:
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              {banks.filter((b) => b.active).slice(0, 5).map((b) => (
                <span key={b.id} className="whitespace-nowrap">
                  <strong className="text-slate-900 dark:text-white">{b.shortCode}</strong> {b.discountPercent}% off
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onSwitchPlatform('ops')}
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              View Banks &amp; POS →
            </button>
          </div>
        </section>
      )}

      {/* 13 Unique Category Visual Showcase (zero-overlap photography) */}
      <section className="rk-container space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight"
                style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
              >
                Explore All 13 Verticals
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any vertical to open its dedicated marketplace page with industry-specific filters and specs.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/marketplace')}
                className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap"
              >
                Open Vertical Directory →
              </button>
            )}
          </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {CATEGORIES.map((c) => {
            const active = category === c.key && subTab === 'marketplace';
            const vSlug = CATEGORY_TO_VERTICAL[c.key];
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  if (onNavigate) {
                    onNavigate(`/marketplace/${vSlug}`);
                  } else {
                    setSubTab('marketplace');
                    resetPageAnd(() => {
                      setCategory(c.key);
                      setSubcategory('');
                    });
                    document.getElementById('rk-marketplace')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className={`group relative h-28 rounded-xl overflow-hidden text-left border transition-all ${
                  active
                    ? 'border-sky-500 ring-2 ring-sky-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-sky-400'
                }`}
              >
                <SmartImage
                  src={c.image}
                  fallbackSrc={`/api/media/fallback-${c.key}.svg`}
                  alt={`${c.label} category visual`}
                  containerClassName="w-full h-full"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-2 left-2.5 right-2.5 text-white">
                  <div className="text-xs font-bold leading-tight truncate">{c.short}</div>
                  <div className="text-[10px] text-white/75 truncate">{c.label}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Portal Switcher */}
      <section id="rk-marketplace" className="rk-container space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            {[
              { id: 'marketplace', label: `Marketplace (${catalogData.total || 525})` },
              { id: 'customer', label: 'Customer Portal' },
              { id: 'vendor', label: 'Vendor Portal' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSubTab(t.id as typeof subTab);
                  setPortalMessage(null);
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {subTab === 'marketplace' && (
              <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 ${
                    viewMode === 'grid' ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 ${
                    viewMode === 'map' ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" /> Map
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">
                {countryProfile ? `${countryProfile.flag} ${countryProfile.taxName} ${countryProfile.taxPercent}%` : 'Currency'}
              </label>
              <select
                value={currency}
                onChange={(e) => onSelectCurrency(e.target.value as CurrencyCode)}
                className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold rk-tabular"
              >
                {(settings?.activeCurrencies || Object.keys(rates)).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {fxState && (
                <span className="hidden xl:inline text-[10px] text-slate-400" title={fxState.providerLabel}>
                  ({fxState.source === 'live_api' ? 'Live FX' : 'Ref FX'})
                </span>
              )}
            </div>
          </div>
        </div>

        {portalMessage && (
          <div className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/50 px-4 py-2.5 text-xs text-sky-900 dark:text-sky-200">
            {portalMessage}
          </div>
        )}

        {/* TAB 1: MARKETPLACE */}
        {subTab === 'marketplace' && (
          <div className="space-y-5">
            {/* Search & Geo Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="lg:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => resetPageAnd(() => setSearch(e.target.value))}
                  placeholder="Search 525+ items, medicines, SKU, stores..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <select
                value={country}
                onChange={(e) => resetPageAnd(() => { setCountry(e.target.value); setCity('All Cities'); })}
                className="lg:col-span-2 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={city}
                onChange={(e) => resetPageAnd(() => setCity(e.target.value))}
                className="lg:col-span-2 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
              >
                {citiesFacet.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={listingMode}
                onChange={(e) => resetPageAnd(() => setListingMode(e.target.value as typeof listingMode))}
                className="lg:col-span-2 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
              >
                {ALL_MODES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                value={sort}
                onChange={(e) => resetPageAnd(() => setSort(e.target.value as typeof sort))}
                className="lg:col-span-2 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low–High</option>
                <option value="price_desc">Price: High–Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>

            {/* Secondary Filter Row */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => resetPageAnd(() => setMicroOnly((v) => !v))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  microOnly
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> 5-Min Micro-Rentals (~$1)
              </button>
              <button
                type="button"
                onClick={() => resetPageAnd(() => setTryOnly((v) => !v))}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  tryOnly
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                Try Before You Buy
              </button>
              {subcategoriesFacet.length > 0 && (
                <select
                  value={subcategory}
                  onChange={(e) => resetPageAnd(() => setSubcategory(e.target.value))}
                  className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="">All Subcategories</option>
                  {subcategoriesFacet.map((sc) => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
              )}
              {universitiesFacet.length > 0 && (
                <select
                  value={university}
                  onChange={(e) => resetPageAnd(() => setUniversity(e.target.value))}
                  className="h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs"
                >
                  <option value="">All Universities / Hubs</option>
                  {universitiesFacet.map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              )}
              <span className="ml-auto text-xs text-slate-500 rk-tabular">
                {loadingCatalog ? 'Updating…' : `Showing ${catalogData.listings.length} of ${catalogData.total} results`}
              </span>
            </div>

            {/* 13 Category Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => resetPageAnd(() => { setCategory('all'); setSubcategory(''); })}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  category === 'all'
                    ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                }`}
              >
                All (13)
              </button>
              {CATEGORIES.map((c) => {
                const count = catalogData.facets?.categoryCounts?.[c.key];
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => resetPageAnd(() => { setCategory(c.key); setSubcategory(''); })}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      category === c.key
                        ? 'bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <CategoryIcon category={c.key} className="w-3.5 h-3.5" />
                    {c.short}{typeof count === 'number' ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>

            {/* Map vs Grid */}
            {viewMode === 'map' ? (
              <MapDiscoveryView
                listings={catalogData.listings}
                currency={currency}
                onSelectListing={onSelectListing}
              />
            ) : catalogData.listings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 py-14 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                  No listings match your current filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setSubcategory('');
                    setCountry('All Countries');
                    setCity('All Cities');
                    setUniversity('');
                    setListingMode('all');
                    setSearch('');
                    setTryOnly(false);
                    setMicroOnly(false);
                    setPage(1);
                  }}
                  className="rk-btn-secondary text-xs"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {catalogData.listings.map((item) => (
                  <article
                    key={item.id}
                    className="group rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500/70 transition-all flex flex-col"
                  >
                    <div
                      onClick={() => {
                        if (onNavigate) onNavigate(`/marketplace/${CATEGORY_TO_VERTICAL[item.category]}/item/${encodeURIComponent(item.id)}`);
                        else onSelectListing(item);
                      }}
                      className="relative h-44 overflow-hidden bg-slate-100 dark:bg-slate-800 cursor-pointer"
                    >
                      <SmartImage
                        src={item.image}
                        fallbackSrc={item.imageFallbackUrl || `/api/media/fallback-${item.category}.svg`}
                        alt={item.imageAlt || item.title}
                        containerClassName="w-full h-full"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                        <span className="truncate">
                          {item.subcategory} · {item.city}
                        </span>
                        <span className="inline-flex items-center gap-1 rk-tabular text-slate-700 dark:text-slate-200 font-semibold shrink-0 ml-2">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {item.rating.toFixed(1)}
                        </span>
                      </div>
                      <h3
                        onClick={() => {
                          if (onNavigate) onNavigate(`/marketplace/${CATEGORY_TO_VERTICAL[item.category]}/item/${encodeURIComponent(item.id)}`);
                          else onSelectListing(item);
                        }}
                        className="text-sm font-bold text-slate-900 dark:text-white mb-1.5 leading-snug cursor-pointer group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-2"
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mb-2">
                        {item.storeName} · {item.country}
                        {item.location?.university ? ` · ${item.location.university}` : ''}
                      </p>
                      {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {item.tags.slice(0, 2).map((tg) => {
                            const toneClass =
                              tg.tone === 'emerald'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : tg.tone === 'sky'
                                ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                                : tg.tone === 'amber'
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                : tg.tone === 'rose'
                                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                : tg.tone === 'violet'
                                ? 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
                            return (
                              <span
                                key={tg.label}
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${toneClass}`}
                              >
                                {tg.label}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {item.requiresPrescription && (
                        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 mb-2">
                          <AlertTriangle className="w-3 h-3" /> Rx Medicine · Pharmacist review
                        </p>
                      )}
                      {item.microRentalSupported && (
                        <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 flex items-center gap-1 mb-2 rk-tabular">
                          <Zap className="w-3 h-3" /> 5-min micro-rental from {formatMoney(item.micro5MinPricePkr || 280, currency, rates)}
                        </p>
                      )}
                      <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div>
                          {item.bestDiscountPercent && item.bestDiscountPercent > 0 ? (
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-extrabold rk-tabular text-emerald-700 dark:text-emerald-400">
                                {formatMoney(Math.round(item.pricePerUnitPkr * (1 - item.bestDiscountPercent / 100)), currency, rates)}
                              </span>
                              <span className="text-[10px] line-through text-slate-400 rk-tabular">
                                {formatMoney(item.pricePerUnitPkr, currency, rates)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm font-extrabold rk-tabular text-slate-900 dark:text-white">
                              {formatMoney(item.pricePerUnitPkr, currency, rates)}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500"> / {PRICE_UNIT_LABELS[item.priceUnit]}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onAddToCart({
                                listing: item,
                                mode: item.modes[0] || 'rent',
                                qty: 1,
                                priceUnit: item.microRentalSupported ? '5min' : item.priceUnit,
                              })
                            }
                            aria-label={`Add ${item.title} to cart`}
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectListing(item)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Pagination */}
            {catalogData.totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="font-semibold text-slate-600 dark:text-slate-400 rk-tabular">
                  Page {catalogData.page} of {catalogData.totalPages} ({catalogData.total} total)
                </span>
                <button
                  type="button"
                  disabled={page >= catalogData.totalPages}
                  onClick={() => setPage((p) => Math.min(catalogData.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CUSTOMER PORTAL */}
        {subTab === 'customer' && (
          <div className="space-y-6">
            {!user ? (
              <div className="rk-surface rounded-2xl p-10 text-center">
                <UserCircle className="w-10 h-10 text-sky-600 mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Customer Portal</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-5">
                  Sign in to inspect your escrow wallet, loyalty points, unified orders, direct offers, invoices, and 6-layer identity trust score.
                </p>
                <button type="button" onClick={onRequireAuth} className="rk-btn-primary">
                  Sign In / Register
                </button>
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-5">
                  <div className="rk-surface rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        <Wallet className="w-4 h-4 text-sky-600" /> Escrow Wallet
                      </h3>
                      <span className="text-xs text-slate-500">{user.loyaltyPoints} pts</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div>
                        <div className="text-xs text-slate-500">Available</div>
                        <div className="text-lg font-extrabold rk-tabular">
                          {formatMoney(user.walletBalancePkr, currency, rates)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Held in Escrow</div>
                        <div className="text-lg font-extrabold rk-tabular text-sky-600">
                          {formatMoney(user.escrowHeldPkr, currency, rates)}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[25000, 50000, 100000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => handleTopUp(amt)}
                          className="rk-btn-secondary text-xs px-3 py-1.5"
                        >
                          + {formatMoney(amt, currency, rates)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rk-surface rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        <Shield className="w-4 h-4 text-sky-600" /> 6-Layer Trust Score
                      </h3>
                      <span className="text-base font-extrabold rk-tabular text-sky-600">
                        {user.verification.trustScore}/100
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {[
                        { key: 'phone' as const, label: 'Phone OTP', done: user.verification.phoneVerified },
                        { key: 'email' as const, label: 'Email Verification', done: user.verification.emailVerified },
                        { key: 'govId' as const, label: 'Gov ID / Passport', done: user.verification.govIdVerified },
                        { key: 'photo' as const, label: 'Selfie Match', done: user.verification.photoVerified },
                        { key: 'address' as const, label: 'Address Proof', done: user.verification.addressVerified },
                      ].map((row) => (
                        <div key={row.key} className="flex items-center justify-between py-2">
                          <span>{row.label}</span>
                          {row.done ? (
                            <span className="text-emerald-600 inline-flex items-center gap-1 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleVerifyStep(row.key)}
                              className="text-sky-600 font-semibold hover:underline"
                            >
                              Verify
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-5">
                  {/* Unified Orders */}
                  <div className="rk-surface rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                      Unified Cart Orders ({orders.length})
                    </div>
                    {orders.length === 0 ? (
                      <div className="p-6 text-xs text-slate-500 text-center">No cart orders yet.</div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {orders.map((ord) => (
                          <div key={ord.id} className="px-5 py-3 flex items-center justify-between gap-3">
                            <div>
                              <div className="font-bold font-mono">{ord.orderNumber}</div>
                              <div className="text-slate-500">
                                {ord.items.length} item(s) · {ord.paymentMethod} · {ord.fulfillmentStatus.toUpperCase()}
                              </div>
                            </div>
                            <div className="text-right rk-tabular">
                              <div className="font-bold">{formatMoney(ord.finalTotalPkr, currency, rates)}</div>
                              {ord.bankDiscountPkr > 0 && (
                                <div className="text-emerald-600">Saved {formatMoney(ord.bankDiscountPkr, currency, rates)}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Direct Offers */}
                  <div className="rk-surface rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                      Direct Offers &amp; Negotiations ({offers.length})
                    </div>
                    {offers.length === 0 ? (
                      <div className="p-6 text-xs text-slate-500 text-center">No active offers.</div>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {offers.map((off) => (
                          <div key={off.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-bold">{off.listingTitle}</div>
                              <div className="text-slate-500">
                                Offered {formatMoney(off.offeredPricePkr, currency, rates)} · Status: {off.status.toUpperCase()}
                              </div>
                            </div>
                            {off.status === 'pending' && (off.vendorId === user.id || user.role === 'super_admin') && (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOfferAction(off.id, 'accepted')}
                                  className="text-emerald-600 font-semibold hover:underline"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOfferAction(off.id, 'rejected')}
                                  className="text-rose-600 font-semibold hover:underline"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bookings & Transactions */}
                  <div className="rk-surface rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                      Bookings ({bookings.length}) · Ledger ({transactions.length})
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {transactions.slice(0, 5).map((tx) => (
                        <div key={tx.id} className="px-5 py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium">{tx.description}</div>
                            <div className="text-[11px] font-mono text-slate-500">{tx.reference} · {tx.type}</div>
                          </div>
                          <span className="font-semibold rk-tabular">{formatMoney(tx.amountPkr, currency, rates)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VENDOR PORTAL */}
        {subTab === 'vendor' && (
          <div className="space-y-6">
            {!user ? (
              <div className="rk-surface rounded-2xl p-10 text-center">
                <Building2 className="w-10 h-10 text-sky-600 mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Vendor / Store Portal</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-5">
                  Sign in as a Vendor or Admin to publish items across all 13 categories including micro-rentals and Rx-flagged pharmacy stock.
                </p>
                <button type="button" onClick={onRequireAuth} className="rk-btn-primary">
                  Sign In as Vendor
                </button>
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-6">
                <form onSubmit={handleCreateListing} className="lg:col-span-5 rk-surface rounded-2xl p-5 space-y-3 text-xs">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Plus className="w-4 h-4 text-sky-600" /> Publish New Listing
                  </h3>
                  <input
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Listing title"
                    className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value as CategoryKey)}
                      className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                    <input
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      placeholder="City"
                      className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      required
                      type="number"
                      min={1}
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Price PKR"
                      className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 rk-tabular"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newDeposit}
                      onChange={(e) => setNewDeposit(e.target.value)}
                      placeholder="Deposit"
                      className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 rk-tabular"
                    />
                    <select
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value as PriceUnit)}
                      className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5"
                    >
                      {(['5min', '15min', '30min', 'hour', 'day', 'week', 'month', 'item', 'trip'] as PriceUnit[]).map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Specifications, pickup rules, warranty..."
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
                  />
                  <div>
                    <input
                      type="url"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="Optional unique HTTPS image URL (auto-generates unique studio visual if blank)"
                      className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={newMicro} onChange={(e) => setNewMicro(e.target.checked)} />
                      5-min Micro-Rental
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" checked={newTry} onChange={(e) => setNewTry(e.target.checked)} />
                      Try Before You Buy
                    </label>
                    {newCat === 'medicines' && (
                      <label className="flex items-center gap-1.5 text-rose-600 font-semibold">
                        <input type="checkbox" checked={newRx} onChange={(e) => setNewRx(e.target.checked)} />
                        Requires Rx
                      </label>
                    )}
                  </div>
                  <button type="submit" className="rk-btn-primary w-full h-10 text-xs">
                    Submit Listing
                  </button>
                </form>

                <div className="lg:col-span-7 rk-surface rounded-2xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                    Your Catalog Sample
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                    {catalogData.listings.slice(0, 12).map((l) => (
                      <div key={l.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{l.title}</div>
                          <div className="text-slate-500">
                            {l.category} · {l.city} · {formatMoney(l.pricePerUnitPkr, currency, rates)}/{l.priceUnit}
                          </div>
                        </div>
                        {(l.ownerId === user.id || user.role === 'super_admin' || user.role === 'admin') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(l.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                            aria-label={`Delete ${l.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 pt-10 rk-container">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandWordmark />
            <span className="hidden sm:inline">· Rent • Book • Buy • Sell • Hire • Deliver</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button onClick={() => onSwitchPlatform('deals')} className="hover:text-sky-600">Deals</button>
            <button onClick={() => onSwitchPlatform('tracking')} className="hover:text-sky-600 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Tracking &amp; Ops
            </button>
            <button onClick={() => onSwitchPlatform('finance')} className="hover:text-sky-600">Finance</button>
            <button onClick={() => onSwitchPlatform('support')} className="hover:text-sky-600">Support</button>
            <button onClick={() => onSwitchPlatform('presentation')} className="hover:text-sky-600">Mobile Apps</button>
            <button onClick={() => onSwitchPlatform('admin')} className="hover:text-sky-600">Admin</button>
            <button onClick={() => onSwitchPlatform('docs')} className="hover:text-sky-600">Docs</button>
            <a href="/api/docs/pdf" className="hover:text-sky-600">PDF Blueprint</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
