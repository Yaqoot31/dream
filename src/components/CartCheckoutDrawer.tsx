import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { SmartImage } from './SmartImage';
import { apiRequest } from '@/lib/api';
import {
  formatMoney,
  PRICE_UNIT_LABELS,
  type BankPartner,
  type CartItem,
  type CurrencyCode,
  type PaymentEvaluation,
  type PaymentOrder,
  type User,
} from '@/lib/types';

interface Props {
  open: boolean;
  items: CartItem[];
  countryCode: string;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  user: User | null;
  banks: BankPartner[];
  onClose: () => void;
  onUpdateQty: (listingId: string, delta: number) => void;
  onRemoveItem: (listingId: string) => void;
  onClearCart: () => void;
  onRequireAuth: () => void;
  onOrderComplete: (order: PaymentOrder, updatedUser?: User) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type PaymentMethod = 'wallet' | 'card_token' | 'qr_pos' | 'bank_transfer' | 'cod';

const PAYMENT_METHODS: Array<{ id: PaymentMethod; label: string; sub: string; icon: typeof Wallet }> = [
  { id: 'wallet', label: 'Rent Kr Wallet', sub: 'Instant escrow hold', icon: Wallet },
  { id: 'card_token', label: 'Partner Bank Card', sub: 'Tokenized sandbox (no PAN stored)', icon: CreditCard },
  { id: 'qr_pos', label: 'Store QR / POS', sub: 'In-store terminal handshake', icon: QrCode },
  { id: 'bank_transfer', label: 'Direct Bank Transfer', sub: 'Partner IBAN reference', icon: Building2 },
  { id: 'cod', label: 'Cash on Delivery', sub: 'Pay courier at handover', icon: Banknote },
];

export function CartCheckoutDrawer({
  open,
  items,
  countryCode,
  currency,
  rates,
  user,
  banks,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onRequireAuth,
  onOrderComplete,
  onNotify,
}: Props) {
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wallet');
  const [rxAcknowledged, setRxAcknowledged] = useState(false);
  const [evaluation, setEvaluation] = useState<PaymentEvaluation | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<PaymentOrder | null>(null);

  const hasRx = items.some((i) => i.listing.requiresPrescription);

  useEffect(() => {
    if (!open || items.length === 0) {
      setEvaluation(null);
      return;
    }
    let cancelled = false;
    setEvaluating(true);
    setError('');
    apiRequest<PaymentEvaluation>('/api/payments/evaluate', {
      method: 'POST',
      body: JSON.stringify({
        items: items.map((i) => ({
          listingId: i.listing.id,
          mode: i.mode,
          qty: i.qty,
          priceUnit: i.priceUnit,
        })),
        bankPartnerId: selectedBankId || undefined,
        promoCode: appliedPromo || undefined,
        countryCode,
      }),
    })
      .then((res) => {
        if (!cancelled) setEvaluation(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to evaluate cart');
      })
      .finally(() => {
        if (!cancelled) setEvaluating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, items, selectedBankId, appliedPromo, countryCode]);

  if (!open) return null;

  async function handleCheckout() {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (hasRx && !rxAcknowledged) {
      setError('Please acknowledge pharmacist prescription review for Rx medicine items.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ order: PaymentOrder; user: User }>('/api/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({
            listingId: i.listing.id,
            mode: i.mode,
            qty: i.qty,
            priceUnit: i.priceUnit,
            prescriptionNote: i.prescriptionNote,
          })),
          bankPartnerId: selectedBankId || undefined,
          promoCode: appliedPromo || undefined,
          paymentMethod,
          currency,
          countryCode,
        }),
      });
      setPlacedOrder(res.order);
      onOrderComplete(res.order, res.user);
      onClearCart();
      onNotify(`Order ${res.order.orderNumber} placed successfully.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Unified Cart &amp; Checkout
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {items.length} line item{items.length === 1 ? '' : 's'} · Server-verified discounts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacedOrder(null);
              onClose();
            }}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {placedOrder ? (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                <CheckCircle2 className="w-5 h-5" />
                Order Confirmed · {placedOrder.orderNumber}
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Fulfillment status: <strong className="uppercase">{placedOrder.fulfillmentStatus}</strong> ·
                Payment method: <strong>{placedOrder.paymentMethod.replace('_', ' ')}</strong>
              </p>
              <div className="text-sm space-y-1 pt-2 border-t border-emerald-200 dark:border-emerald-800 rk-tabular">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Final Total</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatMoney(placedOrder.finalTotalPkr, currency)}
                  </span>
                </div>
                {placedOrder.bankDiscountPkr > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Bank Discount Saved</span>
                    <span>−{formatMoney(placedOrder.bankDiscountPkr, currency)}</span>
                  </div>
                )}
                {placedOrder.cashbackEarnedPkr > 0 && (
                  <div className="flex justify-between text-sky-700 dark:text-sky-400">
                    <span>Cashback Credited</span>
                    <span>+{formatMoney(placedOrder.cashbackEarnedPkr, currency)}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPlacedOrder(null);
                  onClose();
                }}
                className="w-full py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold"
              >
                Continue Exploring
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShoppingCart className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Your cart is empty</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Combine property bookings, micro-rentals, groceries, bakery items, pharmacy essentials, and tools in one checkout.
              </p>
            </div>
          ) : (
            <>
              {/* Line items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.listing.id}
                    className="flex gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50"
                  >
                    <SmartImage
                      src={item.listing.image}
                      fallbackSrc={item.listing.imageFallbackUrl}
                      alt={item.listing.imageAlt || item.listing.title}
                      containerClassName="w-16 h-16 rounded-lg shrink-0 border border-slate-200 dark:border-slate-700"
                      className="w-full h-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.listing.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.listing.storeName} · {item.mode.toUpperCase()} · {PRICE_UNIT_LABELS[item.priceUnit]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.listing.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label={`Remove ${item.listing.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {item.listing.requiresPrescription && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Rx medicine · Licensed pharmacist review required
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.listing.id, -1)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold rk-tabular">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.listing.id, 1)}
                            className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white rk-tabular">
                          {formatMoney(
                            (item.priceUnit === '5min' && item.listing.micro5MinPricePkr
                              ? item.listing.micro5MinPricePkr
                              : item.listing.pricePerUnitPkr) * item.qty,
                            currency
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Partner Bank Automatic Discount */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Partner Bank Offer (Auto-Evaluated)
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBankId('')}
                    className={`text-left p-2.5 rounded-lg border text-xs transition-colors ${
                      selectedBankId === ''
                        ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/30 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="font-semibold">No Partner Bank Selected</span> · Standard Rent Kr pricing
                  </button>
                  {banks
                    .filter((b) => b.active)
                    .map((bank) => {
                      const eligible = evaluation?.eligibleBanks.find((e) => e.bankPartnerId === bank.id);
                      const active = selectedBankId === bank.id;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setSelectedBankId(bank.id)}
                          className={`text-left p-2.5 rounded-lg border text-xs transition-colors ${
                            active
                              ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/30'
                              : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {bank.shortCode} · {bank.name}
                            </span>
                            {eligible ? (
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400 rk-tabular">
                                Save {formatMoney(eligible.discountPkr, currency)}
                              </span>
                            ) : (
                              <span className="text-slate-400">{bank.discountPercent}% off</span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {bank.offerTitle}
                            {bank.cashbackPercent > 0 ? ` · ${bank.cashbackPercent}% cashback` : ''}
                          </p>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Promo Code */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME10 · STUDENT15 · HEALTH10"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppliedPromo(promoInput.trim().toUpperCase())}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Payment Method (Sandbox — No Raw Card Numbers)
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const Icon = pm.icon;
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">{pm.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{pm.sub}</div>
                        </div>
                        {pm.id === 'wallet' && user && (
                          <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 rk-tabular">
                            {formatMoney(user.walletBalancePkr, currency)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rx Ack */}
              {hasRx && (
                <label className="flex items-start gap-2.5 p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rxAcknowledged}
                    onChange={(e) => setRxAcknowledged(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I understand prescription items require valid pharmacist verification before dispatch. Live Rx review is simulated in this preview.
                  </span>
                </label>
              )}

              {/* Server Breakdown */}
              {evaluation && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 space-y-1.5 text-xs rk-tabular">
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span>{formatMoney(evaluation.subtotalPkr, currency)}</span>
                  </div>
                  {evaluation.depositPkr > 0 && (
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Refundable Deposit (Escrow)</span>
                      <span>{formatMoney(evaluation.depositPkr, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Delivery &amp; Logistics</span>
                    <span>{formatMoney(evaluation.deliveryFeePkr, currency)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                    <span>Platform Service Fee</span>
                    <span>{formatMoney(evaluation.platformFeePkr, currency, rates)}</span>
                  </div>
                  {typeof evaluation.taxAmountPkr === 'number' && evaluation.taxAmountPkr > 0 && (
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>{evaluation.taxName || 'Tax'} ({evaluation.taxPercent}% · {evaluation.countryCode})</span>
                      <span>{formatMoney(evaluation.taxAmountPkr, currency, rates)}</span>
                    </div>
                  )}
                  {evaluation.bankDiscountPkr > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>Bank Offer ({evaluation.appliedBankOffer?.bankName})</span>
                      <span>−{formatMoney(evaluation.bankDiscountPkr, currency, rates)}</span>
                    </div>
                  )}
                  {evaluation.promoDiscountPkr > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>Promo / Deal ({evaluation.appliedPromo?.code})</span>
                      <span>−{formatMoney(evaluation.promoDiscountPkr, currency, rates)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white">
                    <span>Total Due (locked)</span>
                    <span className="text-right">
                      {formatMoney(evaluation.finalTotalPkr, currency, rates)}
                      {currency !== 'PKR' && (
                        <span className="block text-[10px] font-normal text-slate-500">
                          Base: Rs. {evaluation.finalTotalPkr.toLocaleString()} · {evaluation.fxSource === 'live_api' ? 'Live FX' : 'Ref FX'}
                        </span>
                      )}
                    </span>
                  </div>
                  {evaluation.cashbackEarnedPkr > 0 && (
                    <p className="text-[11px] text-sky-700 dark:text-sky-400 pt-1">
                      +{formatMoney(evaluation.cashbackEarnedPkr, currency, rates)} cashback credited to Rent Kr Wallet on confirmation.
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!placedOrder && items.length > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2">
            <button
              type="button"
              disabled={submitting || evaluating}
              onClick={handleCheckout}
              className="w-full py-3 rounded-xl rk-gradient text-white text-sm font-bold shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              {submitting
                ? 'Processing Order…'
                : !user
                ? 'Sign In to Complete Checkout'
                : evaluation
                ? `Place Order · ${formatMoney(evaluation.finalTotalPkr, currency)}`
                : 'Calculating Total…'}
            </button>
            <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Zero card PAN, CVV, or PIN stored · Tokenized sandbox settlement
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
