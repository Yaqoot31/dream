import { useState } from 'react';
import {
  Bell,
  ChevronRight,
  Compass,
  Heart,
  MessageCircle,
  Search,
  ShieldCheck,
  User as UserIcon,
  Wallet,
  Wifi,
  BatteryFull,
  Signal,
  ScanFace,
  ArrowLeft,
} from 'lucide-react';
import { CategoryIcon, RentKrAppIcon } from './BrandLogo';
import { SmartImage } from './SmartImage';
import {
  CATEGORIES,
  formatMoney,
  type Booking,
  type CategoryKey,
  type CurrencyCode,
  type Listing,
  type User,
} from '@/lib/types';

interface MobileExpProps {
  listings: Listing[];
  bookings: Booking[];
  user: User | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  unreadCount: number;
  onSelectListing: (l: Listing) => void;
  onRequireAuth: () => void;
  onBackToHomeScreens: () => void;
}

export function IosExperience({
  listings,
  bookings,
  user,
  currency,
  rates,
  unreadCount,
  onSelectListing,
  onRequireAuth,
  onBackToHomeScreens,
}: MobileExpProps) {
  const [tab, setTab] = useState<'explore' | 'saved' | 'chats' | 'wallet' | 'profile'>('explore');
  const [cat, setCat] = useState<CategoryKey | 'all'>('all');
  const [query, setQuery] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([listings[0]?.id || '']);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const approved = listings.filter((l) => l.status === 'approved');
  const visible = approved.filter((l) => {
    if (tab === 'saved' && !savedIds.includes(l.id)) return false;
    if (tab === 'explore' && cat !== 'all' && l.category !== cat) return false;
    if (query.trim() && !`${l.title} ${l.city}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="rk-container py-8 lg:py-12">
      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Left Context Spec */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          <button
            type="button"
            onClick={onBackToHomeScreens}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Mobile Home Screens
          </button>
          <div className="flex items-center gap-3.5">
            <RentKrAppIcon size={56} shape="ios" />
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Rent Kr for iOS
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cupertino HIG · iPhone 16 Pro Safe-Area Layout
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Built with native iOS design conventions: Dynamic Island spacing, frosted translucent
            header, inset grouped cards, segmented control filtering, Face ID security affordance,
            and a 5-destination bottom tab bar sized for comfortable one-handed thumb reach.
          </p>
          <div className="rk-surface rounded-2xl p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="font-bold text-slate-900 dark:text-white text-sm">iOS Platform Highlights</div>
            <div>• 44×44pt minimum touch targets across every tab and row</div>
            <div>• Native-style segmented control for instant category switching</div>
            <div>• Grouped inset table lists for Wallet, Trust Layers &amp; Bookings</div>
            <div>• Live tap-through opens the escrow reservation &amp; owner chat sheet</div>
          </div>
        </div>

        {/* Authentic iPhone 16 Pro Frame */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-[375px] max-w-full rounded-[50px] bg-slate-950 p-[11px] shadow-2xl border border-slate-800">
            <div className="w-full h-[740px] rounded-[40px] bg-[#F2F2F7] dark:bg-black overflow-hidden flex flex-col relative">
              {/* iOS Status Bar + Dynamic Island */}
              <div className="h-12 px-7 flex items-center justify-between text-[12px] font-semibold text-slate-900 dark:text-white bg-[#F2F2F7]/90 dark:bg-black/90 backdrop-blur-md shrink-0 z-10">
                <span className="rk-tabular">9:41</span>
                <div className="w-[104px] h-[28px] rounded-full bg-black border border-slate-800/70" aria-hidden="true" />
                <span className="inline-flex items-center gap-1">
                  <Signal className="w-3.5 h-3.5" />
                  <Wifi className="w-3.5 h-3.5" />
                  <BatteryFull className="w-4 h-4" />
                </span>
              </div>

              {/* Translucent Large Title Bar */}
              <div className="px-4 pt-1 pb-3 bg-[#F2F2F7]/90 dark:bg-black/90 backdrop-blur-md border-b border-slate-300/60 dark:border-slate-800 shrink-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {tab === 'explore'
                      ? 'Explore'
                      : tab === 'saved'
                      ? 'Saved'
                      : tab === 'chats'
                      ? 'Messages'
                      : tab === 'wallet'
                      ? 'Wallet'
                      : 'Profile'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => (user ? setTab('profile') : onRequireAuth())}
                    className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center relative"
                    aria-label="Account and alerts"
                  >
                    <Bell className="w-4 h-4 text-sky-600" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                </div>

                {tab === 'explore' && (
                  <>
                    <div className="mt-2.5 relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search homes, cars, tech"
                        className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-slate-200/80 dark:bg-slate-900 text-[13px] text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>
                    {/* iOS Segmented Control */}
                    <div className="mt-2.5 flex gap-1 p-0.5 rounded-[9px] bg-slate-200/90 dark:bg-slate-900 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setCat('all')}
                        className={`px-3 py-1.5 rounded-[7px] text-[11px] font-semibold whitespace-nowrap ${
                          cat === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        All
                      </button>
                      {CATEGORIES.map((c) => (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setCat(c.key)}
                          className={`px-3 py-1.5 rounded-[7px] text-[11px] font-semibold whitespace-nowrap ${
                            cat === c.key ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {c.short}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Scrollable iOS Content */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                {(tab === 'explore' || tab === 'saved') &&
                  (visible.length === 0 ? (
                    <div className="text-center py-12 text-xs text-slate-500">
                      {tab === 'saved' ? 'Tap the heart on any listing to save it here.' : 'No listings found.'}
                    </div>
                  ) : (
                    visible.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white dark:bg-slate-900 overflow-hidden shadow-sm border border-slate-200/60 dark:border-slate-800"
                      >
                        <div className="relative h-36 bg-slate-200 dark:bg-slate-800">
                          <SmartImage
                            src={item.image}
                            fallbackSrc={item.imageFallbackUrl}
                            alt={item.imageAlt || item.title}
                            containerClassName="w-full h-full cursor-pointer"
                            className="w-full h-full object-cover"
                            onClick={() => onSelectListing(item)}
                          />
                          <button
                            type="button"
                            onClick={() => toggleSave(item.id)}
                            aria-label="Save listing"
                            className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center"
                          >
                            <Heart
                              className={`w-4 h-4 ${
                                savedIds.includes(item.id)
                                  ? 'fill-red-500 text-red-500'
                                  : 'text-slate-700'
                              }`}
                            />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectListing(item)}
                          className="w-full p-3.5 text-left"
                        >
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                            {item.category} · {item.city}
                          </div>
                          <div className="text-[14px] font-semibold text-slate-900 dark:text-white leading-snug mt-0.5">
                            {item.title}
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[14px] font-bold rk-tabular text-sky-600 dark:text-sky-400">
                              {formatMoney(item.pricePerUnitPkr, currency, rates)}
                              <span className="text-[11px] font-normal text-slate-500"> /{item.priceUnit}</span>
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        </button>
                      </div>
                    ))
                  ))}

                {tab === 'chats' && (
                  <div className="rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-200/70 dark:divide-slate-800 overflow-hidden">
                    {approved.slice(0, 4).map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onSelectListing(l)}
                        className="w-full px-3.5 py-3 flex items-center gap-3 text-left"
                      >
                        <div className="w-10 h-10 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                          <CategoryIcon category={l.category} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
                            {l.ownerName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{l.title}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}

                {tab === 'wallet' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl rk-brand-gradient p-5 text-white">
                      <div className="text-[11px] text-white/80">Rent Kr Escrow Balance</div>
                      <div className="text-2xl font-extrabold rk-tabular mt-1">
                        {formatMoney(user?.walletBalancePkr || 0, currency, rates)}
                      </div>
                      <div className="text-[11px] text-white/80 mt-3">
                        Held in escrow: {formatMoney(user?.escrowHeldPkr || 0, currency, rates)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-200/70 dark:divide-slate-800">
                      {bookings.slice(0, 4).map((b) => (
                        <div key={b.id} className="px-4 py-3 flex items-center justify-between text-[12px]">
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold truncate text-slate-900 dark:text-white">{b.listingTitle}</div>
                            <div className="text-slate-500 text-[10px] font-mono">{b.invoiceNumber} · {b.status}</div>
                          </div>
                          <span className="font-semibold rk-tabular shrink-0 text-slate-900 dark:text-white">
                            {formatMoney(b.totalPkr, currency, rates)}
                          </span>
                        </div>
                      ))}
                      {bookings.length === 0 && (
                        <div className="p-5 text-center text-xs text-slate-500">
                          Sign in to view your escrow invoices.
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {tab === 'profile' && (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 flex items-center gap-3">
                      <RentKrAppIcon size={44} shape="ios" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {user?.name || 'Guest User'}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {user ? `${user.role} · Trust ${user.verification.trustScore}/100` : 'Tap below to sign in'}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-900 divide-y divide-slate-200/70 dark:divide-slate-800 text-[13px]">
                      <div className="px-4 py-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
                          <ScanFace className="w-4 h-4 text-sky-600" /> Face ID Unlock
                        </span>
                        <span className="text-xs text-emerald-600 font-semibold">Enabled</span>
                      </div>
                      <div className="px-4 py-3 flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
                          <ShieldCheck className="w-4 h-4 text-sky-600" /> Escrow Protection
                        </span>
                        <span className="text-xs text-slate-500">Active</span>
                      </div>
                    </div>

                    {!user && (
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="w-full h-11 rounded-xl bg-sky-600 text-white text-sm font-semibold"
                      >
                        Sign In with Rent Kr ID
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Cupertino Bottom Tab Bar + Home Indicator */}
              <div className="bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-t border-slate-200 dark:border-slate-800 pt-2 pb-1 px-2 shrink-0">
                <div className="grid grid-cols-5">
                  {[
                    { id: 'explore', label: 'Explore', icon: Compass },
                    { id: 'saved', label: 'Saved', icon: Heart },
                    { id: 'chats', label: 'Chats', icon: MessageCircle },
                    { id: 'wallet', label: 'Wallet', icon: Wallet },
                    { id: 'profile', label: 'Profile', icon: UserIcon },
                  ].map((item) => {
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id as typeof tab)}
                        className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                          active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <item.icon className="w-5 h-5" />
                        <span className="text-[10px] font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="w-32 h-1 rounded-full bg-slate-900/80 dark:bg-white/80 mx-auto mt-1.5 mb-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
