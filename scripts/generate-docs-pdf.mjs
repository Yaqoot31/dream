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
    Title: 'Rent Kr Super App v2 — Product Blueprint & Technical Architecture',
    Author: 'Rent Kr Engineering',
    Subject: 'International Rental, Shopping, Pharmacy, Transport & On-Demand Services Architecture',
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

const TOTAL_PAGES = 8;

function addFooter(pageNum) {
  const y = doc.page.height - 36;
  doc.save();
  doc.strokeColor(COLORS.border).lineWidth(0.5).moveTo(48, y - 8).lineTo(doc.page.width - 48, y - 8).stroke();
  doc.fontSize(8).fillColor(COLORS.muted).font('Helvetica');
  doc.text('Rent Kr Super App v2 — Rent • Book • Buy • Sell • Hire • Deliver', 48, y);
  doc.text(`Page ${pageNum} of ${TOTAL_PAGES}`, doc.page.width - 140, y, { width: 92, align: 'right' });
  doc.restore();
}

function addSectionTitle(num, title, subtitle) {
  doc.fontSize(9).fillColor(COLORS.blue).font('Helvetica-Bold').text(`SECTION ${num}`, 48, doc.y);
  doc.moveDown(0.2);
  doc.fontSize(19).fillColor(COLORS.ink).font('Helvetica-Bold').text(title);
  if (subtitle) {
    doc.moveDown(0.2);
    doc.fontSize(9.5).fillColor(COLORS.slate).font('Helvetica').text(subtitle);
  }
  doc.moveDown(0.7);
  doc.strokeColor(COLORS.blue).lineWidth(1.5).moveTo(48, doc.y).lineTo(140, doc.y).stroke();
  doc.moveDown(0.9);
}

function drawBox(x, y, w, h, title, body, accent = COLORS.blue, fill = '#FFFFFF') {
  doc.save();
  doc.roundedRect(x, y, w, h, 7).fillAndStroke(fill, accent);
  doc.fontSize(9).fillColor(accent).font('Helvetica-Bold').text(title, x + 9, y + 8, { width: w - 18 });
  if (body) {
    doc.fontSize(7.6).fillColor(COLORS.slate).font('Helvetica').text(body, x + 9, y + 23, { width: w - 18, lineGap: 1.8 });
  }
  doc.restore();
}

// PAGE 1: Cover
doc.rect(0, 0, doc.page.width, 16).fill(COLORS.blue);
doc.rect(doc.page.width / 2, 0, doc.page.width / 2, 16).fill(COLORS.violet);
if (fs.existsSync(LOGO_PATH)) {
  doc.image(LOGO_PATH, doc.page.width / 2 - 135, 110, { width: 270 });
}
doc.y = 355;
doc.fontSize(34).fillColor(COLORS.ink).font('Helvetica-Bold').text('Rent Kr', { align: 'center' });
doc.fontSize(11.5).fillColor(COLORS.blue).font('Helvetica-Bold').text('RENT  •  BOOK  •  BUY  •  SELL  •  HIRE  •  DELIVER', { align: 'center' });
doc.moveDown(1.1);
doc.fontSize(17).fillColor(COLORS.ink).font('Helvetica').text('International Super App v2 Blueprint', { align: 'center' });
doc.text('& Cross-Platform Technical Architecture', { align: 'center' });

doc.roundedRect(72, 505, doc.page.width - 144, 152, 10).fillAndStroke(COLORS.surface, COLORS.border);
doc.fontSize(9.5).fillColor(COLORS.ink).font('Helvetica-Bold').text('COMPLETE V2 SUPER APP SCOPE', 92, 522);
doc.fontSize(9).fillColor(COLORS.slate).font('Helvetica');
const highlights = [
  '• 525+ Organized Initial Listings across 13 Marketplace Categories (incl. Medicines & Rx)',
  '• Micro-Rental Engine: 5-Minute (~$1 / PKR 280), 15min, 30min, Hour, Day, Week, Month',
  '• 10 International Hubs, 10 Currencies & Privacy-Safe Approximate Map Discovery',
  '• Unified Cart, 6 Bank Partners (Auto Discounts/Cashback) & Store POS Device Registry',
  '• Direct Price Offers, Taxi/Delivery/Worker Dispatch, Broker Commissions & Legal Center',
  '• Dual Backend: Laravel 11 Migrations + Live Node.js/Express/WebSocket Hub',
  '• Web, iOS (Cupertino), Android (M3), Mobile Preview & Expanded 8-Role Admin Console',
];
highlights.forEach((line, i) => doc.text(line, 92, 542 + i * 15));

