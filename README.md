# Rent Kr — Smart Rental Ecosystem

**Rent • Book • Live Better**  
A cross-platform, broker-free rental ecosystem spanning **Web**, **iOS**, **Android**, **Mobile Home Screen Presentation**, **Admin Governance Panel**, **Laravel 11 Core Backend**, **Node.js + WebSocket Real-Time Hub**, and complete **Architecture Documentation + Vector PDF Blueprint**.

## Repository Structure
- `src/` — React 19 + TypeScript + Tailwind frontend:
  - `src/components/WebAppView.tsx` — Web landing, live 6-category marketplace, Customer Portal, Vendor Portal
  - `src/components/IosExperience.tsx` — Native Cupertino-style iPhone 16 Pro experience
  - `src/components/AndroidExperience.tsx` — Material Design 3 Pixel-style experience
  - `src/components/MobilePresentationView.tsx` — Side-by-side iOS & Android home screens with official Rent Kr icon & module icons
  - `src/components/AdminPanel.tsx` — Fully functional Admin Governance Console (Analytics, Users, RBAC, Listings, Bookings, Audit Logs, Settings, Health)
  - `src/components/DocsHub.tsx` — Interactive Architecture & Documentation viewer with PDF download
- `server.ts` & `server/` — Live Node.js + Express + WebSocket (`/ws`) backend with scrypt auth, HMAC-SHA256 sessions, RBAC, atomic escrow store, and PDF delivery
- `backend-laravel/` — Production Laravel 11 backend codebase (PostgreSQL migrations, Sanctum routes, `RoleMiddleware`, atomic `BookingController`, `RealtimeBridge`)
- `code/documentation/` — Editable Markdown specs, SVG diagrams, and generated `RentKr_Architecture_Blueprint.pdf`
- `scripts/generate-docs-pdf.mjs` — Regenerates the 6-page vector PDF blueprint
- `tests/api-smoke.test.mjs` — Automated API, RBAC, escrow, security, and PDF smoke test suite
- `docker-compose.yml` — Dual Laravel + Node.js + PostgreSQL 16 + Redis 7 production deployment topology

## Running Locally
```bash
npm install
npm run docs:pdf   # optional: regenerate PDF blueprint
npm run dev        # starts Express + WebSocket + Vite on http://0.0.0.0:3000
npm run test:api   # runs automated API & RBAC smoke tests against port 3000
npm run build      # TypeScript check + production bundle
```

## Security Notes
- Never commit `.env` files. Populate secrets using `.env.example`.
- Set `ADMIN_BOOTSTRAP_PASSWORD` in production, or claim the one-time Super Admin credential on first boot via the Admin login dialog.
- Preview runtime uses Node.js 22 without PHP 8.3; deploy with `docker-compose.yml` to run both Laravel 11 and Node.js together.
