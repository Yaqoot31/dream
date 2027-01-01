# 05 — Security, Testing, Demo Disclosures & Deployment (v3.0)

## 1. Defense-in-Depth Security Controls
- **Authentication & Passwords**: `crypto.scryptSync` with per-user random salt and `crypto.timingSafeEqual`. HMAC-SHA256 bearer tokens held strictly in JS memory with explicit server-side revocation on logout.
- **RBAC & Rate Limiting**: 8 roles × 11 permission flags checked on every protected mutation. Sliding-window rate limiters protect `/api/auth`, `/api/orders`, `/api/finance`, and `/api/support` (emitting `X-RateLimit-*` headers).
- **Zero Raw Payment Credentials**: No card PAN, CVV, or banking PIN is collected or stored. Totals, country taxes, bank discounts, promo redemptions, and FX conversions are computed authoritatively on the server and frozen onto bookings/orders.
- **Review & Tracking Integrity**: Reviews require an owned completed transaction (`403` otherwise). Live tracking pings require consent and valid GPS coordinate bounds (`400`/`403` otherwise).
- **Path & Media Safety**: Strict allowlist + `path.resolve` confinement on `/api/docs/*`. Duplicate listing image URLs are rejected with `409 Conflict`.

## 2. Explicit Demonstration vs. Production Status
- **Demo / Sample Data**: 525 seeded catalog items, 6 sample bank partnerships, simulated demo tracking map routes, sandbox wallet credits/withdrawals, and rule-based Help Assistant are clearly labeled as demonstration data.
- **Live Systems in Preview**: Express 5 + WebSocket hub, `open.er-api.com` FX feed with fallback, 544 unique visual assets with immutable `ETag`/`304`, installable PWA manifest & service worker, and in-place PDF blueprint generation.
- **Production Launch Checklist**:
  1. Provision PostgreSQL 16, Redis 7, and S3-compatible object storage with automated backups & PITR.
  2. Configure environment variables (`ADMIN_BOOTSTRAP_PASSWORD`, payment gateway keys, SMS/SMTP, maps/GPS SDK, licensed pharmacist verification webhook).
  3. Run `npm run build` (`tsc -b && vite build`), `npm run docs:pdf` (regenerates `/code/documentation/RentKr_Architecture_Blueprint.pdf` in place), and `npm run test:api`.
  4. Serve behind TLS reverse proxy forwarding `/ws` upgrades, `/api/*`, and static PWA assets (`/manifest.webmanifest`, `/sw.js`).
