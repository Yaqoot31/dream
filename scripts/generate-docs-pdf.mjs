import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const DOCS_DIR = path.resolve(process.cwd(), 'code', 'documentation');
const OUT_PDF = path.join(DOCS_DIR, 'RentKr_Architecture_Blueprint.pdf');
const LOGO_PATH = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'Glossy_Rent_Kr_House_Key_Logo_a818b9a1.png'
);

fs.mkdirSync(DOCS_DIR, { recursive: true });

const doc = new PDFDocument({
  size: 'A4',
  margin: 48,
  info: {
    Title: 'Rent Kr Super App v3.0 — Modular Monolith Blueprint & Technical Architecture',
    Author: 'Rent Kr Engineering',
    Subject: '13-Vertical Modular Monolith, Global Multi-Currency FX, Live Tracking, Escrow Finance, Installable PWA & Admin Portal',
  },
});

const stream = fs.createWriteStream(OUT_PDF);
doc.pipe(stream);

const COLORS = {
  ink: '#0B1220',
  slate: '#475569',
  muted: '#64748B',
  blue: '#0284C7',
  royal: '#2563EB',
  violet: '#7C3AED',
  green: '#059669',
  amber: '#D97706',
  rose: '#E11D48',
  border: '#CBD5E1',
  surface: '#F1F5F9',
  bg: '#F8FAFC',
};

const TOTAL_PAGES = 10;

function addFooter(pageNum) {
  const y = doc.page.height - 36;
  doc.save();
  doc.strokeColor(COLORS.border).lineWidth(0.5).moveTo(48, y - 8).lineTo(doc.page.width - 48, y - 8).stroke();
  doc.fontSize(7.6).fillColor(COLORS.muted).font('Helvetica');
  doc.text('Rent Kr Super App v3.0 — Modular Monolith Blueprint (Updated In-Place from v2.0)', 48, y);
  doc.text(`Page ${pageNum} of ${TOTAL_PAGES}`, doc.page.width - 140, y, { width: 92, align: 'right' });
  doc.restore();
}

function addSectionTitle(num, title, subtitle) {
  doc.fontSize(9).fillColor(COLORS.blue).font('Helvetica-Bold').text(`SECTION ${num}`, 48, doc.y);
  doc.moveDown(0.2);
  doc.fontSize(18.5).fillColor(COLORS.ink).font('Helvetica-Bold').text(title);
  if (subtitle) {
    doc.moveDown(0.2);
    doc.fontSize(9.2).fillColor(COLORS.slate).font('Helvetica').text(subtitle);
  }
  doc.moveDown(0.65);
  doc.strokeColor(COLORS.blue).lineWidth(1.5).moveTo(48, doc.y).lineTo(148, doc.y).stroke();
  doc.moveDown(0.8);
}

function drawBox(x, y, w, h, title, body, accent = COLORS.blue, fill = '#FFFFFF') {
  doc.save();
  doc.roundedRect(x, y, w, h, 7).fillAndStroke(fill, accent);
  doc.fontSize(8.8).fillColor(accent).font('Helvetica-Bold').text(title, x + 9, y + 7, { width: w - 18 });
  if (body) {
    doc.fontSize(7.5).fillColor(COLORS.slate).font('Helvetica').text(body, x + 9, y + 21, { width: w - 18, lineGap: 1.7 });
  }
  doc.restore();
}

// PAGE 1: Cover
doc.rect(0, 0, doc.page.width, 16).fill(COLORS.blue);
doc.rect(doc.page.width / 2, 0, doc.page.width / 2, 16).fill(COLORS.violet);
if (fs.existsSync(LOGO_PATH)) {
  doc.image(LOGO_PATH, doc.page.width / 2 - 125, 92, { width: 250 });
}
doc.y = 328;
doc.fontSize(34).fillColor(COLORS.ink).font('Helvetica-Bold').text('Rent Kr', { align: 'center' });
doc.fontSize(11).fillColor(COLORS.blue).font('Helvetica-Bold').text('RENT  •  BOOK  •  BUY  •  SELL  •  HIRE  •  DELIVER', { align: 'center' });
doc.moveDown(0.9);
doc.fontSize(16.5).fillColor(COLORS.ink).font('Helvetica').text('Modular Monolith Super App Blueprint v3.0', { align: 'center' });
doc.fontSize(13).fillColor(COLORS.slate).text('& Cross-Platform Technical Architecture', { align: 'center' });

