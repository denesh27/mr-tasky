# MR TASKY — Malaysian Local Home & Auto Services Marketplace

A full-stack portfolio showcase application connecting Klang Valley & Malaysian homeowners with MyKad-verified local tradespeople (plumbing, electrical, aircond/HVAC, cleaning, car detailing, locksmith, and more).

## Highlights

- **Public-First Marketplace Discovery:** Browse 20 trade categories, live search, interactive Leaflet map with Klang Valley/GPS proximity sorting, transparent `RM` rate tables, work portfolio galleries, and verified customer reviews without a forced login wall.
- **In-App Booking & Slot Locking:** Clients book specific service rates in 2-hour arrival windows (`09:00 - 11:00` through `16:00 - 18:00`) with live Malaysian address autocomplete & 1-click GPS address detection (`/api/geocode/suggest` + `/api/geocode/reverse`). Confirmed/in-progress slots are locked via a PostgreSQL partial unique index (`409 Conflict` double-booking guard), with live availability querying and an in-booking message thread alongside WhatsApp (`+60`) & Call quick actions.
- **Verified Post-Booking Reviews:** Clients submit 1–5 star ratings and written reviews only after a job is marked `completed` (strictly one review per booking); providers can publish replies, and aggregate ratings recalculate transactionally.
- **Provider Studio & KYC Verification:** Guided MyKad (front, back, selfie) and work portfolio submission, admin review gate, job queue lifecycle (`pending → accepted → in_progress → completed`), rate sheet manager, geocoded coverage area, and RM revenue KPIs.
- **Admin Operations Console:** Platform overview metrics, category CRUD, tabbed KYC verification audit queue (`Pending / Approved / Rejected / All`) with private image streaming, and accounts/bookings oversight.
- **Production Security Hardening:** Strict RBAC (`user` / `provider` / `admin` with admin registration escalation blocked), `HttpOnly` JWT cookies, double-submit CSRF protection with in-memory token sync, Helmet + CSP, rate limiting, Zod validation, `bcrypt` cost 12, SHA-256 hashed password reset tokens, magic-byte image signature verification, path-traversal protection on KYC downloads, and dedicated-client PostgreSQL transactions.

## Architecture & Design System

- **Backend (`backend/`):** Node.js (ESM), Express 5, PostgreSQL (`pg`), Zod, Helmet, `express-rate-limit`, `compression`, Multer, Nodemailer, Vitest + Supertest.
- **Frontend (`frontend/`):** React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router v7, Axios, Lucide React, Leaflet + React-Leaflet, Vitest + Testing Library.
- **Design System:** See [DESIGN.md](./DESIGN.md) (*Precision Workshop & Blueprint Clarity* — 70/20/10 Alabaster, Deep Workshop Navy `#0F2942`, and Blueprint Blue `#0D6EFD`).

## Quick Start (Local Development)

### Prerequisites
- Node.js `>= 20`
- PostgreSQL `>= 15`

### 1. Configure Environment
Copy `backend/.env.example` to `backend/.env` and fill in your local PostgreSQL credentials and `JWT_SECRET`.

### 2. Run Migrations & Seed Showcase Data
Migrations are additive and non-destructive—safe on both an empty database and an existing Tasky database:

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Portfolio Demo Accounts (1-Click Login on `/login`)

When `ENABLE_DEMO_LOGIN=true`, `/login` displays 1-click buttons for all three roles (password for manual sign-in: `DemoUser@2026!`):

| Role | Email | What to Test |
| --- | --- | --- |
| **Client** | `demo.client@mrtasky.my` | Explore map, book open 2-hour slots, message pros, leave verified reviews, manage `/saved` |
| **Verified Provider** | `demo.provider@mrtasky.my` | Provider Studio KPIs, accept/start/complete jobs (with `409` slot-clash protection), edit RM rates, reply to reviews |
| **Admin** | `demo.admin@mrtasky.my` | Overview metrics, Category CRUD, KYC Verification Audit Console with private document lightbox, Users & Bookings oversight |

## Docker Production Stack (Same-Origin Nginx Proxy)

```bash
docker compose up --build
```

Visits `http://localhost:8080` with Nginx serving the compiled React bundle and proxying `/api/*` and `/uploads/*` to Express on the same origin.

## Automated Tests & Checks

```bash
# Backend integration & security tests (Vitest + Supertest)
cd backend && npm test

# Frontend unit tests, TypeScript check, ESLint & production bundle
cd frontend && npm test && npm run typecheck && npm run lint && npm run build
```
