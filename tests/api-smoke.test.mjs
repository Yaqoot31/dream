// Rent Kr Super App v2 — Automated API, RBAC, Payments, POS & Security Smoke Suite
import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

async function json(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  return { res, data };
}

async function run() {
  console.log(`Testing Rent Kr Super App v2 API at ${BASE}...`);

  // 1. Health & 500+ listings verification
  const health = await json('/api/health');
  assert.equal(health.res.status, 200);
  assert.equal(health.data.status, 'healthy');
  assert.ok(health.data.database.listings >= 500, `Expected 500+ listings, got ${health.data.database.listings}`);
  assert.ok(health.data.database.imageAssets >= 540, `Expected 540+ unique image assets, got ${health.data.database.imageAssets}`);

  // 2. Paginated catalog + medicines category + micro-rental filter
  const allPage = await json('/api/listings?page=1&limit=12');
  assert.equal(allPage.res.status, 200);
  assert.ok(allPage.data.total >= 500);
  assert.equal(allPage.data.listings.length, 12);

  // 2b. Verify 100% unique image URLs & asset IDs across first 50 listings + media caching
  const fiftyPage = await json('/api/listings?page=1&limit=50');
  assert.equal(fiftyPage.res.status, 200);
  const urlSet = new Set(fiftyPage.data.listings.map((l) => l.image));
  const idSet = new Set(fiftyPage.data.listings.map((l) => l.imageAssetId));
  assert.equal(urlSet.size, fiftyPage.data.listings.length, 'Every listing image URL must be 100% unique');
  assert.equal(idSet.size, fiftyPage.data.listings.length, 'Every listing imageAssetId must be 100% unique');

  const sampleMediaUrl = fiftyPage.data.listings[0].image;
  const mediaRes = await fetch(`${BASE}${sampleMediaUrl}`);
  assert.equal(mediaRes.status, 200, `Expected 200 for ${sampleMediaUrl}`);
  assert.ok((mediaRes.headers.get('content-type') || '').includes('image/svg+xml'));
  assert.ok((mediaRes.headers.get('cache-control') || '').includes('immutable'));
  const etag = mediaRes.headers.get('etag');
  assert.ok(etag, 'Media response must include ETag');
  const notModRes = await fetch(`${BASE}${sampleMediaUrl}`, { headers: { 'If-None-Match': etag } });
  assert.equal(notModRes.status, 304, 'Matching ETag must return 304 Not Modified');

  const fallbackRes = await fetch(`${BASE}/api/media/fallback-medicines.svg`);
  assert.equal(fallbackRes.status, 200, 'Category fallback SVG must return 200');

  const meds = await json('/api/listings?category=medicines&limit=10');
  assert.equal(meds.res.status, 200);
  assert.ok(meds.data.total >= 30, 'Medicines category should be populated');

  const micro = await json('/api/listings?microRental=true&limit=10');
  assert.equal(micro.res.status, 200);
  assert.ok(micro.data.listings.length > 0, 'Micro-rental listings should exist');

  // 3. Public banks, POS, promos, legal
  const banks = await json('/api/banks');
  assert.equal(banks.res.status, 200);
  assert.ok(banks.data.banks.length >= 4);

  const pos = await json('/api/pos');
  assert.equal(pos.res.status, 200);
  assert.ok(pos.data.devices.length >= 2);

  const legal = await json('/api/legal');
  assert.equal(legal.res.status, 200);
  assert.ok(legal.data.documents.length >= 3);

  // 4. Evaluate bank discount server-side
  const firstListing = allPage.data.listings[0];
  const firstBank = banks.data.banks[0];
  const evalRes = await json('/api/payments/evaluate', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ listingId: firstListing.id, mode: 'rent', qty: 1, priceUnit: firstListing.priceUnit }],
      bankPartnerId: firstBank.id,
      promoCode: 'WELCOME10',
    }),
  });
  assert.equal(evalRes.res.status, 200);
  assert.ok(evalRes.data.finalTotalPkr >= 0);

  // 5. Register temp customer & verify RBAC blocks admin endpoints
  const email = `smoke-v2-${Date.now()}@rentkr.test`;
  const reg = await json('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Smoke v2 Tester',
      email,
      password: 'TestPassword123!',
      country: 'Pakistan',
      city: 'Lahore',
      role: 'customer',
    }),
  });
  assert.equal(reg.res.status, 201);
  const token = reg.data.token;
  const headers = { Authorization: `Bearer ${token}` };

  const adminBanksBlocked = await json('/api/admin/banks', {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: 'Evil Bank', shortCode: 'EVL' }),
  });
  assert.equal(adminBanksBlocked.res.status, 403, 'Customer must be blocked from admin bank routes');

  const adminImagesBlocked = await json('/api/admin/images/audit', { headers });
  assert.equal(adminImagesBlocked.res.status, 403, 'Customer must be blocked from admin image audit');

  // 5b. Register temp vendor and verify duplicate image URL rejection (409)
  const vendorReg = await json('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Smoke Vendor',
      email: `vendor-img-${Date.now()}@rentkr.test`,
      password: 'TestPassword123!',
      country: 'Pakistan',
      city: 'Karachi',
      role: 'vendor',
    }),
  });
  assert.equal(vendorReg.res.status, 201);
  const dupRes = await json('/api/listings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${vendorReg.data.token}` },
    body: JSON.stringify({
      title: 'Duplicate Image Test Item',
      category: 'electronics',
      pricePerUnitPkr: 5000,
      imageUrl: firstListing.image,
    }),
  });
  assert.equal(dupRes.res.status, 409, 'Server must reject duplicate image URL with 409 Conflict');

  // 6. Topup wallet, place unified cart order, create direct offer, dispatch job, accept legal doc
  await json('/api/wallet/topup', { method: 'POST', headers, body: JSON.stringify({ amountPkr: 150000 }) });

  const orderTarget = micro.data.listings[0];
  const checkout = await json('/api/orders/checkout', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      items: [{ listingId: orderTarget.id, mode: 'rent', qty: 1, priceUnit: '5min' }],
      paymentMethod: 'wallet',
      bankPartnerId: firstBank.id,
      currency: 'PKR',
    }),
  });
  assert.equal(checkout.res.status, 201, 'Unified cart order should succeed');

  const offer = await json('/api/offers', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      listingId: firstListing.id,
      offeredPricePkr: Math.max(500, Math.round(firstListing.pricePerUnitPkr * 0.85)),
      message: 'Smoke test direct offer',
    }),
  });
  assert.equal(offer.res.status, 201, 'Direct offer creation should succeed');

  const dispatch = await json('/api/dispatch', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      type: 'taxi',
      title: 'Smoke Test Ride',
      pickup: 'Gulberg',
      dropoff: 'Airport',
      vehicleOrRole: 'Hybrid Sedan',
      distanceKm: 12,
    }),
  });
  assert.equal(dispatch.res.status, 201, 'Dispatch job should succeed');

  const acceptLegal = await json(`/api/legal/${legal.data.documents[0].id}/accept`, {
    method: 'POST',
    headers,
  });
  assert.equal(acceptLegal.res.status, 200, 'Legal acceptance should succeed');

  // 7. Path traversal block & PDF v2 download
  const traversal = await json('/api/docs/file?name=../../package.json');
  assert.equal(traversal.res.status, 404);

  const pdfRes = await fetch(`${BASE}/api/docs/pdf`);
  assert.equal(pdfRes.status, 200);
  assert.ok((pdfRes.headers.get('content-type') || '').includes('application/pdf'));

  // 7b. v4: Geo detection, FX rates, deals, tracking consent, finance, locked invoice, reviews, support & rate-limit headers
  const geo = await json('/api/geo/detect');
  assert.equal(geo.res.status, 200);
  assert.ok(geo.data.country && geo.data.availableCountries.length >= 8);

  const fx = await json('/api/pricing/rates');
  assert.equal(fx.res.status, 200);
  assert.ok(fx.data.fxState && fx.data.fxState.ratesFromPkr.USD > 0);
  assert.ok(['live_api', 'reference_fallback'].includes(fx.data.fxState.source));

  const dealsRes = await json('/api/deals');
  assert.equal(dealsRes.res.status, 200);
  assert.ok(dealsRes.data.deals.length >= 3);

  const track = await json('/api/tracking');
  assert.equal(track.res.status, 200);
  assert.ok(track.data.sessions.length >= 1);
  const firstTrack = track.data.sessions[0];
  const badPing = await json(`/api/tracking/${firstTrack.jobId}/ping`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ lat: 999, lng: 0 }),
  });
  assert.ok([400, 403].includes(badPing.res.status), 'Invalid coordinates or paused consent must be rejected');

  const ukEval = await json('/api/payments/evaluate', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ listingId: firstListing.id, mode: 'rent', qty: 1, priceUnit: firstListing.priceUnit }],
      countryCode: 'GB',
    }),
  });
  assert.equal(ukEval.res.status, 200);
  assert.equal(ukEval.data.currency, 'GBP');
  assert.ok(ukEval.data.taxPercent >= 0);

  const finSummary = await json('/api/finance/summary', { headers });
  assert.equal(finSummary.res.status, 200);
  assert.ok(finSummary.res.headers.get('x-ratelimit-limit'), 'Rate limit header must be present');

  const overWithdraw = await json('/api/finance/withdrawals', {
    method: 'POST',
    headers,
    body: JSON.stringify({ amountPkr: 99999999, currency: 'USD', payoutMethod: 'bank_transfer', accountMask: '12345678' }),
  });
  assert.equal(overWithdraw.res.status, 400, 'Withdrawal exceeding verified balance must be rejected');

  const orderInvoice = await json(`/api/finance/invoice/${checkout.data.order.orderNumber}`, { headers });
  assert.equal(orderInvoice.res.status, 200);
  assert.ok(orderInvoice.data.invoice.lockedCurrency);
  assert.ok(orderInvoice.data.invoice.immutableNote);

  const unverifiedReview = await json('/api/reviews', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      transactionRef: 'RKR-FAKE-9999',
      ratingQuality: 5,
      ratingTimeliness: 5,
      ratingCommunication: 5,
      comment: 'Attempting unverified review',
    }),
  });
  assert.equal(unverifiedReview.res.status, 403, 'Review without owned completed booking must be blocked (403)');

  const kb = await json('/api/support/kb');
  assert.equal(kb.res.status, 200);
  assert.ok(kb.data.articles.length >= 4);

  const assistant = await json('/api/support/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify({ question: 'How do exchange rates and refunds work?' }),
  });
  assert.equal(assistant.res.status, 200);
  assert.ok(assistant.data.answer && assistant.data.assistantLabel.includes('Rule-Based'));

  const ticket = await json('/api/support/tickets', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      subject: 'Smoke test inquiry',
      category: 'payment',
      priority: 'low',
      body: 'Checking ticket thread persistence.',
    }),
  });
  assert.equal(ticket.res.status, 201);

  // 8. Logout revokes token
  await json('/api/auth/logout', { method: 'POST', headers });
  const afterLogout = await json('/api/auth/me', { headers });
  assert.equal(afterLogout.res.status, 401);

  // 9. Modular Monolith /api/v1/* vertical gateway verification
  const v1Health = await json('/api/v1/health');
  assert.equal(v1Health.res.status, 200);
  assert.equal(v1Health.data.architecture, 'modular-monolith');
  assert.equal(v1Health.data.verticals, 13);

  const v1Arch = await json('/api/v1/architecture');
  assert.equal(v1Arch.res.status, 200);
  assert.equal(v1Arch.data.pattern, 'Modular Monolith');
  assert.equal(v1Arch.data.verticalsCount, 13);

  const v1Verticals = await json('/api/v1/verticals');
  assert.equal(v1Verticals.res.status, 200);
  assert.equal(v1Verticals.data.totalVerticals, 13);
  for (const v of v1Verticals.data.verticals) {
    assert.ok(v.slug && v.routePath.startsWith('/marketplace/'), `Invalid vertical metadata: ${v.slug}`);
  }

  const vehiclesCars = await json('/api/v1/verticals/vehicles/listings?subcategory=cars&limit=10');
  assert.equal(vehiclesCars.res.status, 200);
  assert.equal(vehiclesCars.data.verticalSlug, 'vehicles');
  assert.ok(vehiclesCars.data.listings.length > 0, 'Vehicles -> Cars deep-link should return listings');
  assert.ok(Array.isArray(vehiclesCars.data.listings[0].verticalSpecs) && vehiclesCars.data.listings[0].verticalSpecs.length >= 3);

  const detailRes = await json(`/api/v1/listings/${encodeURIComponent(vehiclesCars.data.listings[0].id)}?vertical=vehicles`);
  assert.equal(detailRes.res.status, 200);
  assert.equal(detailRes.data.vertical.slug, 'vehicles');
  assert.ok(detailRes.data.providerMetrics && Array.isArray(detailRes.data.listing.verticalSpecs));

  console.log('All Rent Kr Super App v3.0 (Modular Monolith, 13 verticals, /api/v1, 525+ catalog, unique media, FX, deals, tracking, finance, reviews, support, PDF & security) tests passed!');
}

run().catch((err) => {
  console.error('Smoke test failed:', err);
  process.exit(1);
});