doc.roundedRect(64, 468, doc.page.width - 128, 198, 10).fillAndStroke(COLORS.surface, COLORS.border);
doc.fontSize(9.2).fillColor(COLORS.ink).font('Helvetica-Bold').text('V3.0 UPDATED IN-PLACE FROM V2.0 — KEY ENHANCEMENTS', 84, 486);
doc.fontSize(8.8).fillColor(COLORS.slate).font('Helvetica');
const highlights = [
  '• Modular Monolith Architecture: 13 dedicated verticals inside one cohesive codebase',
  '• Real Deep-Link URL Routing: /marketplace/:vertical/:subcategory & /item/:id',
  '• 525+ Demonstration Listings & 544 Unique Content-Addressed Image Assets (ETag/304)',
  '• Installable Mobile PWA: Standalone manifest, Workbox SW, PNG/maskable icons & bottom nav',
  '• Global Pricing & Live FX (open.er-api.com), Country Taxes & Immutable Locked Invoices',
  '• Consent-Gated Live Tracking (Demo Simulation), Deals, Promos & 6 Sample Bank Partners',
  '• Completed-Booking-Only Verified Reviews, Help Center & Rule-Based Assistant',
  '• Expanded 19-Module, 8-Role RBAC Admin Console, Sliding-Window Rate Limiting & Audit Logs',
  '• Transparent Live vs. Demo/Sandbox Disclosure & PostgreSQL/Redis/S3 Production Path',
];
highlights.forEach((line, i) => doc.text(line, 84, 507 + i * 16.5));

doc.fontSize(8.2).fillColor(COLORS.muted).text('International Commercial Marketplace Blueprint  •  Edition v3.0 (Updated In-Place, 2027)', 48, 742, { align: 'center' });
addFooter(1);

// PAGE 2: Modular Monolith Architecture Decision
doc.addPage();
addSectionTitle(
  '01',
  'Modular Monolith System Architecture',
  'Single cohesive codebase rather than 13 disconnected apps — designed for speed, atomicity, and phased scale.'
);
const sy = doc.y;
drawBox(48, sy, 498, 72, 'FRONTEND APPLICATIONS LAYER', '', COLORS.blue, '#EFF6FF');
drawBox(58, sy + 24, 114, 38, 'Web App & PDP', 'Deep-link URLs + Specs', COLORS.ink);
drawBox(180, sy + 24, 114, 38, 'Mobile PWA', 'Installable + Bottom Nav', COLORS.royal);
drawBox(302, sy + 24, 114, 38, 'Admin Portal', '8 Roles × 19 Modules', COLORS.violet);
drawBox(424, sy + 24, 112, 38, 'Provider Portal', 'Listings, Offers, Dispatch', COLORS.green);

drawBox(48, sy + 88, 498, 52, 'API GATEWAY & AUTHENTICATION (/api/v1/* + /api/* + /ws)', 'Input Sanitization  •  scryptSync + HMAC-SHA256 Sessions + Revocation  •  RBAC (8 Roles × 11 Permissions)  •  Sliding-Window Rate Limiters', COLORS.ink, '#0F172A');
// Override text color inside dark box
doc.save();
doc.fontSize(8.8).fillColor('#38BDF8').font('Helvetica-Bold').text('API GATEWAY & AUTHENTICATION (/api/v1/* + /api/* + /ws)', 57, sy + 95);
doc.fontSize(7.6).fillColor('#E2E8F0').font('Helvetica').text('Input Sanitization  •  scryptSync + HMAC-SHA256 Sessions + Revocation  •  RBAC (8 Roles × 11 Permissions)  •  Sliding-Window Rate Limiters', 57, sy + 111, { width: 480 });
doc.restore();

