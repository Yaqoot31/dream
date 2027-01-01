# 04 — UI/UX, Deep-Link Routing & Installable Mobile PWA Spec (v3.0)

## 1. Visual Identity & Official Brand Mark
- **Official Logo**: Glossy Rent Kr house-key monogram (`/assets/aistudio/Glossy_Rent_Kr_House_Key_Logo_a818b9a1.png`).
- **Color Palette (60-30-10)**: Neutral canvas (`#F8FAFC`/`#FFFFFF` light, `#070B14` dark), structural slate surfaces, and Sky (`#0284C7`) → Royal (`#2563EB`) → Violet (`#7C3AED`) accents.
- **Typography**: `Plus Jakarta Sans` (display), `DM Sans` (body/UI), `JetBrains Mono` (SKUs, URLs, invoices, tabular numbers).
- **Light & Dark Parity**: Full theme switching with WCAG AA contrast targets and semantic status colors paired with explicit text labels.

## 2. Deep-Link URL Routing Map
Every user journey maps to a real bookmarkable URL via the History API (`src/lib/router.ts`):
- `/` — Super App Home & Overview
- `/marketplace` — Explore All 13 Verticals Directory
- `/marketplace/:vertical` — Dedicated Vertical Landing Page (e.g., `/marketplace/vehicles`)
- `/marketplace/:vertical/:subcategory` — Filtered Subcategory Page (e.g., `/marketplace/vehicles/cars`)
- `/marketplace/:vertical/item/:id` — Full Listing Detail Page with specs, pricing calculator, provider metrics & verified reviews
- `/deals` — Deals, Promos & Bank Partner Offers Hub
- `/tracking` — Consent-Gated Live Tracking & Dispatch Hub
- `/finance` — Wallet, Escrow Ledger, Withdrawals & Locked Invoices
- `/support` — Help Center, Rule-Based Automated Assistant & Support Tickets
- `/mobile`, `/ios`, `/android` — Mobile Presentation & Native-Style Preview Modes
- `/admin` & `/admin/:section` — 8-Role RBAC Administration Console
- `/docs` — Editable Documentation Hub & In-Place Vector PDF Blueprint

## 3. Installable Mobile PWA Architecture
- Built with `vite-plugin-pwa` (Workbox service worker, `registerType: 'autoUpdate'`, `devOptions.enabled: true`).
- Web App Manifest: `display: 'standalone'`, `short_name: 'Rent Kr'`, `theme_color: '#0284C7'`, `background_color: '#0B1220'`.
- Generated PNG Icon Suite: `pwa-192x192.png` (`any`), `pwa-512x512.png` (`any`), `pwa-maskable-512x512.png` (14% safe-zone padding), and `apple-touch-icon.png` (`180x180`).
- Runtime Caching: Cache-First for Google Fonts & `/api/media/*` unique studio assets; Stale-While-Revalidate for `/api/v1/verticals`.
- Mobile UX: Persistent bottom navigation bar (`Home`, `Explore`, `Deals`, `Tracking`, `Profile`), reactive `OfflineIndicator` banner, and in-app `PWAInstallButton` supporting Chromium native prompt and iOS Safari Share → Add to Home Screen instructions.
