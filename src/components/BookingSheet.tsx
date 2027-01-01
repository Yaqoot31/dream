import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Handshake,
  MessageCircle,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { SmartImage } from './SmartImage';
import { VerifiedReviewPanel } from './VerifiedReviewPanel';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  PRICE_UNIT_LABELS,
  type BankPartner,
  type Booking,
  type CartItem,
  type ChatMessage,
  type CountryProfile,
  type CurrencyCode,
  type Listing,
  type PriceUnit,
  type User,
} from '@/lib/types';

interface BookingSheetProps {
  listing: Listing | null;
  onClose: () => void;
  user: User | null;
  countryCode: string;
  countryProfile?: CountryProfile;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  commissionPercent: number;
  banks: BankPartner[];
  liveMessages: ChatMessage[];
  onRequireAuth: () => void;
  onBooked: (booking: Booking, updatedUser: User) => void;
  onAddToCart: (item: CartItem) => void;
  onMessageSent: (msg: ChatMessage) => void;
  onOfferCreated?: () => void;
}

const MICRO_UNITS: PriceUnit[] = ['5min', '15min', '30min', 'hour', 'day', 'week', 'month'];

function estimateUnitPrice(listing: Listing, unit: PriceUnit): number {
  if (unit === listing.priceUnit) return listing.pricePerUnitPkr;
  if (unit === '5min') return listing.micro5MinPricePkr || 280;
  if (unit === '15min') return Math.round((listing.micro5MinPricePkr || 280) * 2.5);
  if (unit === '30min') return Math.round((listing.micro5MinPricePkr || 280) * 4.2);
  if (unit === 'hour') return Math.max(450, Math.round((listing.micro5MinPricePkr || 280) * 6.5));
  if (unit === 'day') return listing.priceUnit === 'month' ? Math.round(listing.pricePerUnitPkr / 22) : listing.pricePerUnitPkr;
  if (unit === 'week') return listing.priceUnit === 'month' ? Math.round(listing.pricePerUnitPkr / 3.5) : listing.pricePerUnitPkr * 5;
  if (unit === 'month') return listing.priceUnit === 'month' ? listing.pricePerUnitPkr : listing.pricePerUnitPkr * 20;
  return listing.pricePerUnitPkr;
}

