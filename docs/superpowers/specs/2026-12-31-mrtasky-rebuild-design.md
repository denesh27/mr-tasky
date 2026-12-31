# MR TASKY — Production Full-Stack Rebuild Design Specification

**Date:** 2026-12-31  
**Workspace:** `c:\Users\NITRO\Tasky`  
**Visual Design System:** See [DESIGN.md](../../../DESIGN.md)  
**Status:** Draft (pending builder check & user approval)

---

## 1. Intent & Why

MR TASKY is a Malaysian local home and automotive services marketplace (RM pricing, Klang Valley / Malaysia geolocation, KYC-verified providers). The user is rebuilding MR TASKY as a **portfolio showcase project** demonstrating genuine production full-stack engineering: clean TypeScript frontend architecture, hardened REST API security, relational PostgreSQL schema design with transactions, end-to-end marketplace workflows (discovery, in-app bookings, verified reviews, provider studio, admin KYC audit console), automated tests, and non-generic visual craft.

Because it is a showcase, reviewers/recruiters must be able to explore the entire marketplace publicly and test all three roles (**Client**, **Verified Provider**, **Admin**) effortlessly via seeded realistic Malaysian demo data and optional 1-click Demo Login—while preserving all existing local PostgreSQL records (`30 users`, `20 categories`, `8 provider_profiles`, `19 provider_verifications`) without destructive resets.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Eliminate all security vulnerabilities** found in the audit: lock down admin role escalation on registration, protect category CRUD with `admin` RBAC, enable Helmet + CSP + rate limiting + double-submit CSRF + Zod validation + safe `Secure`/`HttpOnly`/`SameSite` cookies + SHA-256 hashed password reset tokens + safe file upload validation + dedicated-client SQL transactions.
- **Public-first marketplace discovery:** Visitors can browse all 20 categories, search globally, filter/sort verified providers on an interactive Leaflet map + list, and inspect full provider detail pages before creating an account.
- **Complete marketplace workflows:**
  1. **In-App Bookings:** Clients book a provider's service rate with date, time slot, service address, and notes; full status machine (`pending → accepted → in_progress → completed`, plus `declined` and `cancelled`) and an in-booking message thread alongside WhatsApp/Call quick-connect.
  2. **Verified Reviews & Ratings:** Clients rate (`1–5` stars) and review completed bookings (one review per booking); providers can post an official reply; provider `avg_rating`, `review_count`, and `completed_jobs_count` stay transactionally accurate.
  3. **Saved Providers (Favorites) & In-App Notifications:** Clients bookmark favorite pros; all roles receive in-app notifications on booking updates, messages, reviews, and KYC decisions.
  4. **Provider Studio:** Verification status workflow (`unverified` / `pending` / `approved` / `rejected` with latest-submission accuracy), job queue management, service & rate editor, availability toggle, bio & geocoded service area, and earnings/rating KPIs.
  5. **Admin Console:** Overview KPI dashboard, Category CRUD (with safe modals, zero `confirm()`), Tabbed KYC Verification Audit Console (`Pending` / `Approved` / `Rejected` with secure document viewer & decision remarks), and Users/Bookings oversight table.
  6. **Showcase Demo Mode:** Idempotent seed script adding realistic Klang Valley bookings, verified reviews, messages, notifications, 2 sample pending KYC requests, and 3 dedicated demo accounts (`demo.client@mrtasky.my`, `demo.provider@mrtasky.my`, `demo.admin@mrtasky.my`) accessible via 1-click Demo Login buttons (toggled by `ENABLE_DEMO_LOGIN=true`).
- **Production Deployment Readiness:** Remove all hardcoded `http://localhost:5000` URLs, provide pluggable storage service (`local` default + S3/R2-compatible config interface), `.env.example` files, `Dockerfile`s + `docker-compose.yml`, clean `README.md`, and automated Vitest + Supertest test coverage of critical backend and frontend paths.

### Non-Goals
- Real payment gateway / escrow / Stripe / FPX billing (bookings record quoted RM prices for showcase workflows only).
- Real-time WebSocket / SSE chat server (booking messages use crisp REST polling/refetch on drawer open and optimistic UI updates on send).
- Multi-language i18n switcher (English with Malaysian `RM` currency and Klang Valley locations).
- Live cloud deployment execution during this phase (runs locally against existing PostgreSQL + Docker-ready for cloud deploy later).