drawBox(48, sy + 156, 498, 92, '13 MARKETPLACE VERTICAL MODULES (server/verticals.ts + /marketplace/:slug)', '01. Property  •  02. Vehicles  •  03. Grocery  •  04. Food  •  05. Pharmacy (Rx Flag)  •  06. Fashion  •  07. Technology\n08. Equipment & Furniture  •  09. Education  •  10. Workers  •  11. Logistics  •  12. Travel & Events  •  13. Local Services\nEach module provides custom subcategories, compliance notices, facet filters, and deterministic industry-specific specifications.', COLORS.violet, '#F5F3FF');

drawBox(48, sy + 264, 498, 72, 'SHARED BUSINESS SERVICES', 'Payments & Unified Checkout  •  Multi-Currency & Live FX (open.er-api.com)  •  Consent-Gated Live Tracking  •  Deals & 6 Sample Bank Partners\nEscrow Wallet & Locked Invoices  •  Verified Reviews (Completed-Only)  •  Support Tickets & Rule-Based Assistant  •  Unique Media Registry (544)', COLORS.green, '#ECFDF5');

drawBox(48, sy + 352, 158, 64, 'Live Preview Runtime', 'Node.js 22 + Express 5\nWebSocket /ws\nAtomic JSON Store v4', COLORS.ink, COLORS.surface);
drawBox(218, sy + 352, 158, 64, 'Production Data Tier', 'PostgreSQL 16 (Laravel 11)\nRedis 7 Pub/Sub & Queues\nAWS S3 Media Storage', COLORS.royal, COLORS.surface);
drawBox(388, sy + 352, 158, 64, 'Ops & Reliability', 'TLS Reverse Proxy\nStructured Audit Logs\nAutomated Backups & PITR', COLORS.slate, COLORS.surface);

doc.y = sy + 434;
doc.fontSize(9).fillColor(COLORS.amber).font('Helvetica-Bold').text('Why Modular Monolith: ', { continued: true });
doc.fillColor(COLORS.slate).font('Helvetica').text('Mixed-category unified cart checkouts, escrow holds, locked taxes, and RBAC stay atomic in one transaction boundary. High-traffic verticals (e.g., logistics tracking or search) can later be extracted into standalone services without rewriting client routes.');
addFooter(2);

// PAGE 3: 13 Dedicated Verticals & Deep-Link Routing
doc.addPage();
addSectionTitle(
  '02',
  '13 Dedicated Verticals & Deep-Link Routes',
  'Every category navigates via real URL routing (/marketplace/:vertical/:subcategory) with purpose-built UX.'
);
const verts = [
  ['01. Property (/marketplace/property)', 'housing · Houses, apartments, hostels, offices, warehouses. Privacy-masked addresses & tour flags.'],
  ['02. Vehicles (/marketplace/vehicles)', 'vehicles · Cars, SUVs, EVs, bikes, vans, taxis. Year, transmission, fuel, mileage & insurance specs.'],
  ['03. Grocery (/marketplace/grocery)', 'groceries · Produce, dairy, pantry, meat, household. Pack weight, stock & cold-chain flags.'],
  ['04. Food (/marketplace/food)', 'food · Restaurants, bakeries, cafes, catering. Prep time, portion, dietary tags & courier ETA.'],
  ['05. Pharmacy (/marketplace/pharmacy)', 'medicines · OTC, wellness, devices & Rx-flagged items. Mandatory pharmacist review notice.'],
  ['06. Fashion (/marketplace/fashion)', 'fashion · Bridal, formal, footwear, bags, watches. Size, material, dry-clean & damage waiver.'],
  ['07. Technology (/marketplace/technology)', 'electronics · Laptops, cameras, phones, audio, gaming. Condition, warranty & Try Before You Buy.'],
  ['08. Equipment (/marketplace/equipment)', 'tools + furniture · Power tools, generators, scaffolding, home furniture & safety inspection.'],
  ['09. Education (/marketplace/education)', 'education · Textbooks, lab kits, tutoring, student bundles. STUDENT15 discount ready.'],
  ['10. Workers (/marketplace/workers)', 'hiring · Electricians, plumbers, movers, drivers, guards. Experience, shift & verification specs.'],
  ['11. Logistics (/marketplace/logistics)', 'vehicles + hiring · Couriers, cargo vans, trucks, movers. Payload, ETA window & demo tracking.'],
  ['12. Travel (/marketplace/travel)', 'lifestyle · Camping gear, sports kits, music, event decor. Group size & cancellation policy.'],
  ['13. Local Services (/marketplace/local-services)', 'services · IT/design, media, legal/tax, repairs. Partner tiers, remote/on-site & loyalty rewards.'],
];
let cy = doc.y;
verts.forEach(([title, desc], idx) => {
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  const accent = idx === 4 ? COLORS.rose : col === 0 ? COLORS.blue : COLORS.violet;
  drawBox(48 + col * 255, cy + row * 50, 244, 43, title, desc, accent, COLORS.bg);
});