export function BookingSheet({
  listing,
  onClose,
  user,
  countryCode,
  countryProfile,
  currency,
  rates,
  commissionPercent,
  banks,
  liveMessages,
  onRequireAuth,
  onBooked,
  onAddToCart,
  onMessageSent,
  onOfferCreated,
}: BookingSheetProps) {
  const [tab, setTab] = useState<'book' | 'offer' | 'chat' | 'reviews'>('book');
  const [startDate, setStartDate] = useState('2027-01-15');
  const [unit, setUnit] = useState<PriceUnit>('day');
  const [duration, setDuration] = useState(1);
  const [tryBeforeBuy, setTryBeforeBuy] = useState(false);
  const [bankPartnerId, setBankPartnerId] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [prescriptionNote, setPrescriptionNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Direct offer state
  const [offerAmount, setOfferAmount] = useState(0);
  const [offerMessage, setOfferMessage] = useState('');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!listing) return;
    setTab('book');
    setFeedback(null);
    setUnit(listing.priceUnit);
    setDuration(1);
    setTryBeforeBuy(listing.tryBeforeBuy);
    setBankPartnerId('');
    setPromoCode('');
    setPrescriptionNote('');
    setOfferAmount(Math.round(listing.pricePerUnitPkr * 0.9));
    setOfferMessage('');
    apiRequest<{ messages: ChatMessage[] }>(`/api/messages/${listing.id}`)
      .then((res) => setMessages(res.messages))
      .catch(() => setMessages([]));
  }, [listing]);

  useEffect(() => {
    if (!listing || !liveMessages.length) return;
    const latest = liveMessages[liveMessages.length - 1];
    if (latest.threadId === listing.id) {
      setMessages((prev) => (prev.some((m) => m.id === latest.id) ? prev : [...prev, latest]));
    }
  }, [liveMessages, listing]);

  if (!listing) return null;

  const activeUnitPrice = estimateUnitPrice(listing, unit);
  const subtotal = activeUnitPrice * duration;
  const effFeePct = countryProfile?.serviceFeePercent ?? commissionPercent;
  const fee = Math.round((subtotal * effFeePct) / 100);
  const selectedBank = banks.find((b) => b.id === bankPartnerId && b.active);
  const estBankDiscount =
    selectedBank && subtotal >= selectedBank.minSpendPkr
      ? Math.min(selectedBank.maxDiscountPkr, Math.round((subtotal * selectedBank.discountPercent) / 100))
      : 0;
  const taxPct = countryProfile?.taxPercent ?? 0;
  const taxAmount = Math.round((Math.max(0, subtotal - estBankDiscount) * taxPct) / 100);
  const total = Math.max(0, subtotal - estBankDiscount + taxAmount + listing.depositPkr + fee);

  async function handleBook() {
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ booking: Booking; user: User }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing!.id,
          startDate,
          durationUnits: duration,
          priceUnit: unit,
          currency,
          countryCode,
          mode: listing!.modes[0] || 'rent',
          bankPartnerId: bankPartnerId || undefined,
          promoCode: promoCode.trim() || undefined,
          prescriptionNote: prescriptionNote.trim() || undefined,
          isTryBeforeBuy: tryBeforeBuy && listing!.tryBeforeBuy,
        }),
      });
      onBooked(res.booking, res.user);
      setFeedback({
        type: 'ok',
        text: `Booked! Invoice ${res.booking.invoiceNumber} issued (${formatMoney(res.booking.totalPkr, currency, rates)}).`,
      });
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest('/api/offers', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing!.id,
          offeredPricePkr: Number(offerAmount) || listing!.pricePerUnitPkr,
          message: offerMessage.trim() || 'Interested in direct booking at this proposed rate.',
        }),
      });
      setOfferMessage('');
      setFeedback({ type: 'ok', text: 'Direct offer sent to vendor! Track counteroffers in your Customer Portal.' });
      onOfferCreated?.();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    try {
      const res = await apiRequest<{ message: ChatMessage }>('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ threadId: listing!.id, listingId: listing!.id, body: text }),
      });
      setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      onMessageSent(res.message);
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    }
  }

  return (
    <Dialog open={!!listing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold pr-6">{listing.title}</DialogTitle>
          <DialogDescription className="text-slate-600 dark:text-slate-400">
            {listing.storeName} · {listing.neighborhood}, {listing.city}, {listing.country} · SKU {listing.sku} · Rating {listing.rating.toFixed(1)}
          </DialogDescription>
        </DialogHeader>

        <div className="relative h-44 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
          <SmartImage
            src={listing.image}
            fallbackSrc={listing.imageFallbackUrl}
            alt={listing.imageAlt || listing.title}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
            <div className="text-xs sm:text-sm font-medium max-w-[70%]">
              {listing.subcategory} · {listing.modes.join(' / ').toUpperCase()}
              {listing.location?.university ? ` · Near ${listing.location.university}` : ''}
            </div>
            <div className="text-right shrink-0 ml-4">
              <div className="text-lg font-bold rk-tabular">
                {formatMoney(activeUnitPrice, currency, rates)}
              </div>
              <div className="text-[11px] text-white/80">per {PRICE_UNIT_LABELS[unit]}</div>
            </div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('book')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              tab === 'book' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Book / Rent
          </button>
          <button
            type="button"
            onClick={() => setTab('offer')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              tab === 'offer' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Handshake className="w-3.5 h-3.5" /> Direct Offer
          </button>
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              tab === 'chat' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Chat ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              tab === 'reviews' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Star className="w-3.5 h-3.5" /> Reviews
          </button>
        </div>

        {tab === 'book' && (
          <div className="space-y-4">
            <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
              {listing.features.map((f, i) => (
                <span key={i} className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" /> {f}
                </span>
              ))}
            </div>

            {listing.requiresPrescription && (
              <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4" />
                  Prescription Medicine (Rx) — Pharmacist Review Required
                </div>
                <input
                  value={prescriptionNote}
                  onChange={(e) => setPrescriptionNote(e.target.value)}
                  placeholder="Optional Rx reference / doctor note (verified before dispatch)"
                  className="w-full h-9 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-950 px-3 text-xs"
                />
              </div>
            )}

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Billing Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as PriceUnit)}
                  className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  {(listing.microRentalSupported
                    ? MICRO_UNITS
                    : ([listing.priceUnit, 'day', 'week', 'month'] as PriceUnit[])
                  )
                    .filter((v, i, arr) => arr.indexOf(v) === i)
                    .map((u) => (
                      <option key={u} value={u}>
                        {PRICE_UNIT_LABELS[u]}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Quantity / Duration</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={duration}
                  onChange={(e) => setDuration(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs rk-tabular"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Partner Bank Offer (Optional)</label>
                <select
                  value={bankPartnerId}
                  onChange={(e) => setBankPartnerId(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                >
                  <option value="">No Bank Offer</option>
                  {banks.filter((b) => b.active).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortCode} · {b.discountPercent}% off ({b.name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Promo Code (Optional)</label>
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="WELCOME10 / STUDENT15"
                  className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                />
              </div>
            </div>

            {listing.tryBeforeBuy && (
              <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={tryBeforeBuy}
                  onChange={(e) => setTryBeforeBuy(e.target.checked)}
                  className="w-4 h-4 accent-sky-600"
                />
                <span>
                  Enable <strong>7-day Try Before You Buy</strong> (rental fee credited toward purchase)
                </span>
              </label>
            )}

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              <div className="flex justify-between px-4 py-2">
                <span className="text-slate-600 dark:text-slate-400">
                  {duration} × {PRICE_UNIT_LABELS[unit]}
                </span>
                <span className="rk-tabular font-medium">{formatMoney(subtotal, currency, rates)}</span>
              </div>
              <div className="flex justify-between px-4 py-2">
                <span className="text-slate-600 dark:text-slate-400">Refundable escrow deposit</span>
                <span className="rk-tabular font-medium">{formatMoney(listing.depositPkr, currency, rates)}</span>
              </div>
              <div className="flex justify-between px-4 py-2">
                <span className="text-slate-600 dark:text-slate-400">Platform protection ({effFeePct}%)</span>
                <span className="rk-tabular font-medium">{formatMoney(fee, currency, rates)}</span>
              </div>
              {taxAmount > 0 && (
                <div className="flex justify-between px-4 py-2">
                  <span className="text-slate-600 dark:text-slate-400">
                    {countryProfile?.taxName || 'Tax'} ({taxPct}% · {countryCode})
                  </span>
                  <span className="rk-tabular font-medium">{formatMoney(taxAmount, currency, rates)}</span>
                </div>
              )}
              {estBankDiscount > 0 && (
                <div className="flex justify-between px-4 py-2 text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Estimated Bank Offer ({selectedBank?.shortCode})</span>
                  <span className="rk-tabular">−{formatMoney(estBankDiscount, currency, rates)}</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5 text-sm font-bold bg-slate-50 dark:bg-slate-800/60">
                <span>Estimated Total (locked on confirm)</span>
                <span className="text-right">
                  <span className="rk-tabular text-sky-700 dark:text-sky-400">{formatMoney(total, currency, rates)}</span>
                  {currency !== 'PKR' && (
                    <span className="block text-[10px] font-normal text-slate-500">Base: Rs. {total.toLocaleString()}</span>
                  )}
                </span>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-lg px-3 py-2 text-xs font-medium border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onAddToCart({
                    listing,
                    mode: listing.modes[0] || 'rent',
                    qty: duration,
                    priceUnit: unit,
                    prescriptionNote: prescriptionNote.trim() || undefined,
                  });
                  onClose();
                }}
                className="rk-btn-secondary h-11 w-full text-xs"
              >
                <ShoppingCart className="w-4 h-4" /> Add to Unified Cart
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleBook}
                className="rk-btn-primary h-11 w-full text-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                {user
                  ? busy
                    ? 'Securing Escrow...'
                    : `Book Now · ${formatMoney(total, currency, rates)}`
                  : 'Sign In to Book'}
              </button>
            </div>
          </div>
        )}

        {tab === 'offer' && (
          <form onSubmit={handleSubmitOffer} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Listed Rate</span>
              <span className="font-bold rk-tabular">
                {formatMoney(listing.pricePerUnitPkr, currency, rates)} / {PRICE_UNIT_LABELS[listing.priceUnit]}
              </span>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Your Proposed Offer (PKR)</label>
              <input
                type="number"
                required
                min={100}
                value={offerAmount}
                onChange={(e) => setOfferAmount(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm rk-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Message to {listing.ownerName}</label>
              <textarea
                rows={3}
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                placeholder="Share pickup dates, bulk discount request, or long-term rental details..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs"
              />
            </div>
            {feedback && (
              <p className={`text-xs font-medium ${feedback.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {feedback.text}
              </p>
            )}
            <button type="submit" disabled={busy} className="rk-btn-primary w-full h-11 text-xs">
              <Handshake className="w-4 h-4" /> Send Direct Offer to Owner
            </button>
          </form>
        )}

        {tab === 'chat' && (
          <div className="space-y-3">
            <div className="h-56 overflow-y-auto space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  Start a direct broker-free conversation with {listing.ownerName}.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = user?.id === m.senderId;
                  return (
                    <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <div className="text-[11px] text-slate-500 mb-0.5 px-1">
                        {m.senderName} · {m.senderRole}
                      </div>
                      <div
                        className={`max-w-[82%] rounded-xl px-3 py-2 text-sm ${
                          mine
                            ? 'bg-sky-600 text-white'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {m.body}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={user ? `Message ${listing.ownerName}...` : 'Sign in to send a live message'}
                className="flex-1 h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button type="submit" className="rk-btn-primary h-10 px-4">
                <Send className="w-4 h-4" /> Send
              </button>
            </form>
          </div>
        )}

        {tab === 'reviews' && (
          <VerifiedReviewPanel
            listingId={listing.id}
            providerId={listing.ownerId}
            user={user}
            onRequireAuth={onRequireAuth}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
