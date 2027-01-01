import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  revokeToken,
  isValidEmail,
  sanitizeText,
  type SessionPayload,
} from './server/auth.ts';
import { db, computeTrustScore, toPublicUser } from './server/store.ts';
import { realtimeHub } from './server/ws.ts';
import { SUPPORTED_COUNTRIES } from './server/catalogSeed.ts';
import { computeRentalUnitPricePkr, evaluateBankOffers, evaluatePromoCode } from './server/pricing.ts';
import {
  convertFromPkr,
  deriveListingTags,
  getBestDiscountPercentForListing,
  getCountryProfile,
} from './server/currency.ts';
import { createRateLimiter } from './server/rateLimit.ts';
import { mountV4Routes } from './server/routesV4.ts';
import { mountV1Routes } from './server/routesV1.ts';
import {
  computeContentHash,
  createListingImageAsset,
  isValidImageUrl,
  renderFallbackSvg,
  renderStudioAssetSvg,
  runImageAudit,
  validateCandidateImageUrl,
} from './server/imageRegistry.ts';
import type { CategoryKey, CurrencyCode, ListingMode, PriceUnit, RoleKey, UserRecord } from './server/types.ts';

interface AuthRequest extends Request {
  session?: SessionPayload;
  currentUser?: UserRecord;
}

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const STARTED_AT = Date.now();
const DOCS_DIR = path.resolve(process.cwd(), 'code', 'documentation');

const ALLOWED_CATEGORIES: CategoryKey[] = [
  'housing', 'vehicles', 'groceries', 'food', 'medicines', 'fashion',
  'electronics', 'furniture', 'tools', 'education', 'services', 'hiring', 'lifestyle',
];
const ALLOWED_CURRENCIES: CurrencyCode[] = [
  'PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR', 'CAD', 'AUD', 'SGD',
];
const ALLOWED_UNITS: PriceUnit[] = ['5min', '15min', '30min', 'hour', 'day', 'week', 'month', 'item', 'trip'];

function resolveDealOrPromoDiscount(
  code: string,
  items: Array<{ category: CategoryKey; lineTotalPkr: number }>,
  countryCode: string
): { discountPkr: number; label: string | null; codeApplied: string | null; dealId?: string; promoId?: string } {
  const clean = code.trim().toUpperCase();
  if (!clean) return { discountPkr: 0, label: null, codeApplied: null };
  const store = db.get();
  const promoRes = evaluatePromoCode(clean, items, store.promos);
  if (promoRes.promo && promoRes.discountPkr > 0) {
    return {
      discountPkr: promoRes.discountPkr,
      label: promoRes.promo.title,
      codeApplied: promoRes.promo.code,
      promoId: promoRes.promo.id,
    };
  }
  const now = Date.now();
  const deal = store.deals.find(
    (d) =>
      d.active &&
      d.code.toUpperCase() === clean &&
      new Date(d.validUntil).getTime() >= now &&
      d.redemptions < d.maxRedemptions &&
      (d.applicableCountries.includes('ALL') || d.applicableCountries.includes(countryCode.toUpperCase()))
  );
  if (!deal) return { discountPkr: 0, label: null, codeApplied: null };
  const eligibleSubtotal = items
    .filter((i) => deal.eligibleCategories.includes(i.category))
    .reduce((s, i) => s + i.lineTotalPkr, 0);
  if (eligibleSubtotal < deal.minSpendPkr) return { discountPkr: 0, label: null, codeApplied: null };
  const raw = Math.round((eligibleSubtotal * deal.discountPercent) / 100);
  return {
    discountPkr: Math.min(deal.maxDiscountPkr, raw),
    label: deal.title,
    codeApplied: deal.code,
    dealId: deal.id,
  };
}

function isAdminRole(role?: RoleKey): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'moderator';
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = getBearerToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required.' });
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ error: 'Session expired or invalid.' });
  const user = db.get().users.find((u) => u.id === payload.sub);
  if (!user || user.status === 'suspended') {
    return res.status(403).json({ error: 'Account unavailable or suspended.' });
  }
  req.session = payload;
  req.currentUser = user;
  return next();
}

function requireRoles(roles: RoleKey[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    requireAuth(req, res, () => {
      if (!req.currentUser || !roles.includes(req.currentUser.role)) {
        return res.status(403).json({ error: 'Insufficient permissions for this action.' });
      }
      return next();
    });
  };
}

function emitAudit(req: AuthRequest, action: string, resource: string, detail: string) {
  const actor = req.currentUser;
  const rec = db.addAudit({
    actorId: actor?.id || 'system',
    actorName: actor?.name || 'System',
    actorRole: actor?.role || 'customer',
    action,
    resource,
    detail,
    ip: req.ip || '127.0.0.1',
  });
  realtimeHub.broadcast('audit:created', rec, { adminOnly: true });
  return rec;
}

