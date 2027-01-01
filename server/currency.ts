import type { Request } from 'express';
import type {
  CountryProfile,
  CurrencyCode,
  DealRecord,
  FxState,
  ListingRecord,
  SmartTag,
} from './types.ts';

export const DEFAULT_COUNTRY_PROFILES: CountryProfile[] = [
  {
    code: 'PK',
    name: 'Pakistan',
    currency: 'PKR',
    symbol: 'Rs.',
    taxName: 'GST',
    taxPercent: 17,
    serviceFeePercent: 5,
    deliveryBasePkr: 250,
    priceMultiplier: 1.0,
    active: true,
    flag: 'PK',
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    currency: 'GBP',
    symbol: '£',
    taxName: 'VAT',
    taxPercent: 20,
    serviceFeePercent: 5.5,
    deliveryBasePkr: 950,
    priceMultiplier: 1.35,
    active: true,
    flag: 'GB',
  },
  {
    code: 'US',
    name: 'United States',
    currency: 'USD',
    symbol: '$',
    taxName: 'Sales Tax',
    taxPercent: 8.5,
    serviceFeePercent: 5,
    deliveryBasePkr: 1100,
    priceMultiplier: 1.4,
    active: true,
    flag: 'US',
  },
  {
    code: 'EU',
    name: 'European Union',
    currency: 'EUR',
    symbol: '€',
    taxName: 'VAT',
    taxPercent: 19,
    serviceFeePercent: 5,
    deliveryBasePkr: 980,
    priceMultiplier: 1.3,
    active: true,
    flag: 'EU',
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    currency: 'SAR',
    symbol: 'SAR ',
    taxName: 'VAT',
    taxPercent: 15,
    serviceFeePercent: 5,
    deliveryBasePkr: 550,
    priceMultiplier: 1.15,
    active: true,
    flag: 'SA',
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    currency: 'AED',
    symbol: 'AED ',
    taxName: 'VAT',
    taxPercent: 5,
    serviceFeePercent: 5,
    deliveryBasePkr: 600,
    priceMultiplier: 1.25,
    active: true,
    flag: 'AE',
  },
  {
    code: 'CA',
    name: 'Canada',
    currency: 'CAD',
    symbol: 'CA$',
    taxName: 'GST/HST',
    taxPercent: 13,
    serviceFeePercent: 5,
    deliveryBasePkr: 920,
    priceMultiplier: 1.32,
    active: true,
    flag: 'CA',
  },
  {
    code: 'AU',
    name: 'Australia',
    currency: 'AUD',
    symbol: 'A$',
    taxName: 'GST',
    taxPercent: 10,
    serviceFeePercent: 5,
    deliveryBasePkr: 990,
    priceMultiplier: 1.35,
    active: true,
    flag: 'AU',
  },
  {
    code: 'IN',
    name: 'India',
    currency: 'INR',
    symbol: '₹',
    taxName: 'GST',
    taxPercent: 18,
    serviceFeePercent: 4.5,
    deliveryBasePkr: 220,
    priceMultiplier: 0.92,
    active: true,
    flag: 'IN',
  },
  {
    code: 'SG',
    name: 'Singapore',
    currency: 'SGD',
    symbol: 'S$',
    taxName: 'GST',
    taxPercent: 9,
    serviceFeePercent: 5,
    deliveryBasePkr: 850,
    priceMultiplier: 1.3,
    active: true,
    flag: 'SG',
  },
];

// Reference fallback exchange rates relative to 1 PKR (used only if live FX endpoint unreachable)
export const REFERENCE_RATES_FROM_PKR: Record<CurrencyCode, number> = {
  PKR: 1,
  USD: 0.0036,
  EUR: 0.0033,
  GBP: 0.0028,
  AED: 0.0132,
  SAR: 0.0135,
  INR: 0.30,
  CAD: 0.0049,
  AUD: 0.0055,
  SGD: 0.0048,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  PKR: 'Rs.',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  SAR: 'SAR ',
  INR: '₹',
  CAD: 'CA$',
  AUD: 'A$',
  SGD: 'S$',
};

