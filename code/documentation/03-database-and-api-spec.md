# 03 — Database Schema & REST / WebSocket API Specification (v2)

## 1. Core & Super App Tables (`backend-laravel/database/migrations/`)

Migration `2027_01_01_000001_create_rentkr_schema.php` defines `users`, `roles`, `listings`, `bookings`, `wallet_transactions`, `messages`, `notifications`, `audit_logs`, and `system_settings`.

Migration `2027_01_01_000002_add_superapp_payments_and_ops.php` adds:
- Extended `listings` columns (`sku`, `store_name`, `subcategory`, `modes`, `country`, `country_code`, `region`, `lat`, `lng`, `approximate_location_only`, `university`, `micro_rental_supported`, `micro_5min_price_pkr`, `requires_prescription`).
- `bank_partners` — Participating banks, card networks, percent discounts, cashback, min spend, max discount, instalment months, eligible categories.
- `pos_devices` — Registered store POS terminals (`terminal_serial`, `model`, `provider`, QR/contactless flags, status, transaction volume). **Zero raw card PAN, CVV, or PIN fields.**
- `payment_orders` — Unified multi-item orders with server-computed subtotal, deposit, delivery fee, platform fee, bank discount, promo discount, cashback, and fulfillment status.
- `direct_offers` — Buyer-vendor negotiation offers, counteroffers, and acceptance lifecycle.
- `dispatch_jobs` — Taxi rides, food/grocery/medicine/package deliveries, and on-demand worker hiring jobs.
- `broker_leads` — Broker/referral pipeline and commission calculations.
- `promo_campaigns` — Time-limited discount codes and redemption caps.
- `legal_documents` & `legal_acceptances` — Versioned policies with timestamped user acceptance.

## 2. REST API Endpoints (Mirrored in `server.ts` & Laravel v1 Contract)

### Public & Discovery
- `GET /api/health` — Service status, schema version, counts (525 listings, 8 roles, bank/POS/promo counts).
- `GET /api/listings` — Paginated search supporting `category`, `subcategory`, `country`, `city`, `university`, `mode`, `q`, `tryBeforeBuy`, `microRental`, `sort`, `page`, `limit`, `includeAll`.
- `GET /api/banks`, `GET /api/pos`, `GET /api/promos`, `GET /api/legal`, `GET /api/settings/public`.

### Auth, Profile & Wallet
- `POST /api/auth/register` (supports `customer`, `vendor`, `broker`, `driver`, `worker` roles)
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `POST /api/auth/claim-admin` (one-time secure bootstrap; locks once claimed)
- `POST /api/wallet/topup`, `GET /api/wallet/transactions`

### Unified Cart Checkout, Offers & Bookings
- `POST /api/payments/evaluate` — Server-authoritative cart pricing + auto bank discount + promo code calculation.
- `POST /api/orders/checkout` — Atomic unified order placement (wallet/card_token/qr_pos/bank_transfer/cod sandbox).
- `GET /api/orders` — Customer/admin order history.
- `POST /api/bookings` — Single-listing booking supporting micro-rental `priceUnit` (`5min`–`month`), bank discount, promo code, `prescriptionNote`.
- `GET/POST/PATCH /api/offers` — Direct offer negotiation (accept, reject, counter).

### Operations, Brokers & Legal
- `GET/POST/PATCH /api/dispatch` — Taxi, delivery & worker hiring hub.
- `GET/POST /api/brokers/leads` — Broker referral deals and commission ledger.
- `POST /api/legal/:id/accept` — Digital timestamped policy acceptance.

### RBAC Admin Panel (`/api/admin/*`)
- `GET /api/admin/overview`, `GET /api/admin/users`, `PATCH /api/admin/users/:id`
- `GET /api/admin/roles`, `PATCH /api/admin/roles/:key`
- `PATCH /api/admin/listings/:id`, `PATCH /api/admin/bookings/:id`
- `POST/PATCH /api/admin/banks`, `POST/PATCH /api/admin/pos`, `POST/PATCH /api/admin/promos`
- `GET /api/admin/audit-logs`, `PATCH /api/admin/settings`, `GET /api/admin/integrations`

### Real-Time WebSocket Events (`/ws`)
`booking:created`, `booking:updated`, `order:created`, `order:updated`, `offer:updated`, `dispatch:updated`, `pos:updated`, `bank:updated`, `listing:updated`, `message:new`, `notification:new`, `audit:new`.

### Documentation
- `GET /api/docs/list`, `GET /api/docs/file?name=...` (allowlisted + path-confined), `GET /api/docs/pdf`.