doc.fontSize(8.5).fillColor(COLORS.muted).text('International Commercial Marketplace Blueprint  •  Edition v2.0 (2027)', 48, 742, { align: 'center' });
addFooter(1);

// PAGE 2: 13 Categories & Micro-Rental Economy
doc.addPage();
addSectionTitle(
  '01',
  '13-Category International Marketplace',
  '525 seeded commercial listings across everyday life, healthcare, education, transport, and work.'
);
const cats = [
  ['01. Real Estate & Property (50)', 'Houses, apartments, student hostels, offices, warehouses, parking & halls.'],
  ['02. Vehicles & Transport (50)', 'Cars, luxury SUVs, EVs, bikes, trucks, vans, airport transfers & taxis.'],
  ['03. Groceries & Essentials (50)', 'Produce, meat, dairy, grains, household, baby & pet supplies.'],
  ['04. Bakery & Food (45)', 'Restaurants, cafes, bakeries, desserts, catering & meal plans.'],
  ['05. Medicines & Pharmacy (45)', 'OTC, wellness, devices & Rx-flagged items requiring pharmacist review.'],
  ['06. Clothing & Fashion (40)', 'Occasion wear, formal rentals, footwear, bags & accessories.'],
  ['07. Electronics & Tech (45)', 'Laptops, cinema rigs, phones, drones & Try Before You Buy.'],
  ['08. Furniture & Home (35)', 'Sofas, beds, desks, appliances, event seating & office fit-outs.'],
  ['09. Tools & Machinery (35)', 'Power tools, generators, scaffolding, farm & industrial gear.'],
  ['10. Education & Students (35)', 'Textbooks, lab kits, tutoring, starter bundles & uni housing.'],
  ['11. Professional Services (35)', 'IT, design, legal, photo/video, tutoring, repair & cleaning.'],
  ['12. Agents & Workers (30)', 'Electricians, plumbers, movers, drivers, guards & helpers.'],
  ['13. Lifestyle & Events (30)', 'Camping gear, sports, music instruments, decor & baby gear.'],
];
let cy = doc.y;
cats.forEach(([title, desc], idx) => {
  const col = idx % 2;
  const row = Math.floor(idx / 2);
  const accent = idx === 4 ? COLORS.rose : col === 0 ? COLORS.blue : COLORS.violet;
  drawBox(48 + col * 255, cy + row * 52, 244, 44, title, desc, accent, COLORS.bg);
});

doc.y = cy + 7 * 52 + 20;
doc.fontSize(12).fillColor(COLORS.ink).font('Helvetica-Bold').text('Micro-Rental Time-Access Model');
doc.moveDown(0.35);
const units = [
  ['5 Minutes', '~PKR 280 ($1)', 'Bikes, power banks, tools'],
  ['15–30 Min', 'Scaled rate', 'Campus & quick errands'],
  ['Hourly', 'Dynamic', 'Workers, studio gear, rides'],
  ['Day / Week', 'Standard', 'Cars, cameras, tents, clothes'],
  ['Month', 'Long-term', 'Housing, hostels, offices'],
];
const uy0 = doc.y;
units.forEach(([label, rate, use], i) => {
  drawBox(48 + i * 101, uy0, 95, 58, label, `${rate}\n${use}`, i === 0 ? COLORS.green : COLORS.blue, '#FFFFFF');
});
addFooter(2);

