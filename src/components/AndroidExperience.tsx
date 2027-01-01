import { useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Home,
  MessageSquare,
  Plus,
  Search,
  Signal,
  User as UserIcon,
  Wallet,
  Wifi,
  Star,
} from 'lucide-react';
import { RentKrAppIcon } from './BrandLogo';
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

interface AndroidProps {
  listings: Listing[];
  bookings: Booking[];
  user: User | null;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onSelectListing: (l: Listing) => void;
  onRequireAuth: () => void;
  onBackToHomeScreens: () => void;
  onSwitchToVendor: () => void;
}

export function AndroidExperience({
  listings,
  bookings,
  user,
  currency,
  rates,
  onSelectListing,
  onRequireAuth,
  onBackToHomeScreens,
  onSwitchToVendor,
}: AndroidProps) {
  const [nav, setNav] = useState<'home' | 'messages' | 'wallet' | 'account'>('home');
  const [cat, setCat] = useState<CategoryKey | 'all'>('all');
  const [q, setQ] = useState('');

  const approved = listings.filter((l) => l.status === 'approved');
  const visible = approved.filter((l) => {
    if (cat !== 'all' && l.category !== cat) return false;
    if (q.trim() && !`${l.title} ${l.city}`.toLowerCase().includes(q.toLowerCase())) return false;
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
            <RentKrAppIcon size={56} shape="android" />
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Rent Kr for Android
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Material Design 3 · Adaptive Tonal UI
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Engineered with authentic Material 3 patterns: floating search pill bar, horizontal
            filter chips, tonal surface containers, pill-indicator Navigation Bar, and a primary
            Floating Action Button for vendors to publish assets directly from the phone.
          </p>
          <div className="rk-surface rounded-2xl p-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="font-bold text-slate-900 dark:text-white text-sm">Android M3 Highlights</div>
            <div>• Search Pill Top App Bar with integrated Rent Kr app avatar</div>
            <div>• Tonal container elevation instead of harsh drop shadows</div>
            <div>• Material capsule active indicator in the bottom Navigation Bar</div>
            <div>• Primary FAB launching asset publishing flow</div>
          </div>
        </div>

        {/* Pixel-Style Android Frame */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-[375px] max-w-full rounded-[38px] bg-slate-900 p-[10px] shadow-2xl border border-slate-700">
            <div className="w-full h-[740px] rounded-[28px] bg-[#F7F9FC] dark:bg-[#0E131D] overflow-hidden flex flex-col relative">
              {/* Android Status Bar + Punch Hole */}
              <div className="h-9 px-5 flex items-center justify-between text-[11px] font-medium text-slate-800 dark:text-slate-200 shrink-0">
                <span className="rk-tabular">9:41</span>
                <div className="w-3.5 h-3.5 rounded-full bg-slate-950" aria-hidden="true" />
                <span className="inline-flex items-center gap-1.5">
                  <Signal className="w-3 h-3" />
                  <Wifi className="w-3 h-3" />
                  <BatteryCharging className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* M3 Search Pill Header */}
              {nav === 'home' ? (
                <div className="px-3.5 pb-2 shrink-0">
                  <div className="h-12 rounded-full bg-[#E8F0F8] dark:bg-[#1B2434] px-3 flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                    <input
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      placeholder="Search Rent Kr"
                      className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => (user ? setNav('account') : onRequireAuth())}
                      aria-label="Account"
                    >
                      <RentKrAppIcon size={30} shape="android" />
                    </button>
                  </div>

                  {/* M3 Filter Chips */}
                  <div className="flex gap-2 mt-2.5 overflow-x-auto no-scrollbar pb-1">
                    <button
                      type="button"
                      onClick={() => setCat('all')}
                      className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap border ${
                        cat === 'all'
                          ? 'bg-[#CFE7FC] dark:bg-sky-900/70 border-sky-400/50 text-sky-950 dark:text-sky-100'
                          : 'bg-transparent border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      All
                    </button>
                    {CATEGORIES.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setCat(c.key)}
                        className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap border ${
                          cat === c.key
                            ? 'bg-[#CFE7FC] dark:bg-sky-900/70 border-sky-400/50 text-sky-950 dark:text-sky-100'
                            : 'bg-transparent border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {c.short}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="px-4 py-3 text-xl font-bold text-slate-900 dark:text-white shrink-0">
                  {nav === 'messages' ? 'Messages' : nav === 'wallet' ? 'Wallet' : 'Account'}
                </div>
              )}

              {/* Body */}
              <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-3 pb-20">
                {nav === 'home' &&
                  visible.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectListing(item)}
                      className="w-full text-left rounded-[22px] bg-[#EDF2F9] dark:bg-[#161E2C] overflow-hidden p-2.5 flex gap-3 hover:bg-[#E1EBF6] dark:hover:bg-[#1C2638] transition-colors"
                    >
                      <SmartImage
                        src={item.image}
                        fallbackSrc={item.imageFallbackUrl}
                        alt={item.imageAlt || item.title}
                        containerClassName="w-24 h-24 rounded-2xl shrink-0 bg-slate-200 dark:bg-slate-800"
                        className="w-full h-full object-cover"
                      />
                      <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                        <div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 capitalize flex items-center justify-between">
                            <span>{item.category} · {item.city}</span>
                            <span className="inline-flex items-center gap-0.5 rk-tabular">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {item.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="text-[13px] font-semibold text-slate-900 dark:text-white line-clamp-2 mt-0.5">
                            {item.title}
                          </div>
                        </div>
                        <div className="text-[13px] font-bold rk-tabular text-sky-700 dark:text-sky-300">
                          {formatMoney(item.pricePerUnitPkr, currency, rates)}
                          <span className="text-[11px] font-normal text-slate-500"> /{item.priceUnit}</span>
                        </div>
                      </div>
                    </button>
                  ))}

                {nav === 'messages' &&
                  approved.slice(0, 4).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectListing(l)}
                      className="w-full text-left rounded-2xl bg-[#EDF2F9] dark:bg-[#161E2C] p-3.5"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{l.ownerName}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">{l.title}</div>
                    </button>
                  ))}

                {nav === 'wallet' && (
                  <div className="space-y-3">
                    <div className="rounded-[24px] bg-[#D0E8FD] dark:bg-sky-950 p-5 text-slate-950 dark:text-sky-50">
                      <div className="text-xs opacity-75">Available Balance</div>
                      <div className="text-2xl font-extrabold rk-tabular mt-1">
                        {formatMoney(user?.walletBalancePkr || 0, currency, rates)}
                      </div>
                      <div className="text-xs mt-2 opacity-80">
                        Protected in escrow: {formatMoney(user?.escrowHeldPkr || 0, currency, rates)}
                      </div>
                    </div>
                    {bookings.map((b) => (
                      <div key={b.id} className="rounded-2xl bg-[#EDF2F9] dark:bg-[#161E2C] p-3.5 flex justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold truncate text-slate-900 dark:text-white">{b.listingTitle}</div>
                          <div className="text-slate-500 font-mono">{b.invoiceNumber} · {b.status}</div>
                        </div>
                        <div className="font-bold rk-tabular shrink-0">{formatMoney(b.totalPkr, currency, rates)}</div>
                      </div>
                    ))}
                  </div>
                )}

                {nav === 'account' && (
                  <div className="space-y-3">
                    <div className="rounded-[24px] bg-[#EDF2F9] dark:bg-[#161E2C] p-5 flex items-center gap-3.5">
                      <RentKrAppIcon size={48} shape="android" />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{user?.name || 'Guest Renter'}</div>
                        <div className="text-xs text-slate-500">
                          {user ? `${user.email} · Trust ${user.verification.trustScore}/100` : 'Not signed in'}
                        </div>
                      </div>
                    </div>
                    {!user && (
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="w-full h-11 rounded-full bg-sky-700 text-white text-sm font-semibold"
                      >
                        Sign In to Rent Kr
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Material 3 FAB */}
              {nav === 'home' && (
                <button
                  type="button"
                  onClick={onSwitchToVendor}
                  aria-label="List an item"
                  className="absolute bottom-[84px] right-4 h-12 px-4 rounded-2xl bg-[#C2E7FF] dark:bg-sky-500 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 shadow-lg hover:scale-[1.02] transition-transform"
                >
                  <Plus className="w-4 h-4" /> List Asset
                </button>
              )}

              {/* Material 3 Navigation Bar */}
              <div className="bg-[#EEF3F9] dark:bg-[#141C2B] border-t border-slate-200/80 dark:border-slate-800 pt-2 pb-2 px-2 shrink-0">
                <div className="grid grid-cols-4">
                  {[
                    { id: 'home', label: 'Explore', icon: Home },
                    { id: 'messages', label: 'Chats', icon: MessageSquare },
                    { id: 'wallet', label: 'Wallet', icon: Wallet },
                    { id: 'account', label: 'Account', icon: UserIcon },
                  ].map((item) => {
                    const active = nav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setNav(item.id as typeof nav)}
                        className="min-h-[48px] flex flex-col items-center justify-center gap-1"
                      >
                        <span
                          className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-[#C2E7FF] dark:bg-sky-800 text-sky-950 dark:text-sky-100'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <item.icon className="w-4 h-4" />
                        </span>
                        <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="w-24 h-1 rounded-full bg-slate-500/50 mx-auto mt-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
