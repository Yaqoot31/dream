import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Search,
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
  type SmartTag,
} from '@/lib/types';

interface VerticalSpecPair {
  label: string;
  value: string;
}

interface EnrichedListing extends Listing {
  verticalSlug?: VerticalSlug;
  verticalSpecs?: VerticalSpecPair[];
}

interface VerticalMeta {
  slug: VerticalSlug;
  order: number;
  name: string;
  shortName: string;
  headline: string;
  description: string;
  accentColor: string;
  primaryCategory: string;
  defaultModes: string[];
  primaryActionLabel: string;
  supportsMicroRental: boolean;
  requiresComplianceNotice: boolean;
  complianceNotice?: string;
  sampleDisclaimer: string;
  listingCount: number;
  microRentalCount: number;
  filters: Array<{ key: string; label: string; options: string[] }>;
}

interface VerticalExplorerProps {
  verticalSlug: VerticalSlug;
  subcategorySlug: string;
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

export function VerticalExplorer({
  verticalSlug,
  subcategorySlug,
  countryCode,
  currency,
  rates,
  onNavigate,
  onAddToCart,
  onOpenBookingSheet,
}: VerticalExplorerProps) {
  const [meta, setMeta] = useState<VerticalMeta | null>(null);
  const [subcategories, setSubcategories] = useState<Array<{ slug: string; label: string; count: number }>>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [items, setItems] = useState<EnrichedListing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [city, setCity] = useState('All');
  const [mode, setMode] = useState('all');
  const [sort, setSort] = useState('featured');
  const [microOnly, setMicroOnly] = useState(false);
  const [rxStatus, setRxStatus] = useState('All');
  const [specFilter, setSpecFilter] = useState('All');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    apiRequest<{
      vertical: VerticalMeta;
      facets: { cities: string[]; subcategories: Array<{ slug: string; label: string; count: number }> };
    }>(`/api/v1/verticals/${verticalSlug}?countryCode=${encodeURIComponent(countryCode)}`)
      .then((res) => {
        if (!active) return;
        setMeta(res.vertical);
        setCities(res.facets.cities);
        setSubcategories(res.facets.subcategories);
      })
      .catch(() => {
        if (active) setMeta(null);
      });
    return () => {
      active = false;
    };
  }, [verticalSlug, countryCode]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', '12');
      qs.set('sort', sort);
      qs.set('countryCode', countryCode);
      if (subcategorySlug && subcategorySlug !== 'all') qs.set('subcategory', subcategorySlug);
      if (city !== 'All') qs.set('city', city);
      if (mode !== 'all') qs.set('mode', mode);
      if (q.trim()) qs.set('q', q.trim());
      if (microOnly) qs.set('microRental', 'true');
      if (verticalSlug === 'pharmacy' && rxStatus !== 'All') qs.set('rxStatus', rxStatus);
      if (specFilter !== 'All') qs.set('spec', specFilter);

