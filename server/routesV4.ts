import crypto from 'node:crypto';
import type { Express, NextFunction, Request, Response } from 'express';
import {
  convertFromPkr,
  detectCountryFromHeaders,
  getCountryProfile,
  refreshFxRates,
} from './currency.ts';
import { KNOWLEDGE_BASE, runHelpAssistant } from './knowledgeBase.ts';
import { db } from './store.ts';
import { sanitizeText } from './auth.ts';
import { realtimeHub } from './ws.ts';
import type {
  CategoryKey,
  CurrencyCode,
  DealRecord,
  RoleKey,
  SupportTicketRecord,
  UserRecord,
  WithdrawalRequestRecord,
} from './types.ts';

interface AuthRequest extends Request {
  currentUser?: UserRecord;
}

export interface V4RouteDeps {
  requireAuth: (req: AuthRequest, res: Response, next: NextFunction) => void;
  requireRoles: (roles: RoleKey[]) => (req: AuthRequest, res: Response, next: NextFunction) => void;
  emitAudit: (req: AuthRequest, action: string, resource: string, detail: string) => unknown;
  pushNotification: (
    userId: string,
    title: string,
    message: string,
    category: 'booking' | 'message' | 'security' | 'system' | 'dispute' | 'payment' | 'delivery'
  ) => unknown;
  allowedCategories: CategoryKey[];
  allowedCurrencies: CurrencyCode[];
  isAdminRole: (role?: RoleKey) => boolean;
}

function recordFraudAlert(
  actor: UserRecord,
  severity: 'low' | 'medium' | 'high',
  code: string,
  detail: string
) {
  const alert = {
    id: db.resetId('frd'),
    severity,
    code,
    actorId: actor.id,
    actorName: actor.name,
    detail,
    status: 'open' as const,
    createdAt: new Date().toISOString(),
  };
  db.get().fraudAlerts.unshift(alert);
  if (db.get().fraudAlerts.length > 200) db.get().fraudAlerts.length = 200;
  realtimeHub.broadcast('audit:created', alert, { adminOnly: true });
}