function pushNotification(
  userId: string,
  title: string,
  message: string,
  category: 'booking' | 'message' | 'security' | 'system' | 'dispute' | 'payment' | 'delivery'
) {
  const rec = {
    id: db.resetId('ntf'),
    userId,
    title,
    message,
    category,
    read: false,
    createdAt: new Date().toISOString(),
  };
  db.get().notifications.unshift(rec);
  if (db.get().notifications.length > 150) db.get().notifications.length = 150;
  db.save();
  realtimeHub.broadcast('notification:created', rec);
  return rec;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Sliding-window rate limiting on auth, checkout/finance, and support routes
  app.use('/api/auth', createRateLimiter({ windowMs: 60_000, max: 40 }));
  app.use('/api/orders', createRateLimiter({ windowMs: 60_000, max: 45 }));
  app.use('/api/finance', createRateLimiter({ windowMs: 60_000, max: 60 }));
  app.use('/api/support', createRateLimiter({ windowMs: 60_000, max: 45 }));

  // Attach optional user context for rule-based Help Assistant personalization
  app.use('/api/support/assistant', (req: AuthRequest, _res, next) => {
    const token = getBearerToken(req);
    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        const user = db.get().users.find((u) => u.id === payload.sub && u.status === 'active');
        if (user) {
          req.session = payload;
          req.currentUser = user;
        }
      }
    }
    next();
  });

  // ---------------------------------------------------------------------------
  // Health & Public Bootstrap Config
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    const store = db.get();
    const mem = process.memoryUsage();
    res.json({
      status: 'healthy',
      service: 'Rent Kr Super App — Node.js + WebSocket API',
      uptimeSeconds: Math.floor((Date.now() - STARTED_AT) / 1000),
      wsConnections: realtimeHub.getOnlineCount(),
      database: {
        engine: 'Atomic JSON Store v4 (PostgreSQL/Laravel 11 migration ready)',
        schemaVersion: store.schemaVersion,
        users: store.users.length,
        listings: store.listings.length,
        imageAssets: store.imageAssets.length,
        bookings: store.bookings.length,
        orders: store.orders.length,
        deals: store.deals.length,
        reviews: store.reviews.length,
        supportTickets: store.supportTickets.length,
        bankPartners: store.bankPartners.length,
        posDevices: store.posDevices.length,
        auditLogs: store.auditLogs.length,
      },
      fxSource: store.fxState.source,
      memoryMb: {
        rss: Math.round(mem.rss / 1024 / 1024),
        heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/config/public', (_req, res) => {
    const store = db.get();
    const envAdminSet = Boolean(process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim());
    const hasClaimedAdmin = store.adminClaimed || store.users.some((u) => u.role === 'super_admin' && u.passwordHash);
    const categoryCounts: Record<string, number> = {};
    for (const c of ALLOWED_CATEGORIES) categoryCounts[c] = 0;
    for (const l of store.listings) {
      if (l.status === 'approved') categoryCounts[l.category] = (categoryCounts[l.category] || 0) + 1;
    }
    res.json({
      settings: store.settings,
      rates: store.fxState.ratesFromPkr,
      fxState: store.fxState,
      countryProfiles: store.countryProfiles,
      countries: SUPPORTED_COUNTRIES,
      totalCatalogCount: store.listings.length,
      dealsCount: store.deals.filter((d) => d.active).length,
      categoryCounts,
      bankPartners: store.bankPartners.filter((b) => b.active),
      promos: store.promos.filter((p) => p.active),
      adminBootstrapRequired: !envAdminSet && !hasClaimedAdmin,
      onlineCount: realtimeHub.getOnlineCount(),
    });
  });

  // ---------------------------------------------------------------------------
  // Centralized Unique Media Delivery (Immutable Caching + ETag + 304)
  // ---------------------------------------------------------------------------
  app.get('/api/media/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!filename.endsWith('.svg') || filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(404).json({ error: 'Media asset not found.' });
    }
    const stem = filename.slice(0, -4);
    const widthParam = Number(req.query.w || 800);
    const width = [320, 480, 640, 800, 1200].includes(widthParam) ? widthParam : 800;

    if (stem.startsWith('fallback-')) {
      const catCandidate = stem.slice('fallback-'.length) as CategoryKey;
      const category = ALLOWED_CATEGORIES.includes(catCandidate) ? catCandidate : 'housing';
      const svg = renderFallbackSvg(category);
      const etag = `"fb-${category}-${computeContentHash(svg).slice(0, 16)}"`;
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('ETag', etag);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (req.headers['if-none-match'] === etag) {
        return res.status(304).end();
      }
      return res.send(svg);
    }

    const asset = db.get().imageAssets.find((a) => a.id === stem);
    if (!asset) {
      return res.status(404).json({ error: 'Image asset not registered.' });
    }
    const svg = renderStudioAssetSvg(asset, width);
    const etag = `"${asset.id}-${width}-${computeContentHash(svg).slice(0, 16)}"`;
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.headers['if-none-match'] === etag) {
      return res.status(304).end();
    }
    return res.send(svg);
  });

  // ---------------------------------------------------------------------------
  // Auth & One-Time Admin Claim
  // ---------------------------------------------------------------------------
  app.get('/api/auth/status', (_req, res) => {
    const store = db.get();
    const envAdminSet = Boolean(process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim());
    const hasClaimedAdmin = store.adminClaimed || store.users.some((u) => u.role === 'super_admin' && Boolean(u.passwordHash));
    res.json({ adminBootstrapRequired: !envAdminSet && !hasClaimedAdmin, envOverrideActive: envAdminSet });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const store = db.get();
    const envAdminSet = Boolean(process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim());
    const hasClaimedAdmin = store.adminClaimed || store.users.some((u) => u.role === 'super_admin' && Boolean(u.passwordHash));
    if (envAdminSet || hasClaimedAdmin) {
      return res.status(409).json({ error: 'Administrator access is already configured. Please sign in.' });
    }
    const name = sanitizeText(req.body?.name, 80) || 'Rent Kr Admin';
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!isValidEmail(email) || password.length < 8) {
      return res.status(400).json({ error: 'Valid email and 8+ character password are required.' });
    }
    const adminUser: UserRecord = {
      id: db.resetId('usr-admin'),
      name,
      email,
      phone: '+92 312 640 6045',
      country: 'Pakistan',
      city: 'Karachi',
      role: 'super_admin',
      status: 'active',
      passwordHash: hashPassword(password),
      avatar: '/assets/aistudio/Glossy_Rent_Kr_House_Key_Logo_a818b9a1.png',
      walletBalancePkr: 0,
      escrowHeldPkr: 0,
      loyaltyPoints: 0,
      preferredCurrency: 'PKR',
      referralCode: 'ADMIN-RK',
      verification: {
        phoneVerified: true, emailVerified: true, govIdVerified: true,
        photoVerified: true, addressVerified: true, trustScore: 100,
      },
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };
    store.users.unshift(adminUser);
    store.adminClaimed = true;
    db.save();
    const token = signToken(adminUser.id, adminUser.role, adminUser.email);
    db.addAudit({
      actorId: adminUser.id, actorName: adminUser.name, actorRole: adminUser.role,
      action: 'admin.claimed', resource: adminUser.id,
      detail: 'One-time Super Admin credential claimed and locked.', ip: req.ip || '127.0.0.1',
    });
    return res.status(201).json({ token, user: toPublicUser(adminUser) });
  });

  app.post('/api/auth/register', (req, res) => {
    const store = db.get();
    const name = sanitizeText(req.body?.name, 80);
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const phone = sanitizeText(req.body?.phone, 30) || '+92 300 000 0000';
    const country = sanitizeText(req.body?.country, 60) || 'Pakistan';
    const city = sanitizeText(req.body?.city, 60) || 'Karachi';
    const allowedSignup: RoleKey[] = ['customer', 'vendor', 'broker', 'driver', 'worker'];
    const role: RoleKey = allowedSignup.includes(req.body?.role) ? req.body.role : 'customer';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2 || !isValidEmail(email) || password.length < 8) {
      return res.status(400).json({ error: 'Valid name, email, and 8+ character password are required.' });
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    const baseVer = { phoneVerified: true, emailVerified: false, govIdVerified: false, photoVerified: false, addressVerified: false };
    const newUser: UserRecord = {
      id: db.resetId('usr'),
      name,
      email,
      phone,
      country,
      city,
      role,
      status: 'active',
      passwordHash: hashPassword(password),
      avatar: role === 'vendor' ? '/testimonial-1.jpg' : '/testimonial-2.jpg',
      walletBalancePkr: 250000,
      escrowHeldPkr: 0,
      loyaltyPoints: 100,
      preferredCurrency: 'PKR',
      referralCode: `${name.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'RK'}-${Math.floor(100 + Math.random() * 899)}`,
      verification: { ...baseVer, trustScore: computeTrustScore(baseVer) },
      createdAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    store.transactions.unshift({
      id: db.resetId('tx'), userId: newUser.id, type: 'topup', amountPkr: 250000,
      reference: 'WELCOME-CREDIT', description: 'Initial sandbox wallet balance for Super App checkout testing',
      status: 'completed', createdAt: new Date().toISOString(),
    });
    db.save();
    const token = signToken(newUser.id, newUser.role, newUser.email);
    const audit = db.addAudit({
      actorId: newUser.id, actorName: newUser.name, actorRole: newUser.role,
      action: 'user.registered', resource: newUser.id,
      detail: `Registered ${role} account in ${city}, ${country}.`, ip: req.ip || '127.0.0.1',
    });
    realtimeHub.broadcast('audit:created', audit, { adminOnly: true });
    return res.status(201).json({ token, user: toPublicUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const store = db.get();
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envAdminPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    if (envAdminPassword && password === envAdminPassword && email.includes('admin')) {
      let adminUser = store.users.find((u) => u.email.toLowerCase() === email && u.role === 'super_admin');
      if (!adminUser) {
        adminUser = {
          id: db.resetId('usr-admin'), name: 'Rent Kr Administrator', email,
          phone: '+92 312 640 6045', country: 'Pakistan', city: 'Karachi', role: 'super_admin',
          status: 'active', passwordHash: '', avatar: '/assets/aistudio/Glossy_Rent_Kr_House_Key_Logo_a818b9a1.png',
          walletBalancePkr: 0, escrowHeldPkr: 0, loyaltyPoints: 0, preferredCurrency: 'PKR',
          referralCode: 'ADMIN-RK',
          verification: { phoneVerified: true, emailVerified: true, govIdVerified: true, photoVerified: true, addressVerified: true, trustScore: 100 },
          createdAt: new Date().toISOString(), lastActiveAt: new Date().toISOString(),
        };
        store.users.unshift(adminUser);
      }
      adminUser.lastActiveAt = new Date().toISOString();
      db.save();
      return res.json({ token: signToken(adminUser.id, adminUser.role, adminUser.email), user: toPublicUser(adminUser) });
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }
    user.lastActiveAt = new Date().toISOString();
    db.save();
    return res.json({ token: signToken(user.id, user.role, user.email), user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) revokeToken(token);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: toPublicUser(req.currentUser!) });
  });

  app.post('/api/auth/verify-step', requireAuth, (req: AuthRequest, res) => {
    const user = req.currentUser!;
    const step = sanitizeText(req.body?.step, 30);
    const v = user.verification;
    if (step === 'phone') v.phoneVerified = true;
    else if (step === 'email') v.emailVerified = true;
    else if (step === 'govId') v.govIdVerified = true;
    else if (step === 'photo') v.photoVerified = true;
    else if (step === 'address') v.addressVerified = true;
    else return res.status(400).json({ error: 'Unknown verification step.' });
    v.trustScore = computeTrustScore(v);
    db.save();
    pushNotification(user.id, 'Verification updated', `Completed ${step} check. Trust Score: ${v.trustScore}/100.`, 'security');
    res.json({ user: toPublicUser(user) });
  });

  // ---------------------------------------------------------------------------
  // 525+ Catalogue Discovery with Pagination & Advanced Filters
  // ---------------------------------------------------------------------------
  app.get('/api/listings', (req, res) => {
    const store = db.get();
    const token = getBearerToken(req);
    const session = token ? verifyToken(token) : null;
    const isStaff = session && isAdminRole(session.role);

    const category = sanitizeText(req.query.category, 30);
    const subcategory = sanitizeText(req.query.subcategory, 60).toLowerCase();
    const country = sanitizeText(req.query.country, 60).toLowerCase();
    const city = sanitizeText(req.query.city, 60).toLowerCase();
    const university = sanitizeText(req.query.university, 60).toLowerCase();
    const mode = sanitizeText(req.query.mode, 20) as ListingMode;
    const q = sanitizeText(req.query.q, 100).toLowerCase();
    const tryOnly = req.query.tryBeforeBuy === 'true';
    const microOnly = req.query.microRental === 'true';
    const includeAll = req.query.includeAll === 'true' && isStaff;

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 24)));

    let filtered = store.listings.filter((item) => {
      if (!includeAll && item.status !== 'approved') {
        if (!session || item.ownerId !== session.sub) return false;
      }
      if (category && category !== 'all' && item.category !== category) return false;
      if (subcategory && subcategory !== 'all' && !item.subcategory.toLowerCase().includes(subcategory)) return false;
      if (country && country !== 'all' && item.country.toLowerCase() !== country) return false;
      if (city && city !== 'all' && item.city.toLowerCase() !== city) return false;
      if (university && (!item.location.university || !item.location.university.toLowerCase().includes(university))) return false;
      if (mode && ['rent', 'buy', 'book', 'hire', 'order'].includes(mode) && !item.modes.includes(mode)) return false;
      if (tryOnly && !item.tryBeforeBuy) return false;
      if (microOnly && !item.microRentalSupported) return false;
      if (q) {
        const hay = `${item.title} ${item.sku} ${item.storeName} ${item.subcategory} ${item.city} ${item.country} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sort = sanitizeText(req.query.sort, 20);
    if (sort === 'price_asc') filtered = [...filtered].sort((a, b) => a.pricePerUnitPkr - b.pricePerUnitPkr);
    else if (sort === 'price_desc') filtered = [...filtered].sort((a, b) => b.pricePerUnitPkr - a.pricePerUnitPkr);
    else if (sort === 'rating') filtered = [...filtered].sort((a, b) => b.rating - a.rating);

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const countryCode = sanitizeText(req.query.countryCode, 8).toUpperCase() || 'PK';
    const listings = filtered.slice(offset, offset + limit).map((item) => ({
      ...item,
      tags: deriveListingTags(item, store.deals, countryCode),
      bestDiscountPercent: getBestDiscountPercentForListing(item, store.deals, countryCode),
    }));

    res.json({ listings, total, page, limit, totalPages });
  });

  app.post('/api/listings', requireRoles(['vendor', 'broker', 'admin', 'super_admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const title = sanitizeText(req.body?.title, 120);
    const category = sanitizeText(req.body?.category, 30) as CategoryKey;
    const subcategory = sanitizeText(req.body?.subcategory, 60) || 'General';
    const country = sanitizeText(req.body?.country, 60) || 'Pakistan';
    const city = sanitizeText(req.body?.city, 60) || 'Karachi';
    const pricePerUnitPkr = Number(req.body?.pricePerUnitPkr);
    const depositPkr = Math.max(0, Number(req.body?.depositPkr || 0));
    const priceUnit = ALLOWED_UNITS.includes(req.body?.priceUnit) ? (req.body.priceUnit as PriceUnit) : 'day';
    const description = sanitizeText(req.body?.description, 600);
    const rawCandidateUrl = typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
      ? req.body.imageUrl.trim()
      : typeof req.body?.image === 'string' && req.body.image.trim()
        ? req.body.image.trim()
        : '';

    if (!title || !ALLOWED_CATEGORIES.includes(category) || !Number.isFinite(pricePerUnitPkr) || pricePerUnitPkr <= 0) {
      return res.status(400).json({ error: 'Valid title, category, and positive price are required.' });
    }

    if (rawCandidateUrl) {
      if (!isValidImageUrl(rawCandidateUrl)) {
        return res.status(400).json({ error: 'Image URL must be a valid HTTPS/HTTP URL or approved local path.' });
      }
      const check = validateCandidateImageUrl(rawCandidateUrl, store);
      if (!check.valid) {
        return res.status(409).json({ error: check.error || 'Duplicate image URL rejected.' });
      }
    }

    const user = req.currentUser!;
    const now = new Date().toISOString();
    const hub = SUPPORTED_COUNTRIES.find((c) => c.city.toLowerCase() === city.toLowerCase()) || SUPPORTED_COUNTRIES[0];
    const listing = {
      id: db.resetId('lst'),
      sku: `RKR-${category.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`,
      ownerId: user.id,
      ownerName: user.name,
      storeName: sanitizeText(req.body?.storeName, 80) || `${user.name} Store`,
      title,
      category,
      subcategory,
      modes: Array.isArray(req.body?.modes) && req.body.modes.length ? req.body.modes : (['rent', 'book'] as ListingMode[]),
      country,
      city,
      neighborhood: sanitizeText(req.body?.neighborhood, 60) || city,
      location: {
        country,
        countryCode: hub.code,
        region: hub.region,
        city,
        district: city,
        lat: 24.86,
        lng: 67.01,
        approximateOnly: true,
      },
      pricePerUnitPkr: Math.round(pricePerUnitPkr),
      priceUnit,
      microRentalSupported: Boolean(req.body?.microRentalSupported),
      micro5MinPricePkr: req.body?.microRentalSupported ? 280 : undefined,
      depositPkr: Math.round(depositPkr),
      rating: 5.0,
      reviewCount: 0,
      verified: isAdminRole(user.role) || user.verification.govIdVerified,
      tryBeforeBuy: Boolean(req.body?.tryBeforeBuy),
      requiresPrescription: Boolean(req.body?.requiresPrescription) && category === 'medicines',
      available: true,
      status: isAdminRole(user.role) ? ('approved' as const) : ('pending' as const),
      image: '',
      description: description || 'Direct-from-owner listing published on Rent Kr.',
      features: [
        req.body?.microRentalSupported ? '5-min micro-rental ($1)' : 'Direct verified rate',
        'Escrow protected',
        city,
      ],
      createdAt: now,
      updatedAt: now,
    };

    const { asset } = createListingImageAsset(listing, rawCandidateUrl || undefined);
    store.imageAssets.unshift(asset);
    store.listings.unshift(listing);
    db.save();
    realtimeHub.broadcast('listing:created', listing);
    emitAudit(req, 'listing.created', listing.id, `Created "${listing.title}" (${listing.category}, ${listing.status}, asset ${asset.id}).`);
    res.status(201).json({ listing, imageAsset: asset });
  });

  app.patch('/api/listings/:id', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const listing = store.listings.find((l) => l.id === req.params.id);
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    const user = req.currentUser!;
    const isStaff = isAdminRole(user.role);
    if (!isStaff && listing.ownerId !== user.id) return res.status(403).json({ error: 'Not authorized.' });
    if (isStaff && ['approved', 'pending', 'flagged', 'suspended'].includes(req.body?.status)) {
      listing.status = req.body.status;
      listing.verified = req.body.status === 'approved';
    }
    if (typeof req.body?.pricePerUnitPkr === 'number' && req.body.pricePerUnitPkr > 0) {
      listing.pricePerUnitPkr = Math.round(req.body.pricePerUnitPkr);
    }
    const candidateUrl = typeof req.body?.imageUrl === 'string' && req.body.imageUrl.trim()
      ? req.body.imageUrl.trim()
      : typeof req.body?.image === 'string' && req.body.image.trim()
        ? req.body.image.trim()
        : '';
    if (candidateUrl && candidateUrl !== listing.image) {
      const check = validateCandidateImageUrl(candidateUrl, store, listing.imageAssetId);
      if (!check.valid) {
        return res.status(409).json({ error: check.error || 'Duplicate or invalid image URL rejected.' });
      }
      const existingAsset = store.imageAssets.find((a) => a.id === listing.imageAssetId || a.entityId === listing.id);
      if (existingAsset) {
        existingAsset.url = candidateUrl;
        existingAsset.sourceType = candidateUrl.startsWith('/api/media/') ? 'generated_studio_svg' : candidateUrl.startsWith('/') ? 'local_raster' : 'external_https';
        existingAsset.contentHash = computeContentHash(`updated:${existingAsset.id}:${candidateUrl}`);
        existingAsset.status = 'verified';
        existingAsset.lastValidatedAt = new Date().toISOString();
        existingAsset.updatedAt = new Date().toISOString();
      }
      listing.image = candidateUrl;
    }
    listing.updatedAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('listing:updated', listing);
    emitAudit(req, 'listing.updated', listing.id, `Updated "${listing.title}" (${listing.status}).`);
    res.json({ listing });
  });

  app.delete('/api/listings/:id', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const idx = store.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Listing not found.' });
    const listing = store.listings[idx];
    if (!isAdminRole(req.currentUser!.role) && listing.ownerId !== req.currentUser!.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    store.listings.splice(idx, 1);
    store.imageAssets = store.imageAssets.filter((a) => !(a.entityType === 'listing' && a.entityId === listing.id));
    db.save();
    realtimeHub.broadcast('listing:deleted', { id: listing.id });
    emitAudit(req, 'listing.deleted', listing.id, `Removed "${listing.title}".`);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Unified Payment Preview & Multi-Item Checkout with Auto Bank Discounts
  // ---------------------------------------------------------------------------
  app.post('/api/payments/evaluate', (req, res) => {
    const store = db.get();
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const promoCode = sanitizeText(req.body?.promoCode, 32);
    const resolvedItems: Array<{ listingId: string; category: CategoryKey; lineTotalPkr: number; depositPkr: number; title: string }> = [];

    for (const raw of rawItems) {
      const listing = store.listings.find((l) => l.id === raw.listingId && l.status === 'approved');
      if (!listing) continue;
      const qty = Math.max(1, Math.min(30, Math.round(Number(raw.qty || 1))));
      const unit: PriceUnit = ALLOWED_UNITS.includes(raw.priceUnit) ? raw.priceUnit : listing.priceUnit;
      const unitPrice = computeRentalUnitPricePkr(listing, unit);
      resolvedItems.push({
        listingId: listing.id,
        category: listing.category,
        lineTotalPkr: unitPrice * qty,
        depositPkr: raw.mode === 'buy' || raw.mode === 'order' ? 0 : listing.depositPkr,
        title: listing.title,
      });
    }

    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PK';
    const countryProfile = getCountryProfile(countryCode, store.countryProfiles);
    const subtotalPkr = resolvedItems.reduce((s, i) => s + i.lineTotalPkr, 0);
    const depositPkr = resolvedItems.reduce((s, i) => s + i.depositPkr, 0);
    const platformFeePercent = countryProfile.serviceFeePercent || store.settings.commissionPercent;
    const platformFeePkr = Math.round((subtotalPkr * platformFeePercent) / 100);
    const deliveryFeePkr = subtotalPkr > 0 ? countryProfile.deliveryBasePkr : 0;
    const bankPartnerId = sanitizeText(req.body?.bankPartnerId, 40);
    const bankOffers = evaluateBankOffers(resolvedItems, store.bankPartners);
    const codeMatch = resolveDealOrPromoDiscount(promoCode, resolvedItems, countryProfile.code);

    const selectedOffer = bankPartnerId ? bankOffers.find((o) => o.bank.id === bankPartnerId) || null : null;
    const bankDiscountPkr = selectedOffer ? selectedOffer.discountPkr : 0;
    const cashbackEarnedPkr = selectedOffer ? selectedOffer.cashbackPkr : 0;
    const promoDiscountPkr = codeMatch.discountPkr;
    const taxableBasePkr = Math.max(0, subtotalPkr - bankDiscountPkr - promoDiscountPkr);
    const taxPercent = countryProfile.taxPercent;
    const taxAmountPkr = Math.round((taxableBasePkr * taxPercent) / 100);
    const finalTotalPkr = Math.max(0, taxableBasePkr + taxAmountPkr + depositPkr + deliveryFeePkr + platformFeePkr);
    const finalAmountInCurrency = convertFromPkr(finalTotalPkr, countryProfile.currency, store.fxState.ratesFromPkr);
    const hasRxItem = resolvedItems.some((ri) => {
      const l = store.listings.find((x) => x.id === ri.listingId);
      return Boolean(l?.requiresPrescription);
    });

    res.json({
      countryCode: countryProfile.code,
      countryName: countryProfile.name,
      currency: countryProfile.currency,
      exchangeRate: store.fxState.ratesFromPkr[countryProfile.currency] ?? 1,
      fxSource: store.fxState.source,
      taxName: countryProfile.taxName,
      taxPercent,
      taxAmountPkr,
      subtotalPkr,
      depositPkr,
      platformFeePkr,
      deliveryFeePkr,
      bankDiscountPkr,
      promoDiscountPkr,
      cashbackEarnedPkr,
      finalTotalPkr,
      finalAmountInCurrency,
      appliedBankOffer: selectedOffer
        ? {
            bankPartnerId: selectedOffer.bank.id,
            bankName: selectedOffer.bank.name,
            offerTitle: selectedOffer.bank.offerTitle,
          }
        : null,
      appliedPromo: codeMatch.codeApplied
        ? { code: codeMatch.codeApplied, title: codeMatch.label || codeMatch.codeApplied }
        : null,
      eligibleBanks: bankOffers.map((o) => ({
        bankPartnerId: o.bank.id,
        name: o.bank.name,
        shortCode: o.bank.shortCode,
        offerTitle: o.bank.offerTitle,
        discountPkr: o.discountPkr,
        cashbackPkr: o.cashbackPkr,
      })),
      hasRxItem,
      eligibleBankOffers: bankOffers,
    });
  });

  app.post('/api/orders/checkout', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const bankPartnerId = sanitizeText(req.body?.bankPartnerId, 40);
    const promoCode = sanitizeText(req.body?.promoCode, 32);
    const paymentMethod = ['wallet', 'card_token', 'qr_pos', 'bank_transfer', 'cod'].includes(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : 'wallet';
    const currency: CurrencyCode = ALLOWED_CURRENCIES.includes(req.body?.currency) ? req.body.currency : user.preferredCurrency;

    if (rawItems.length === 0) return res.status(400).json({ error: 'Cart is empty.' });

    const orderItems = [];
    const evalItems: Array<{ category: CategoryKey; lineTotalPkr: number }> = [];
    let subtotalPkr = 0;
    let depositPkr = 0;

    for (const raw of rawItems) {
      const listing = store.listings.find((l) => l.id === raw.listingId && l.status === 'approved');
      if (!listing) continue;
      const qty = Math.max(1, Math.min(30, Math.round(Number(raw.qty || 1))));
      const unit: PriceUnit = ALLOWED_UNITS.includes(raw.priceUnit) ? raw.priceUnit : listing.priceUnit;
      const mode: ListingMode = ['rent', 'buy', 'book', 'hire', 'order'].includes(raw.mode) ? raw.mode : listing.modes[0];
      const unitPricePkr = computeRentalUnitPricePkr(listing, unit);
      const lineTotal = unitPricePkr * qty;
      subtotalPkr += lineTotal;
      if (mode === 'rent' || mode === 'book') depositPkr += listing.depositPkr;
      evalItems.push({ category: listing.category, lineTotalPkr: lineTotal });
      orderItems.push({
        listingId: listing.id,
        title: listing.title,
        category: listing.category,
        storeName: listing.storeName,
        mode,
        qty,
        unitPricePkr,
        priceUnit: unit,
        requiresPrescription: listing.requiresPrescription,
      });
    }

    if (orderItems.length === 0) return res.status(400).json({ error: 'No valid listings in cart.' });

    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PK';
    const countryProfile = getCountryProfile(countryCode, store.countryProfiles);
    const lockedCurrency: CurrencyCode = ALLOWED_CURRENCIES.includes(req.body?.currency) ? req.body.currency : countryProfile.currency;
    const lockedExchangeRate = store.fxState.ratesFromPkr[lockedCurrency] ?? 1;

    const eligibleBanks = evaluateBankOffers(evalItems, store.bankPartners);
    const chosenBank = bankPartnerId ? eligibleBanks.find((e) => e.bank.id === bankPartnerId) : null;
    const bankDiscountPkr = chosenBank?.discountPkr || 0;
    const cashbackEarnedPkr = chosenBank?.cashbackPkr || 0;

    const codeMatch = resolveDealOrPromoDiscount(promoCode, evalItems, countryProfile.code);
    const promoDiscountPkr = codeMatch.discountPkr;
    if (codeMatch.promoId) {
      const p = store.promos.find((x) => x.id === codeMatch.promoId);
      if (p) p.redemptions += 1;
    }
    if (codeMatch.dealId) {
      const d = store.deals.find((x) => x.id === codeMatch.dealId);
      if (d) d.redemptions += 1;
    }

    const platformFeePkr = Math.round((subtotalPkr * (countryProfile.serviceFeePercent || store.settings.commissionPercent)) / 100);
    const deliveryFeePkr = countryProfile.deliveryBasePkr;
    const taxableBasePkr = Math.max(0, subtotalPkr - bankDiscountPkr - promoDiscountPkr);
    const taxPercent = countryProfile.taxPercent;
    const taxAmountPkr = Math.round((taxableBasePkr * taxPercent) / 100);
    const finalTotalPkr = Math.max(0, taxableBasePkr + taxAmountPkr + depositPkr + deliveryFeePkr + platformFeePkr);
    const lockedFinalAmountInCurrency = convertFromPkr(finalTotalPkr, lockedCurrency, store.fxState.ratesFromPkr);

    if (paymentMethod === 'wallet') {
      if (user.walletBalancePkr < finalTotalPkr) {
        return res.status(400).json({ error: `Insufficient wallet balance. Need PKR ${finalTotalPkr.toLocaleString()}.` });
      }
      user.walletBalancePkr -= finalTotalPkr;
      user.walletBalancePkr += cashbackEarnedPkr;
    }
    user.loyaltyPoints += Math.floor(finalTotalPkr / 500);

    const posMatch = store.posDevices.find((p) => p.status === 'online');
    if (paymentMethod === 'qr_pos' && posMatch) {
      posMatch.totalVolumePkr += finalTotalPkr;
      posMatch.transactionCount += 1;
      posMatch.lastHeartbeatAt = new Date().toISOString();
    }

    const now = new Date().toISOString();
    const orderNumber = `RKR-ORD-${Math.floor(10000 + Math.random() * 89999)}`;
    const order = {
      id: db.resetId('ord'),
      orderNumber,
      customerId: user.id,
      customerName: user.name,
      items: orderItems,
      subtotalPkr,
      depositPkr,
      deliveryFeePkr,
      platformFeePkr,
      taxAmountPkr,
      taxPercent,
      bankDiscountPkr,
      promoDiscountPkr,
      cashbackEarnedPkr,
      finalTotalPkr,
      currency: lockedCurrency,
      lockedCountryCode: countryProfile.code,
      lockedCurrency,
      lockedExchangeRate,
      lockedFinalAmountInCurrency,
      paymentMethod,
      bankPartnerId: chosenBank?.bank.id,
      bankOfferApplied: chosenBank ? `${chosenBank.bank.shortCode}: ${chosenBank.bank.offerTitle}` : undefined,
      promoCodeApplied: codeMatch.codeApplied || undefined,
      posTerminalId: paymentMethod === 'qr_pos' ? posMatch?.terminalSerial : undefined,
      fulfillmentStatus: 'placed' as const,
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    store.transactions.unshift({
      id: db.resetId('tx'), userId: user.id, type: 'order_payment', amountPkr: finalTotalPkr,
      currency: lockedCurrency, exchangeRateLocked: lockedExchangeRate, amountInCurrency: lockedFinalAmountInCurrency,
      reference: orderNumber,
      description: `Unified checkout (${orderItems.length} item${orderItems.length > 1 ? 's' : ''}${chosenBank ? ` · ${chosenBank.bank.shortCode} discount` : ''} · ${countryProfile.taxName} ${taxPercent}%)`,
      status: 'completed', createdAt: now,
    });
    if (cashbackEarnedPkr > 0) {
      store.transactions.unshift({
        id: db.resetId('tx'), userId: user.id, type: 'cashback', amountPkr: cashbackEarnedPkr,
        currency: lockedCurrency, exchangeRateLocked: lockedExchangeRate, amountInCurrency: convertFromPkr(cashbackEarnedPkr, lockedCurrency, store.fxState.ratesFromPkr),
        reference: orderNumber, description: `Partner bank cashback (${chosenBank?.bank.shortCode})`,
        status: 'completed', createdAt: now,
      });
    }
    db.save();

    realtimeHub.broadcast('order:created', order);
    pushNotification(
      user.id,
      `Order ${orderNumber} confirmed`,
      `Saved PKR ${(bankDiscountPkr + promoDiscountPkr).toLocaleString()} via unified checkout.`,
      'payment'
    );
    emitAudit(req, 'order.checkout', order.id, `Unified checkout ${orderNumber} (${paymentMethod}, PKR ${finalTotalPkr.toLocaleString()}).`);
    res.status(201).json({ order, user: toPublicUser(user) });
  });

  app.get('/api/orders', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const orders = isAdminRole(user.role)
      ? store.orders
      : store.orders.filter((o) => o.customerId === user.id);
    res.json({ orders });
  });

  // ---------------------------------------------------------------------------
  // Single Bookings & Micro-Rentals
  // ---------------------------------------------------------------------------
  app.get('/api/bookings', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const bookings = isAdminRole(user.role)
      ? store.bookings
      : store.bookings.filter((b) => b.customerId === user.id || b.vendorId === user.id);
    res.json({ bookings });
  });

  app.post('/api/bookings', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const listingId = sanitizeText(req.body?.listingId, 60);
    const startDate = sanitizeText(req.body?.startDate, 20) || new Date().toISOString().slice(0, 10);
    const durationUnits = Math.max(1, Math.min(30, Math.round(Number(req.body?.durationUnits || 1))));
    const selectedUnit: PriceUnit = ALLOWED_UNITS.includes(req.body?.priceUnit) ? req.body.priceUnit : 'day';
    const currency: CurrencyCode = ALLOWED_CURRENCIES.includes(req.body?.currency) ? req.body.currency : user.preferredCurrency;
    const bankPartnerId = sanitizeText(req.body?.bankPartnerId, 40);
    const promoCode = sanitizeText(req.body?.promoCode, 32);

    const listing = store.listings.find((l) => l.id === listingId && l.status === 'approved');
    if (!listing) return res.status(404).json({ error: 'Listing not found or unavailable.' });

    const countryCode = sanitizeText(req.body?.countryCode, 8).toUpperCase() || 'PK';
    const countryProfile = getCountryProfile(countryCode, store.countryProfiles);
    const lockedCurrency: CurrencyCode = ALLOWED_CURRENCIES.includes(req.body?.currency) ? req.body.currency : countryProfile.currency;
    const lockedExchangeRate = store.fxState.ratesFromPkr[lockedCurrency] ?? 1;

    const effectiveUnit = req.body?.priceUnit ? selectedUnit : listing.priceUnit;
    const unitRate = computeRentalUnitPricePkr(listing, effectiveUnit);
    const subtotalPkr = unitRate * durationUnits;
    const depositPkr = listing.depositPkr;
    const platformFeePkr = Math.round((subtotalPkr * (countryProfile.serviceFeePercent || store.settings.commissionPercent)) / 100);

    const eligibleBanks = evaluateBankOffers([{ category: listing.category, lineTotalPkr: subtotalPkr }], store.bankPartners);
    const chosenBank = bankPartnerId ? eligibleBanks.find((b) => b.bank.id === bankPartnerId) : null;
    const bankDiscountPkr = chosenBank?.discountPkr || 0;
    const codeMatch = resolveDealOrPromoDiscount(promoCode, [{ category: listing.category, lineTotalPkr: subtotalPkr }], countryProfile.code);
    const promoDiscountPkr = codeMatch.discountPkr;
    if (codeMatch.dealId) {
      const d = store.deals.find((x) => x.id === codeMatch.dealId);
      if (d) d.redemptions += 1;
    }

    const taxableBasePkr = Math.max(0, subtotalPkr - bankDiscountPkr - promoDiscountPkr);
    const lockedTaxPercent = countryProfile.taxPercent;
    const lockedTaxAmountPkr = Math.round((taxableBasePkr * lockedTaxPercent) / 100);
    const totalPkr = Math.max(0, taxableBasePkr + lockedTaxAmountPkr + depositPkr + platformFeePkr);
    const lockedFinalAmountInCurrency = convertFromPkr(totalPkr, lockedCurrency, store.fxState.ratesFromPkr);

    if (user.walletBalancePkr < totalPkr) {
      return res.status(400).json({ error: `Insufficient wallet balance. Need PKR ${totalPkr.toLocaleString()}.` });
    }

    user.walletBalancePkr -= totalPkr;
    user.escrowHeldPkr += totalPkr;
    const now = new Date().toISOString();
    const invoiceNumber = `RKR-2027-${Math.floor(1000 + Math.random() * 8999)}`;
    const booking = {
      id: db.resetId('bkg'),
      invoiceNumber,
      listingId: listing.id,
      listingTitle: listing.title,
      category: listing.category,
      mode: listing.modes[0] || 'rent',
      customerId: user.id,
      customerName: user.name,
      vendorId: listing.ownerId,
      vendorName: listing.ownerName,
      startDate,
      durationUnits,
      priceUnit: effectiveUnit,
      subtotalPkr,
      depositPkr,
      platformFeePkr,
      bankDiscountPkr,
      promoDiscountPkr,
      totalPkr,
      currency: lockedCurrency,
      lockedCountryCode: countryProfile.code,
      lockedCurrency,
      lockedExchangeRate,
      lockedTaxAmountPkr,
      lockedTaxPercent,
      lockedFinalAmountInCurrency,
      bankPartnerId: chosenBank?.bank.id,
      bankOfferLabel: chosenBank?.bank.offerTitle,
      paymentMethod: sanitizeText(req.body?.paymentMethod, 30) || 'wallet',
      status: 'pending' as const,
      escrowStatus: 'held' as const,
      isTryBeforeBuy: Boolean(req.body?.isTryBeforeBuy) && listing.tryBeforeBuy,
      prescriptionNote: sanitizeText(req.body?.prescriptionNote, 200) || undefined,
      createdAt: now,
      updatedAt: now,
    };

    store.bookings.unshift(booking);
    store.transactions.unshift({
      id: db.resetId('tx'), userId: user.id, type: 'escrow_hold', amountPkr: totalPkr,
      currency: lockedCurrency, exchangeRateLocked: lockedExchangeRate, amountInCurrency: lockedFinalAmountInCurrency,
      reference: invoiceNumber, description: `Escrow hold for ${listing.title} (${durationUnits} ${effectiveUnit} · ${countryProfile.taxName} ${lockedTaxPercent}%)`,
      status: 'pending', createdAt: now,
    });
    db.save();
    realtimeHub.broadcast('booking:created', booking);
    emitAudit(req, 'booking.created', booking.id, `Booking ${invoiceNumber} placed in escrow (${durationUnits} ${effectiveUnit}).`);
    res.status(201).json({ booking, user: toPublicUser(user) });
  });

  app.patch('/api/bookings/:id', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const booking = store.bookings.find((b) => b.id === req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    const user = req.currentUser!;
    if (!isAdminRole(user.role) && booking.customerId !== user.id && booking.vendorId !== user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const nextStatus = sanitizeText(req.body?.status, 20);
    if (!['confirmed', 'completed', 'cancelled', 'disputed'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }
    const customer = store.users.find((u) => u.id === booking.customerId);
    const vendor = store.users.find((u) => u.id === booking.vendorId);
    if (nextStatus === 'completed' && booking.escrowStatus === 'held') {
      booking.escrowStatus = 'released';
      if (customer) customer.escrowHeldPkr = Math.max(0, customer.escrowHeldPkr - booking.totalPkr);
      if (vendor) vendor.walletBalancePkr += booking.subtotalPkr;
    } else if (nextStatus === 'cancelled' && booking.escrowStatus === 'held') {
      booking.escrowStatus = 'refunded';
      if (customer) {
        customer.escrowHeldPkr = Math.max(0, customer.escrowHeldPkr - booking.totalPkr);
        customer.walletBalancePkr += booking.totalPkr;
      }
    }
    booking.status = nextStatus as typeof booking.status;
    booking.updatedAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('booking:updated', booking);
    emitAudit(req, `booking.${nextStatus}`, booking.id, `Booking ${booking.invoiceNumber} → ${nextStatus}.`);
    res.json({ booking });
  });

  // ---------------------------------------------------------------------------
  // Direct Offers / Price Negotiation
  // ---------------------------------------------------------------------------
  app.get('/api/offers', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const offers = isAdminRole(user.role)
      ? store.offers
      : store.offers.filter((o) => o.buyerId === user.id || o.vendorId === user.id);
    res.json({ offers });
  });

  app.post('/api/offers', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const listing = store.listings.find((l) => l.id === req.body?.listingId && l.status === 'approved');
    if (!listing) return res.status(404).json({ error: 'Listing not found.' });
    const offeredPricePkr = Math.round(Number(req.body?.offeredPricePkr || 0));
    if (!Number.isFinite(offeredPricePkr) || offeredPricePkr <= 0) {
      return res.status(400).json({ error: 'Enter a valid offer amount.' });
    }
    const now = new Date().toISOString();
    const offer = {
      id: db.resetId('off'),
      listingId: listing.id,
      listingTitle: listing.title,
      category: listing.category,
      buyerId: user.id,
      buyerName: user.name,
      vendorId: listing.ownerId,
      vendorName: listing.ownerName,
      originalPricePkr: listing.pricePerUnitPkr,
      offeredPricePkr,
      message: sanitizeText(req.body?.message, 250) || 'Direct offer proposed via Rent Kr.',
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };
    store.offers.unshift(offer);
    db.save();
    realtimeHub.broadcast('offer:updated', offer);
    emitAudit(req, 'offer.created', offer.id, `${user.name} offered PKR ${offeredPricePkr.toLocaleString()} for "${listing.title}".`);
    res.status(201).json({ offer });
  });

  app.patch('/api/offers/:id', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const offer = store.offers.find((o) => o.id === req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offer not found.' });
    const user = req.currentUser!;
    if (!isAdminRole(user.role) && offer.vendorId !== user.id && offer.buyerId !== user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const status = sanitizeText(req.body?.status, 20);
    if (!['accepted', 'rejected', 'countered'].includes(status)) {
      return res.status(400).json({ error: 'Invalid offer action.' });
    }
    offer.status = status as typeof offer.status;
    if (status === 'countered' && Number(req.body?.counterPricePkr) > 0) {
      offer.counterPricePkr = Math.round(Number(req.body.counterPricePkr));
    }
    offer.updatedAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('offer:updated', offer);
    emitAudit(req, `offer.${status}`, offer.id, `Offer for "${offer.listingTitle}" marked ${status}.`);
    res.json({ offer });
  });

  // ---------------------------------------------------------------------------
  // Taxi, Delivery & On-Demand Worker Dispatch
  // ---------------------------------------------------------------------------
  app.get('/api/dispatch', (_req, res) => {
    res.json({ jobs: db.get().dispatchJobs });
  });

  app.post('/api/dispatch', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const type = ['taxi', 'food_delivery', 'grocery_delivery', 'medicine_delivery', 'package', 'worker_hire'].includes(req.body?.type)
      ? req.body.type
      : 'taxi';
    const pickup = sanitizeText(req.body?.pickup, 100);
    const dropoff = sanitizeText(req.body?.dropoff, 100);
    const vehicleOrRole = sanitizeText(req.body?.vehicleOrRole, 60) || 'Economy Sedan';
    if (!pickup || !dropoff) return res.status(400).json({ error: 'Pickup and destination/location are required.' });

    const distanceKm = Number((2.5 + ((pickup.length + dropoff.length) % 18) * 1.1).toFixed(1));
    const baseRate = type === 'taxi' ? 450 : type === 'worker_hire' ? 950 : 300;
    const farePkr = Math.round(baseRate + distanceKm * 95);
    const now = new Date().toISOString();
    const job = {
      id: db.resetId('job'),
      jobNumber: `RKR-${type.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`,
      type,
      customerId: user.id,
      customerName: user.name,
      title: sanitizeText(req.body?.title, 100) || `${vehicleOrRole} — ${dropoff}`,
      pickup,
      dropoff,
      vehicleOrRole,
      distanceKm,
      farePkr,
      currency: user.preferredCurrency,
      status: 'requested' as const,
      assigneeName: 'Matching nearest verified partner',
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    };
    store.dispatchJobs.unshift(job);
    db.save();
    realtimeHub.broadcast('dispatch:updated', job);
    pushNotification(user.id, `Dispatch ${job.jobNumber}`, `Estimated fare PKR ${farePkr.toLocaleString()} (${distanceKm} km).`, 'delivery');
    res.status(201).json({ job });
  });

  app.patch('/api/dispatch/:id', requireAuth, (req: AuthRequest, res) => {
    const job = db.get().dispatchJobs.find((j) => j.id === req.params.id);
    if (!job) return res.status(404).json({ error: 'Job not found.' });
    const nextStatus = sanitizeText(req.body?.status, 20);
    if (!['assigned', 'en_route', 'completed', 'cancelled'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    job.status = nextStatus as typeof job.status;
    if (nextStatus === 'assigned' && job.assigneeName.startsWith('Matching')) {
      job.assigneeName = req.currentUser!.name;
    }
    job.updatedAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('dispatch:updated', job);
    res.json({ job });
  });

  // ---------------------------------------------------------------------------
  // Broker Leads, Legal Agreements, Wallet, Chat & Notifications
  // ---------------------------------------------------------------------------
  app.get('/api/brokers/leads', (_req, res) => {
    res.json({ leads: db.get().brokerLeads });
  });

  app.post('/api/brokers/leads', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const clientName = sanitizeText(req.body?.clientName, 80);
    const category = ALLOWED_CATEGORIES.includes(req.body?.category) ? req.body.category : 'housing';
    const dealValuePkr = Math.round(Number(req.body?.dealValuePkr || 0));
    if (!clientName || dealValuePkr <= 0) return res.status(400).json({ error: 'Client name and deal value are required.' });
    const rate = store.settings.brokerDefaultPercent;
    const lead = {
      id: db.resetId('brk'),
      brokerId: user.id,
      brokerName: user.name,
      clientName,
      category,
      dealValuePkr,
      commissionRatePercent: rate,
      commissionPkr: Math.round((dealValuePkr * rate) / 100),
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    store.brokerLeads.unshift(lead);
    db.save();
    emitAudit(req, 'broker.lead_created', lead.id, `Added referral lead "${clientName}" (PKR ${dealValuePkr.toLocaleString()}).`);
    res.status(201).json({ lead });
  });

  app.get('/api/legal', (_req, res) => {
    res.json({ documents: db.get().legalDocs });
  });

  app.post('/api/legal/:id/accept', requireAuth, (req: AuthRequest, res) => {
    const doc = db.get().legalDocs.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Legal document not found.' });
    const user = req.currentUser!;
    if (!doc.acceptedBy.some((a) => a.userId === user.id)) {
      doc.acceptedBy.push({ userId: user.id, userName: user.name, acceptedAt: new Date().toISOString() });
      db.save();
      emitAudit(req, 'legal.accepted', doc.id, `${user.name} digitally accepted ${doc.title} (${doc.version}).`);
    }
    res.json({ document: doc });
  });

  app.get('/api/banks', (_req, res) => {
    res.json({ banks: db.get().bankPartners });
  });

  app.get('/api/pos', (_req, res) => {
    res.json({ devices: db.get().posDevices });
  });

  app.get('/api/promos', (_req, res) => {
    res.json({ promos: db.get().promos });
  });

  app.get('/api/wallet', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const transactions = isAdminRole(user.role)
      ? store.transactions
      : store.transactions.filter((t) => t.userId === user.id);
    res.json({
      balancePkr: user.walletBalancePkr,
      escrowHeldPkr: user.escrowHeldPkr,
      loyaltyPoints: user.loyaltyPoints,
      currency: user.preferredCurrency,
      transactions,
    });
  });

  app.post('/api/wallet/topup', requireAuth, (req: AuthRequest, res) => {
    const amountPkr = Math.round(Number(req.body?.amountPkr || 0));
    if (!Number.isFinite(amountPkr) || amountPkr < 1000 || amountPkr > 5_000_000) {
      return res.status(400).json({ error: 'Top-up amount must be between PKR 1,000 and 5,000,000.' });
    }
    const user = req.currentUser!;
    user.walletBalancePkr += amountPkr;
    const tx = {
      id: db.resetId('tx'), userId: user.id, type: 'topup' as const, amountPkr,
      reference: `TOP-${Math.floor(1000 + Math.random() * 8999)}`,
      description: 'Wallet top-up (sandbox payment confirmed)', status: 'completed' as const,
      createdAt: new Date().toISOString(),
    };
    db.get().transactions.unshift(tx);
    db.save();
    res.json({ balancePkr: user.walletBalancePkr, transaction: tx });
  });

  app.get('/api/messages/:threadId', (req, res) => {
    const threadId = sanitizeText(req.params.threadId, 80);
    res.json({ messages: db.get().messages.filter((m) => m.threadId === threadId) });
  });

  app.post('/api/messages', requireAuth, (req: AuthRequest, res) => {
    const threadId = sanitizeText(req.body?.threadId, 80);
    const body = sanitizeText(req.body?.body, 600);
    if (!threadId || !body) return res.status(400).json({ error: 'Message text is required.' });
    const user = req.currentUser!;
    const msg = {
      id: db.resetId('msg'), threadId, listingId: threadId,
      senderId: user.id, senderName: user.name, senderRole: user.role, body,
      createdAt: new Date().toISOString(),
    };
    db.get().messages.push(msg);
    db.save();
    realtimeHub.broadcast('message:created', msg, { room: threadId });
    pushNotification('all', `Message from ${user.name}`, body.slice(0, 90), 'message');
    res.status(201).json({ message: msg });
  });

  app.get('/api/notifications', (req, res) => {
    const token = getBearerToken(req);
    const session = token ? verifyToken(token) : null;
    const all = db.get().notifications;
    const filtered = session ? all.filter((n) => n.userId === 'all' || n.userId === session.sub) : all.filter((n) => n.userId === 'all');
    res.json({ notifications: filtered.slice(0, 40) });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req: AuthRequest, res) => {
    const uid = req.currentUser!.id;
    for (const n of db.get().notifications) {
      if (n.userId === 'all' || n.userId === uid) n.read = true;
    }
    db.save();
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Expanded Admin Panel APIs (RBAC Protected)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/overview', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    const store = db.get();
    const orderGmv = store.orders.reduce((s, o) => s + o.finalTotalPkr, 0);
    const bookingGmv = store.bookings.reduce((s, b) => s + b.totalPkr, 0);
    const totalGmvPkr = orderGmv + bookingGmv;
    const totalRevenuePkr =
      store.bookings.reduce((s, b) => s + b.platformFeePkr, 0) +
      store.orders.reduce((s, o) => s + o.platformFeePkr, 0);
    const activeEscrowPkr = store.bookings
      .filter((b) => b.escrowStatus === 'held')
      .reduce((s, b) => s + b.totalPkr, 0);

    const categoryBreakdown = ALLOWED_CATEGORIES.map((cat) => ({
      category: cat,
      listings: store.listings.filter((l) => l.category === cat).length,
      bookings:
        store.bookings.filter((b) => b.category === cat).length +
        store.orders.filter((o) => o.items.some((i) => i.category === cat)).length,
    }));

    const monthlyTrend = [
      { month: 'Aug', gmvK: 1420, users: 190 },
      { month: 'Sep', gmvK: 2150, users: 312 },
      { month: 'Oct', gmvK: 2980, users: 465 },
      { month: 'Nov', gmvK: 4110, users: 640 },
      { month: 'Dec', gmvK: 5280, users: 842 },
      { month: 'Jan', gmvK: Math.round(5280 + totalGmvPkr / 1000), users: 842 + store.users.length },
    ];

    res.json({
      kpis: {
        totalUsers: store.users.length,
        totalListings: store.listings.length,
        pendingListings: store.listings.filter((l) => l.status === 'pending').length,
        totalBookings: store.bookings.length + store.orders.length,
        totalGmvPkr,
        totalRevenuePkr,
        activeEscrowPkr,
        bankPartners: store.bankPartners.filter((b) => b.active).length,
        onlinePosDevices: store.posDevices.filter((p) => p.status === 'online').length,
        wsConnections: realtimeHub.getOnlineCount(),
        uptimeSeconds: Math.floor((Date.now() - STARTED_AT) / 1000),
      },
      categoryBreakdown,
      monthlyTrend,
      settings: store.settings,
    });
  });

  app.get('/api/admin/users', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({ users: db.get().users.map(toPublicUser) });
  });

  app.patch('/api/admin/users/:id', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const target = db.get().users.find((u) => u.id === req.params.id);
    if (!target) return res.status(404).json({ error: 'User not found.' });
    if (req.body?.status === 'active' || req.body?.status === 'suspended') target.status = req.body.status;
    if (typeof req.body?.role === 'string' && (req.currentUser!.role === 'super_admin' || req.body.role !== 'super_admin')) {
      target.role = req.body.role as RoleKey;
    }
    if (typeof req.body?.govIdVerified === 'boolean') {
      target.verification.govIdVerified = req.body.govIdVerified;
      target.verification.trustScore = computeTrustScore(target.verification);
    }
    db.save();
    emitAudit(req, 'admin.user_updated', target.id, `Updated ${target.email} (${target.role}, ${target.status}).`);
    res.json({ user: toPublicUser(target) });
  });

  app.get('/api/admin/roles', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({ roles: db.get().roles });
  });

  app.patch('/api/admin/roles/:key', requireRoles(['super_admin']), (req: AuthRequest, res) => {
    const role = db.get().roles.find((r) => r.key === req.params.key);
    if (!role) return res.status(404).json({ error: 'Role not found.' });
    if (req.body?.permissions && typeof req.body.permissions === 'object') {
      for (const k of Object.keys(role.permissions) as Array<keyof typeof role.permissions>) {
        if (typeof req.body.permissions[k] === 'boolean') role.permissions[k] = req.body.permissions[k];
      }
    }
    db.save();
    emitAudit(req, 'admin.role_updated', role.key, `Updated permissions for ${role.label}.`);
    res.json({ role });
  });

  app.post('/api/admin/banks', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const name = sanitizeText(req.body?.name, 60);
    const shortCode = sanitizeText(req.body?.shortCode, 8).toUpperCase();
    const offerTitle = sanitizeText(req.body?.offerTitle, 100);
    if (!name || !shortCode || !offerTitle) return res.status(400).json({ error: 'Bank name, code, and offer title required.' });
    const bank = {
      id: db.resetId('bank'),
      name,
      shortCode,
      country: sanitizeText(req.body?.country, 40) || 'Global',
      accentColor: '#0284c7',
      cardNetworks: ['Visa', 'Mastercard'],
      offerTitle,
      discountPercent: Math.min(50, Math.max(0, Number(req.body?.discountPercent || 0))),
      cashbackPercent: Math.min(25, Math.max(0, Number(req.body?.cashbackPercent || 0))),
      minSpendPkr: Math.max(0, Number(req.body?.minSpendPkr || 1000)),
      maxDiscountPkr: Math.max(500, Number(req.body?.maxDiscountPkr || 5000)),
      eligibleCategories: Array.isArray(req.body?.eligibleCategories) && req.body.eligibleCategories.length
        ? req.body.eligibleCategories
        : ALLOWED_CATEGORIES,
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    };
    db.get().bankPartners.push(bank);
    db.save();
    realtimeHub.broadcast('bank:updated', bank);
    emitAudit(req, 'admin.bank_added', bank.id, `Added partner bank ${name} (${bank.discountPercent}% off).`);
    res.status(201).json({ bank });
  });

  app.patch('/api/admin/banks/:id', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const bank = db.get().bankPartners.find((b) => b.id === req.params.id);
    if (!bank) return res.status(404).json({ error: 'Bank not found.' });
    if (typeof req.body?.active === 'boolean') bank.active = req.body.active;
    if (typeof req.body?.discountPercent === 'number') bank.discountPercent = Math.min(50, Math.max(0, req.body.discountPercent));
    db.save();
    realtimeHub.broadcast('bank:updated', bank);
    res.json({ bank });
  });

  app.post('/api/admin/pos', requireRoles(['super_admin', 'admin', 'vendor']), (req: AuthRequest, res) => {
    const storeName = sanitizeText(req.body?.storeName, 80);
    const terminalSerial = sanitizeText(req.body?.terminalSerial, 40).toUpperCase();
    if (!storeName || !terminalSerial) return res.status(400).json({ error: 'Store name and serial required.' });
    const now = new Date().toISOString();
    const device = {
      id: db.resetId('pos'),
      storeName,
      vendorId: req.currentUser!.id,
      terminalSerial,
      model: sanitizeText(req.body?.model, 60) || 'PAX A920 Smart POS',
      provider: sanitizeText(req.body?.provider, 60) || 'Acquirer SDK (Sandbox)',
      country: sanitizeText(req.body?.country, 40) || 'Pakistan',
      city: sanitizeText(req.body?.city, 40) || 'Karachi',
      status: 'online' as const,
      supportsQr: true,
      supportsContactless: true,
      totalVolumePkr: 0,
      transactionCount: 0,
      lastHeartbeatAt: now,
      createdAt: now,
    };
    db.get().posDevices.unshift(device);
    db.save();
    realtimeHub.broadcast('pos:updated', device);
    emitAudit(req, 'pos.registered', device.id, `Registered POS terminal ${terminalSerial} for ${storeName}.`);
    res.status(201).json({ device });
  });

  app.patch('/api/admin/pos/:id', requireRoles(['super_admin', 'admin', 'vendor']), (req: AuthRequest, res) => {
    const device = db.get().posDevices.find((p) => p.id === req.params.id);
    if (!device) return res.status(404).json({ error: 'Device not found.' });
    if (['online', 'offline', 'maintenance'].includes(req.body?.status)) device.status = req.body.status;
    device.lastHeartbeatAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('pos:updated', device);
    res.json({ device });
  });

  app.post('/api/admin/promos', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const code = sanitizeText(req.body?.code, 20).toUpperCase();
    const title = sanitizeText(req.body?.title, 80);
    if (!code || !title) return res.status(400).json({ error: 'Code and title required.' });
    const promo = {
      id: db.resetId('prm'),
      code,
      title,
      discountPercent: Math.min(50, Math.max(1, Number(req.body?.discountPercent || 10))),
      maxDiscountPkr: Math.max(200, Number(req.body?.maxDiscountPkr || 3000)),
      minSpendPkr: Math.max(0, Number(req.body?.minSpendPkr || 500)),
      eligibleCategories: ALLOWED_CATEGORIES,
      redemptions: 0,
      maxRedemptions: 500,
      active: true,
      validUntil: '2027-12-31',
    };
    db.get().promos.unshift(promo);
    db.save();
    emitAudit(req, 'promo.created', promo.id, `Created promo code ${code} (${promo.discountPercent}% off).`);
    res.status(201).json({ promo });
  });

  app.get('/api/admin/audit-logs', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({ auditLogs: db.get().auditLogs });
  });

  app.get('/api/admin/settings', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({ settings: db.get().settings });
  });

  app.patch('/api/admin/settings', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const s = db.get().settings;
    if (typeof req.body?.tagline === 'string') s.tagline = sanitizeText(req.body.tagline, 100) || s.tagline;
    if (typeof req.body?.commissionPercent === 'number') s.commissionPercent = Math.min(25, Math.max(0, req.body.commissionPercent));
    if (typeof req.body?.brokerDefaultPercent === 'number') s.brokerDefaultPercent = Math.min(20, Math.max(0, req.body.brokerDefaultPercent));
    if (typeof req.body?.escrowHoldHours === 'number') s.escrowHoldHours = Math.min(168, Math.max(12, Math.round(req.body.escrowHoldHours)));
    if (typeof req.body?.tryBeforeBuyDays === 'number') s.tryBeforeBuyDays = Math.min(30, Math.max(1, Math.round(req.body.tryBeforeBuyDays)));
    if (typeof req.body?.maintenanceMode === 'boolean') s.maintenanceMode = req.body.maintenanceMode;
    if (typeof req.body?.microRentalEnabled === 'boolean') s.microRentalEnabled = req.body.microRentalEnabled;
    s.updatedAt = new Date().toISOString();
    db.save();
    realtimeHub.broadcast('config:updated', s);
    emitAudit(req, 'admin.settings_updated', 'settings', `Updated commission ${s.commissionPercent}%, broker ${s.brokerDefaultPercent}%.`);
    res.json({ settings: s });
  });

  app.get('/api/admin/integrations', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({
      integrations: [
        { id: 'int-node', name: 'Node.js Express + WebSocket Hub', layer: 'Live Runtime', status: 'Active', detail: `Serving 525+ catalog items & /ws (${realtimeHub.getOnlineCount()} connected).` },
        { id: 'int-laravel', name: 'Laravel 11 Core API & Migrations', layer: 'Dual-Backend Source', status: 'Source Ready', detail: 'PostgreSQL migrations & Sanctum RBAC scaffolded under /backend-laravel/ (PHP not installed in preview).' },
        { id: 'int-banks', name: 'Multi-Bank Partner Offer Engine', layer: 'Unified Payments', status: 'Active (Sandbox)', detail: `${db.get().bankPartners.length} bank partners configured; live bank settlement requires partner API keys.` },
        { id: 'int-pos', name: 'Store POS Device Registry', layer: 'Hardware Integration', status: 'Active (Sandbox)', detail: `${db.get().posDevices.length} compatible terminals registered; physical acquirer SDKs require merchant keys.` },
        { id: 'int-pharmacy', name: 'Pharmacy Rx Compliance Flow', layer: 'Health Safety', status: 'Enforced (Manual)', detail: 'Rx-flagged medicines require pharmacist approval & legal policy acceptance prior to live dispatch.' },
        { id: 'int-gps', name: 'Maps, GPS & Live Routing', layer: 'Geospatial', status: 'Approximate Pins', detail: 'Privacy-safe district pins live; live turn-by-turn routing requires Google Maps / Mapbox key.' },
        { id: 'int-media', name: 'Unique Image Registry & QA Engine', layer: 'Media Reliability', status: 'Active', detail: `${db.get().imageAssets.length} unique registered assets served with immutable ETag caching & duplicate blocking.` },
        { id: 'int-pdf', name: 'Vector Blueprint PDF', layer: 'Documentation', status: fs.existsSync(path.join(DOCS_DIR, 'RentKr_Architecture_Blueprint.pdf')) ? 'Active' : 'Missing', detail: 'Downloadable at /api/docs/pdf.' },
      ],
    });
  });

  // ---------------------------------------------------------------------------
  // Admin Image QA, Duplicate Detection & Isolated Replacement APIs
  // ---------------------------------------------------------------------------
  app.get('/api/admin/images', requireRoles(['super_admin', 'admin', 'moderator']), (req, res) => {
    const store = db.get();
    const entityType = sanitizeText(req.query.entityType, 24);
    const category = sanitizeText(req.query.category, 30);
    const status = sanitizeText(req.query.status, 24);
    const q = sanitizeText(req.query.q, 80).toLowerCase();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 24)));

    const filtered = store.imageAssets.filter((a) => {
      if (entityType && entityType !== 'all' && a.entityType !== entityType) return false;
      if (category && category !== 'all' && a.category !== category) return false;
      if (status && status !== 'all' && a.status !== status) return false;
      if (q) {
        const hay = `${a.id} ${a.entityId} ${a.title} ${a.url} ${a.category} ${a.subcategory || ''} ${a.paletteSignature}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    res.json({
      assets: filtered.slice(offset, offset + limit),
      total,
      page,
      limit,
      totalPages,
    });
  });

  app.get('/api/admin/images/audit', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    const report = runImageAudit(db.get());
    db.save();
    res.json({ report });
  });

  app.patch('/api/admin/images/:assetId', requireRoles(['super_admin', 'admin', 'moderator']), (req: AuthRequest, res) => {
    const store = db.get();
    const asset = store.imageAssets.find((a) => a.id === req.params.assetId);
    if (!asset) return res.status(404).json({ error: 'Image asset not found.' });

    const newUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const newAlt = typeof req.body?.altText === 'string' ? sanitizeText(req.body.altText, 240) : '';

    if (newUrl) {
      const check = validateCandidateImageUrl(newUrl, store, asset.id);
      if (!check.valid) {
        return res.status(409).json({ error: check.error || 'Duplicate or invalid image URL rejected.' });
      }
      asset.url = newUrl;
      asset.sourceType = newUrl.startsWith('/api/media/')
        ? 'generated_studio_svg'
        : newUrl.startsWith('/')
          ? 'local_raster'
          : 'external_https';
      asset.format = newUrl.toLowerCase().endsWith('.svg')
        ? 'svg'
        : newUrl.toLowerCase().includes('.webp')
          ? 'webp'
          : newUrl.toLowerCase().includes('.png')
            ? 'png'
            : 'jpg';
      asset.contentHash = asset.sourceType === 'generated_studio_svg'
        ? computeContentHash(renderStudioAssetSvg(asset))
        : computeContentHash(`replaced:${asset.id}:${newUrl}`);
      asset.status = 'verified';
    }
    if (newAlt) {
      asset.altText = newAlt;
    }
    const now = new Date().toISOString();
    asset.lastValidatedAt = now;
    asset.updatedAt = now;

    // Isolated sync: only update the single linked entity
    if (asset.entityType === 'listing') {
      const linked = store.listings.find((l) => l.id === asset.entityId);
      if (linked) {
        linked.image = asset.url;
        if (newAlt) linked.imageAlt = newAlt;
        linked.updatedAt = now;
        realtimeHub.broadcast('listing:updated', linked);
      }
    }

    db.save();
    emitAudit(req, 'image.replaced', asset.id, `Updated image asset for "${asset.title}" (${asset.entityId}) without affecting other items.`);
    res.json({ asset });
  });

  app.post('/api/admin/images/repair', requireRoles(['super_admin', 'admin', 'moderator']), (req: AuthRequest, res) => {
    const store = db.get();
    let repaired = 0;
    const seenUrls = new Set<string>();

    for (const listing of store.listings) {
      const existing = store.imageAssets.find((a) => a.entityType === 'listing' && a.entityId === listing.id);
      const isBad = !existing || !isValidImageUrl(existing.url) || seenUrls.has(existing.url.trim().toLowerCase());
      if (isBad) {
        const { asset } = createListingImageAsset(listing);
        if (existing) {
          const idx = store.imageAssets.findIndex((a) => a.id === existing.id);
          if (idx >= 0) store.imageAssets[idx] = asset;
        } else {
          store.imageAssets.push(asset);
        }
        seenUrls.add(asset.url.trim().toLowerCase());
        repaired++;
      } else {
        seenUrls.add(existing.url.trim().toLowerCase());
      }
    }

    const report = runImageAudit(store);
    db.save();
    emitAudit(req, 'image.audit_repaired', 'imageAssets', `Repaired ${repaired} missing/duplicate asset(s). Uniqueness score: ${report.uniquenessScorePercent}%.`);
    res.json({ repaired, report });
  });

  // ---------------------------------------------------------------------------
  // v4 Modules: Country Pricing/FX, Deals, Live Tracking, Finance, Reviews, Support & Fraud
  // ---------------------------------------------------------------------------
  mountV4Routes(app, {
    requireAuth,
    requireRoles,
    emitAudit,
    pushNotification,
    allowedCategories: ALLOWED_CATEGORIES,
    allowedCurrencies: ALLOWED_CURRENCIES,
    isAdminRole,
  });

  // ---------------------------------------------------------------------------
  // Modular Monolith v1 Gateway: 13 Dedicated Verticals & Architecture API
  // ---------------------------------------------------------------------------
  mountV1Routes(app, {
    requireAuth,
    allowedCategories: ALLOWED_CATEGORIES,
  });

  // ---------------------------------------------------------------------------
  // Documentation Hub & PDF Download (Strict Allowlist)
  // ---------------------------------------------------------------------------
  const DOC_ALLOWLIST = new Set([
    '01-executive-blueprint.md',
    '02-system-architecture.md',
    '03-database-and-api-spec.md',
    '04-ui-ux-cross-platform-spec.md',
    '05-security-testing-deployment.md',
    'diagrams/system-architecture.svg',
    'diagrams/er-diagram.svg',
    'diagrams/api-flow.svg',
    'diagrams/user-journey.svg',
  ]);

  app.get('/api/docs/manifest', (_req, res) => {
    const pdfPath = path.join(DOCS_DIR, 'RentKr_Architecture_Blueprint.pdf');
    const pdfExists = fs.existsSync(pdfPath);
    const pdfSizeKb = pdfExists ? Math.round(fs.statSync(pdfPath).size / 1024) : 0;
    const files = Array.from(DOC_ALLOWLIST).map((rel) => {
      const full = path.resolve(DOCS_DIR, rel);
      const exists = full.startsWith(DOCS_DIR + path.sep) && fs.existsSync(full);
      return {
        name: rel,
        type: rel.endsWith('.svg') ? 'svg' : 'markdown',
        exists,
        sizeKb: exists ? Math.max(1, Math.round(fs.statSync(full).size / 1024)) : 0,
      };
    });
    res.json({ files, pdf: { exists: pdfExists, sizeKb: pdfSizeKb, url: '/api/docs/pdf' } });
  });

  app.get('/api/docs/file', (req, res) => {
    const rel = String(req.query.name || '').trim();
    if (!DOC_ALLOWLIST.has(rel)) return res.status(404).json({ error: 'Documentation file not found.' });
    const resolved = path.resolve(DOCS_DIR, rel);
    if (!resolved.startsWith(DOCS_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'Documentation file unavailable.' });
    }
    res.json({ name: rel, content: fs.readFileSync(resolved, 'utf8') });
  });

  app.get('/api/docs/pdf', (_req, res) => {
    const pdfPath = path.resolve(DOCS_DIR, 'RentKr_Architecture_Blueprint.pdf');
    if (!pdfPath.startsWith(DOCS_DIR + path.sep) || !fs.existsSync(pdfPath)) {
      return res.status(404).json({ error: 'PDF blueprint not yet generated.' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="RentKr_Architecture_Blueprint.pdf"');
    return res.sendFile(pdfPath);
  });

  // ---------------------------------------------------------------------------
  // Vite / Production Static Mount
  // ---------------------------------------------------------------------------
  const server = http.createServer(app);
  realtimeHub.attach(server);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api|\/ws).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, HOST, () => {
    console.log(`[Rent Kr] Super App listening on http://${HOST}:${PORT} (${db.get().listings.length} catalog items ready)`);
  });
}

createApp().catch((err) => {
  console.error('[Rent Kr] Failed to start server:', err);
  process.exit(1);
});
