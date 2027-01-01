# 02 — System Architecture: Modular Monolith Blueprint (v3.0)

## 1. Why a Modular Monolith First?
Rather than deploying 13 separate disconnected microservices and databases, Rent Kr implements a **Modular Monolith**:
- One shared TypeScript/Node.js repository, atomic deployment pipeline, and cohesive relational domain model.
- Clear internal module boundaries (`/server/verticals.ts`, `/server/routesV1.ts`, `/server/routesV4.ts`, `/server/currency.ts`, `/server/pricing.ts`, `/server/imageRegistry.ts`, `/server/knowledgeBase.ts`, `/server/rateLimit.ts`).
- Enables fast testing, atomic transactions across mixed-category unified carts, and future horizontal extraction of high-traffic verticals (e.g., `vehicles`, `logistics`, `tracking`) into standalone services when volume justifies it.

## 2. Layered Architecture

1. **Frontend Applications Layer**
   - Web Application (Desktop & Responsive Marketplace + Listing Detail Pages)
   - Installable Mobile PWA (`vite-plugin-pwa`, standalone manifest, service worker, Workbox caching, mobile bottom navigation bar)
   - Provider / Vendor Portal (listing creation with duplicate-URL guard, offers, dispatch)
   - Admin Governance Portal (8-role RBAC console across 19 modules)
2. **API Gateway & Authentication Layer**
   - Unified Express 5 gateway exposing `/api/v1/*` modular vertical routes + `/api/*` compatibility endpoints
   - HMAC-SHA256 bearer auth, `scryptSync` password hashing, token revocation blocklist, sliding-window rate limiting, input sanitization, and strict RBAC middleware
3. **13 Marketplace Vertical Modules**
   - Property, Vehicles, Grocery, Food, Pharmacy, Fashion, Technology, Equipment, Education, Workers, Logistics, Travel, Local Services
   - Each module defines its own subcategories, compliance notices, facet filters, and deterministic specification tables while reusing shared listing storage & unique image assets.
4. **Shared Business Services**
   - Payments & Unified Checkout (`server/pricing.ts`)
   - Multi-Currency & Live FX (`server/currency.ts` with `open.er-api.com`)
   - Consent-Gated Live Tracking & Dispatch (`/api/tracking`, WebSocket `/ws`)
   - Deals, Promos & 6 Sample Bank Partners
   - Escrow Wallet, Locked Invoices & Withdrawals (`/api/finance/*`)
   - Verified Reviews (`/api/reviews`, completed-booking-only)
   - Help Center, Rule-Based Assistant & Support Ticket Threads (`/api/support/*`)
   - Centralized Unique Image Registry (544 assets, `ETag`/`304`, 409 duplicate blocking)
5. **Infrastructure Layer**
   - **Live Preview Runtime**: Node.js 22 + Express 5 + WebSocket + Atomic JSON Store v4 (no PHP runtime in preview).
   - **Production Target**: PostgreSQL 16 (with Laravel 11 migration blueprints preserved in `/backend-laravel`), Redis 7 pub/sub & queues, AWS S3 / object storage for uploaded media, TLS reverse proxy, monitoring, and automated daily backups.