export function buildDefaultFxState(): FxState {
  return {
    base: 'PKR',
    ratesFromPkr: { ...REFERENCE_RATES_FROM_PKR },
    source: 'reference_fallback',
    providerLabel: 'Reference Snapshot (Live FX API pending)',
    lastUpdatedAt: new Date().toISOString(),
  };
}

const ALLOWED_FX_HOST = 'open.er-api.com';
let lastLiveFetchMs = 0;

/**
 * Safely fetches live exchange rates from an allowlisted HTTPS public FX API
 * (open.er-api.com) with strict host verification and a 3.5s timeout.
 * Falls back transparently to reference rates labeled as fallback (never misrepresented as live).
 */
export async function refreshFxRates(current: FxState, force = false): Promise<FxState> {
  const now = Date.now();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  if (!force && current.source === 'live_api' && now - lastLiveFetchMs < sixHoursMs) {
    return current;
  }
  const url = new URL('https://open.er-api.com/v6/latest/USD');
  if (url.hostname !== ALLOWED_FX_HOST || url.protocol !== 'https:') {
    return current;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return current;
    const payload = (await res.json()) as { result?: string; rates?: Record<string, number> };
    const usdRates = payload?.rates;
    if (payload?.result !== 'success' || !usdRates || !Number.isFinite(usdRates.PKR) || usdRates.PKR <= 0) {
      return current;
    }
    const pkrPerUsd = usdRates.PKR;
    const nextRates: Record<CurrencyCode, number> = { ...REFERENCE_RATES_FROM_PKR };
    const codes = Object.keys(REFERENCE_RATES_FROM_PKR) as CurrencyCode[];
    for (const code of codes) {
      if (code === 'PKR') {
        nextRates.PKR = 1;
        continue;
      }
      const perUsd = usdRates[code];
      if (typeof perUsd === 'number' && Number.isFinite(perUsd) && perUsd > 0) {
        nextRates[code] = Number((perUsd / pkrPerUsd).toFixed(6));
      }
    }
    lastLiveFetchMs = now;
    return {
      base: 'PKR',
      ratesFromPkr: nextRates,
      source: 'live_api',
      providerLabel: 'open.er-api.com (Live Mid-Market FX)',
      lastUpdatedAt: new Date().toISOString(),
    };
  } catch {
    return {
      ...current,
      source: current.source === 'live_api' ? 'live_api' : 'reference_fallback',
      providerLabel:
        current.source === 'live_api'
          ? 'open.er-api.com (Cached Live FX)'
          : 'Reference Snapshot (Live FX API unreachable)',
    };
  } finally {
    clearTimeout(timer);
  }
}

const EU_CODES = new Set([
  'DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'IE', 'PT', 'FI', 'SE', 'GR', 'PL', 'CZ', 'DK', 'HU', 'RO', 'SK',
]);

export function detectCountryFromHeaders(
  req: Request,
  profiles: CountryProfile[]
): {
  countryCode: string;
  country: CountryProfile;
  detectionMethod: 'ip_header' | 'accept_language' | 'default';
} {
  const ipHeader = String(
    req.headers['cf-ipcountry'] ||
      req.headers['x-vercel-ip-country'] ||
      req.headers['x-country-code'] ||
      ''
  )
    .trim()
    .toUpperCase();

  const resolve = (code: string): CountryProfile | undefined => {
    const normalized = EU_CODES.has(code) ? 'EU' : code;
    return profiles.find((p) => p.code === normalized && p.active);
  };

  if (ipHeader && /^[A-Z]{2}$/.test(ipHeader)) {
    const match = resolve(ipHeader);
    if (match) return { countryCode: match.code, country: match, detectionMethod: 'ip_header' };
  }

  const lang = String(req.headers['accept-language'] || '');
  const regionMatch = lang.match(/-[A-Z]{2}/i);
  if (regionMatch) {
    const code = regionMatch[0].slice(1).toUpperCase();
    const match = resolve(code);
    if (match) return { countryCode: match.code, country: match, detectionMethod: 'accept_language' };
  }

  const fallback = profiles.find((p) => p.code === 'PK') || profiles[0];
  return { countryCode: fallback.code, country: fallback, detectionMethod: 'default' };
}

