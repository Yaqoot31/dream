import { useCallback, useEffect, useState } from 'react';
import { Bell, LogOut, Menu, Moon, ShoppingCart, Sun, X } from 'lucide-react';
import { BrandWordmark } from './components/BrandLogo';
import { AuthModal } from './components/AuthModal';
import { BookingSheet } from './components/BookingSheet';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { WebAppView } from './components/WebAppView';
import { DealsHub } from './components/DealsHub';
import { LiveTrackingHub } from './components/LiveTrackingHub';
import { FinanceHub } from './components/FinanceHub';
import { SupportHub } from './components/SupportHub';
import { IosExperience } from './components/IosExperience';
import { AndroidExperience } from './components/AndroidExperience';
import { MobilePresentationView } from './components/MobilePresentationView';
import { AdminPanel } from './components/AdminPanel';
import { DocsHub } from './components/DocsHub';
import { VerticalDirectory } from './components/VerticalDirectory';
import { VerticalExplorer } from './components/VerticalExplorer';
import { ListingDetailPage } from './components/ListingDetailPage';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { MobileBottomNav } from './components/MobileBottomNav';
import { apiRequest, setSessionToken } from './lib/api';
import { pathForMode, useAppRoute } from './lib/router';
import { useRealtime, type RealtimeMessage } from './lib/useRealtime';
import {
  CURRENCY_RATES,
  CURRENCY_SYMBOLS,
  type AppNotification,
  type BankPartner,
  type Booking,
  type CartItem,
  type ChatMessage,
  type CountryProfile,
  type CurrencyCode,
  type DirectOffer,
  type DispatchJob,
  type FxState,
  type Listing,
  type PaymentOrder,
  type PlatformMode,
  type PosDevice,
  type PromoCampaign,
  type SystemSettings,
  type User,
  type WalletTransaction,
} from './lib/types';

const NAV_MODES: Array<{ id: PlatformMode; label: string }> = [
  { id: 'web', label: 'Marketplace' },
  { id: 'deals', label: 'Deals' },
  { id: 'tracking', label: 'Tracking' },
  { id: 'finance', label: 'Finance' },
  { id: 'support', label: 'Support' },
  { id: 'presentation', label: 'Mobile' },
  { id: 'admin', label: 'Admin' },
  { id: 'docs', label: 'Docs' },
];