export function mountV4Routes(app: Express, deps: V4RouteDeps) {
  const {
    requireAuth,
    requireRoles,
    emitAudit,
    pushNotification,
    allowedCategories,
    allowedCurrencies,
    isAdminRole,
  } = deps;

  // ---------------------------------------------------------------------------
  // 1. Country Detection, Live FX Rates & Admin Country Pricing Management
  // ---------------------------------------------------------------------------
  app.get('/api/geo/detect', (req, res) => {
    const store = db.get();
    const detected = detectCountryFromHeaders(req, store.countryProfiles);
    res.json({
      ...detected,
      fxState: store.fxState,
      availableCountries: store.countryProfiles.filter((c) => c.active),
    });
  });

  app.get('/api/pricing/rates', async (_req, res) => {
    const store = db.get();
    const refreshed = await refreshFxRates(store.fxState, false);
    if (refreshed !== store.fxState) {
      store.fxState = refreshed;
      db.save();
    }
    res.json({
      fxState: store.fxState,
      countries: store.countryProfiles,
    });
  });

  app.post('/api/pricing/rates/refresh', requireRoles(['super_admin', 'admin']), async (req: AuthRequest, res) => {
    const store = db.get();
    store.fxState = await refreshFxRates(store.fxState, true);
    db.save();
    emitAudit(req, 'fx.refreshed', 'fxState', `FX rates refreshed (${store.fxState.source}).`);
    res.json({ fxState: store.fxState });
  });

  app.patch('/api/admin/countries/:code', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const code = String(req.params.code || '').toUpperCase();
    const profile = store.countryProfiles.find((c) => c.code === code);
    if (!profile) return res.status(404).json({ error: 'Country profile not found.' });
    if (typeof req.body?.taxPercent === 'number') {
      profile.taxPercent = Math.min(40, Math.max(0, Number(req.body.taxPercent.toFixed(2))));
    }
    if (typeof req.body?.serviceFeePercent === 'number') {
      profile.serviceFeePercent = Math.min(25, Math.max(0, Number(req.body.serviceFeePercent.toFixed(2))));
    }
    if (typeof req.body?.deliveryBasePkr === 'number') {
      profile.deliveryBasePkr = Math.max(0, Math.round(req.body.deliveryBasePkr));
    }
    if (typeof req.body?.priceMultiplier === 'number') {
      profile.priceMultiplier = Math.min(3, Math.max(0.5, Number(req.body.priceMultiplier.toFixed(2))));
    }
    if (typeof req.body?.active === 'boolean') {
      profile.active = req.body.active;
    }
    db.save();
    emitAudit(req, 'country.updated', profile.code, `Updated ${profile.name} (${profile.taxName} ${profile.taxPercent}%, fee ${profile.serviceFeePercent}%).`);
    res.json({ country: profile });
  });

  // ---------------------------------------------------------------------------
  // 2. Deals, Offers & Rewards Management
  // ---------------------------------------------------------------------------
  app.get('/api/deals', (req, res) => {
    const store = db.get();
    const country = sanitizeText(req.query.country, 8).toUpperCase();
    const includeInactive = req.query.includeInactive === 'true';
    const now = Date.now();
    const deals = store.deals.filter((d) => {
      if (!includeInactive && !d.active) return false;
      if (!includeInactive && new Date(d.validUntil).getTime() < now) return false;
      if (country && country !== 'ALL' && !d.applicableCountries.includes('ALL') && !d.applicableCountries.includes(country)) {
        return false;
      }
      return true;
    });
    res.json({ deals });
  });

  app.post('/api/deals', requireRoles(['vendor', 'broker', 'admin', 'super_admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const code = sanitizeText(req.body?.code, 24).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const title = sanitizeText(req.body?.title, 100);
    const description = sanitizeText(req.body?.description, 280) || 'Verified promotional offer on Rent Kr.';
    const allowedTypes: DealRecord['type'][] = [
      'daily', 'weekly', 'seasonal', 'country', 'corporate', 'first_time', 'referral', 'membership', 'provider',
    ];
    const type: DealRecord['type'] = allowedTypes.includes(req.body?.type) ? req.body.type : 'provider';
    const discountPercent = Math.min(60, Math.max(1, Number(req.body?.discountPercent || 10)));
    const maxDiscountPkr = Math.max(200, Math.round(Number(req.body?.maxDiscountPkr || 10000)));
    const minSpendPkr = Math.max(0, Math.round(Number(req.body?.minSpendPkr || 500)));
    const validUntil = sanitizeText(req.body?.validUntil, 40) || '2027-12-31T23:59:59.000Z';
    const restrictions = sanitizeText(req.body?.restrictions, 200) || 'Valid on eligible Rent Kr categories.';

    if (!code || !title) {
      return res.status(400).json({ error: 'Deal code and title are required.' });
    }
    if (store.deals.some((d) => d.code.toUpperCase() === code)) {
      return res.status(409).json({ error: `Deal code ${code} already exists.` });
    }

    const categories: CategoryKey[] =
      Array.isArray(req.body?.eligibleCategories) && req.body.eligibleCategories.length
        ? req.body.eligibleCategories.filter((c: string) => allowedCategories.includes(c as CategoryKey))
        : [...allowedCategories];
    const countries: string[] =
      Array.isArray(req.body?.applicableCountries) && req.body.applicableCountries.length
        ? req.body.applicableCountries.map((c: string) => String(c).toUpperCase().slice(0, 4))
        : ['ALL'];

    const now = new Date().toISOString();
    const deal: DealRecord = {
      id: db.resetId('deal'),
      code,
      title,
      description,
      type,
      discountPercent,
      maxDiscountPkr,
      minSpendPkr,
      eligibleCategories: categories,
      applicableCountries: countries,
      startsAt: now,
      validUntil,
      restrictions,
      createdById: user.id,
      createdByName: user.name,
      redemptions: 0,
      maxRedemptions: Math.max(10, Math.round(Number(req.body?.maxRedemptions || 500))),
      active: true,
      createdAt: now,
    };
    store.deals.unshift(deal);
    db.save();
    realtimeHub.broadcast('listing:updated', { dealId: deal.id });
    emitAudit(req, 'deal.created', deal.id, `Created deal ${deal.code} (${deal.discountPercent}% off, ${deal.type}).`);
    res.status(201).json({ deal });
  });

  app.patch('/api/deals/:id', requireRoles(['vendor', 'broker', 'admin', 'super_admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const deal = store.deals.find((d) => d.id === req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found.' });
    if (!isAdminRole(req.currentUser!.role) && deal.createdById !== req.currentUser!.id) {
      return res.status(403).json({ error: 'Not authorized to modify this deal.' });
    }
    if (typeof req.body?.active === 'boolean') deal.active = req.body.active;
    if (typeof req.body?.discountPercent === 'number') {
      deal.discountPercent = Math.min(60, Math.max(1, req.body.discountPercent));
    }
    if (typeof req.body?.validUntil === 'string' && req.body.validUntil.trim()) {
      deal.validUntil = sanitizeText(req.body.validUntil, 40);
    }
    db.save();
    emitAudit(req, 'deal.updated', deal.id, `Updated deal ${deal.code} (active: ${deal.active}).`);
    res.json({ deal });
  });

  app.delete('/api/deals/:id', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const idx = store.deals.findIndex((d) => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Deal not found.' });
    const [removed] = store.deals.splice(idx, 1);
    db.save();
    emitAudit(req, 'deal.deleted', removed.id, `Removed deal ${removed.code}.`);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // 3. Live Tracking (Consent-Gated, Transparent Demo Flag)
  // ---------------------------------------------------------------------------
  app.get('/api/tracking', (_req, res) => {
    const store = db.get();
    res.json({
      sessions: store.trackingSessions,
      externalRoutingConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
      notice: process.env.GOOGLE_MAPS_API_KEY?.trim()
        ? 'Live routing connected.'
        : 'Interactive coordinate map in demo mode — live GPS sharing uses browser geolocation consent when enabled.',
    });
  });

  app.post('/api/tracking/:jobId/consent', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const session = store.trackingSessions.find((t) => t.jobId === req.params.jobId || t.id === req.params.jobId);
    if (!session) return res.status(404).json({ error: 'Tracking session not found.' });
    const user = req.currentUser!;
    if (!isAdminRole(user.role) && user.role !== 'driver' && user.role !== 'worker' && session.customerId !== user.id) {
      return res.status(403).json({ error: 'Not authorized to change tracking consent for this job.' });
    }
    const granted = Boolean(req.body?.consentGranted);
    session.consentGranted = granted;
    session.routeStatus = granted ? 'active' : 'paused';
    session.updatedAt = new Date().toISOString();
    session.history.unshift({
      lat: session.currentLat,
      lng: session.currentLng,
      speedKmh: 0,
      note: granted
        ? `Location-sharing consent enabled by ${user.name}.`
        : `Location-sharing consent paused by ${user.name}.`,
      source: 'manual_demo_update',
      timestamp: session.updatedAt,
    });
    if (session.history.length > 40) session.history.length = 40;
    db.save();
    realtimeHub.broadcast('dispatch:updated', session);
    emitAudit(req, 'tracking.consent', session.id, `Consent set to ${granted} on ${session.jobNumber}.`);
    res.json({ session });
  });

  app.post('/api/tracking/:jobId/ping', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const session = store.trackingSessions.find((t) => t.jobId === req.params.jobId || t.id === req.params.jobId);
    if (!session) return res.status(404).json({ error: 'Tracking session not found.' });
    if (!session.consentGranted) {
      return res.status(403).json({ error: 'Location-sharing consent must be enabled before sending coordinates.' });
    }
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ error: 'Valid latitude (-90..90) and longitude (-180..180) required.' });
    }
    const isRealGps = req.body?.source === 'gps_consent';
    session.currentLat = Number(lat.toFixed(5));
    session.currentLng = Number(lng.toFixed(5));
    session.isDemoSimulation = !isRealGps;
    session.progressPercent = Math.min(100, Math.max(0, Number(req.body?.progressPercent ?? Math.min(100, session.progressPercent + 12))));
    session.etaMinutes = session.progressPercent >= 100 ? 0 : Math.max(2, Math.round((100 - session.progressPercent) * 0.32));
    session.routeStatus = session.progressPercent >= 100 ? 'arrived' : 'active';
    const note = sanitizeText(req.body?.note, 140) || (isRealGps ? 'Live GPS coordinate update' : 'Manual route progress demo ping');
    const ts = new Date().toISOString();
    session.updatedAt = ts;
    session.history.unshift({
      lat: session.currentLat,
      lng: session.currentLng,
      speedKmh: Math.max(0, Math.min(180, Number(req.body?.speedKmh || 38))),
      note,
      source: isRealGps ? 'gps_consent' : 'manual_demo_update',
      timestamp: ts,
    });
    if (session.history.length > 40) session.history.length = 40;
    db.save();
    realtimeHub.broadcast('dispatch:updated', session);
    if (session.routeStatus === 'arrived') {
      pushNotification(session.customerId, `Arrival update: ${session.jobNumber}`, `${session.assigneeName} has arrived at ${session.dropoff}.`, 'delivery');
    }
    res.json({ session });
  });

  // ---------------------------------------------------------------------------
  // 4. Financial Management, Refunds, Withdrawals & Locked-Currency Invoices
  // ---------------------------------------------------------------------------
  app.get('/api/finance/summary', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const staff = isAdminRole(user.role);

    const visibleTx = staff ? store.transactions : store.transactions.filter((t) => t.userId === user.id);
    const visibleBookings = staff
      ? store.bookings
      : store.bookings.filter((b) => b.customerId === user.id || b.vendorId === user.id);
    const visibleOrders = staff
      ? store.orders
      : store.orders.filter((o) => o.customerId === user.id);
    const visibleWithdrawals = staff
      ? store.withdrawals
      : store.withdrawals.filter((w) => w.userId === user.id);

    const completedRevenuePkr =
      visibleBookings.filter((b) => b.status === 'completed').reduce((s, b) => s + b.subtotalPkr, 0) +
      visibleOrders.reduce((s, o) => s + o.subtotalPkr, 0);
    const platformCommissionsPkr =
      visibleBookings.reduce((s, b) => s + b.platformFeePkr, 0) +
      visibleOrders.reduce((s, o) => s + o.platformFeePkr, 0);
    const depositsHeldPkr = visibleBookings
      .filter((b) => b.escrowStatus === 'held')
      .reduce((s, b) => s + b.depositPkr, 0);
    const refundsTotalPkr = visibleTx
      .filter((t) => t.type === 'refund' && t.status === 'completed')
      .reduce((s, t) => s + t.amountPkr, 0);
    const pendingWithdrawalsPkr = visibleWithdrawals
      .filter((w) => w.status === 'pending' || w.status === 'approved')
      .reduce((s, w) => s + w.amountPkr, 0);

    // Country-wise revenue aggregation
    const byCountry: Record<string, { countryCode: string; currency: CurrencyCode; count: number; volumePkr: number; taxPkr: number }> = {};
    for (const b of visibleBookings) {
      const code = b.lockedCountryCode || 'PK';
      if (!byCountry[code]) {
        const p = getCountryProfile(code, store.countryProfiles);
        byCountry[code] = { countryCode: p.code, currency: b.lockedCurrency || p.currency, count: 0, volumePkr: 0, taxPkr: 0 };
      }
      byCountry[code].count += 1;
      byCountry[code].volumePkr += b.totalPkr;
      byCountry[code].taxPkr += b.lockedTaxAmountPkr || 0;
    }
    for (const o of visibleOrders) {
      const code = o.lockedCountryCode || 'PK';
      if (!byCountry[code]) {
        const p = getCountryProfile(code, store.countryProfiles);
        byCountry[code] = { countryCode: p.code, currency: o.lockedCurrency || p.currency, count: 0, volumePkr: 0, taxPkr: 0 };
      }
      byCountry[code].count += 1;
      byCountry[code].volumePkr += o.finalTotalPkr;
      byCountry[code].taxPkr += o.taxAmountPkr || 0;
    }

    res.json({
      verifiedAvailablePkr: user.walletBalancePkr,
      pendingEscrowPkr: user.escrowHeldPkr,
      completedRevenuePkr,
      platformCommissionsPkr,
      depositsHeldPkr,
      refundsTotalPkr,
      pendingWithdrawalsPkr,
      fxState: store.fxState,
      gatewayMode: 'sandbox_verified_ledger',
      byCountry: Object.values(byCountry),
      withdrawals: visibleWithdrawals,
      transactions: visibleTx.slice(0, 60),
      bookings: visibleBookings.slice(0, 30),
      orders: visibleOrders.slice(0, 30),
    });
  });

  app.post('/api/finance/withdrawals', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const amountPkr = Math.round(Number(req.body?.amountPkr || 0));
    const currency: CurrencyCode = allowedCurrencies.includes(req.body?.currency)
      ? req.body.currency
      : user.preferredCurrency;
    const payoutMethod: WithdrawalRequestRecord['payoutMethod'] =
      ['bank_transfer', 'mobile_wallet', 'stripe_connect'].includes(req.body?.payoutMethod)
        ? req.body.payoutMethod
        : 'bank_transfer';
    const rawMask = sanitizeText(req.body?.accountMask, 32);
    const accountMask = rawMask ? rawMask.replace(/\d(?=\d{4})/g, '•') : '•••• 0000';

    if (!Number.isFinite(amountPkr) || amountPkr < 1000) {
      return res.status(400).json({ error: 'Minimum withdrawal request is PKR 1,000.' });
    }
    if (amountPkr > user.walletBalancePkr) {
      recordFraudAlert(user, 'medium', 'WITHDRAWAL_EXCEEDS_VERIFIED', `Requested PKR ${amountPkr.toLocaleString()} with only PKR ${user.walletBalancePkr.toLocaleString()} verified balance.`);
      return res.status(400).json({ error: 'Insufficient verified available funds for this withdrawal.' });
    }

    const rate = store.fxState.ratesFromPkr[currency] ?? 1;
    const amountInCurrency = convertFromPkr(amountPkr, currency, store.fxState.ratesFromPkr);
    const now = new Date().toISOString();

    // Deduct immediately from available balance into pending payout hold
    user.walletBalancePkr -= amountPkr;
    user.escrowHeldPkr += amountPkr;

    const reqRec: WithdrawalRequestRecord = {
      id: db.resetId('wdr'),
      requestNumber: `RKR-WDR-${Math.floor(1000 + Math.random() * 8999)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      amountPkr,
      currency,
      exchangeRateLocked: rate,
      amountInCurrency,
      payoutMethod,
      accountMask,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    store.withdrawals.unshift(reqRec);
    store.transactions.unshift({
      id: db.resetId('tx'),
      userId: user.id,
      type: 'withdrawal',
      amountPkr,
      currency,
      exchangeRateLocked: rate,
      amountInCurrency,
      reference: reqRec.requestNumber,
      description: `Withdrawal hold (${payoutMethod.replace('_', ' ')} · ${accountMask})`,
      status: 'pending',
      createdAt: now,
    });
    if (amountPkr >= 200000) {
      recordFraudAlert(user, 'medium', 'HIGH_VALUE_WITHDRAWAL', `High-value payout request ${reqRec.requestNumber} (${currency} ${amountInCurrency}).`);
    }
    db.save();
    emitAudit(req, 'withdrawal.requested', reqRec.id, `Withdrawal ${reqRec.requestNumber} for PKR ${amountPkr.toLocaleString()} (${currency} ${amountInCurrency}).`);
    res.status(201).json({ withdrawal: reqRec, balancePkr: user.walletBalancePkr });
  });

  app.patch('/api/admin/withdrawals/:id', requireRoles(['super_admin', 'admin']), (req: AuthRequest, res) => {
    const store = db.get();
    const w = store.withdrawals.find((x) => x.id === req.params.id);
    if (!w) return res.status(404).json({ error: 'Withdrawal request not found.' });
    const nextStatus = sanitizeText(req.body?.status, 20) as WithdrawalRequestRecord['status'];
    if (!['approved', 'paid', 'rejected'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    const targetUser = store.users.find((u) => u.id === w.userId);
    const prev = w.status;
    w.status = nextStatus;
    w.adminNote = sanitizeText(req.body?.adminNote, 180) || w.adminNote;
    w.updatedAt = new Date().toISOString();

    if (targetUser && prev !== 'paid' && prev !== 'rejected') {
      if (nextStatus === 'paid') {
        targetUser.escrowHeldPkr = Math.max(0, targetUser.escrowHeldPkr - w.amountPkr);
        const tx = store.transactions.find((t) => t.reference === w.requestNumber);
        if (tx) tx.status = 'completed';
      } else if (nextStatus === 'rejected') {
        targetUser.escrowHeldPkr = Math.max(0, targetUser.escrowHeldPkr - w.amountPkr);
        targetUser.walletBalancePkr += w.amountPkr;
        const tx = store.transactions.find((t) => t.reference === w.requestNumber);
        if (tx) tx.status = 'failed';
      }
    }
    db.save();
    emitAudit(req, `withdrawal.${nextStatus}`, w.id, `Withdrawal ${w.requestNumber} → ${nextStatus}.`);
    pushNotification(w.userId, `Withdrawal ${w.requestNumber}`, `Status updated to ${nextStatus.toUpperCase()}.`, 'payment');
    res.json({ withdrawal: w });
  });

  app.post('/api/finance/refunds', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const ref = sanitizeText(req.body?.reference, 40).toUpperCase();
    const reason = sanitizeText(req.body?.reason, 200) || 'Customer refund request';
    const booking = store.bookings.find((b) => b.invoiceNumber.toUpperCase() === ref);
    if (!booking) {
      return res.status(404).json({ error: 'Matching booking invoice not found.' });
    }
    if (!isAdminRole(user.role) && booking.customerId !== user.id) {
      return res.status(403).json({ error: 'Not authorized to refund this booking.' });
    }
    if (booking.escrowStatus === 'refunded') {
      return res.status(409).json({ error: 'This booking has already been refunded.' });
    }

    const customer = store.users.find((u) => u.id === booking.customerId);
    if (isAdminRole(user.role)) {
      booking.status = 'cancelled';
      booking.escrowStatus = 'refunded';
      booking.updatedAt = new Date().toISOString();
      if (customer) {
        customer.escrowHeldPkr = Math.max(0, customer.escrowHeldPkr - booking.totalPkr);
        customer.walletBalancePkr += booking.totalPkr;
      }
      store.transactions.unshift({
        id: db.resetId('tx'),
        userId: booking.customerId,
        type: 'refund',
        amountPkr: booking.totalPkr,
        currency: booking.lockedCurrency || booking.currency,
        exchangeRateLocked: booking.lockedExchangeRate || 1,
        amountInCurrency: booking.lockedFinalAmountInCurrency || booking.totalPkr,
        reference: `REF-${booking.invoiceNumber}`,
        description: `Verified refund for ${booking.invoiceNumber}: ${reason}`,
        status: 'completed',
        createdAt: new Date().toISOString(),
      });
      db.save();
      emitAudit(req, 'refund.processed', booking.id, `Refunded ${booking.invoiceNumber} in locked currency ${booking.lockedCurrency || booking.currency}.`);
      return res.json({ status: 'refunded', booking });
    }

    // Non-admin opens a tracked refund ticket
    const now = new Date().toISOString();
    const ticket: SupportTicketRecord = {
      id: db.resetId('tkt'),
      ticketNumber: `RKR-REF-${Math.floor(1000 + Math.random() * 8999)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      subject: `Refund request for ${booking.invoiceNumber}`,
      category: 'refund',
      priority: 'high',
      status: 'open',
      linkedRef: booking.invoiceNumber,
      messages: [
        { id: db.resetId('tmsg'), senderId: user.id, senderName: user.name, senderRole: user.role, body: reason, createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    };
    store.supportTickets.unshift(ticket);
    db.save();
    res.status(201).json({ status: 'ticket_opened', ticket });
  });

  app.get('/api/finance/invoice/:ref', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const ref = String(req.params.ref || '').trim().toUpperCase();

    const booking = store.bookings.find((b) => b.invoiceNumber.toUpperCase() === ref);
    if (booking) {
      if (!isAdminRole(user.role) && booking.customerId !== user.id && booking.vendorId !== user.id) {
        return res.status(403).json({ error: 'Not authorized.' });
      }
      const currency = booking.lockedCurrency || booking.currency;
      const rate = booking.lockedExchangeRate || store.fxState.ratesFromPkr[currency] || 1;
      return res.json({
        invoice: {
          type: 'booking',
          reference: booking.invoiceNumber,
          issuedAt: booking.createdAt,
          customer: booking.customerName,
          provider: booking.vendorName,
          item: booking.listingTitle,
          countryCode: booking.lockedCountryCode || 'PK',
          lockedCurrency: currency,
          lockedExchangeRate: rate,
          subtotalPkr: booking.subtotalPkr,
          depositPkr: booking.depositPkr,
          platformFeePkr: booking.platformFeePkr,
          taxPercent: booking.lockedTaxPercent ?? 0,
          taxAmountPkr: booking.lockedTaxAmountPkr ?? 0,
          bankDiscountPkr: booking.bankDiscountPkr,
          promoDiscountPkr: booking.promoDiscountPkr,
          totalPkr: booking.totalPkr,
          totalInLockedCurrency: booking.lockedFinalAmountInCurrency ?? Number((booking.totalPkr * rate).toFixed(2)),
          status: booking.status,
          escrowStatus: booking.escrowStatus,
          immutableNote: 'Amounts and exchange rate were permanently locked at transaction confirmation.',
        },
      });
    }

    const order = store.orders.find((o) => o.orderNumber.toUpperCase() === ref);
    if (order) {
      if (!isAdminRole(user.role) && order.customerId !== user.id) {
        return res.status(403).json({ error: 'Not authorized.' });
      }
      const currency = order.lockedCurrency || order.currency;
      const rate = order.lockedExchangeRate || store.fxState.ratesFromPkr[currency] || 1;
      return res.json({
        invoice: {
          type: 'order',
          reference: order.orderNumber,
          issuedAt: order.createdAt,
          customer: order.customerName,
          provider: 'Rent Kr Unified Checkout',
          items: order.items,
          countryCode: order.lockedCountryCode || 'PK',
          lockedCurrency: currency,
          lockedExchangeRate: rate,
          subtotalPkr: order.subtotalPkr,
          depositPkr: order.depositPkr,
          deliveryFeePkr: order.deliveryFeePkr,
          platformFeePkr: order.platformFeePkr,
          taxPercent: order.taxPercent ?? 0,
          taxAmountPkr: order.taxAmountPkr ?? 0,
          bankDiscountPkr: order.bankDiscountPkr,
          promoDiscountPkr: order.promoDiscountPkr,
          totalPkr: order.finalTotalPkr,
          totalInLockedCurrency: order.lockedFinalAmountInCurrency ?? Number((order.finalTotalPkr * rate).toFixed(2)),
          status: order.fulfillmentStatus,
          immutableNote: 'Amounts and exchange rate were permanently locked at transaction confirmation.',
        },
      });
    }

    return res.status(404).json({ error: 'Invoice or order not found.' });
  });

  // ---------------------------------------------------------------------------
  // 5. Verified Scores, Ratings & Provider Performance
  // ---------------------------------------------------------------------------
  app.get('/api/reviews', (req, res) => {
    const store = db.get();
    const listingId = sanitizeText(req.query.listingId, 60);
    const providerId = sanitizeText(req.query.providerId, 60);
    const includeHidden = req.query.includeHidden === 'true';
    const reviews = store.reviews.filter((r) => {
      if (!includeHidden && r.status !== 'approved') return false;
      if (listingId && r.listingId !== listingId) return false;
      if (providerId && r.providerId !== providerId) return false;
      return true;
    });
    res.json({ reviews });
  });

  app.post('/api/reviews', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const transactionRef = sanitizeText(req.body?.transactionRef, 40).toUpperCase();
    const comment = sanitizeText(req.body?.comment, 500);
    const clamp = (n: unknown) => Math.min(5, Math.max(1, Math.round(Number(n || 5))));
    const ratingQuality = clamp(req.body?.ratingQuality);
    const ratingTimeliness = clamp(req.body?.ratingTimeliness);
    const ratingCommunication = clamp(req.body?.ratingCommunication);
    const ratingOverall = Number(((ratingQuality + ratingTimeliness + ratingCommunication) / 3).toFixed(1));

    if (!transactionRef || comment.length < 5) {
      return res.status(400).json({ error: 'A completed booking/order reference and comment (5+ chars) are required.' });
    }

    const booking = store.bookings.find((b) => b.invoiceNumber.toUpperCase() === transactionRef && b.customerId === user.id);
    if (!booking) {
      recordFraudAlert(user, 'medium', 'UNVERIFIED_REVIEW_ATTEMPT', `Attempted review with invalid or unowned transaction ref: ${transactionRef}.`);
      return res.status(403).json({ error: 'Only genuine completed bookings owned by your account can be reviewed.' });
    }
    if (booking.status !== 'completed') {
      return res.status(400).json({ error: 'Reviews can only be submitted after booking completion.' });
    }
    if (store.reviews.some((r) => r.transactionRef.toUpperCase() === transactionRef && r.reviewerId === user.id)) {
      return res.status(409).json({ error: 'A verified review has already been submitted for this transaction.' });
    }

    const now = new Date().toISOString();
    const reviewId = db.resetId('rev');
    const review = {
      id: reviewId,
      listingId: booking.listingId,
      listingTitle: booking.listingTitle,
      providerId: booking.vendorId,
      providerName: booking.vendorName,
      reviewerId: user.id,
      reviewerName: user.name,
      transactionRef: booking.invoiceNumber,
      ratingOverall,
      ratingQuality,
      ratingTimeliness,
      ratingCommunication,
      comment,
      verifiedTransaction: true,
      integrityHash: crypto.createHash('sha256').update(`${reviewId}:${booking.invoiceNumber}:${user.id}:${ratingOverall}`).digest('hex').slice(0, 24),
      status: 'approved' as const,
      createdAt: now,
    };
    store.reviews.unshift(review);

    // Server-authoritative score recalculation
    const listing = store.listings.find((l) => l.id === booking.listingId);
    if (listing) {
      const lReviews = store.reviews.filter((r) => r.listingId === listing.id && r.status === 'approved');
      const avg = lReviews.reduce((s, r) => s + r.ratingOverall, 0) / Math.max(1, lReviews.length);
      listing.rating = Number(avg.toFixed(1));
      listing.reviewCount = Math.max(listing.reviewCount + 1, lReviews.length);
    }

    db.save();
    emitAudit(req, 'review.created', review.id, `Verified review (${ratingOverall}★) submitted for ${booking.invoiceNumber}.`);
    res.status(201).json({ review });
  });

  app.get('/api/providers/:id/performance', (req, res) => {
    const store = db.get();
    const providerId = String(req.params.id || '');
    const pBookings = store.bookings.filter((b) => b.vendorId === providerId);
    const pReviews = store.reviews.filter((r) => r.providerId === providerId && r.status === 'approved');
    const completed = pBookings.filter((b) => b.status === 'completed').length;
    const cancelled = pBookings.filter((b) => b.status === 'cancelled').length;
    const total = pBookings.length;

    res.json({
      providerId,
      totalBookings: total,
      completedCount: completed,
      cancelledCount: cancelled,
      completionRatePercent: total > 0 ? Math.round((completed / total) * 100) : 100,
      cancellationRatePercent: total > 0 ? Math.round((cancelled / total) * 100) : 0,
      verifiedReviewCount: pReviews.length,
      averageOverall: pReviews.length ? Number((pReviews.reduce((s, r) => s + r.ratingOverall, 0) / pReviews.length).toFixed(2)) : null,
      averageQuality: pReviews.length ? Number((pReviews.reduce((s, r) => s + r.ratingQuality, 0) / pReviews.length).toFixed(2)) : null,
      averageTimeliness: pReviews.length ? Number((pReviews.reduce((s, r) => s + r.ratingTimeliness, 0) / pReviews.length).toFixed(2)) : null,
      averageCommunication: pReviews.length ? Number((pReviews.reduce((s, r) => s + r.ratingCommunication, 0) / pReviews.length).toFixed(2)) : null,
      responseTimeIndicator: 'Not yet measured (insufficient message pairs)',
    });
  });

  app.patch('/api/admin/reviews/:id', requireRoles(['super_admin', 'admin', 'moderator']), (req: AuthRequest, res) => {
    const store = db.get();
    const review = store.reviews.find((r) => r.id === req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found.' });
    if (['approved', 'flagged', 'hidden'].includes(req.body?.status)) {
      review.status = req.body.status;
    }
    db.save();
    emitAudit(req, 'review.moderated', review.id, `Moderated review ${review.id} → ${review.status}.`);
    res.json({ review });
  });

  // ---------------------------------------------------------------------------
  // 6. Help Center, Knowledge Base, Automated Assistant & Support Tickets
  // ---------------------------------------------------------------------------
  app.get('/api/support/kb', (_req, res) => {
    res.json({ articles: KNOWLEDGE_BASE });
  });

  app.post('/api/support/assistant', (req: AuthRequest, res) => {
    const question = sanitizeText(req.body?.question, 300);
    if (!question) return res.status(400).json({ error: 'Please enter a question.' });
    const result = runHelpAssistant(question, db.get(), req.currentUser);
    res.json({
      assistantLabel: 'Rent Kr Automated Help Assistant (Rule-Based KB)',
      ...result,
    });
  });

  app.get('/api/support/tickets', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const tickets = isAdminRole(user.role)
      ? store.supportTickets
      : store.supportTickets.filter((t) => t.userId === user.id);
    res.json({ tickets });
  });

  app.post('/api/support/tickets', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const subject = sanitizeText(req.body?.subject, 120);
    const body = sanitizeText(req.body?.body, 800);
    const allowedCats: SupportTicketRecord['category'][] = [
      'booking', 'payment', 'refund', 'tracking', 'dispute', 'account', 'other',
    ];
    const allowedPri: SupportTicketRecord['priority'][] = ['low', 'medium', 'high', 'urgent'];
    const category = allowedCats.includes(req.body?.category) ? req.body.category : 'other';
    const priority = allowedPri.includes(req.body?.priority) ? req.body.priority : 'medium';
    if (!subject || !body) {
      return res.status(400).json({ error: 'Subject and description are required.' });
    }
    const now = new Date().toISOString();
    const ticket: SupportTicketRecord = {
      id: db.resetId('tkt'),
      ticketNumber: `RKR-SUP-${Math.floor(1000 + Math.random() * 8999)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      subject,
      category,
      priority,
      status: 'open',
      linkedRef: sanitizeText(req.body?.linkedRef, 40) || undefined,
      messages: [
        { id: db.resetId('tmsg'), senderId: user.id, senderName: user.name, senderRole: user.role, body, createdAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    };
    store.supportTickets.unshift(ticket);
    db.save();
    realtimeHub.broadcast('notification:created', {
      id: db.resetId('ntf'),
      userId: 'all',
      title: `Support Ticket ${ticket.ticketNumber}`,
      message: `${user.name}: ${subject}`,
      category: 'dispute',
      read: false,
      createdAt: now,
    });
    emitAudit(req, 'ticket.created', ticket.id, `Ticket ${ticket.ticketNumber} (${category}, ${priority}).`);
    res.status(201).json({ ticket });
  });

  app.post('/api/support/tickets/:id/messages', requireAuth, (req: AuthRequest, res) => {
    const store = db.get();
    const user = req.currentUser!;
    const ticket = store.supportTickets.find((t) => t.id === req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    if (!isAdminRole(user.role) && ticket.userId !== user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const body = sanitizeText(req.body?.body, 800);
    if (!body) return res.status(400).json({ error: 'Message text required.' });
    const msg = {
      id: db.resetId('tmsg'),
      senderId: user.id,
      senderName: user.name,
      senderRole: user.role,
      body,
      createdAt: new Date().toISOString(),
    };
    ticket.messages.push(msg);
    ticket.updatedAt = msg.createdAt;
    if (isAdminRole(user.role) && ticket.status === 'open') ticket.status = 'in_progress';
    db.save();
    res.status(201).json({ ticket, message: msg });
  });

  app.patch('/api/admin/tickets/:id', requireRoles(['super_admin', 'admin', 'moderator']), (req: AuthRequest, res) => {
    const store = db.get();
    const ticket = store.supportTickets.find((t) => t.id === req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });
    if (['open', 'in_progress', 'resolved', 'closed'].includes(req.body?.status)) {
      ticket.status = req.body.status;
    }
    if (['low', 'medium', 'high', 'urgent'].includes(req.body?.priority)) {
      ticket.priority = req.body.priority;
    }
    ticket.updatedAt = new Date().toISOString();
    db.save();
    emitAudit(req, 'ticket.updated', ticket.id, `Ticket ${ticket.ticketNumber} → ${ticket.status}.`);
    res.json({ ticket });
  });

  // ---------------------------------------------------------------------------
  // 7. Fraud Alerts & Security Monitoring
  // ---------------------------------------------------------------------------
  app.get('/api/admin/fraud-alerts', requireRoles(['super_admin', 'admin', 'moderator']), (_req, res) => {
    res.json({ alerts: db.get().fraudAlerts });
  });

  app.patch('/api/admin/fraud-alerts/:id', requireRoles(['super_admin', 'admin', 'moderator']), (req: AuthRequest, res) => {
    const alert = db.get().fraudAlerts.find((a) => a.id === req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found.' });
    if (['open', 'reviewed', 'dismissed', 'escalated'].includes(req.body?.status)) {
      alert.status = req.body.status;
    }
    db.save();
    emitAudit(req, 'fraud.alert_updated', alert.id, `Alert ${alert.code} marked ${alert.status}.`);
    res.json({ alert });
  });
}