### Anti-Goals
- **Destructive DB wipes:** Never drop existing tables or wipe existing user/category/provider rows. All schema changes must be idempotent additive migrations.
- **Generic AI-slop UI:** No dark-purple gradients, emoji UI icons, ALL-CAPS eyebrows everywhere, unstyled browser `alert()`/`confirm()`, or blank spinner screens.
- **Broken media:** Missing legacy `profile_image` files on disk must gracefully render styled initials avatars instead of broken image icons.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Verdict |
| --- | --- | --- | --- |
| **1. Upgraded Express 5 + React TypeScript + PostgreSQL** | Rebuild `backend/` and `frontend/` in place with additive SQL migrations, hardened security, TypeScript UI, tests, and Docker/storage abstraction. | Keeps real custom Node/Express + SQL portfolio depth, preserves live local DB, needs zero cloud credentials right now, and remains cloud-deployable. | **Selected by user** |
| **2. Supabase BaaS + Cloudflare Workers** | Replace Express with Supabase Auth/RLS/Storage + Cloudflare Workers static hosting. | Fast RM0 live URL, but requires cloud accounts upfront and replaces custom Node/Express RBAC backend code. | Rejected |
| **3. Next.js Full-Stack Monorepo** | Merge into Next.js App Router + Drizzle ORM + SSR. | Good SSR story, but discards working Vite/Express setup and adds friction around Leaflet and multipart uploads. | Rejected |

---

## 4. Database Schema & Migration Design

All schema updates live in ordered, idempotent SQL migration files under `backend/src/db/migrations/` executed via `npm run db:migrate`, tracked in a `schema_migrations` table. The migrations MUST succeed both against the **existing populated local PostgreSQL database** (preserving all existing rows) and against a **brand-new empty PostgreSQL database** (for `docker-compose up`, cloud deploys, or reviewers cloning the repo).

### 4.1 Baseline & Additive Schema (`001_baseline_and_extensions.sql`)
- **Baseline portability:** Define `CREATE SEQUENCE IF NOT EXISTS category_id_seq`, plus `CREATE TABLE IF NOT EXISTS` for `users`, `categories` (`categoryid VARCHAR PRIMARY KEY DEFAULT ('CAT-' || lpad(nextval('category_id_seq')::text, 3, '0'))`), `provider_profiles` (with `UNIQUE (user_id)`), and `provider_verifications` matching the exact existing column names and types. On an already-populated DB these statements are safe no-ops.
- **`users`** (existing: `id`, `name`, `email`, `password`, `role`, `verification_status`, `reset_password_token`, `reset_password_expires`):
  - Add `phone_number VARCHAR(30)`, `avatar_url TEXT`, `created_at TIMESTAMPTZ DEFAULT NOW()`, `updated_at TIMESTAMPTZ DEFAULT NOW()`.
  - Add unique index on `LOWER(email)` conditionally if no case-insensitive duplicates exist (otherwise enforce case-insensitive uniqueness in app logic and document cleanly).
- **`categories`** (existing: `categoryid`, `categoryname`, `description`, `category_image`):
  - Add `slug VARCHAR(120)`, `icon_name VARCHAR(50) DEFAULT 'Wrench'`, `is_featured BOOLEAN DEFAULT FALSE`, `sort_order INT DEFAULT 0`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
  - Backfill `slug`, curated `icon_name` (Lucide icon key), and mark top 6 categories as `is_featured = TRUE` only where `slug IS NULL`.
- **`provider_profiles`** (existing: `profile_id`, `user_id`, `phone_number`, `location`, `profile_image`, `category_ids`, `service_rates`, `latitude`, `longitude`):
  - Add `bio TEXT`, `years_experience INT DEFAULT 2`, `service_radius_km INT DEFAULT 25`, `is_available BOOLEAN DEFAULT TRUE`, `response_time_mins INT DEFAULT 30`, `completed_jobs_count INT DEFAULT 0`, `avg_rating NUMERIC(3,2) DEFAULT 0.00`, `review_count INT DEFAULT 0`, `updated_at TIMESTAMPTZ DEFAULT NOW()`.
  - Add indexes: `idx_provider_profiles_categories` (`GIN (category_ids)`), `idx_provider_profiles_rating` (`avg_rating DESC`).