// PAGE 3: Multi-Bank Payments, Discounts & POS Ecosystem
doc.addPage();
addSectionTitle(
  '02',
  'Unified Checkout, Bank Partners & Store POS',
  'Server-authoritative pricing, automatic partner bank discounts, cashback & tokenized POS registry.'
);
const py = doc.y;
drawBox(48, py, 240, 125, 'UNIFIED SHOPPING CART', '• Mixed items: rent + buy + food + Rx medicine\n• Delivery fee & platform fee calculated on server\n• Deposit tracked separately as refundable escrow\n• Prescription warning flag surfaced pre-checkout\n• Supported methods: Wallet, Tokenized Card,\n  QR POS, Bank Transfer, Cash on Delivery', COLORS.blue);
drawBox(306, py, 240, 125, 'PARTNER BANK DISCOUNT ENGINE', '• 6 Seeded Banks: HBL, Meezan, Standard Chartered,\n  Emirates NBD, HSBC & Rent Kr Co-Brand\n• Auto-applies % discount & cashback per category\n• Enforces min spend & max discount cap server-side\n• Supports 0% / promotional instalment plan flags\n• Transparent sandbox notice for live bank rails', COLORS.violet);
drawBox(48, py + 142, 498, 92, 'STORE POS DEVICE REGISTRY & SECURITY PRINCIPLE', '• Registers physical terminal serial, model, provider, store, city, QR/contactless capabilities & live online/offline/maintenance status.\n• Aggregates terminal volume & transaction counts in Admin Console without exposing customer payment credentials.\n• STRICT SECURITY RULE: Rent Kr never collects or stores raw card PANs, CVVs, or banking PINs anywhere in client state, logs, or database tables. Production integrations use PCI-DSS tokenized SDKs and signed webhooks.', COLORS.green, '#ECFDF5');

doc.y = py + 258;
doc.fontSize(12).fillColor(COLORS.ink).font('Helvetica-Bold').text('Promo Campaigns & Direct Offer Negotiation');
doc.moveDown(0.4);
const promoBullets = [
  ['WELCOME10', '10% off eligible orders up to PKR 5,000 (server-verified redemption caps).'],
  ['STUDENT15', '15% international student discount across housing, education & tech rentals.'],
  ['HEALTH10', '10% discount on OTC wellness & home medical equipment orders.'],
  ['Direct Offers', 'Buyers propose custom prices; vendors accept, reject, or send counteroffers in real time via WebSocket.'],
];
promoBullets.forEach(([k, v]) => {
  doc.fontSize(9.2).fillColor(COLORS.blue).font('Helvetica-Bold').text(`${k}: `, { continued: true });
  doc.fillColor(COLORS.slate).font('Helvetica').text(v);
  doc.moveDown(0.35);
});
doc.moveDown(0.6);
doc.fontSize(12).fillColor(COLORS.ink).font('Helvetica-Bold').text('Pricing & Settlement Pipeline');
doc.moveDown(0.35);
['1. Cart/Booking submitted with item IDs, durations, optional bankPartnerId & promoCode',
 '2. Server loads authoritative listing prices from DB (ignores any client-submitted totals)',
 '3. Pricing engine checks minSpend, category eligibility, discount cap & cashback %',
 '4. Atomic transaction writes order/booking + wallet ledger + cashback credit + audit log',
 '5. WebSocket hub pushes order:created / booking:created live to customer, vendor & admin',
].forEach((step) => {
  doc.fontSize(9).fillColor(COLORS.slate).font('Helvetica').text(step);
  doc.moveDown(0.25);
});
addFooter(3);

// PAGE 4: System Architecture & Dual-Backend Split
doc.addPage();
addSectionTitle(
  '03',
  'System Architecture & Dual-Backend Topology',
  'Four synchronized client experiences powered by Laravel 11 + Node.js WebSocket Hub.'
);
const sy = doc.y;
drawBox(48, sy, 498, 76, 'CLIENT TIER — CROSS-PLATFORM EXPERIENCES', '', COLORS.blue, '#EFF6FF');
drawBox(58, sy + 27, 88, 39, 'Web App', 'Desktop + Ops', COLORS.ink);
drawBox(155, sy + 27, 88, 39, 'iOS App', 'Cupertino UI', COLORS.ink);
drawBox(252, sy + 27, 88, 39, 'Android App', 'Material 3', COLORS.ink);
drawBox(349, sy + 27, 88, 39, 'Mobile Home', 'App Mockups', COLORS.royal);
drawBox(446, sy + 27, 88, 39, 'Admin Panel', '8-Role RBAC', COLORS.violet);

doc.strokeColor(COLORS.blue).lineWidth(1.4).moveTo(170, sy + 76).lineTo(170, sy + 112).stroke();
doc.strokeColor(COLORS.violet).lineWidth(1.4).moveTo(426, sy + 76).lineTo(426, sy + 112).stroke();

