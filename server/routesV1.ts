import type { Express, Request, Response, NextFunction } from 'express';
import { db } from './store.ts';
import { deriveListingTags, getBestDiscountPercentForListing } from './currency.ts';
import { sanitizeText } from './auth.ts';
import {
  deriveVerticalSpecs,
  getVerticalBySlug,
  getVerticalForCategory,
  matchesSubcategory,
  matchesVertical,
  VERTICAL_DEFINITIONS,
} from './verticals.ts';
import type { CategoryKey, ListingMode } from './types.ts';

interface V1Deps {
  requireAuth: (req: Request, res: Response, next: NextFunction) => void;
  allowedCategories: CategoryKey[];
}

export function mountV1Routes(app: Express, _deps: V1Deps) {
  // Modular Monolith Architecture Blueprint metadata
  app.get('/api/v1/architecture', (_req, res) => {
    const store = db.get();
    res.json({
      pattern: 'Modular Monolith',
      version: '3.0.0',
      apiPrefix: '/api/v1',
      compatibilityPrefix: '/api',
      frontendLayers: ['Web App', 'Mobile PWA (Installable)', 'Admin Governance Portal', 'Provider / Vendor Portal'],
      gateway: {
        auth: 'HMAC-SHA256 Bearer + scrypt Password Hashing + Token Revocation',
        rbac: '8 Roles × 11 Permission Flags',
        rateLimiting: 'Sliding-Window Limiter (auth, orders, finance, support)',
        validation: 'Strict Schema & Input Sanitization',
      },
      verticalsCount: VERTICAL_DEFINITIONS.length,
      verticals: VERTICAL_DEFINITIONS.map((v) => ({
        slug: v.slug,
        order: v.order,
        name: v.name,
        routePath: v.routePath,
        apiBase: v.apiBase,
        dbCategories: v.dbCategories,
        supportsMicroRental: v.supportsMicroRental,
        requiresComplianceNotice: v.requiresComplianceNotice,
      })),
      sharedServices: [
        'Payments & Unified Checkout',
        'Multi-Currency & Live FX (open.er-api.com + fallback)',
        'Consent-Gated Live Tracking (Demo Simulation Ready)',
        'Deals, Promos & 6 Sample Bank Partners',
        'Escrow Wallet & Locked Invoices',
        'Verified Reviews (Completed-Booking Only)',
        'Help Center, Rule-Based Assistant & Ticket Threads',
        'WebSocket Real-Time Event Bus (/ws)',
        'Unique Image Asset Registry (544 Assets)',
      ],
      infrastructure: {
        activePreviewRuntime: 'Node.js 22 + Express 5 + WebSocket + Atomic JSON Store v4',
        productionTarget: 'PostgreSQL 16 + Redis 7 + Object Storage (S3) + Reverse Proxy TLS + Automated Backups',
        sourcePdf: '/api/docs/pdf',
        docsManifest: '/api/docs/manifest',
      },
      counts: {
        listings: store.listings.length,
        imageAssets: store.imageAssets.length,
        deals: store.deals.length,
        bankPartners: store.bankPartners.length,
        countries: store.countryProfiles.length,
      },
      demoDisclosure: 'Listings, 6 sample bank partnerships, sandbox wallet/payouts, and simulated demo tracking are demonstration data until live production keys are connected.',
    });
  });

  // List all 13 dedicated verticals with live approved listing counts
  app.get('/api/v1/verticals', (_req, res) => {
    const store = db.get();
    const approved = store.listings.filter((l) => l.status === 'approved');

    const verticals = VERTICAL_DEFINITIONS.map((v) => {
      const matched = approved.filter((l) => matchesVertical(l, v));
      const sampleImg = matched[0]?.image || `/api/media/fallback-${v.primaryCategory}.svg`;
      return {
        ...v,
        listingCount: matched.length,
        microRentalCount: matched.filter((l) => l.microRentalSupported).length,
        verifiedCount: matched.filter((l) => l.verified).length,
        featuredImage: sampleImg,
        subcategories: v.subcategories.map((sub) => ({
          slug: sub.slug,
          label: sub.label,
          count: matched.filter((l) => matchesSubcategory(l, v, sub.slug)).length,
        })),
      };
    });

    res.json({
      architecture: 'modular-monolith',
      totalVerticals: verticals.length,
      totalApprovedListings: approved.length,
      verticals,
    });
  });

  // Get single vertical metadata, facets, and featured listings
  app.get('/api/v1/verticals/:slug', (req, res) => {
    const vertical = getVerticalBySlug(String(req.params.slug || ''));
    if (!vertical) {
      return res.status(404).json({ error: 'Marketplace vertical not found.' });
    }
    const store = db.get();
    const countryCode = sanitizeText(req.query.countryCode, 8).toUpperCase() || 'PK';
    const matched = store.listings.filter((l) => l.status === 'approved' && matchesVertical(l, vertical));

    const countries = Array.from(new Set(matched.map((l) => l.country))).sort();
    const cities = Array.from(new Set(matched.map((l) => l.city))).sort();
    const subcategories = vertical.subcategories.map((sub) => ({
      slug: sub.slug,
      label: sub.label,
      count: matched.filter((l) => matchesSubcategory(l, vertical, sub.slug)).length,
    }));

    const featured = matched.slice(0, 6).map((item) => ({
      ...item,
      tags: deriveListingTags(item, store.deals, countryCode),
      bestDiscountPercent: getBestDiscountPercentForListing(item, store.deals, countryCode),
      verticalSlug: vertical.slug,
      verticalSpecs: deriveVerticalSpecs(item, vertical.slug),
    }));

    return res.json({
      vertical: {
        ...vertical,
        listingCount: matched.length,
        microRentalCount: matched.filter((l) => l.microRentalSupported).length,
      },
      facets: { countries, cities, subcategories },
      featured,
    });
  });

  // Paginated vertical listings with subcategory & industry-specific spec filtering
  app.get('/api/v1/verticals/:slug/listings', (req, res) => {
    const vertical = getVerticalBySlug(String(req.params.slug || ''));
    if (!vertical) {
      return res.status(404).json({ error: 'Marketplace vertical not found.' });
    }
    const store = db.get();
    const sub = sanitizeText(req.query.subcategory, 60).toLowerCase();
    const country = sanitizeText(req.query.country, 60).toLowerCase();
    const city = sanitizeText(req.query.city, 60).toLowerCase();
    const mode = sanitizeText(req.query.mode, 20) as ListingMode;
    const q = sanitizeText(req.query.q, 100).toLowerCase();
    const microOnly = req.query.microRental === 'true';
    const tryOnly = req.query.tryBeforeBuy === 'true';
    const rxFilter = sanitizeText(req.query.rxStatus, 30).toLowerCase();
    const sort = sanitizeText(req.query.sort, 20);
    const countryCode = sanitizeText(req.query.countryCode, 8).toUpperCase() || 'PK';
    const specFilter = sanitizeText(req.query.spec, 80).toLowerCase();

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 18)));

    let filtered = store.listings.filter((item) => {
      if (item.status !== 'approved') return false;
      if (!matchesVertical(item, vertical)) return false;
      if (sub && sub !== 'all' && !matchesSubcategory(item, vertical, sub)) return false;
      if (country && country !== 'all' && country !== 'all countries' && item.country.toLowerCase() !== country) return false;
      if (city && city !== 'all' && city !== 'all cities' && item.city.toLowerCase() !== city) return false;
      if (mode && ['rent', 'buy', 'book', 'hire', 'order'].includes(mode) && !item.modes.includes(mode)) return false;
      if (microOnly && !item.microRentalSupported) return false;
      if (tryOnly && !item.tryBeforeBuy) return false;
      if (rxFilter === 'otc only' && item.requiresPrescription) return false;
      if (rxFilter === 'rx required' && !item.requiresPrescription) return false;
      if (q) {
        const hay = `${item.title} ${item.sku} ${item.storeName} ${item.subcategory} ${item.city} ${item.country} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (specFilter && specFilter !== 'all') {
        const specs = deriveVerticalSpecs(item, vertical.slug);
        if (!specs.some((sp) => sp.value.toLowerCase().includes(specFilter))) return false;
      }
      return true;
    });

    if (sort === 'price_asc') filtered = [...filtered].sort((a, b) => a.pricePerUnitPkr - b.pricePerUnitPkr);
    else if (sort === 'price_desc') filtered = [...filtered].sort((a, b) => b.pricePerUnitPkr - a.pricePerUnitPkr);
    else if (sort === 'rating') filtered = [...filtered].sort((a, b) => b.rating - a.rating);

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;

    const listings = filtered.slice(offset, offset + limit).map((item) => ({
      ...item,
      tags: deriveListingTags(item, store.deals, countryCode),
      bestDiscountPercent: getBestDiscountPercentForListing(item, store.deals, countryCode),
      verticalSlug: vertical.slug,
      verticalSpecs: deriveVerticalSpecs(item, vertical.slug),
    }));

    return res.json({
      verticalSlug: vertical.slug,
      subcategory: sub || 'all',
      listings,
      total,
      page,
      limit,
      totalPages,
    });
  });

  // Complete Listing Detail Page endpoint with vertical specs, provider metrics & verified reviews
  app.get('/api/v1/listings/:id', (req, res) => {
    const store = db.get();
    const id = sanitizeText(req.params.id, 80);
    const listing = store.listings.find((l) => l.id === id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    const countryCode = sanitizeText(req.query.countryCode, 8).toUpperCase() || 'PK';
    const requestedVertical = sanitizeText(req.query.vertical, 40);
    const vertical = (requestedVertical && getVerticalBySlug(requestedVertical)) || getVerticalForCategory(listing.category);

    const reviews = store.reviews.filter((r) => r.listingId === listing.id && r.status === 'approved');
    const providerBookings = store.bookings.filter((b) => b.vendorId === listing.ownerId);
    const completedCount = providerBookings.filter((b) => b.status === 'completed').length;
    const cancelledCount = providerBookings.filter((b) => b.status === 'cancelled').length;
    const totalB = providerBookings.length;

    const related = store.listings
      .filter((l) => l.status === 'approved' && l.id !== listing.id && matchesVertical(l, vertical))
      .slice(0, 4)
      .map((item) => ({
        ...item,
        tags: deriveListingTags(item, store.deals, countryCode),
        bestDiscountPercent: getBestDiscountPercentForListing(item, store.deals, countryCode),
        verticalSlug: vertical.slug,
        verticalSpecs: deriveVerticalSpecs(item, vertical.slug),
      }));

    return res.json({
      listing: {
        ...listing,
        tags: deriveListingTags(listing, store.deals, countryCode),
        bestDiscountPercent: getBestDiscountPercentForListing(listing, store.deals, countryCode),
        verticalSlug: vertical.slug,
        verticalSpecs: deriveVerticalSpecs(listing, vertical.slug),
      },
      vertical: {
        slug: vertical.slug,
        name: vertical.name,
        shortName: vertical.shortName,
        accentColor: vertical.accentColor,
        primaryActionLabel: vertical.primaryActionLabel,
        requiresComplianceNotice: vertical.requiresComplianceNotice,
        complianceNotice: vertical.complianceNotice,
        sampleDisclaimer: vertical.sampleDisclaimer,
        bookingUnitOptions: vertical.bookingUnitOptions,
        routePath: vertical.routePath,
      },
      reviews,
      providerMetrics: {
        ownerId: listing.ownerId,
        ownerName: listing.ownerName,
        storeName: listing.storeName,
        verified: listing.verified,
        completionRatePercent: totalB > 0 ? Math.round((completedCount / totalB) * 100) : 96,
        cancellationRatePercent: totalB > 0 ? Math.round((cancelledCount / totalB) * 100) : 2,
        responseTime: '< 15 min avg',
        verifiedReviewCount: reviews.length,
        isDemoMetric: totalB === 0,
      },
      related,
    });
  });

  // Clean v1 alias health endpoint
  app.get('/api/v1/health', (_req, res) => {
    const store = db.get();
    res.json({
      status: 'healthy',
      apiVersion: 'v1',
      architecture: 'modular-monolith',
      verticals: VERTICAL_DEFINITIONS.length,
      listings: store.listings.length,
      imageAssets: store.imageAssets.length,
      fxSource: store.fxState.source,
    });
  });
}