export function getCountryProfile(
  code: string | undefined,
  profiles: CountryProfile[]
): CountryProfile {
  const upper = (code || '').trim().toUpperCase();
  const normalized = EU_CODES.has(upper) ? 'EU' : upper;
  return profiles.find((p) => p.code === normalized) || profiles[0];
}

export function convertFromPkr(
  amountPkr: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number>
): number {
  const rate = rates[currency] ?? 1;
  const raw = amountPkr * rate;
  return currency === 'PKR' || currency === 'INR'
    ? Math.round(raw)
    : Number(raw.toFixed(2));
}

/**
 * Derive genuine, condition-verified smart tags for a listing.
 * Never attaches promotional tags unless a matching active, unexpired deal exists.
 */
export function deriveListingTags(
  listing: ListingRecord,
  deals: DealRecord[],
  countryCode?: string
): SmartTag[] {
  const tags: SmartTag[] = [];
  const now = Date.now();

  if (listing.verified) {
    tags.push({ label: 'Verified Provider', tone: 'emerald' });
  }
  if (listing.available && listing.status === 'approved') {
    tags.push({ label: 'Available Now', tone: 'sky' });
  }
  if (listing.rating >= 4.7 && listing.reviewCount >= 25) {
    tags.push({ label: 'Popular Choice', tone: 'amber' });
  }
  const ageDays = (now - new Date(listing.createdAt).getTime()) / 86_400_000;
  if (Number.isFinite(ageDays) && ageDays >= 0 && ageDays <= 14) {
    tags.push({ label: 'Newly Added', tone: 'violet' });
  }
  if (listing.pricePerUnitPkr >= 25000 || (listing.rating >= 4.8 && listing.reviewCount >= 15)) {
    tags.push({ label: 'Premium Service', tone: 'slate' });
  }
  if (listing.verified && listing.rating >= 4.6 && listing.reviewCount >= 10) {
    tags.push({ label: 'Recommended', tone: 'sky' });
  }

  const matchingDeals = deals.filter((d) => {
    if (!d.active) return false;
    const expires = new Date(d.validUntil).getTime();
    if (Number.isFinite(expires) && expires < now) return false;
    const catOk = d.eligibleCategories.includes(listing.category);
    const countryOk =
      d.applicableCountries.includes('ALL') ||
      !countryCode ||
      d.applicableCountries.includes(countryCode.toUpperCase());
    return catOk && countryOk;
  });

  if (matchingDeals.length > 0) {
    const top = [...matchingDeals].sort((a, b) => b.discountPercent - a.discountPercent)[0];
    if (top.discountPercent >= 15) {
      tags.push({ label: 'Best Deal', tone: 'rose' });
    } else {
      tags.push({ label: 'Discount Available', tone: 'emerald' });
    }
    if (top.type === 'corporate') {
      tags.push({ label: 'Corporate Discount', tone: 'violet' });
    } else if (top.type === 'daily' || top.type === 'seasonal') {
      tags.push({ label: 'Limited-Time Offer', tone: 'rose' });
    } else if (top.type === 'weekly' || top.type === 'provider') {
      tags.push({ label: 'Special Offer', tone: 'amber' });
    }
  }

  return tags;
}

export function getBestDiscountPercentForListing(
  listing: ListingRecord,
  deals: DealRecord[],
  countryCode?: string
): number {
  const now = Date.now();
  let best = 0;
  for (const d of deals) {
    if (!d.active) continue;
    const exp = new Date(d.validUntil).getTime();
    if (Number.isFinite(exp) && exp < now) continue;
    if (!d.eligibleCategories.includes(listing.category)) continue;
    if (
      !d.applicableCountries.includes('ALL') &&
      countryCode &&
      !d.applicableCountries.includes(countryCode.toUpperCase())
    ) {
      continue;
    }
    if (d.discountPercent > best) best = d.discountPercent;
  }
  return best;
}