drawBox(48, sy + 112, 240, 128, 'LARAVEL 11 CORE (Production Blueprint)', '• Sanctum Tokens & RoleMiddleware\n• Migrations v1 + v2 (17+ Relational Tables)\n• Escrow Wallet, Bank Offers & POS Tables\n• Direct Offers, Dispatch & Broker Models\n• Legal Acceptance Audit Trail\n• Signed RealtimeBridge Webhooks', COLORS.blue);
drawBox(306, sy + 112, 240, 128, 'NODE.JS + EXPRESS + WS HUB (Preview Live)', '• Express REST API mirroring Laravel v1\n• WebSocket /ws Multi-Entity Event Bus\n• Paginated 525-Listing Query Engine\n• Server-Side Pricing & Promo Calculator\n• Vector PDF Blueprint Generator\n• Automated API & RBAC Smoke Suite', COLORS.violet);

drawBox(48, sy + 266, 158, 60, 'PostgreSQL 16', 'Relational ledger, FKs\nUUID PKs & geo indexes', COLORS.ink, COLORS.surface);
drawBox(218, sy + 266, 158, 60, 'Redis 7', 'WS pub/sub fan-out\nCache & dispatch queues', COLORS.royal, COLORS.surface);
drawBox(388, sy + 266, 158, 60, 'External Providers', 'PCI Gateways · SMS OTP\nSMTP · Maps · Rx Verify', COLORS.green, COLORS.surface);

doc.y = sy + 356;
doc.fontSize(9.2).fillColor(COLORS.amber).font('Helvetica-Bold').text('Environment Transparency: ', { continued: true });
doc.fillColor(COLORS.slate).font('Helvetica').text('Preview runs Node.js 22 without PHP 8.3 installed. Live state executes on server.ts with atomic JSON persistence; docker-compose.yml brings up PostgreSQL, Redis, Laravel, and Node.js together in production.');
addFooter(4);

// PAGE 5: Expanded Database Schema (v1 + v2)
doc.addPage();
addSectionTitle(
  '04',
  'Database Entity Map (v1 + v2 Migrations)',
  'Referential integrity across marketplace, payments, healthcare compliance, dispatch & governance.'
);
const ey = doc.y;
drawBox(48, ey, 158, 96, 'users & roles', 'PK id · email · role (8)\nwallet_balance_pkr\nescrow_held_pkr · loyalty\ntrust_score · referral_code', COLORS.blue);
drawBox(218, ey, 158, 96, 'listings (525+)', 'PK id · SKU · category (13)\nsubcategory · modes[]\ncountry · lat/lng (approx)\nmicro_5min · requires_rx', COLORS.royal);
drawBox(388, ey, 158, 96, 'bookings', 'PK id · invoice_number\nlisting/customer/vendor FK\nprice_unit (5min–month)\nbank_discount · escrow', COLORS.violet);

drawBox(48, ey + 112, 158, 86, 'bank_partners', 'PK id · short_code\ndiscount_% · cashback_%\nmin_spend · max_cap\neligible_categories[]', COLORS.green, COLORS.bg);
drawBox(218, ey + 112, 158, 86, 'pos_devices', 'PK id · terminal_serial\nvendor_id · provider\nQR / contactless flags\nstatus · volume_pkr', COLORS.green, COLORS.bg);
drawBox(388, ey + 112, 158, 86, 'payment_orders', 'PK id · order_number\nitems[] · payment_method\nbank/promo discount\nfulfillment_status', COLORS.green, COLORS.bg);

drawBox(48, ey + 214, 158, 84, 'direct_offers', 'PK id · listing_id\nbuyer/vendor FK\noriginal / offered / counter\nstatus lifecycle', COLORS.amber, COLORS.bg);
drawBox(218, ey + 214, 158, 84, 'dispatch_jobs', 'PK id · job_number\ntype: taxi/food/med/worker\npickup / dropoff · fare\nstatus · assignee', COLORS.amber, COLORS.bg);
drawBox(388, ey + 214, 158, 84, 'broker_leads & promos', 'deal_value · commission_%\ncode · redemption_cap\nvalid_until · active', COLORS.slate, COLORS.bg);