- **`provider_verifications`** (existing: `verification_id`, `user_id`, `full_name`, `id_front_path`, `id_back_path`, `id_selfie_path`, `experience_photos`, `status`, `admin_remarks`, `submitted_at`):
  - Add `reviewed_by INT REFERENCES users(id) ON DELETE SET NULL`, `reviewed_at TIMESTAMPTZ`.
  - Add indexes: `idx_verifications_user_latest (user_id, submitted_at DESC)` and `idx_verifications_status (status, submitted_at ASC)`.

### 4.2 New Marketplace Tables (`002_marketplace_tables.sql`)
- **`bookings`**:
  - `booking_id SERIAL PRIMARY KEY`
  - `booking_code VARCHAR(24) UNIQUE NOT NULL` (generated as `TSK-YYYY-XXXX`)
  - `client_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `provider_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `provider_profile_id INT NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE`
  - `category_id VARCHAR REFERENCES categories(categoryid) ON DELETE SET NULL`
  - `service_name VARCHAR(160) NOT NULL`
  - `quoted_price NUMERIC(10,2) NOT NULL CHECK (quoted_price >= 0)`
  - `scheduled_date DATE NOT NULL`
  - `scheduled_slot VARCHAR(40) NOT NULL` (`09:00 - 11:00`, `11:00 - 13:00`, `14:00 - 16:00`, `16:00 - 18:00`)
  - `service_address TEXT NOT NULL`
  - `notes TEXT`
  - `status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','in_progress','completed','declined','cancelled'))`
  - `cancellation_reason TEXT`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - **Double-Booking Prevention Index:** Partial unique index `CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_exclusive_slot ON bookings (provider_id, scheduled_date, scheduled_slot) WHERE status IN ('accepted', 'in_progress')`. Multiple `pending` requests for a slot may exist until the provider accepts one; once `accepted` or `in_progress`, that slot is locked and any attempt to book or accept another overlapping request returns `409 Conflict` with a clear message.
- **`booking_messages`**:
  - `message_id SERIAL PRIMARY KEY`
  - `booking_id INT NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE`
  - `sender_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `body TEXT NOT NULL`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- **`reviews`**:
  - `review_id SERIAL PRIMARY KEY`
  - `booking_id INT UNIQUE NOT NULL REFERENCES bookings(booking_id) ON DELETE CASCADE`
  - `client_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `provider_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `provider_profile_id INT NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE`
  - `rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5)`
  - `comment TEXT NOT NULL`
  - `provider_reply TEXT`
  - `provider_replied_at TIMESTAMPTZ`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- **`favorites`**:
  - `client_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `provider_profile_id INT NOT NULL REFERENCES provider_profiles(profile_id) ON DELETE CASCADE`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - `PRIMARY KEY (client_id, provider_profile_id)`
- **`notifications`**:
  - `notification_id SERIAL PRIMARY KEY`
  - `user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `type VARCHAR(40) NOT NULL`
  - `title VARCHAR(160) NOT NULL`
  - `body TEXT NOT NULL`
  - `link_url VARCHAR(255)`
  - `is_read BOOLEAN NOT NULL DEFAULT FALSE`
  - `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

