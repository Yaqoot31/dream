# 03 — Database Schema & API v1 Specification (v3.0)

## 1. Core & Expanded Entities (Schema v4 — PostgreSQL Migration Ready)

- **Identity & Access**: `users` (8 roles, wallet, escrow, loyalty, verification/trust score), `roles` (11 permission flags), `audit_logs`, `fraud_alerts`.
- **Marketplace & Media**: `listings` (525+ items across 13 categories, approximate privacy geo, micro-rental 5-min pricing, Rx flag), `image_assets` (544 unique content-addressed visual assets with uniqueness & audit checks).
- **Commerce & Finance**: `bookings` & `orders` (both store immutable **locked snapshots**: `lockedCountryCode`, `lockedCurrency`, `lockedExchangeRate`, `lockedTaxPercent`, `lockedTaxAmountPkr`, `lockedFinalAmountInCurrency`), `wallet_transactions`, `withdrawal_requests`, `deals`, `promo_campaigns`, `bank_partners` (6 sample banks), `pos_devices` (zero raw PAN/CVV/PIN).
- **Live Operations & Trust**: `dispatch_jobs`, `tracking_sessions` (consent-gated + `isDemoSimulation` flag + ping history), `direct_offers`, `broker_leads`, `reviews` (verified completed-booking-only with integrity hash), `support_tickets`, `legal_documents` & `legal_acceptances`, `country_profiles`, `fx_state`, `system_settings`.

## 2. Modular Monolith API v1 Gateway (`/api/v1/*`)

- `GET /api/v1/health` — Service status, version, vertical/listing/asset counts, FX source.
- `GET /api/v1/architecture` — Machine-readable Modular Monolith architecture map.
- `GET /api/v1/verticals` — All 13 verticals with live approved listing counts, micro-rental counts, subcategories, and compliance flags.
- `GET /api/v1/verticals/:slug` — Vertical metadata, country/city/subcategory facets, and featured listings.
- `GET /api/v1/verticals/:slug/listings` — Paginated vertical search (`subcategory`, `city`, `country`, `mode`, `q`, `microRental`, `rxStatus`, `spec`, `sort`, `page`, `limit`, `countryCode`), enriched with `tags`, `bestDiscountPercent`, and `verticalSpecs`.
- `GET /api/v1/listings/:id` — Full listing detail payload with vertical specs, provider metrics, verified reviews, and related items.

## 3. Core Shared Service Endpoints (`/api/*`)

- **Auth**: `POST /api/auth/{register,login,logout,claim-admin,verify-step}`, `GET /api/auth/{status,me}`
- **Media**: `GET /api/media/:assetId.svg` (immutable `Cache-Control` + `ETag`/`304`), `GET /api/admin/images/{,audit}`, `PATCH /api/admin/images/:assetId`, `POST /api/admin/images/repair`
- **Geo & FX**: `GET /api/geo/detect`, `GET /api/pricing/rates`, `POST /api/admin/fx/refresh`
- **Checkout & Finance**: `POST /api/payments/evaluate`, `POST /api/orders/checkout`, `POST /api/bookings`, `GET /api/finance/summary`, `GET /api/finance/invoice/:ref`, `POST /api/finance/withdrawals`
- **Deals, Tracking, Reviews, Support**: `GET /api/deals`, `GET /api/tracking`, `POST /api/tracking/:jobId/ping`, `PATCH /api/tracking/:jobId/consent`, `GET/POST /api/reviews`, `GET /api/support/kb`, `POST /api/support/assistant`, `GET/POST /api/support/tickets`
- **Docs**: `GET /api/docs/manifest`, `GET /api/docs/file?name=...` (strict allowlist + path confinement), `GET /api/docs/pdf`
- **WebSocket `/ws`**: `listing:*`, `booking:*`, `order:*`, `offer:*`, `dispatch:*`, `bank:updated`, `pos:updated`, `message:created`, `notification:created`, `audit:created`, `config:updated`.
