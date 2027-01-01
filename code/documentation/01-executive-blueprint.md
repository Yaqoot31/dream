# 01 — Executive Product Blueprint (Rent Kr Super App v3.0 — Modular Monolith)

**Brand Name:** Rent Kr  
**Tagline:** Rent • Book • Buy • Sell • Hire • Deliver  
**Architecture Decision:** **Modular Monolith** (single cohesive codebase hosting 13 dedicated marketplace vertical modules, shared business services, API Gateway, Web App, Installable Mobile PWA, Provider Portal, and Admin Governance Portal — avoiding 13 disconnected applications).  
**Vision:** One international digital super app enabling people across 10+ global hubs to rent (including 5-minute micro-rentals), buy, sell, book rides, order groceries/food/medicines, hire vetted workers, and pay through multi-currency checkout with partner bank offers, locked invoices, live tracking, and verified reviews.

## 1. Complete 13 Dedicated Marketplace Verticals (525 Seeded Listings & 544 Unique Assets)

Every vertical has a dedicated deep-link URL (`/marketplace/:vertical`, `/marketplace/:vertical/:subcategory`, `/marketplace/:vertical/item/:id`), a modular `/api/v1/verticals/:slug/*` gateway API, industry-specific filters, deterministic specification tables, and tailored compliance notices:

| # | Vertical Slug | Route | Mapped DB Category | Vertical Name | Key Capabilities |
|---|---|---|---|---|---|
| 1 | `property` | `/marketplace/property` | `housing` | Property & Real Estate | Houses, apartments, hostels, offices, warehouses, parking, event halls, privacy-masked addresses |
| 2 | `vehicles` | `/marketplace/vehicles` | `vehicles` | Vehicles & Transportation | Cars, SUVs, EVs, bikes, vans, trucks, taxis, airport transfers, mileage & insurance specs |
| 3 | `grocery` | `/marketplace/grocery` | `groceries` | Grocery & Supermarket | Fresh produce, dairy, pantry, meat, household, cold-chain flags, unit weights |
| 4 | `food` | `/marketplace/food` | `food` | Bakery, Food & Restaurants | Restaurants, bakeries, cafes, catering, prep times, dietary tags |
| 5 | `pharmacy` | `/marketplace/pharmacy` | `medicines` | Pharmacy & Healthcare | OTC wellness, medical devices & Rx-flagged medicines (pharmacist review required) |
| 6 | `fashion` | `/marketplace/fashion` | `fashion` | Fashion, Clothing & Lifestyle | Bridal, formal wear, footwear, bags, jewelry, size/occasion filters, dry-clean included |
| 7 | `technology` | `/marketplace/technology` | `electronics` | Technology, Electronics & Gadgets | Laptops, cameras, phones, audio, gaming, Try Before You Buy, damage waiver |
| 8 | `equipment` | `/marketplace/equipment` | `tools`, `furniture` | Tools, Equipment & Machinery | Power tools, generators, scaffolding, home furniture & appliances, inspection dates |
| 9 | `education` | `/marketplace/education` | `education` | Student Hubs & Education | Textbooks, lab kits, tutoring, starter bundles, STUDENT15 promo |
| 10 | `workers` | `/marketplace/workers` | `hiring` | Workers, Freelancers & Services | Electricians, plumbers, movers, drivers, guards, hourly/shift dispatch |
| 11 | `logistics` | `/marketplace/logistics` | `vehicles`, `hiring` | Delivery, Logistics & Moving | Parcel couriers, cargo vans, heavy trucks, moving crews, payload & ETA windows |
| 12 | `travel` | `/marketplace/travel` | `lifestyle` | Travel, Events & Experiences | Camping gear, sports kits, musical instruments, party decor, cancellation policy |
| 13 | `local-services` | `/marketplace/local-services` | `services` | Local Services & Business Deals | IT/design experts, photo/video, legal/tax advisory, repairs, bank/loyalty deals |

## 2. Micro-Rental Economy & Global Multi-Currency Pricing

- **5-Minute Micro-Rentals (`5min`)** starting around **PKR 280 (~$1 USD)** alongside `15min`, `30min`, `hour`, `day`, `week`, `month`, `item`, and `trip`.
- **Automatic Country Detection & Live FX**: Uses `open.er-api.com` with reference fallback and per-country VAT/sales tax, service fees, and delivery bases (`PK`, `GB`, `US`, `AE`, `SA`, `CA`, `AU`, `SG`, `EU`, `IN`).
- **Immutable Locked Invoices**: Once placed, bookings and orders freeze currency code, exchange rate, tax rate, tax amount, discounts, and final payable amount permanently.

## 3. Eight-Role Ecosystem & 19-Section Admin Console

Roles: `super_admin`, `admin`, `moderator`, `vendor`, `broker`, `driver`, `worker`, `customer` — governed by 11 granular permission flags enforced server-side.  
Admin Console spans Overview, Analytics, Users, Roles/RBAC, Listings, Bookings, Deals & Offers, Countries & FX, Finance & Payouts, Bank Partners, Store POS Registry, Promos, Reviews & Scores, Support Tickets, Fraud & Security, Image QA, Disputes, Audit Logs, and System Settings.

## 4. Honest Live vs. Demo / Sandbox Disclosure

- **Live in Preview**: Modular Monolith `/api/v1/*` + `/api/*` API, 525 seeded listings, 544 unique verified image assets with immutable `ETag`/`304`, deep-link URL routing across 13 verticals, installable Mobile PWA (manifest + service worker + PNG/maskable icons + install prompt + offline banner), live FX (`open.er-api.com`), server-side pricing/tax/discount calculator, escrow ledger, locked invoices, completed-booking-only reviews, Help Center + rule-based automated assistant, support tickets, sliding-window rate limiting, RBAC, and in-place vector PDF generation.
- **Demonstration / Sandbox Data**: Sample catalog listings, 6 sample bank partnerships (HBL, Meezan, Standard Chartered, Emirates NBD, HSBC, Rent Kr Co-Brand), simulated demo tracking routes, sandbox wallet/withdrawals, and rule-based assistant.
- **Requires Production Credentials**: Managed PostgreSQL 16 + Redis 7 + S3 storage, live payment gateways (Stripe/JazzCash/EasyPaisa/bank rails), PCI POS terminal webhooks, SMS OTP/SMTP, licensed pharmacist Rx verification, and live GPS fleet keys.