### 4.3 Non-Destructive Idempotent Demo Seeding (`backend/src/db/seedDemo.js`)
- Never overwrites or deletes existing legacy users, categories, or provider profiles.
- On an **empty database**, seeds 12+ baseline Malaysian home/auto service categories (`Plumbing`, `Electrical`, `HVAC Services`, `House Cleaning`, `Car Detailing`, `Locksmith`, `Painter`, `Handyman`, `Pest Control`, `Moving Services`, `Landscaping & Gardening`, `Mechanic`) with clean fallback Lucide icons.
- Seeds **dedicated showcase accounts** under `@mrtasky.my` (idempotent by email):
  - `demo.client@mrtasky.my` (Client quick-login account)
  - `demo.admin@mrtasky.my` (Admin quick-login account)
  - `demo.provider@mrtasky.my` (Verified Provider quick-login account) + 5 additional verified Klang Valley demo providers (`kl.electric@mrtasky.my`, `pj.aircon@mrtasky.my`, `subang.clean@mrtasky.my`, `shahalam.auto@mrtasky.my`, `cheras.lock@mrtasky.my`) with realistic Klang Valley coordinates, bios, rates, completed bookings, verified 4–5★ customer reviews, provider replies, booking messages, and notifications so the homepage 6-card Top-Rated strip is immediately populated without modifying any of the 8 existing legacy provider rows.
  - 2 sample `pending` provider KYC applications (`pending.handyman@mrtasky.my`, `pending.painter@mrtasky.my`) backed by bundled demo sample PNG/JPEG images copied into `secure_uploads/` and `uploads/` by the seeder so the Admin KYC review lightbox never 404s even on a fresh database.

---

## 5. Backend Architecture & REST API Contract

### 5.1 Directory Structure (`backend/src/`)
- `app.js` — Express app factory (exported separately from `index.js` so Supertest tests run without port collisions).
- `index.js` — Server boot, env validation, graceful `SIGINT`/`SIGTERM` shutdown.
- `config/env.js` — Zod-validated environment configuration (fail-fast on missing `JWT_SECRET` or DB config).
- `db/pool.js` — Pooled `pg` connection + `withTransaction(fn)` helper using dedicated `pool.connect()` clients.
- `db/migrations/` & `db/migrate.js` & `db/seedDemo.js` — Idempotent migrations and idempotent demo showcase seeder.
- `middleware/` — `auth.js` (`protect`, `optionalAuth`, `authorize`), `csrf.js` (double-submit cookie check), `rateLimit.js`, `validate.js` (Zod middleware), `upload.js` (strict MIME + magic-byte check, 5MB limit), `errorHandler.js` (structured JSON errors, never leaking stack traces in production).
- `services/` — `storageService.js` (local disk + S3/R2 env interface), `emailService.js` (Nodemailer with clean TLS and console fallback when SMTP is unset), `geocodeService.js` (Nominatim with 4s AbortController timeout & graceful fallback), `notificationService.js`, `providerRatingService.js`.
- `routes/` & `controllers/` — Cleanly separated modules for `auth`, `categories`, `providers`, `providerProfile`, `verifications`, `bookings`, `reviews`, `favorites`, `notifications`, `user`, `admin`.

### 5.2 API Endpoints

#### Deployment & Auth Cookie Topology
- **Primary topology (Same-Origin Reverse Proxy):** In local dev, Vite proxies `/api` and `/uploads` to `http://localhost:5000`; in `docker-compose.yml` and single-domain production deployments, the frontend Nginx container proxies `/api` and `/uploads` to the backend service. Frontend uses relative paths (`""` base URL) by default, with `SameSite=Lax` cookies (`COOKIE_SECURE=true` automatically in HTTPS production, overridable to `false` for plain-HTTP local Docker testing).
- **Split-Origin Compatibility:** Optional `VITE_API_URL`, `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`, and `crossOriginResourcePolicy: { policy: "cross-origin" }` on `/uploads` allow split-origin hosting when desired; the frontend stores the CSRF token returned in the JSON payload of `GET /api/auth/csrf` in memory (rather than reading `document.cookie`) so double-submit CSRF headers work identically in both topologies.

#### System & Security
- `GET /api/health` — Returns `{ status: "ok", db: "connected", demoLoginEnabled: boolean }`.
- `GET /api/auth/csrf` — Issues `csrf_token` cookie and returns `{ csrfToken }` in JSON for in-memory attachment via `X-CSRF-Token`.