      const res = await apiRequest<{
        listings: EnrichedListing[];
        total: number;
        totalPages: number;
      }>(`/api/v1/verticals/${verticalSlug}/listings?${qs.toString()}`);
      setItems(res.listings);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [verticalSlug, subcategorySlug, page, sort, countryCode, city, mode, q, microOnly, rxStatus, specFilter]);

  useEffect(() => {
    const t = setTimeout(loadListings, 120);
    return () => clearTimeout(t);
  }, [loadListings]);

  const activeSub = subcategories.find((s) => s.slug === subcategorySlug);

  return (
    <div className="rk-container py-6 sm:py-8 space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <button type="button" onClick={() => onNavigate('/')} className="hover:text-sky-600 font-medium">
            Home
          </button>
          <span>/</span>
          <button type="button" onClick={() => onNavigate('/marketplace')} className="hover:text-sky-600 font-medium">
            Explore Marketplace
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => onNavigate(`/marketplace/${verticalSlug}`)}
            className={activeSub ? 'hover:text-sky-600 font-medium' : 'font-semibold text-slate-900 dark:text-white'}
          >
            {meta?.shortName || verticalSlug}
          </button>
          {activeSub && (
            <>
              <span>/</span>
              <span className="font-semibold text-slate-900 dark:text-white">{activeSub.label}</span>
            </>
          )}
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('/marketplace')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-sky-600"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All 13 Verticals
        </button>
      </div>

      {/* Purpose-Built Vertical Hero */}
      {meta && (
        <section
          className="rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, #0f172a 0%, ${meta.accentColor} 100%)`,
          }}
        >
          <div className="max-w-3xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur">
                Vertical {String(meta.order).padStart(2, '0')} of 13
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-black/25 backdrop-blur rk-tabular">
                {meta.listingCount} listings
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-black/25 backdrop-blur font-mono">
                /marketplace/{meta.slug}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{meta.name}</h1>
            <p className="text-sm text-white/90 leading-relaxed">{meta.description}</p>
            <p className="text-[11px] text-white/75 pt-1">
              {meta.sampleDisclaimer}
            </p>
          </div>
        </section>
      )}

      {/* Compliance Notice when applicable */}
      {meta?.requiresComplianceNotice && meta.complianceNotice && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-bold">Vertical Safety &amp; Verification Notice: </span>
            {meta.complianceNotice}
          </div>
        </div>
      )}

      {/* Subcategory Deep-Link Navigation Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setPage(1);
            onNavigate(`/marketplace/${verticalSlug}`);
          }}
          className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors border ${
            !subcategorySlug || subcategorySlug === 'all'
              ? 'bg-sky-600 text-white border-sky-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
          }`}
        >
          All {meta?.shortName || ''} ({meta?.listingCount || total})
        </button>
        {subcategories.map((sub) => {
          const active = subcategorySlug === sub.slug;
          return (
            <button
              key={sub.slug}
              type="button"
              onClick={() => {
                setPage(1);
                onNavigate(`/marketplace/${verticalSlug}/${sub.slug}`);
              }}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors border ${
                active
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-400'
              }`}
            >
              {sub.label} ({sub.count})
            </button>
          );
        })}
      </div>

      {/* Industry-Specific Filter Bar */}
      <div className="rk-surface rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Search {meta?.shortName}</label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => { setPage(1); setQ(e.target.value); }}
              placeholder={`Search ${meta?.name.toLowerCase() || 'listings'}...`}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">City</label>
          <select
            value={city}
            onChange={(e) => { setPage(1); setCity(e.target.value); }}
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
          >
            <option value="All">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {verticalSlug === 'pharmacy' ? (
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Prescription</label>
            <select
              value={rxStatus}
              onChange={(e) => { setPage(1); setRxStatus(e.target.value); }}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
            >
              <option value="All">All Items</option>
              <option value="OTC Only">OTC Only</option>
              <option value="Rx Required">Rx Required</option>
            </select>
          </div>
        ) : meta?.filters?.[0] ? (
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">{meta.filters[0].label}</label>
            <select
              value={specFilter}
              onChange={(e) => { setPage(1); setSpecFilter(e.target.value); }}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
            >
              {meta.filters[0].options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Mode</label>
            <select
              value={mode}
              onChange={(e) => { setPage(1); setMode(e.target.value); }}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
            >
              <option value="all">All Modes</option>
              <option value="rent">Rent</option>
              <option value="buy">Buy</option>
              <option value="book">Book</option>
              <option value="hire">Hire</option>
              <option value="order">Order</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sort By</label>
          <select
            value={sort}
            onChange={(e) => { setPage(1); setSort(e.target.value); }}
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs"
          >
            <option value="featured">Featured</option>
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {meta?.supportsMicroRental ? (
            <button
              type="button"
              onClick={() => { setPage(1); setMicroOnly((m) => !m); }}
              className={`h-9 px-3 rounded-lg text-xs font-semibold border flex items-center gap-1.5 w-full justify-center ${
                microOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> 5-min (~$1)
            </button>
          ) : (
            <div className="text-[11px] text-slate-500 rk-tabular text-center w-full font-semibold">
              {total} result{total === 1 ? '' : 's'}
            </div>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rk-surface rounded-2xl h-96 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rk-surface rounded-2xl p-10 text-center space-y-3">
          <div className="text-base font-bold">No listings match these filters</div>
          <p className="text-xs text-slate-500">Try clearing your city, search term, or subcategory filter.</p>
          <button
            type="button"
            onClick={() => {
              setQ(''); setCity('All'); setSpecFilter('All'); setRxStatus('All'); setMicroOnly(false);
              onNavigate(`/marketplace/${verticalSlug}`);
            }}
            className="rk-btn-secondary text-xs"
          >
            Reset Vertical Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <article
              key={item.id}
              className="rk-surface rounded-2xl overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-all"
            >
              <button
                type="button"
                onClick={() => onNavigate(`/marketplace/${verticalSlug}/item/${encodeURIComponent(item.id)}`)}
                className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900 text-left focus:outline-none"
              >
                <SmartImage
                  src={item.image}
                  fallbackSrc={item.imageFallbackUrl || `/api/media/fallback-${item.category}.svg`}
                  alt={item.imageAlt || item.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                {item.requiresPrescription && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                    Rx Required
                  </span>
                )}
                {Boolean(item.bestDiscountPercent && item.bestDiscountPercent > 0) && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                    -{item.bestDiscountPercent}% Deal
                  </span>
                )}
                <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-medium">
                  {item.city} · {item.country}
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/marketplace/${verticalSlug}/item/${encodeURIComponent(item.id)}`)}
                      className="text-left font-bold text-sm text-slate-900 dark:text-white hover:text-sky-600 line-clamp-2"
                    >
                      {item.title}
                    </button>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <span>{item.storeName}</span>
                      {item.verified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.rating.toFixed(1)}
                  </div>
                </div>

                {/* Smart Tags */}
                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tg) => (
                      <span
                        key={tg.label}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${TAG_TONE_CLASSES[tg.tone]}`}
                      >
                        {tg.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* Vertical-Specific Spec Table */}
                {item.verticalSpecs && item.verticalSpecs.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-900/70 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800">
                    {item.verticalSpecs.slice(0, 4).map((sp) => (
                      <div key={sp.label} className="min-w-0">
                        <div className="text-[10px] text-slate-400 truncate">{sp.label}</div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{sp.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between gap-2">
                  <div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white rk-tabular">
                      {formatMoney(item.pricePerUnitPkr, currency, rates)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      per {PRICE_UNIT_LABELS[item.priceUnit]}
                      {item.microRentalSupported && (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold"> · 5-min available</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart({
                          listing: item,
                          mode: item.modes[0] || 'rent',
                          qty: 1,
                          priceUnit: item.priceUnit,
                        })
                      }
                      aria-label={`Add ${item.title} to cart`}
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBookingSheet(item)}
                      className="rk-btn-primary text-[11px] px-3 py-1.5"
                    >
                      {meta?.primaryActionLabel || 'Book Now'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rk-btn-secondary text-xs disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-xs font-semibold rk-tabular text-slate-600 dark:text-slate-300">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rk-btn-secondary text-xs disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