export default function App() {
  const { route, navigate } = useAppRoute();
  const mode = route.mode;
  const setMode = useCallback((next: PlatformMode) => navigate(pathForMode(next)), [navigate]);
  const [dark, setDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authVersion, setAuthVersion] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register' | 'admin-claim'>('login');

  const [listings, setListings] = useState<Listing[]>([]);
  const [banks, setBanks] = useState<BankPartner[]>([]);
  const [posDevices, setPosDevices] = useState<PosDevice[]>([]);
  const [promos, setPromos] = useState<PromoCampaign[]>([]);
  const [dispatchJobs, setDispatchJobs] = useState<DispatchJob[]>([]);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [offers, setOffers] = useState<DirectOffer[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [liveAuditVersion, setLiveAuditVersion] = useState(0);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [countryCode, setCountryCode] = useState<string>('PK');
  const [countryProfiles, setCountryProfiles] = useState<CountryProfile[]>([]);
  const [fxState, setFxState] = useState<FxState | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(CURRENCY_RATES);
  const [settings, setSettings] = useState<SystemSettings | null>(null);

  const notify = useCallback((msg: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 3600);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [dark]);

  const loadPublic = useCallback(async () => {
    try {
      const [cfg, lst, ntf, bnk, pos, prm, dsp, geo] = await Promise.all([
        apiRequest<{
          settings: SystemSettings;
          rates: Record<CurrencyCode, number>;
          fxState?: FxState;
          countryProfiles?: CountryProfile[];
        }>('/api/config/public'),
        apiRequest<{ listings: Listing[] }>('/api/listings?limit=36'),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
        apiRequest<{ banks: BankPartner[] }>('/api/banks'),
        apiRequest<{ devices: PosDevice[] }>('/api/pos'),
        apiRequest<{ promos: PromoCampaign[] }>('/api/promos'),
        apiRequest<{ jobs: DispatchJob[] }>('/api/dispatch'),
        apiRequest<{ country: CountryProfile; fxState: FxState; availableCountries: CountryProfile[] }>('/api/geo/detect').catch(() => null),
      ]);
      setSettings(cfg.settings);
      setRates(cfg.rates);
      if (cfg.fxState) setFxState(cfg.fxState);
      if (cfg.countryProfiles) setCountryProfiles(cfg.countryProfiles);
      setListings(lst.listings);
      setNotifications(ntf.notifications);
      setBanks(bnk.banks);
      setPosDevices(pos.devices);
      setPromos(prm.promos);
      setDispatchJobs(dsp.jobs);
      if (geo && geo.country) {
        setCountryCode((prev) => prev || geo.country.code);
      }
    } catch {
      // ignore transient startup failure
    }
  }, []);

  const loadUserScoped = useCallback(async (activeUser: User | null) => {
    if (!activeUser) {
      setBookings([]);
      setOrders([]);
      setOffers([]);
      setTransactions([]);
      return;
    }
    try {
      const [bk, ord, off, wa, ntf] = await Promise.all([
        apiRequest<{ bookings: Booking[] }>('/api/bookings'),
        apiRequest<{ orders: PaymentOrder[] }>('/api/orders'),
        apiRequest<{ offers: DirectOffer[] }>('/api/offers'),
        apiRequest<{ transactions: WalletTransaction[]; balancePkr: number; escrowHeldPkr: number }>('/api/wallet'),
        apiRequest<{ notifications: AppNotification[] }>('/api/notifications'),
      ]);
      setBookings(bk.bookings);
      setOrders(ord.orders);
      setOffers(off.offers);
      setTransactions(wa.transactions);
      setNotifications(ntf.notifications);
      setUser((prev) =>
        prev ? { ...prev, walletBalancePkr: wa.balancePkr, escrowHeldPkr: wa.escrowHeldPkr } : prev
      );
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    loadUserScoped(user);
  }, [user?.id, loadUserScoped]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRealtimeEvent = useCallback(
    (msg: RealtimeMessage) => {
      if (
        msg.event === 'listing:created' ||
        msg.event === 'listing:updated' ||
        msg.event === 'listing:deleted' ||
        msg.event === 'bank:updated' ||
        msg.event === 'pos:updated' ||
        msg.event === 'dispatch:updated'
      ) {
        loadPublic();
      } else if (
        msg.event === 'booking:created' ||
        msg.event === 'booking:updated' ||
        msg.event === 'order:created' ||
        msg.event === 'order:updated' ||
        msg.event === 'offer:updated'
      ) {
        loadUserScoped(user);
        setLiveAuditVersion((v) => v + 1);
      } else if (msg.event === 'message:created') {
        const incoming = msg.payload as ChatMessage;
        setLiveMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
      } else if (msg.event === 'notification:created') {
        const incoming = msg.payload as AppNotification;
        setNotifications((prev) => (prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev].slice(0, 30)));
      } else if (msg.event === 'audit:created') {
        setLiveAuditVersion((v) => v + 1);
      } else if (msg.event === 'config:updated') {
        setSettings(msg.payload as SystemSettings);
      }
    },
    [loadPublic, loadUserScoped, user]
  );

  useRealtime(handleRealtimeEvent, selectedListing?.id, authVersion);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const cartItemCount = cart.reduce((sum, i) => sum + i.qty, 0);

  function addToCart(item: CartItem) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.listing.id === item.listing.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + item.qty };
        return copy;
      }
      return [...prev, item];
    });
    notify(`Added "${item.listing.title}" to cart.`, 'success');
  }

  function updateCartQty(listingId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.listing.id === listingId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeCartItem(listingId: string) {
    setCart((prev) => prev.filter((i) => i.listing.id !== listingId));
  }

  async function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (user) {
      await apiRequest('/api/notifications/read-all', { method: 'PATCH' }).catch(() => {});
    }
  }

  async function handleLogout() {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setSessionToken(null);
    setUser(null);
    setAuthVersion((v) => v + 1);
    setMode('web');
  }

  function openAuth(tab: 'login' | 'register' | 'admin-claim' = 'login') {
    setAuthInitialTab(tab);
    setAuthOpen(true);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="rk-container h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setMode('web')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg"
            aria-label="Rent Kr Home"
          >
            <BrandWordmark />
          </button>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {NAV_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'text-sky-600 dark:text-sky-400 font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && <span className="absolute -bottom-[19px] left-0 right-0 h-0.5 bg-sky-600 dark:bg-sky-400" />}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            {countryProfiles.length > 0 && (
              <select
                aria-label="Select country and currency"
                value={countryCode}
                onChange={(e) => {
                  const next = countryProfiles.find((c) => c.code === e.target.value);
                  if (next) {
                    setCountryCode(next.code);
                    setCurrency(next.currency);
                    notify(`Pricing updated to ${next.name} (${CURRENCY_SYMBOLS[next.currency]}${next.currency} · ${next.taxName} ${next.taxPercent}%)`, 'info');
                  }
                }}
                className="hidden sm:block h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs font-semibold"
              >
                {countryProfiles.filter((c) => c.active).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code} · {c.currency}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Unified Cart"
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 relative"
            >
              <ShoppingCart className="w-4 h-4" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-sky-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartItemCount > 9 ? '9+' : cartItemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 relative"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold">Live Notifications</span>
                    <button type="button" onClick={handleMarkAllRead} className="text-[11px] font-semibold text-sky-600 hover:underline">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 text-center">No notifications yet.</div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`px-4 py-3 text-xs ${n.read ? 'opacity-65' : ''}`}>
                          <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                          <div className="text-slate-600 dark:text-slate-400 mt-0.5">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex rk-btn-secondary text-xs px-3 py-2"
                title={`Signed in as ${user.email}`}
              >
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button type="button" onClick={() => openAuth('login')} className="hidden sm:inline-flex rk-btn-primary text-xs px-4 py-2">
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-4 space-y-2 shadow-lg">
            {NAV_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setMode(item.id); setMobileMenuOpen(false); }}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold ${
                  mode === item.id ? 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              {user ? (
                <button type="button" onClick={handleLogout} className="rk-btn-secondary w-full">Sign Out ({user.name})</button>
              ) : (
                <button type="button" onClick={() => { setMobileMenuOpen(false); openAuth('login'); }} className="rk-btn-primary w-full">Sign In / Register</button>
              )}
            </div>
          </div>
        )}
      </header>

      {settings?.maintenanceMode && (
        <div className="bg-amber-100 dark:bg-amber-950/70 border-b border-amber-300 dark:border-amber-900 px-4 py-2 text-center text-xs font-semibold text-amber-900 dark:text-amber-200">
          Scheduled maintenance mode is currently enabled by the administrator.
        </div>
      )}

      <OfflineIndicator />

      {toast && (
        <div className={`fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold border ${
          toast.tone === 'success'
            ? 'bg-emerald-600 text-white border-emerald-500'
            : toast.tone === 'error'
            ? 'bg-rose-600 text-white border-rose-500'
            : 'bg-slate-900 text-white border-slate-700'
        }`}>
          {toast.msg}
        </div>
      )}

      <main className="pb-20 md:pb-0">
        {mode === 'web' && route.marketplaceView === 'directory' && (
          <VerticalDirectory
            onOpenVertical={(slug, sub) => navigate(sub ? `/marketplace/${slug}/${sub}` : `/marketplace/${slug}`)}
            onBackHome={() => navigate('/')}
          />
        )}

        {mode === 'web' && route.marketplaceView === 'vertical' && route.verticalSlug && (
          <VerticalExplorer
            key={route.verticalSlug}
            verticalSlug={route.verticalSlug}
            subcategorySlug={route.subcategorySlug || 'all'}
            countryCode={countryCode}
            currency={currency}
            rates={rates}
            onNavigate={navigate}
            onAddToCart={addToCart}
            onOpenBookingSheet={setSelectedListing}
          />
        )}

        {mode === 'web' && route.marketplaceView === 'listing' && route.verticalSlug && route.listingId && (
          <ListingDetailPage
            key={`${route.verticalSlug}-${route.listingId}`}
            verticalSlug={route.verticalSlug}
            listingId={route.listingId}
            countryCode={countryCode}
            currency={currency}
            rates={rates}
            onNavigate={navigate}
            onAddToCart={addToCart}
            onOpenBookingSheet={setSelectedListing}
          />
        )}

        {mode === 'web' && route.marketplaceView === 'home' && (
          <WebAppView
            listings={listings}
            bookings={bookings}
            orders={orders}
            offers={offers}
            transactions={transactions}
            banks={banks}
            user={user}
            countryCode={countryCode}
            countryProfile={countryProfiles.find((c) => c.code === countryCode)}
            fxState={fxState}
            currency={currency}
            rates={rates}
            settings={settings}
            onSelectCurrency={setCurrency}
            onSelectListing={setSelectedListing}
            onAddToCart={addToCart}
            onRequireAuth={() => openAuth('login')}
            onSwitchPlatform={setMode}
            onNavigate={navigate}
            onRefreshData={() => { loadPublic(); loadUserScoped(user); }}
            onUserUpdated={setUser}
          />
        )}

        {mode === 'deals' && (
          <DealsHub
            user={user}
            countryCode={countryCode}
            currency={currency}
            rates={rates}
            onRequireAuth={() => openAuth('login')}
            onNotify={notify}
          />
        )}

        {(mode === 'tracking' || mode === 'ops') && (
          <LiveTrackingHub
            user={user}
            currency={currency}
            banks={banks}
            posDevices={posDevices}
            promos={promos}
            dispatchJobs={dispatchJobs}
            onDispatchRefresh={loadPublic}
            onRequireAuth={() => openAuth('login')}
            onNotify={notify}
          />
        )}

        {mode === 'finance' && (
          <FinanceHub
            user={user}
            currency={currency}
            rates={rates}
            onRequireAuth={() => openAuth('login')}
            onNotify={notify}
          />
        )}

        {mode === 'support' && (
          <SupportHub
            user={user}
            onRequireAuth={() => openAuth('login')}
            onNotify={notify}
          />
        )}

        {mode === 'presentation' && (
          <MobilePresentationView unreadCount={unreadCount} onLaunchPlatform={setMode} />
        )}

        {mode === 'ios' && (
          <IosExperience
            listings={listings}
            bookings={bookings}
            user={user}
            currency={currency}
            rates={rates}
            unreadCount={unreadCount}
            onSelectListing={setSelectedListing}
            onRequireAuth={() => openAuth('login')}
            onBackToHomeScreens={() => setMode('presentation')}
          />
        )}

        {mode === 'android' && (
          <AndroidExperience
            listings={listings}
            bookings={bookings}
            user={user}
            currency={currency}
            rates={rates}
            onSelectListing={setSelectedListing}
            onRequireAuth={() => openAuth('login')}
            onBackToHomeScreens={() => setMode('presentation')}
            onSwitchToVendor={() => setMode('web')}
          />
        )}

        {mode === 'admin' && (
          <AdminPanel
            user={user}
            currency={currency}
            rates={rates}
            liveAuditVersion={liveAuditVersion}
            onOpenAdminAuth={() => openAuth('admin-claim')}
            onSettingsUpdated={setSettings}
            onRefreshParent={() => { loadPublic(); loadUserScoped(user); }}
          />
        )}

        {mode === 'docs' && <DocsHub />}
      </main>

      <AuthModal
        open={authOpen}
        initialTab={authInitialTab}
        onOpenChange={setAuthOpen}
        onAuthenticated={(u) => {
          setUser(u);
          setAuthVersion((v) => v + 1);
          loadPublic();
          loadUserScoped(u);
        }}
      />

      <BookingSheet
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        user={user}
        countryCode={countryCode}
        countryProfile={countryProfiles.find((c) => c.code === countryCode)}
        currency={currency}
        rates={rates}
        commissionPercent={settings?.commissionPercent ?? 5}
        banks={banks}
        liveMessages={liveMessages}
        onRequireAuth={() => openAuth('login')}
        onBooked={(_b, updatedUser) => {
          setUser(updatedUser);
          loadUserScoped(updatedUser);
        }}
        onAddToCart={addToCart}
        onMessageSent={(m) => setLiveMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))}
        onOfferCreated={() => loadUserScoped(user)}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        countryCode={countryCode}
        currency={currency}
        rates={rates}
        user={user}
        banks={banks}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
        onRequireAuth={() => openAuth('login')}
        onOrderComplete={(_order, updatedUser) => {
          if (updatedUser) setUser(updatedUser);
          loadUserScoped(updatedUser || user);
        }}
        onNotify={notify}
      />

      <MobileBottomNav
        pathname={route.pathname}
        onNavigate={navigate}
        isSignedIn={Boolean(user)}
        onProfileClick={() => {
          if (user) navigate('/finance');
          else openAuth('login');
        }}
      />
    </div>
  );
}