#### Authentication (`/api/auth`)
- `GET /api/auth/me` (`protect`) — Returns current user (`id`, `name`, `email`, `role`, `verification_status`, `phone_number`, `avatar_url`, `profile_id` if provider).
- `POST /api/auth/register` — Zod validated; `role` strictly restricted to `'user' | 'provider'`; bcrypt cost 12; sets `HttpOnly` JWT cookie + `csrf_token`.
- `POST /api/auth/login` — Rate-limited; supports `rememberMe` (`30d` vs `1d`); sets `HttpOnly` JWT cookie.
- `POST /api/auth/demo-login` — Enabled only when `ENABLE_DEMO_LOGIN=true`; body `{ role: 'user' | 'provider' | 'admin' }`; logs into the dedicated seeded demo account for that role.
- `POST /api/auth/logout` — Clears auth cookie cleanly.
- `POST /api/auth/forgot-password` — Rate-limited; stores SHA-256 hash of reset token (1h expiry); always returns generic `200` message to prevent email enumeration.
- `POST /api/auth/reset-password/:token` — Validates hashed token + expiry + password strength; rejects reuse of current password.

#### Public Marketplace Discovery (`/api/category`, `/api/providers`)
- `GET /api/category` — Public; supports `?q=`, `?featured=true`; returns categories with verified `provider_count` (single aggregated query, no N+1).
- `GET /api/providers` — Public (uses `optionalAuth` to attach `is_favorited` when logged in); supports `?categoryId=`, `?q=`, `?lat=`, `?lng=`, `?sort=distance|rating|price_low|price_high|reviews`, `?availableOnly=true`, `?page=1&limit=12`. Filters strictly to `u.verification_status = 'approved'` and excludes `u.email`.
- `GET /api/providers/featured` — Public; returns top 6 verified providers ordered by rating and completed jobs + platform summary stats (`totalCategories`, `verifiedProviders`, `completedBookings`, `averageRating`).
- `GET /api/providers/:profileId` — Public (`optionalAuth`); returns full verified provider detail (bio, experience, categories, service rates, portfolio photos from approved verification, coordinates, `avg_rating`, `review_count`, paginated reviews, `is_favorited`).
- `GET /api/providers/:profileId/availability` — Public; accepts `?date=YYYY-MM-DD`; returns `{ date, slots: [{ slot, available, reason? }] }` where any 2-hour window holding an `accepted` or `in_progress` booking for that provider is marked `available: false` (`reason: "Already booked"`) so the Book Service modal visually disables taken slots with explanatory helper text.
- `GET /api/providers/category/:categoryId` — Preserved backward-compatible alias redirecting/delegating to approved provider query for that category.

#### Bookings & Messages (`/api/bookings`)
- `POST /api/bookings` (`protect`, roles `'user' | 'provider'`) — Prevents self-booking (`client_id !== provider_id`), verifies target provider is approved and active, rejects with `409 Conflict` if the requested `(provider_id, scheduled_date, scheduled_slot)` is already locked by an `accepted`/`in_progress` booking, creates `pending` booking with generated `booking_code`, and inserts a notification for the provider.
- `GET /api/bookings` (`protect`) — Role-aware paginated list (`?scope=client|provider`, `?status=`, `?page=`, `?limit=`), includes counterpart name/phone/avatar, category name, and `has_review` boolean.
- `GET /api/bookings/:bookingId` (`protect`) — Verifies caller is client, provider, or admin; returns full booking + messages + linked review (if any).
- `PATCH /api/bookings/:bookingId/status` (`protect`) — Enforces valid state transitions server-side:
  - Provider: `pending → accepted | declined`, `accepted → in_progress | cancelled`, `in_progress → completed` (increments `completed_jobs_count` transactionally). Accepting a slot that conflicts with an already-accepted booking catches PostgreSQL unique violation `23505` and returns `409 Conflict` (`"You already have an accepted booking in this time slot."`).
  - Client: `pending | accepted → cancelled` (requires optional reason).
  - Creates notification for the other party.
- `POST /api/bookings/:bookingId/messages` (`protect`) — Participant-only; adds message to `booking_messages` and notifies counterpart.

#### Reviews (`/api/reviews`)
- `POST /api/reviews` (`protect`) — Verifies caller is the `client_id` of a `completed` booking with no existing review; inserts review and recalculates `provider_profiles.avg_rating` and `review_count` inside a transaction; notifies provider.
- `PATCH /api/reviews/:reviewId/reply` (`protect`, `authorize('provider')`) — Verifies caller owns the reviewed provider profile; saves `provider_reply` and `provider_replied_at`; notifies client.