doc.y = cy + 7 * 50 + 18;
doc.fontSize(11.5).fillColor(COLORS.ink).font('Helvetica-Bold').text('Micro-Rental Time-Access Economy');
doc.moveDown(0.3);
const units = [
  ['5 Minutes', '~PKR 280 ($1)', 'Bikes, power banks, tools'],
  ['15–30 Min', 'Scaled rate', 'Campus & quick errands'],
  ['Hourly', 'Dynamic', 'Workers, studio gear, rides'],
  ['Day / Week', 'Standard', 'Cars, cameras, tents, clothes'],
  ['Month', 'Long-term', 'Housing, hostels, offices'],
];
const uy0 = doc.y;
units.forEach(([label, rate, use], i) => {
  drawBox(48 + i * 101, uy0, 95, 56, label, `${rate}\n${use}`, i === 0 ? COLORS.green : COLORS.blue, '#FFFFFF');
});
addFooter(3);

// PAGE 4: Global Multi-Currency, Taxes & Locked Invoices
doc.addPage();
addSectionTitle(
  '03',
  'Global Pricing, Live FX & Immutable Invoices',
  'Auto-detected country pricing, live open.er-api.com rates, VAT/sales taxes, and frozen checkout snapshots.'
);
const fy = doc.y;
drawBox(48, fy, 240, 128, 'COUNTRY & FX ENGINE (server/currency.ts)', '• Auto-detects country profile via /api/geo/detect\n• Live exchange rates via open.er-api.com with\n  automatic safe reference fallback\n• Manual header switcher for PKR, USD, EUR, GBP,\n  AED, SAR, INR, CAD, AUD, SGD\n• Separate display of base rate, conversion, tax,\n  service fee, delivery fee, and final total', COLORS.blue);
drawBox(306, fy, 240, 128, 'IMMUTABLE LOCKED INVOICE SNAPSHOTS', '• Bookings & Orders freeze:\n  - lockedCountryCode & lockedCurrency\n  - lockedExchangeRate at checkout time\n  - lockedTaxPercent & lockedTaxAmountPkr\n  - lockedFinalAmountInCurrency\n• Future FX updates never alter past invoices,\n  refunds, payouts, or financial audit reports', COLORS.green, '#ECFDF5');
drawBox(48, fy + 144, 498, 92, 'SMART CONDITIONAL TAGS & DEALS HUB', '• Backend derives conditional tags dynamically ({ label, tone }): Best Deal, Special Offer, Limited-Time Offer, Popular Choice, Newly Added, Verified Provider, Available Now.\n• Deals & Offers Hub (/deals) manages daily, weekly, seasonal, country, corporate, referral, and first-time promos with server-enforced minSpend, maxDiscountPkr, country eligibility, expiry, and redemption caps.', COLORS.violet);

doc.y = fy + 258;
doc.fontSize(11.5).fillColor(COLORS.ink).font('Helvetica-Bold').text('Partner Bank Discounts, Cashback & Store POS Registry');
doc.moveDown(0.35);
drawBox(48, doc.y, 498, 108, '6 SAMPLE BANK PARTNERS & PCI-SAFE POS REGISTRY', '• Sample Banks: HBL, Meezan, Standard Chartered, Emirates NBD, HSBC & Rent Kr Co-Brand (explicitly labeled as demo/sample until live acquiring agreements are configured).\n• Server-side checkout engine evaluates eligible categories, minimum spend, max cap, and cashback credits automatically.\n• Store POS Registry tracks terminal serial, model, provider, QR/contactless flags, online/offline status, and aggregated volume.\n• STRICT RULE: Zero raw card PAN, CVV, or banking PIN is ever stored anywhere in client state, logs, or database tables.', COLORS.amber, '#FFFBEB');
addFooter(4);

