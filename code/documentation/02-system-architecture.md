# 02. System Architecture & Dual-Backend Design

## 1. Dual-Backend Responsibility Matrix
Rent Kr separates transactional governance from real-time communication to prevent business logic duplication and allow independent horizontal scaling.

| Concern | Laravel 11 Core API (`/backend-laravel`) | Node.js + Express + WS (`server.ts`) |
|---|---|---|
| Primary Domain | Users, listings, bookings, escrow ledger, invoices | WebSocket rooms, presence, live chat, push fan-out |
| Auth & RBAC | Sanctum tokens, `RoleMiddleware`, Spatie policies | HMAC-SHA256 bearer verification, scrypt hashing |
| Database | PostgreSQL 16 (atomic transactions, FKs, JSONB) | Preview atomic JSON store / Redis pub-sub in prod |
| Async Events | Dispatches signed webhook via `RealtimeBridge` | Broadcasts idempotent envelopes over `/ws` |
| Admin Governance | Role matrix, user moderation, settings, reporting | Live audit stream & health telemetry endpoint |

## 2. Four Interconnected Client Surfaces
1. **Web Application**: Full desktop and responsive marketplace, Customer Portal, and Vendor/Client Portal.
2. **iOS Application Experience**: Cupertino HIG navigation, Dynamic Island safe-area framing, inset grouped lists, bottom sheet booking.
3. **Android Application Experience**: Material Design 3 search pill bar, tonal elevation cards, bottom nav capsule, floating action button.
4. **Admin Governance Console**: Sidebar layout with analytics, user/role management, moderation, disputes, audit trail, settings, and integrations.

## 3. Environment Execution Note
The AI Studio live preview runs Node.js 22 without a PHP 8.3 runtime. All frontend workflows communicate with the live Express + WebSocket server in `server.ts`, which mirrors the Laravel API v1 contract. Production deployments launch both services via `docker-compose.yml`.
