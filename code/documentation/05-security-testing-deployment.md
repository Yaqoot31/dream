# 05. Security, Testing & Deployment Strategy

## 1. Security Controls
- **Password Hashing**: `crypto.scryptSync` with per-user 16-byte random salt and `crypto.timingSafeEqual` verification (Laravel uses bcrypt/argon2id in production).
- **Session Management**: HMAC-SHA256 signed bearer tokens held strictly in JS memory (`Authorization: Bearer`), revocable on logout via token JTI blocklist.
- **First-Run Admin Claim**: When `ADMIN_BOOTSTRAP_PASSWORD` is unset, a one-time bootstrap endpoint hashes and locks the first claimed Super Admin credential atomically.
- **RBAC Enforcement**: Server-side middleware (`requireRoles` in Node.js, `RoleMiddleware` in Laravel) validates every admin and owner-scoped mutation.
- **Input & File Safety**: Strict allowlist + path confinement (`path.resolve` boundary check) on documentation endpoints, URL scheme validation against `javascript:`/`data:`, and React auto-escaped rendering.

## 2. Testing & Quality Assurance
- **Automated API Smoke Tests** (`npm run test:api`): Verifies health endpoint, public config, unauthorized rejection on admin routes, registration, RBAC enforcement, listing creation, escrow booking flow, audit logs, and PDF blueprint delivery.
- **TypeScript & Vite Compilation**: `npm run build` validates strict TypeScript compilation and asset bundling.
- **Manual Cross-Platform Matrix**: Verified across 1440px desktop, 1024px tablet, and 390px mobile viewports in both Light and Dark themes.

## 3. Production Deployment Checklist
1. Copy `.env.example` to `.env` and populate `DB_PASSWORD`, `ADMIN_BOOTSTRAP_PASSWORD`, `PAYMENT_GATEWAY_KEY`, `SMS_PROVIDER_KEY`, and SMTP settings.
2. Run `docker compose up -d --build` to launch PostgreSQL 16, Redis 7, Laravel 11 API (port 8000), and Node.js WebSocket + SPA server (port 3000).
3. Run Laravel migrations: `docker compose exec laravel-api php artisan migrate --force`.
4. Terminate TLS at an Nginx/Cloudflare reverse proxy forwarding `/ws` upgrades to Node.js and `/api/v1` to Laravel.