// PAGE 5: Installable Mobile PWA & Cross-Platform UX
doc.addPage();
addSectionTitle(
  '04',
  'Installable Mobile PWA & Cross-Platform Surfaces',
  'Standalone Web App Manifest, Workbox service worker, compliant PNG icons, and mobile bottom navigation.'
);
const pw = doc.y;
drawBox(48, pw, 240, 146, 'PWA CONFIGURATION (vite-plugin-pwa)', '• Web App Manifest: id "/", name "Rent Kr",\n  short_name "Rent Kr", display "standalone",\n  theme_color "#0284C7", bg "#0B1220"\n• Service Worker: registerType "autoUpdate",\n  devOptions enabled for verification\n• Compliant PNG Icons (ImageMagick built):\n  - pwa-192x192.png (any)\n  - pwa-512x512.png (any)\n  - pwa-maskable-512x512.png (14% safe padding)\n  - apple-touch-icon.png (180x180 iOS)', COLORS.blue);
drawBox(306, pw, 240, 146, 'OFFLINE, INSTALL UX & MOBILE NAV', '• Workbox Runtime Caching:\n  - Google Fonts: CacheFirst (1 yr)\n  - /api/media/*.svg: CacheFirst (30 days)\n  - /api/v1/verticals: StaleWhileRevalidate\n• PWAInstallButton: Chromium native prompt\n  + iOS Safari Share -> Add to Home Screen modal\n  (auto-suppressed in standalone mode)\n• OfflineIndicator reactive connectivity banner\n• MobileBottomNav: Home, Explore, Deals,\n  Tracking, and Profile/Account tabs', COLORS.green, '#ECFDF5');
drawBox(48, pw + 164, 498, 92, 'DESIGN SYSTEM & ACCESSIBILITY STANDARDS', '• Official Brand Mark: Glossy Rent Kr house-key logo preserved across header, favicon, PWA icons, and mobile mockups.\n• Typography: Plus Jakarta Sans (Display), DM Sans (Body/UI), JetBrains Mono (SKUs, Invoices, URLs, Tabular Prices).\n• Full Light & Dark mode parity, WCAG AA contrast targets, keyboard-accessible dialogs, and >=44px mobile touch targets.', COLORS.violet);
drawBox(48, pw + 272, 498, 92, 'MULTI-SURFACE NAVIGATION EXPERIENCES', '• Web Marketplace + Vertical Directory (/marketplace) + Full Listing Detail Pages (/marketplace/:vertical/item/:id)\n• Mobile Presentation Mode (/mobile) + Interactive iOS (/ios) & Android (/android) preview experiences\n• Shared Real-Time WebSocket Bus synchronizes listings, bookings, offers, dispatch, notifications, and audit events.', COLORS.ink, COLORS.surface);
addFooter(5);