#### Favorites & Notifications (`/api/favorites`, `/api/notifications`)
- `GET /api/favorites` (`protect`) — Returns user's saved verified provider profiles.
- `POST /api/favorites/:profileId` / `DELETE /api/favorites/:profileId` (`protect`) — Idempotent save/unsave.
- `GET /api/notifications` (`protect`) — Returns latest 30 notifications + `unreadCount`.
- `PATCH /api/notifications/:id/read` & `PATCH /api/notifications/read-all` (`protect`).

#### User Account (`/api/user`)
- `PUT /api/user/profile` (`protect`) — Update `name`, `phone_number`.
- `PUT /api/user/change-password` (`protect`) — Verifies current password + strong policy.
- `PUT /api/user/become-provider` (`protect`) — Upgrades `'user'` → `'provider'` (rejects if already `'admin'`), returns fresh JWT cookie with updated role so immediate provider routes work without re-login!

#### Provider Profile & Verification (`/api/provider/profile`, `/api/verification`)
- `GET /api/provider/profile` (`protect`, `authorize('provider')`) — Returns provider profile + KPI summary (pending/active/completed bookings, estimated completed revenue in RM, average rating).
- `POST /api/provider/profile` (`protect`, `authorize('provider')`, `ensureApproved`) — Updates bio, phone, location (geocoded with 4s timeout), categories, service rates, years of experience, availability toggle, and optional profile image.
- `GET /api/verification/status` (`protect`, `authorize('provider')`) — Returns `verification_status` and latest submission (`ORDER BY submitted_at DESC LIMIT 1`) remarks/date.
- `POST /api/verification/submit` (`protect`, `authorize('provider')`) — Transactional submission (dedicated `pg` client) storing ID front/back/selfie in private secure storage and experience photos in public storage; rejects if a `pending` submission already exists.

#### Admin Console (`/api/admin`, `/api/category`, `/api/verification/admin`)
- `GET /api/admin/overview` (`protect`, `authorize('admin')`) — Returns platform stats (total users by role, verified providers, pending verifications, booking counts by status, completed booking volume in RM, recent bookings).
- `GET /api/admin/users` (`protect`, `authorize('admin')`) — Paginated searchable user list with role & verification filters.
- `GET /api/admin/bookings` (`protect`, `authorize('admin')`) — Paginated searchable booking oversight list.
- `POST /api/category`, `PUT /api/category/:categoryid`, `DELETE /api/category/:categoryid` (`protect`, `authorize('admin')`) — Protected admin CRUD with Zod validation and safe file cleanup on replace/delete.
- `GET /api/verification/admin/requests` (`protect`, `authorize('admin')`) — Supports `?status=pending|approved|rejected|all` (default `pending`).
- `GET /api/verification/secure-image/:filename` (`protect`, `authorize('admin')`) — Strict `path.resolve` containment check; streams secure KYC image.
- `PUT /api/verification/admin/decide/:verificationId` (`protect`, `authorize('admin')`) — Transactional approval/rejection recording `reviewed_by`, `reviewed_at`, `admin_remarks`, syncing `users.verification_status`, and notifying the provider.

---

## 6. Frontend Architecture & Routes

### Tech Stack
- **React 19 + TypeScript + Vite 7 + Tailwind CSS v4** (removing DaisyUI to eliminate style conflicts and keep bundle lean).
- **Icons:** `lucide-react` exclusively (zero emojis as UI icons).
- **Map:** `leaflet` + `react-leaflet` (lazy-loaded on `/services` route for fast initial LCP).
- **Validation:** `zod` shared patterns for instant actionable form feedback.
- **Testing:** `vitest` + `@testing-library/react` (frontend) and `vitest` + `supertest` (backend).