drawBox(48, ey + 314, 240, 74, 'legal_documents & acceptances', 'Audiences: customer, vendor, worker, broker, pharmacy\nVersioned summaries + timestamped user acceptance', COLORS.rose, '#FFF1F2');
drawBox(306, ey + 314, 240, 74, 'audit_logs, messages & wallet_tx', 'Immutable admin trail · real-time thread chat\ntopup/escrow/refund/payout/commission/cashback', COLORS.ink, COLORS.surface);
addFooter(5);

// PAGE 6: Operations Hub, Discovery & Legal
doc.addPage();
addSectionTitle(
  '05',
  'Operations Hub, Geo Discovery & Legal Center',
  'Taxi, delivery tracking, worker hiring, broker commissions, privacy-safe maps & digital consent.'
);
const oy = doc.y;
drawBox(48, oy, 240, 96, 'Taxi & Ride Booking', 'Economy, executive, EV & airport transfers with pickup/drop-off distance estimation, fare preview, and live dispatch status progression via WebSocket.', COLORS.blue);
drawBox(306, oy, 240, 96, 'Delivery Tracking Hub', 'Unified tracking for food, groceries, pharmacy medicines & courier packages: requested → assigned → en route → completed.', COLORS.green);
drawBox(48, oy + 110, 240, 96, 'On-Demand Worker Hiring', 'Book electricians, plumbers, movers, guards, cleaners & drivers for 1-hour shifts to full-day contracts with role matching and scheduled dispatch.', COLORS.violet);
drawBox(306, oy + 110, 240, 96, 'Broker & Referral Commissions', 'Brokers register client leads, track conversion value, earn configurable default commission %, and monitor referral codes.', COLORS.amber);
drawBox(48, oy + 220, 498, 92, 'Privacy-Safe Approximate Map Discovery & International Hubs', 'Users toggle cleanly between List View and Interactive Hub Map across 10 countries (PK, AE, GB, US, SA, CA, AU, SG) and filter by nearby university tags. To safeguard renter and landlord privacy, street-level residential addresses remain masked until an order or booking is confirmed.', COLORS.royal, '#EFF6FF');
drawBox(48, oy + 328, 498, 72, 'Legal Documentation & Digital Acceptance Center', 'Versioned agreements covering Customer Terms, Vendor Marketplace Rules, Worker Safety & Liability, Broker Commission Policy, and Pharmacy/Prescription Compliance. Every digital acceptance records userId, userName, and ISO timestamp.', COLORS.rose, '#FFF1F2');
addFooter(6);

// PAGE 7: Cross-Platform UI/UX & 8-Role Admin Panel
doc.addPage();
addSectionTitle(
  '06',
  'Cross-Platform Experiences & 8-Role RBAC Console',
  'Cohesive Rent Kr design language adapted natively for Web, iOS, Android, and Governance.'
);
const ui = doc.y;
drawBox(48, ui, 240, 102, 'Web Super App', '• 3-zone top bar + Unified Cart badge\n• 13-category filter + Country/City/Uni\n• List/Map toggle + Micro-rental filter\n• Direct Offer & Add to Cart workflows\n• Customer, Vendor & Broker Portals', COLORS.blue);
drawBox(306, ui, 240, 102, 'Operations Hub', '• Taxi booking & Delivery tracker\n• Worker hiring dispatch board\n• Broker pipeline & referral metrics\n• Bank Partners & Store POS showcase\n• Legal Agreements digital consent', COLORS.green);
drawBox(48, ui + 116, 240, 102, 'iOS & Android Experiences', '• Distinct Cupertino & Material 3 UI\n• Official glossy Rent Kr app icon\n• 13 category icons & live catalog sync\n• Native touch targets (>=44px)\n• Mobile Home Presentation mockups', COLORS.violet);
drawBox(306, ui + 116, 240, 102, 'Expanded Admin Panel (8 Roles)', '• Recharts analytics & health metrics\n• Bank Partners CRUD & discount toggles\n• Store POS Device registry & status\n• Promo campaigns & Rx moderation\n• RBAC matrix (8 roles × 11 perms)', COLORS.ink);