// PAGE 6: Live Tracking, Dispatch, Trust & Support
doc.addPage();
addSectionTitle(
  '05',
  'Consent-Gated Live Tracking, Reviews & Support',
  'Privacy-first tracking, verified transaction reviews, Help Center, and rule-based automated assistant.'
);
const ty = doc.y;
drawBox(48, ty, 240, 126, 'CONSENT-GATED LIVE TRACKING (/tracking)', '• Covers taxi rides, food/grocery/medicine\n  deliveries, cargo logistics & worker shifts\n• Explicit consentGranted toggle pauses/resumes\n  location pings server-side (403 when paused)\n• Coordinate validation rejects invalid lat/lng\n• Clearly labeled Demo Simulation mode when\n  live GPS fleet keys are not configured', COLORS.blue);
drawBox(306, ty, 240, 126, 'VERIFIED REVIEWS & PROVIDER METRICS', '• Reviews strictly require an owned completed\n  booking/order (returns 403 otherwise)\n• Multi-dimensional scores: Quality, Timeliness,\n  Communication & Overall average\n• Provider Performance card surfaces completion\n  rate, cancel rate & response indicator\n• Integrity hash recorded per verified review', COLORS.green, '#ECFDF5');
drawBox(48, ty + 144, 240, 122, 'HELP CENTER & RULE-BASED ASSISTANT', '• Curated Knowledge Base articles covering\n  bookings, FX rates, refunds, tracking & safety\n• Transparently labeled Rule-Based Automated\n  Assistant (no fake AI claims; deterministic KB\n  matching + optional user context)\n• Persistent Support Ticket threads with status\n  lifecycle & admin moderation replies', COLORS.violet);
drawBox(306, ty + 144, 240, 122, 'UNIQUE MEDIA REGISTRY (544 ASSETS)', '• Zero duplicate URLs across 525 listings, 13\n  category photos, banner, showcases & avatars\n• Studio SVG endpoint /api/media/:id.svg with\n  immutable Cache-Control & ETag/304 support\n• Duplicate image URL creation blocked with 409\n• SmartImage fallback + Admin Image QA panel\n  with one-click audit & repair', COLORS.amber, '#FFFBEB');
addFooter(6);

// PAGE 7: Database Entity Map (Schema v4)
doc.addPage();
addSectionTitle(
  '06',
  'Database Entity Map (Schema v4 — PostgreSQL Ready)',
  'Referential integrity across 13 verticals, locked multi-currency finance, tracking, trust & governance.'
);
const ey = doc.y;
drawBox(48, ey, 158, 92, 'users & roles', 'PK id · email · role (8)\nwallet / escrow / loyalty\ntrust_score · referral\n11 granular RBAC perms', COLORS.blue);
drawBox(218, ey, 158, 92, 'listings (525+)', 'PK id · SKU · category (13)\nsubcategory · modes[]\napprox lat/lng · micro_5min\nrequires_rx · image_asset_id', COLORS.royal);
drawBox(388, ey, 158, 92, 'image_assets (544)', 'PK id · entity_id · url\ncontent_hash · perceptual\nstatus · palette_signature\n409 duplicate guard', COLORS.violet);

drawBox(48, ey + 106, 158, 86, 'bookings & orders', 'invoice/order_number\nlocked_country/currency\nlocked_exchange_rate\nlocked_tax · escrow', COLORS.green, COLORS.bg);
drawBox(218, ey + 106, 158, 86, 'deals & bank_partners', 'code · discount_% · cap\ncountry eligibility\n6 sample banks · cashback\nredemption counters', COLORS.green, COLORS.bg);
drawBox(388, ey + 106, 158, 86, 'wallet_tx & withdrawals', 'topup/hold/release/refund\npayout/cashback/withdraw\nstatus lifecycle\nadmin approval note', COLORS.green, COLORS.bg);

drawBox(48, ey + 206, 158, 82, 'dispatch & tracking', 'job_id · consent_granted\nis_demo_simulation\nprogress_% · eta_min\nping history[]', COLORS.amber, COLORS.bg);
drawBox(218, ey + 206, 158, 82, 'reviews & offers', 'verified completed ref\nquality/time/comm scores\nintegrity_hash\ndirect offer counters', COLORS.amber, COLORS.bg);
drawBox(388, ey + 206, 158, 82, 'support & fraud', 'ticket_number · threads\npriority · status\nfraud_alerts severity\nreview escalation', COLORS.rose, '#FFF1F2');

drawBox(48, ey + 302, 240, 72, 'country_profiles & fx_state', 'PK, GB, US, AE, SA, CA, AU, SG, EU, IN\ntax_% · service_fee_% · delivery_base\nlive open.er-api.com + reference fallback', COLORS.blue, COLORS.surface);
drawBox(306, ey + 302, 240, 72, 'legal_docs, pos_devices & audit_logs', 'Versioned policy acceptances · PCI-safe POS\nterminal registry · immutable admin audit log', COLORS.ink, COLORS.surface);
addFooter(7);