### Route Map
| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Asymmetric Marketplace Home: live search hero, featured categories bento, top-rated verified pros, 3-step booking flow, provider CTA |
| `/services` & `/services/:categoryId` | Public | Split-screen Services Explorer & Leaflet GPS Map with search, category filter, distance/rating/price sort, mobile List/Map toggle + bottom sheet |
| `/providers/:profileId` | Public | Full Verified Provider Profile: bio, badges, portfolio gallery, rate table, Book Service modal, Save button, WhatsApp/Call actions, verified reviews |
| `/login`, `/register`, `/forgot-password`, `/reset-password/:token` | Guest (redirect if authed) | Auth pages with password strength meter, clear validation, and 1-click Demo Login switcher on `/login` |
| `/bookings` & `/bookings/:bookingId` | Authenticated (`user`, `provider`) | Client/Provider bookings list with status filter tabs, booking timeline, message thread, status actions, and post-completion review modal |
| `/saved` | Authenticated (`user`, `provider`) | Saved favorite providers grid |
| `/profile` | Authenticated (`user`, `provider`) | Account details, phone number, password change, and Become a Provider upgrade |
| `/dashboard` | Authenticated (`provider`) | Provider Studio: verification gate if unapproved; KPI overview, incoming job requests, profile/rates/availability manager, review replies |
| `/provider-verify` | Authenticated (`provider`) | Guided multi-section KYC Identity & Portfolio Upload form with real file size/type previews and upload progress |
| `/admin`, `/admin/categories`, `/admin/verifications`, `/admin/users` | Authenticated (`admin`) | Admin Console with sidebar layout: KPI dashboard, Category CRUD, Tabbed KYC Audit Queue + secure lightbox, Users & Bookings oversight |
| `*` | Public | Designed 404 Not Found page with quick navigation back to Marketplace |

*(Legacy routes `/main`, `/home`, `/admin-dashboard`, `/admin-category`, `/admin/verification` redirect cleanly to their canonical new routes so bookmarks never break.)*

---

## 7. Decisions Made vs. Left to the Builder

### Decided by User
- **Purpose:** Portfolio showcase project (not serving real live customers).
- **Feature Scope:** Expand beyond direct WhatsApp/Call into in-app bookings, verified reviews, and rich showcase features.
- **Approach:** Option 1 — Upgraded Express 5 + React TypeScript + PostgreSQL in place, preserving existing local DB data.

### Proposed by Architect (Confirm or Correct)
1. **Visual Palette (`DESIGN.md`):** Daylight Architectural Alabaster (`#F7F9FC`) + Deep Workshop Navy (`#0F2942`) + Blueprint Blue (`#0D6EFD`) + Amber star accents, replacing the dark purple theme.
2. **Public Discovery:** Categories, search, map explorer, and provider profiles are publicly accessible without login; login is prompted only when booking, saving, or messaging.
3. **Demo Quick-Login & Fresh-DB Portability:** Add a baseline schema migration + idempotent seeder that works on both your existing populated local Postgres DB (leaving existing legacy rows strictly untouched) and a brand-new empty DB (`docker-compose up`). Seeds 3 dedicated quick-login demo accounts (`demo.client@mrtasky.my`, `demo.provider@mrtasky.my`, `demo.admin@mrtasky.my`) plus 5 Klang Valley demo providers with realistic bookings, verified reviews, and bundled sample KYC/portfolio images so the homepage and Admin lightbox never show empty shells or 404s.
4. **Booking Time-Slot Exclusivity:** Lock a provider's `(scheduled_date, scheduled_slot)` 2-hour window once `accepted` or `in_progress` via a PostgreSQL partial unique index, expose `GET /api/providers/:profileId/availability`, gray out taken slots with explanatory helper text in the booking modal, and return `409 Conflict` on double-accepts.
5. **Deployment & Auth Topology:** Same-origin reverse proxy as primary topology (Vite proxy in dev, Nginx proxy in frontend Docker image, relative `/api` & `/uploads` URLs, `SameSite=Lax`), plus env-configurable `VITE_API_URL`, `COOKIE_SAME_SITE`/`COOKIE_SECURE`, and in-memory CSRF header injection so split-origin cloud deploys also work without code changes.

### Left to the Builder
- Exact file-level splitting of subcomponents (keeping components modular and maintainable).
- Exact copywriting for seeded Klang Valley bookings, reviews, and notifications.
- Specific Lucide icon mapping for each of the 20 existing categories.
- Exact Vitest/Supertest test case implementations (must cover auth RBAC/escalation prevention, booking state transitions, review uniqueness & rating aggregation, category admin protection, and core frontend form/UI states).
