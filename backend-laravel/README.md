# Rent Kr — Laravel 11 Core Backend

This directory contains the production Laravel 11 backend implementation for **Rent Kr**, designed to operate alongside the **Node.js + WebSocket** real-time service.

## Responsibilities Split
- **Laravel (Core Domain & Governance)**: Sanctum authentication, RBAC middleware (`RoleMiddleware`), PostgreSQL relational schema & migrations, atomic escrow wallet transactions (`BookingController`), audit logging, reporting, and PDF invoices.
- **Node.js (Real-Time & Async Layer)**: WebSocket pub/sub hub (`/ws`), instant messaging, live notifications, presence awareness, and async event fan-out via `RealtimeBridge`.

## Setup (Local or Docker with PHP 8.3 + PostgreSQL)
```bash
cd backend-laravel
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve --port=8000
```

> **Environment note**: This preview container runs Node.js 22 without PHP 8.3 installed. The live preview serves the matching REST API contract and WebSocket hub directly from `server.ts` so every UI workflow operates end-to-end. Deploy this directory using the root `docker-compose.yml` for the dual Laravel + Node.js topology.