// PAGE 8: API Gateway v1 Specification
doc.addPage();
addSectionTitle(
  '07',
  'API Gateway v1 & Real-Time Event Contract',
  'Clean modular /api/v1/* endpoints paired with /api/* shared services and /ws WebSocket bus.'
);
const apiRows = [
  ['GET /api/v1/health', 'Service health, API version, vertical/listing/asset counts, FX source.'],
  ['GET /api/v1/architecture', 'Machine-readable Modular Monolith layers, services & demo disclosure.'],
  ['GET /api/v1/verticals', 'All 13 verticals with live counts, micro-rental totals & subcategories.'],
  ['GET /api/v1/verticals/:slug', 'Vertical hero metadata, city/subcategory facets & featured listings.'],
  ['GET /api/v1/verticals/:slug/listings', 'Paginated filter/sort + smart tags, discount & industry verticalSpecs.'],
  ['GET /api/v1/listings/:id', 'Full detail payload: specs, provider metrics, verified reviews & related.'],
  ['GET /api/geo/detect & /api/pricing/rates', 'Auto-detected country profile & live open.er-api.com FX state.'],
  ['POST /api/payments/evaluate & /api/orders/checkout', 'Server-authoritative tax, bank discount, promo & locked invoice checkout.'],
  ['GET /api/finance/summary & /invoice/:ref', 'Escrow balances, country breakdown, locked invoices & withdrawals.'],
  ['GET /api/tracking & POST /:jobId/ping', 'Consent-gated tracking sessions with coordinate bounds validation.'],
  ['GET/POST /api/reviews', 'Verified completed-booking-only reviews (403 without owned ref).'],
  ['GET /api/support/kb & POST /assistant', 'Knowledge Base articles & rule-based automated assistant.'],
  ['GET /api/media/:id.svg', 'Unique studio visual asset with immutable Cache-Control & ETag/304.'],
  ['GET /api/docs/manifest & /api/docs/pdf', 'Allowlisted doc specs & this in-place regenerated vector PDF.'],
];
let ay = doc.y;
apiRows.forEach(([ep, desc], idx) => {
  const fill = idx % 2 === 0 ? '#FFFFFF' : COLORS.bg;
  doc.save();
  doc.rect(48, ay, 498, 25).fillAndStroke(fill, COLORS.border);
  doc.fontSize(7.6).fillColor(COLORS.blue).font('Courier-Bold').text(ep, 56, ay + 8, { width: 222 });
  doc.fontSize(7.5).fillColor(COLORS.slate).font('Helvetica').text(desc, 282, ay + 8, { width: 256 });
  doc.restore();
  ay += 25;
});
doc.y = ay + 18;
doc.fontSize(9).fillColor(COLORS.violet).font('Helvetica-Bold').text('WebSocket /ws Real-Time Events: ', { continued: true });
doc.fillColor(COLORS.slate).font('Helvetica').text('listing:created/updated/deleted, booking:created/updated, order:created/updated, offer:updated, dispatch:updated, bank:updated, pos:updated, message:created, notification:created, audit:created, config:updated.');
addFooter(8);

// PAGE 9: 8-Role Admin Portal (19 Modules) & Security
doc.addPage();
addSectionTitle(
  '08',
  'Admin Governance Console (19 Modules) & Security',
  'Defense-in-depth RBAC, sliding-window rate limits, audit logging, and operational oversight.'
);
const ady = doc.y;
drawBox(48, ady, 240, 152, '19 ACTIVE ADMIN PORTAL SECTIONS', '• Core: Overview, Analytics, Users, Roles/RBAC,\n  Listings, Bookings, Disputes, Audit Logs, Settings\n• Commerce: Bank Partners, Store POS Registry,\n  Promos, Deals & Offers, Countries & FX\n• Operations & Trust: Finance & Payouts,\n  Reviews & Scores, Support Tickets,\n  Fraud & Security, Image QA (Audit & Repair)\n• Path-ready for 33-module enterprise expansion\n  (e.g., SLA timers, tax exports, KYC webhooks)', COLORS.violet);
drawBox(306, ady, 240, 152, 'SECURITY HARDENING CONTROLS', '• scryptSync + random salt + timingSafeEqual\n• HMAC-SHA256 tokens held in JS memory only;\n  revoked server-side on logout\n• First-run Admin Claim locks permanently\n• Sliding-window rate limiters on /api/auth,\n  /api/orders, /api/finance & /api/support\n• Zero raw card PAN/CVV/PIN storage\n• Strict allowlist + path.resolve docs safety\n• 409 duplicate image URL rejection', COLORS.blue);
drawBox(48, ady + 170, 498, 92, 'TRANSPARENT LIVE VS. DEMO / SANDBOX MATRIX', 'LIVE IN PREVIEW: Express 5 + WS API, 13-vertical /api/v1 gateway, deep-link router, 544 unique visual assets (ETag/304), installable PWA (manifest + SW + icons), live open.er-api.com FX feed, locked invoices, RBAC, rate limits & this updated PDF.\nDEMO / SANDBOX: 525 sample listings, 6 sample bank partnerships, simulated demo tracking map, sandbox wallet/withdrawals, and rule-based assistant. All demo items are disclosed in UI and API responses.', COLORS.amber, '#FFFBEB');
addFooter(9);

