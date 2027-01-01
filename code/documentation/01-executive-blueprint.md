# 01 — Executive Product Blueprint (Rent Kr Super App v2)

**Brand Name:** Rent Kr  
**Tagline:** Rent • Book • Buy • Sell • Hire • Deliver  
**Vision:** One international digital super app enabling people in 10+ global hubs to rent (including 5-minute micro-rentals), buy, sell, book rides, order groceries/food/medicines, hire vetted workers, and pay through bank-partnered unified checkout with automatic card discounts and store POS support.

## 1. Complete 13-Category Marketplace (525 Seeded Listings)

| # | Category Key | Vertical | Seeded Count | Key Capabilities |
|---|--------------|----------|--------------|------------------|
| 1 | `housing` | Real Estate & Property | 50 | Houses, apartments, student hostels, offices, warehouses, parking, event spaces |
| 2 | `vehicles` | Vehicles & Transport | 50 | Cars, luxury SUVs, bikes, EVs, trucks, vans, airport transfers, chauffeur & taxi |
| 3 | `groceries` | Groceries & Daily Essentials | 50 | Produce, dairy, meat, grains, household, baby & pet supplies, express delivery |
| 4 | `food` | Bakery & Food Marketplace | 45 | Restaurants, cafes, bakeries, desserts, catering & meal subscriptions |
| 5 | `medicines` | Medicines & Pharmacy | 45 | OTC, wellness, medical devices, Rx-flagged prescription items (pharmacist review required) |
| 6 | `fashion` | Clothing & Fashion | 40 | Formal wear, bridal/occasion rentals, footwear, bags & accessories |
| 7 | `electronics` | Electronics & Tech | 45 | Laptops, cameras, cinema rigs, phones, drones, gaming & Try Before You Buy |
| 8 | `furniture` | Furniture & Home | 35 | Sofas, beds, desks, appliances, event seating & office fit-outs |
| 9 | `tools` | Tools & Machinery | 35 | Power tools, generators, scaffolding, farming & industrial gear |
| 10 | `education` | Education & Int'l Students | 35 | Textbooks, lab kits, tutoring, student starter bundles, visa prep & university housing |
| 11 | `services` | Professional Services | 35 | IT, design, legal consulting, photography, tutoring, repairs & cleaning |
| 12 | `hiring` | Agents & Workers Hiring | 30 | Electricians, plumbers, movers, drivers, guards, helpers & short-shift labor |
| 13 | `lifestyle` | Outdoor, Sports & Events | 30 | Camping kits, sports gear, music instruments, party décor & baby gear |

## 2. Micro-Rental Pricing Model

Rent Kr introduces ultra-flexible time-based access:
- **5-Minute Micro-Rentals (`5min`)** starting around **PKR 280 (~$1 USD)** for bikes, power banks, scooters, compact tools, and campus gadgets.
- Additional billing units: `15min`, `30min`, `hour`, `day`, `week`, `month`, `item`, `trip`.
- All totals, deposits, platform fees, bank discounts, and promo deductions are calculated **server-side** (`server/pricing.ts`).

## 3. International Scope & Multi-Currency

Seeded across 10 major hubs with **privacy-safe approximate coordinates** (residential street addresses remain hidden until booking confirmation):
- Pakistan (Karachi, Lahore, Islamabad), UAE (Dubai), UK (London), USA (New York), Saudi Arabia (Riyadh), Canada (Toronto), Australia (Sydney), Singapore.
- Supported display currencies: `PKR`, `USD`, `EUR`, `GBP`, `AED`, `SAR`, `INR`, `CAD`, `AUD`, `SGD`.

## 4. Eight-Role Ecosystem & Access Matrix

`super_admin`, `admin`, `moderator`, `vendor`, `broker`, `driver`, `worker`, `customer` — governed by 11 granular permission flags enforced on every API mutation.

## 5. Transparent Live vs. Sandbox Scope

- **Live in Preview**: Full 525-item paginated catalog, category/subcategory/country/city/university/mode/micro-rental filters, List + Approximate Map discovery, unified multi-item cart, server-authoritative bank & promo discount calculator, direct price offers & counteroffers, taxi/delivery/worker dispatch tracking via WebSocket, broker commission pipeline, legal digital acceptance center, RBAC admin console (Banks, POS registry, Promos, Moderation, Audit Logs, Live Settings), and vector PDF blueprint generator.
- **Sandbox / Requires Production Keys**: External payment gateway settlement (Stripe / JazzCash / EasyPaisa / bank rails), physical POS terminal SDK webhooks, SMS OTP delivery, live pharmacist Rx license verification, and real-time GPS turn-by-turn routing.
- **Source Scaffold Only (No PHP Runtime in Preview)**: Laravel 11 API controllers & migrations inside `/backend-laravel/`.
