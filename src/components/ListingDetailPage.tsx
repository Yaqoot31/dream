import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Star,
  Zap,
} from 'lucide-react';
import { SmartImage } from './SmartImage';
import { apiRequest } from '@/lib/api';
import type { VerticalSlug } from '@/lib/router';
import {
  formatMoney,
  PRICE_UNIT_LABELS,
  type CartItem,
  type CurrencyCode,
  type Listing,
  type PriceUnit,
  type Review,
  type SmartTag,
} from '@/lib/types';

interface VerticalDetailResponse {
  listing: Listing & {
    verticalSlug: VerticalSlug;
    verticalSpecs: Array<{ label: string; value: string }>;
  };
  vertical: {
    slug: VerticalSlug;
    name: string;
    shortName: string;
    accentColor: string;
    primaryActionLabel: string;
    requiresComplianceNotice: boolean;
    complianceNotice?: string;
    sampleDisclaimer: string;
    bookingUnitOptions: PriceUnit[];
    routePath: string;
  };
  reviews: Review[];
  providerMetrics: {
    ownerId: string;
    ownerName: string;
    storeName: string;
    verified: boolean;
    completionRatePercent: number;
    cancellationRatePercent: number;
    responseTime: string;
    verifiedReviewCount: number;
    isDemoMetric: boolean;
  };
  related: Array<Listing & { verticalSlug?: VerticalSlug }>;
}

interface ListingDetailPageProps {
  verticalSlug: VerticalSlug;
  listingId: string;
  countryCode: string;
  currency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onNavigate: (path: string) => void;
  onAddToCart: (item: CartItem) => void;
  onOpenBookingSheet: (listing: Listing) => void;
}