// PAGE 10: Testing, Verification & Production Deployment
doc.addPage();
addSectionTitle(
  '09',
  'Verification Suite & Production Launch Roadmap',
  'Automated smoke tests, strict TypeScript builds, and external keys required for commercial launch.'
);
doc.roundedRect(48, doc.y, 498, 76, 8).fillAndStroke(COLORS.surface, COLORS.border);
const cmdY = doc.y + 11;
doc.fontSize(8.4).fillColor(COLORS.ink).font('Courier');
doc.text('npm run build          # tsc -b strict check + Vite + PWA service worker bundle', 62, cmdY);
doc.text('npm run docs:pdf       # Regenerate this 10-page v3.0 blueprint PDF in place', 62, cmdY + 14);
doc.text('npm run test:api       # Run API v1, 13 verticals, FX, tracking, RBAC & PDF tests', 62, cmdY + 28);
doc.text('docker compose up -d   # Launch PostgreSQL 16, Redis 7, Laravel 11 & Node.js WS', 62, cmdY + 42);

doc.y = cmdY + 86;
doc.fontSize(11.5).fillColor(COLORS.ink).font('Helvetica-Bold').text('Required External Integrations for Full Commercial Launch');
doc.moveDown(0.35);
doc.fontSize(8.8).fillColor(COLORS.slate).font('Helvetica').text(
  '1. Managed PostgreSQL 16 + Redis 7 clusters + AWS S3 object storage with automated backups & PITR.\n' +
  '2. Licensed Payment Gateways (Stripe / JazzCash / EasyPaisa / live bank acquiring APIs) & PCI POS SDK webhooks.\n' +
  '3. SMS OTP & Email SMTP providers for multi-layer identity verification, alerts, and invoice delivery.\n' +
  '4. Licensed pharmacist verification portal for Rx prescription medicine compliance.\n' +
  '5. Map tiles & live GPS fleet SDK replacing demo tracking simulation routes.\n' +
  '6. Optional native iOS (SwiftUI) & Android (Kotlin/Compose) store builds consuming /api/v1 alongside the PWA.',
  { lineGap: 4 }
);

doc.moveDown(1.2);
doc.fontSize(9.5).fillColor(COLORS.green).font('Helvetica-Bold').text('Document Provenance Note');
doc.moveDown(0.2);
doc.fontSize(8.4).fillColor(COLORS.slate).font('Helvetica').text(
  'This file updates the original repository deliverable /code/documentation/RentKr_Architecture_Blueprint.pdf in place via /scripts/generate-docs-pdf.mjs (upgraded from v2.0 8-page blueprint to v3.0 10-page Modular Monolith edition while retaining all original catalog, bank, POS, security, and deployment foundations).',
  { lineGap: 3 }
);
addFooter(10);

doc.end();
stream.on('finish', () => {
  const bytes = fs.statSync(OUT_PDF).size;
  console.log(`[Rent Kr] Updated existing PDF blueprint in place (v3.0, 10 pages): ${OUT_PDF} (${Math.round(bytes / 1024)} KB)`);
});