doc.y = ui + 245;
doc.fontSize(12).fillColor(COLORS.ink).font('Helvetica-Bold').text('Design System & Accessibility Standards');
doc.moveDown(0.4);
[
  'Typography: Plus Jakarta Sans (Display), DM Sans (UI Body), JetBrains Mono (SKUs, Invoices, API Specs).',
  'Color System: 60-30-10 neutral canvas paired with Rent Kr Sky (#0284C7), Royal (#2563EB) & Violet (#7C3AED).',
  'Clean Surfaces: Zero static pill clutter, tabular numerals on all prices, full Light & Dark mode parity.',
  'Accessibility: WCAG AA contrast, visible focus rings, keyboard-accessible dialogs, reduced-motion support.',
].forEach((t) => {
  doc.fontSize(9.2).fillColor(COLORS.slate).font('Helvetica').text(`• ${t}`);
  doc.moveDown(0.3);
});
addFooter(7);

// PAGE 8: Security, Verification & Deployment Roadmap
doc.addPage();
addSectionTitle(
  '07',
  'Security Controls, Testing & Production Roadmap',
  'Defense-in-depth protections, automated smoke tests, and required production integrations.'
);
[
  ['Password & Session Security', 'scryptSync + random salt + timingSafeEqual. HMAC-SHA256 tokens held strictly in JS memory, revocable on logout.'],
  ['Zero Raw Payment Credentials', 'Never stores card PAN, CVV, or bank PINs. Discounts & totals computed exclusively server-side.'],
  ['Admin Bootstrap Lock', 'First-run Admin Claim flow locks permanently once claimed or when ADMIN_BOOTSTRAP_PASSWORD is set.'],
  ['RBAC & Path Safety', '11-permission matrix checked on every mutation route; strict allowlist + path.resolve confinement on docs.'],
  ['Healthcare Compliance', 'Prescription medicines flagged (requiresPrescription) with mandatory patient acknowledgment & pharmacist review note.'],
].forEach(([k, v]) => {
  doc.fontSize(9.4).fillColor(COLORS.blue).font('Helvetica-Bold').text(`${k}: `, { continued: true });
  doc.fillColor(COLORS.slate).font('Helvetica').text(v);
  doc.moveDown(0.35);
});

doc.moveDown(0.7);
doc.roundedRect(48, doc.y, 498, 72, 8).fillAndStroke(COLORS.surface, COLORS.border);
const cmdY = doc.y + 12;
doc.fontSize(8.8).fillColor(COLORS.ink).font('Courier');
doc.text('npm run build          # Strict TypeScript check + Vite production bundle', 62, cmdY);
doc.text('npm run docs:pdf       # Regenerate this 8-page v2 vector blueprint PDF', 62, cmdY + 14);
doc.text('npm run test:api       # Run API, RBAC, 525-catalog, bank discount & PDF tests', 62, cmdY + 28);
doc.text('docker compose up -d   # Deploy PostgreSQL, Redis, Laravel 11 & Node.js WS', 62, cmdY + 42);

doc.y = cmdY + 82;
doc.fontSize(12).fillColor(COLORS.ink).font('Helvetica-Bold').text('Required External Keys for Full Commercial Launch');
doc.moveDown(0.35);
doc.fontSize(9.2).fillColor(COLORS.slate).font('Helvetica').text(
  '1. Managed PostgreSQL 16 + Redis 7 clusters running Laravel v1 & v2 migrations.\n' +
  '2. Licensed Payment Gateways (Stripe / JazzCash / EasyPaisa / Bank Acquire APIs) & PCI POS SDK webhooks.\n' +
  '3. SMS OTP / Email SMTP providers for 6-layer identity verification and invoice dispatch.\n' +
  '4. Licensed pharmacist verification portal for Rx medicine fulfillment compliance.\n' +
  '5. Map tiles / live GPS routing SDK for turn-by-turn taxi and delivery courier navigation.\n' +
  '6. Native iOS (Swift/SwiftUI) & Android (Kotlin/Compose) store builds consuming /api/v1.',
  { lineGap: 4 }
);
addFooter(8);

doc.end();
stream.on('finish', () => {
  const bytes = fs.statSync(OUT_PDF).size;
  console.log(`[Rent Kr] Generated v2 PDF blueprint: ${OUT_PDF} (${Math.round(bytes / 1024)} KB)`);
});