const TAG_TONE_CLASSES: Record<SmartTag['tone'], string> = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  sky: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  violet: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function ListingDetailPage({
  verticalSlug,
  listingId,
  countryCode,
  currency,
  rates,
  onNavigate,
  onAddToCart,
  onOpenBookingSheet,
}: ListingDetailPageProps) {
  const [data, setData] = useState<VerticalDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUnit, setSelectedUnit] = useState<PriceUnit>('day');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    apiRequest<VerticalDetailResponse>(
      `/api/v1/listings/${encodeURIComponent(listingId)}?vertical=${encodeURIComponent(verticalSlug)}&countryCode=${encodeURIComponent(countryCode)}`
    )
      .then((res) => {
        if (!active) return;
        setData(res);
        setSelectedUnit(res.listing.priceUnit);
        setQty(1);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listingId, verticalSlug, countryCode]);

  if (loading) {
    return (
      <div className="rk-container py-10">
        <div className="rk-surface rounded-3xl h-[480px] animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rk-container py-14 text-center space-y-4">
        <h1 className="text-2xl font-bold">Listing not found</h1>
        <p className="text-sm text-slate-500">This item may have been removed or the URL is outdated.</p>
        <button type="button" onClick={() => onNavigate(`/marketplace/${verticalSlug}`)} className="rk-btn-primary text-xs">
          Back to {verticalSlug}
        </button>
      </div>
    );
  }

  const { listing, vertical, reviews, providerMetrics, related } = data;
  const approxUnitMultiplier: Record<PriceUnit, number> = {
    '5min': 0.08,
    '15min': 0.16,
    '30min': 0.25,
    hour: 0.4,
    day: 1,
    week: 6,
    month: 22,
    item: 1,
    trip: 1,
  };
  const estimatedUnitPkr =
    selectedUnit === '5min' && listing.micro5MinPricePkr
      ? listing.micro5MinPricePkr
      : selectedUnit === listing.priceUnit
      ? listing.pricePerUnitPkr
      : Math.max(280, Math.round(listing.pricePerUnitPkr * (approxUnitMultiplier[selectedUnit] / (approxUnitMultiplier[listing.priceUnit] || 1))));
  const estTotalPkr = estimatedUnitPkr * qty;

  return (
    <div className="rk-container py-6 sm:py-8 space-y-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <button type="button" onClick={() => onNavigate('/')} className="hover:text-sky-600 font-medium">
            Home
          </button>
          <span>/</span>
          <button type="button" onClick={() => onNavigate('/marketplace')} className="hover:text-sky-600 font-medium">
            Marketplace
          </button>
          <span>/</span>
          <button type="button" onClick={() => onNavigate(`/marketplace/${vertical.slug}`)} className="hover:text-sky-600 font-medium">
            {vertical.shortName}
          </button>
          <span>/</span>
          <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">{listing.title}</span>
        </nav>

        <button
          type="button"
          onClick={() => onNavigate(`/marketplace/${vertical.slug}`)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {vertical.shortName}
        </button>
      </div>

      {/* Main Split */}
      <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
        {/* Left: Visual Showcase + Specifications + Reviews */}
        <div className="space-y-6">
          <div className="rk-surface rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-900">
              <SmartImage
                src={listing.image}
                fallbackSrc={listing.imageFallbackUrl || `/api/media/fallback-${listing.category}.svg`}
                alt={listing.imageAlt || listing.title}
                className="w-full h-full object-cover"
              />
              {listing.requiresPrescription && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold shadow">
                  Prescription (Rx) Required
                </span>
              )}
              {listing.microRentalSupported && (
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shadow inline-flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" /> 5-Min Micro-Rental Ready
                </span>
              )}
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono text-slate-500">SKU: {listing.sku}</span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">{listing.subcategory}</span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {listing.rating.toFixed(1)} ({listing.reviewCount})
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {listing.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" />
                  {listing.neighborhood}, {listing.city}, {listing.country}
                  {listing.location.approximateOnly && ' (approx. privacy zone)'}
                </span>
              </div>

              {listing.tags && listing.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {listing.tags.map((tg) => (
                    <span
                      key={tg.label}
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${TAG_TONE_CLASSES[tg.tone]}`}
                    >
                      {tg.label}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {listing.description}
              </p>
            </div>
          </div>

          {vertical.requiresComplianceNotice && vertical.complianceNotice && (
            <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <div className="font-bold mb-0.5">Verification &amp; Compliance Notice</div>
                {vertical.complianceNotice}
              </div>
            </div>
          )}

          {/* Industry-Specific Specifications Table */}
          <div className="rk-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {vertical.shortName} Specifications
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {listing.verticalSpecs.map((sp) => (
                <div
                  key={sp.label}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-2"
                >
                  <span className="text-xs text-slate-500">{sp.label}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{sp.value}</span>
                </div>
              ))}
            </div>
            {listing.features && listing.features.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {listing.features.map((f) => (
                  <span key={f} className="text-xs px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-medium">
                    {f}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Verified Reviews */}
          <div className="rk-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Verified Transaction Reviews ({reviews.length})
              </h2>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                Completed-booking-only
              </span>
            </div>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">
                No verified reviews submitted yet for this listing. Only customers with a completed booking can post reviews.
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{rev.reviewerName}</span>
                      <span className="text-xs font-bold text-amber-600 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.ratingOverall.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{rev.comment}</p>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Ref: {rev.transactionRef} · Verified
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Pricing Calculator + Provider Card */}
        <div className="space-y-5 lg:sticky lg:top-20">
          <div className="rk-surface rounded-3xl p-6 border border-slate-200 dark:border-slate-800 space-y-5 shadow-md">
            <div>
              <div className="text-xs text-slate-500 mb-1">Starting rate</div>
              <div className="text-3xl font-extrabold text-slate-900 dark:text-white rk-tabular">
                {formatMoney(listing.pricePerUnitPkr, currency, rates)}
                <span className="text-sm font-medium text-slate-500"> / {PRICE_UNIT_LABELS[listing.priceUnit]}</span>
              </div>
              {listing.depositPkr > 0 && (
                <div className="text-xs text-slate-500 mt-1 rk-tabular">
                  Refundable escrow deposit: {formatMoney(listing.depositPkr, currency, rates)}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Billing Unit</label>
                <select
                  value={selectedUnit}
                  onChange={(e) => setSelectedUnit(e.target.value as PriceUnit)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold"
                >
                  {vertical.bookingUnitOptions.map((u) => (
                    <option key={u} value={u}>{PRICE_UNIT_LABELS[u]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Quantity / Duration</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold rk-tabular"
                />
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3.5 text-xs space-y-1.5 border border-slate-100 dark:border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-500">Estimated Subtotal</span>
                <span className="font-bold rk-tabular">{formatMoney(estTotalPkr, currency, rates)}</span>
              </div>
              <div className="text-[10px] text-slate-400">
                Final country tax, bank partner discount, and promo savings are locked server-side at checkout.
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onOpenBookingSheet(listing)}
                className="rk-btn-primary w-full py-3 text-sm"
              >
                {vertical.primaryActionLabel}
              </button>
              <button
                type="button"
                onClick={() =>
                  onAddToCart({
                    listing,
                    mode: listing.modes[0] || 'rent',
                    qty,
                    priceUnit: selectedUnit,
                  })
                }
                className="rk-btn-secondary w-full py-2.5 text-xs"
              >
                <ShoppingCart className="w-4 h-4" /> Add to Unified Cart
              </button>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              {vertical.sampleDisclaimer}
            </p>
          </div>

          {/* Provider Performance */}
          <div className="rk-surface rounded-2xl p-5 space-y-3 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-bold flex items-center gap-1.5">
                  {providerMetrics.storeName}
                  {providerMetrics.verified && <ShieldCheck className="w-4 h-4 text-emerald-500" />}
                </div>
                <div className="text-[11px] text-slate-500">Hosted by {providerMetrics.ownerName}</div>
              </div>
              {providerMetrics.isDemoMetric && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                  Demo metrics
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                <div className="text-sm font-extrabold text-emerald-600 rk-tabular">{providerMetrics.completionRatePercent}%</div>
                <div className="text-[10px] text-slate-500">Completion</div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                <div className="text-sm font-extrabold text-slate-800 dark:text-slate-200 rk-tabular">{providerMetrics.cancellationRatePercent}%</div>
                <div className="text-[10px] text-slate-500">Cancel Rate</div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5">
                <div className="text-xs font-extrabold text-sky-600 inline-flex items-center gap-0.5">
                  <Clock className="w-3 h-3" /> {providerMetrics.responseTime}
                </div>
                <div className="text-[10px] text-slate-500">Response</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Listings */}
      {related.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold">More in {vertical.name}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(`/marketplace/${vertical.slug}/item/${encodeURIComponent(item.id)}`)}
                className="rk-surface rounded-2xl overflow-hidden text-left border border-slate-200 dark:border-slate-800 hover:border-sky-400 transition-all"
              >
                <div className="h-32 bg-slate-100 dark:bg-slate-900">
                  <SmartImage
                    src={item.image}
                    fallbackSrc={item.imageFallbackUrl || `/api/media/fallback-${item.category}.svg`}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 space-y-1">
                  <div className="text-xs font-bold line-clamp-1">{item.title}</div>
                  <div className="text-xs font-extrabold text-sky-600 rk-tabular">
                    {formatMoney(item.pricePerUnitPkr, currency, rates)}
                    <span className="text-[10px] font-normal text-slate-500"> / {PRICE_UNIT_LABELS[item.priceUnit]}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
