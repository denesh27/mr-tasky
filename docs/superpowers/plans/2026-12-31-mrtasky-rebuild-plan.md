# MR TASKY Full-Stack Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild MR TASKY in place as a production-grade, portfolio-ready full-stack Malaysian local services marketplace (Express 5 + PostgreSQL + React 19 TypeScript + Tailwind v4) featuring public discovery & GPS map search, in-app bookings with slot locking, verified reviews, provider studio, admin KYC audit console, hardened security, automated tests, and Docker deployment packaging.

**Architecture:** Upgrade `backend/` and `frontend/` in place using additive, fresh-DB-portable SQL migrations (`001_baseline_and_extensions.sql`, `002_marketplace_tables.sql`) plus an idempotent showcase seeder that preserves all existing local PostgreSQL records (`30 users`, `20 categories`, `8 provider_profiles`, `19 provider_verifications`). Same-origin proxy is the default deployment topology (Vite proxy in dev, Nginx proxy in frontend Docker image) with in-memory CSRF token injection and env overrides for split-origin cloud deployment.

**Tech Stack:** Node.js (ESM), Express 5, PostgreSQL (`pg`), Helmet, `express-rate-limit`, `compression`, `bcrypt`, `jsonwebtoken`, `multer`, `nodemailer`, `zod`, `vitest`, `supertest`; React 19, TypeScript, Vite 7, Tailwind CSS v4, `react-router-dom` v7, `axios`, `lucide-react`, `leaflet` + `react-leaflet`, `@testing-library/react`.

**Spec:** [2026-12-31-mrtasky-rebuild-design.md](../specs/2026-12-31-mrtasky-rebuild-design.md) and [DESIGN.md](../../../DESIGN.md)

## Global Constraints

- Never drop existing PostgreSQL tables or overwrite/delete existing legacy rows in `users`, `categories`, `provider_profiles`, or `provider_verifications`.
- Follow [DESIGN.md](../../../DESIGN.md) strictly: Alabaster `#F7F9FC` ground, White `#FFFFFF` surface, Deep Workshop Navy `#0F2942` anchor, Blueprint Blue `#0D6EFD` primary action, Amber `#D97706` strictly for star ratings/pending badges; `Plus Jakarta Sans` + `tabular-nums` for `RM`/`km`/counts and `JetBrains Mono` (`slashed-zero`) only for IDs/booking codes; zero purple AI gradients, zero emoji UI icons, zero DaisyUI, zero browser `alert()`/`window.confirm()`.
- Zero hardcoded `http://localhost:5000` URLs in frontend source; default to relative `/api` and `/uploads` paths with optional `VITE_API_URL` override.
- Every route has a single `<h1>`, single `<main>`, `>= 4.5:1` text contrast, visible `focus-visible` rings, `>= 44×44px` touch targets, `100dvh`/`100svh` (never `100vh`), `prefers-reduced-motion` support, and zero horizontal overflow at `375px`, `768px`, `1024px`, and `1440px`.
- Every data-driven view implements real `loading` (skeletons), `empty` (constructive CTA), `error` (retryable), and `disabled` (explanatory helper text) states.
- Never log, echo, or commit secrets (`backend/.env` and `backend/secure_uploads/*` stay gitignored).

## Review Focus

1. **Missing legacy media files on disk (`profile_image-*`):** Missing or broken upload paths must render styled initials/Lucide fallbacks via `<Avatar>` / category fallback instead of broken `<img>` tags — pinned in Task 5 UI tests.
2. **Geolocation permission denied on `/services` Map Explorer:** Map must immediately fall back to Klang Valley center (`3.1390, 101.6869`) rather than hanging on a GPS spinner — pinned in Task 6 directory tests.
3. **Concurrent/duplicate booking accept race (`409 Conflict`):** Accepting a second booking for an already-accepted `(provider_id, scheduled_date, scheduled_slot)` must catch Postgres `23505` and return `409 Conflict` without corrupting data — pinned in Task 4 backend tests.
4. **Provider KYC resubmission after rejection:** `GET /api/verification/status` must return the newest row (`ORDER BY submitted_at DESC LIMIT 1`), and `POST /api/verification/submit` must block duplicate submissions while `pending` or `approved` — pinned in Task 3 backend tests.
5. **Cross-role & privilege-escalation attempts:** Registering with `role: "admin"`, mutating categories as a non-admin, or reading/mutating another user's booking must be rejected server-side (`400`/`401`/`403`) — pinned in Tasks 2, 3, and 4 backend tests.

---

### Task 1: Repo Hygiene, Env Validation, Database Migrations & Non-Destructive Demo Seeder

**Files:**
- Create: `.gitignore`
- Create: `backend/.env.example`, `frontend/.env.example`
- Modify: `backend/package.json`
- Create: `backend/src/config/env.js`
- Create: `backend/src/db/pool.js`
- Create: `backend/src/db/migrations/001_baseline_and_extensions.sql`
- Create: `backend/src/db/migrations/002_marketplace_tables.sql`
- Create: `backend/src/db/migrate.js`
- Create: `backend/src/db/seedDemo.js`
- Create: `backend/src/db/demoAssets.js` (writes bundled valid PNG placeholders for demo KYC/portfolio so Admin lightbox never 404s)
- Test: `backend/tests/db-migrations.test.js`

**Interfaces:**
- Produces `env` object from `backend/src/config/env.js`: `{ port, nodeEnv, pg: { user, host, database, password, port, connectionString }, jwtSecret, clientUrls, frontendUrl, cookieSecure, cookieSameSite, enableDemoLogin, storageDriver, smtp: { host, port, user, pass, from } }`.
- Produces `query(text, params)`, `withTransaction(async (client) => T)`, and `pool` from `backend/src/db/pool.js`.
- Produces `runMigrations(pool?)` from `backend/src/db/migrate.js` and `seedDemoData(pool?)` from `backend/src/db/seedDemo.js`.
- Produces demo account emails exported as `DEMO_ACCOUNTS = { user: 'demo.client@mrtasky.my', provider: 'demo.provider@mrtasky.my', admin: 'demo.admin@mrtasky.my' }`.

- [ ] **Step 1: Initialize repo hygiene and update `backend/package.json` dependencies**
  - Create root `.gitignore` ignoring `node_modules/`, `dist/`, `.env`, `backend/.env`, `frontend/.env`, `backend/secure_uploads/*`, `backend/uploads/*`, coverage outputs (allowing `.env.example`).
  - Create `backend/.env.example` and `frontend/.env.example` documenting all required and optional variables (`PG_*`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `FRONTEND_URL`, `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `ENABLE_DEMO_LOGIN`, `STORAGE_DRIVER`, `S3_*`, `SMTP_*`, `VITE_API_URL`).
  - Update `backend/package.json`: remove `bcryptjs`, add `helmet`, `express-rate-limit`, `compression`, `zod`, and devDependencies `vitest`, `supertest`; add scripts `"db:migrate"`, `"db:seed"`, `"test": "vitest run"`. Install backend dependencies via `npm install`.

- [ ] **Step 2: Write failing migration & seeder test (`backend/tests/db-migrations.test.js`)**
  ```js
  import { describe, it, expect, afterAll } from "vitest";
  import { pool, query } from "../src/db/pool.js";
  import { runMigrations } from "../src/db/migrate.js";
  import { seedDemoData, DEMO_ACCOUNTS } from "../src/db/seedDemo.js";

  describe("Database migrations and idempotent demo seeder", () => {
    afterAll(async () => { await pool.end(); });

    it("runs migrations idempotently and creates marketplace tables + exclusive slot index", async () => {
      await runMigrations();
      await runMigrations();
      const tables = await query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema='public'"
      );
      const names = tables.rows.map((r) => r.table_name);
      expect(names).toEqual(expect.arrayContaining([
        "schema_migrations", "users", "categories", "provider_profiles",
        "provider_verifications", "bookings", "booking_messages", "reviews",
        "favorites", "notifications"
      ]));
      const idx = await query(
        "SELECT indexname FROM pg_indexes WHERE indexname = 'idx_bookings_exclusive_slot'"
      );
      expect(idx.rows).toHaveLength(1);
    });

    it("seeds showcase accounts and data idempotently without removing existing categories", async () => {
      const beforeCats = Number((await query("SELECT count(*) FROM categories")).rows[0].count);
      await seedDemoData();
      await seedDemoData();
      const afterCats = Number((await query("SELECT count(*) FROM categories")).rows[0].count);
      expect(afterCats).toBeGreaterThanOrEqual(beforeCats);
      const demoUsers = await query(
        "SELECT email, role, verification_status FROM users WHERE email = ANY($1)",
        [Object.values(DEMO_ACCOUNTS)]
      );
      expect(demoUsers.rows).toHaveLength(3);
    });
  });
  ```

- [ ] **Step 3: Run test to verify it fails**
  - Run: `Set-Location backend; npm test -- tests/db-migrations.test.js`
  - Expected: FAIL (modules not found).

- [ ] **Step 4: Implement `env.js`, `pool.js`, SQL migrations `001` & `002`, `migrate.js`, `demoAssets.js`, and `seedDemo.js`**
  - `backend/src/config/env.js`: validate env via Zod, support `DATABASE_URL` or `PG_*` fields, parse comma-separated `CLIENT_URL`, set `cookieSecure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : nodeEnv === "production"`, `enableDemoLogin = process.env.ENABLE_DEMO_LOGIN !== "false"`.
  - `backend/src/db/pool.js`: export `pool`, `query(text, params)`, and `withTransaction(fn)` acquiring `const client = await pool.connect()`, executing `BEGIN`/`COMMIT`/`ROLLBACK`, and always calling `client.release()`.
  - `001_baseline_and_extensions.sql`: baseline `CREATE SEQUENCE IF NOT EXISTS category_id_seq`, `CREATE TABLE IF NOT EXISTS` for the 4 legacy tables matching exact column names, additive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` per Spec §4.1, safe `slug`/`icon_name`/`is_featured` backfill where `slug IS NULL`, and GIN/btree indexes.
  - `002_marketplace_tables.sql`: `CREATE TABLE IF NOT EXISTS` for `bookings` (with `idx_bookings_exclusive_slot` partial unique index `WHERE status IN ('accepted', 'in_progress')`), `booking_messages`, `reviews`, `favorites`, and `notifications` plus query indexes.
  - `backend/src/db/migrate.js`: create `schema_migrations`, execute unapplied `.sql` files in lexical order inside transactions.
  - `backend/src/db/demoAssets.js` & `seedDemo.js`: write valid demo PNGs into `backend/secure_uploads/demo-id-*.png` and `backend/uploads/demo-portfolio-*.png`; seed 12 baseline categories only if `categories` is empty; idempotently upsert 3 `DEMO_ACCOUNTS` + 5 Klang Valley verified demo providers (`@mrtasky.my`) + 2 pending KYC applications + realistic bookings (`pending`, `accepted`, `in_progress`, `completed`), messages, verified reviews with recalculated `avg_rating`/`review_count`/`completed_jobs_count`, favorites, and notifications.

- [ ] **Step 5: Run migration & seeder test and CLI scripts**
  - Run: `Set-Location backend; npm run db:migrate; npm run db:seed; npm test -- tests/db-migrations.test.js`
  - Expected: PASS (all assertions green; existing legacy categories and users preserved).

---

### Task 2: Hardened Express App, Middleware, Storage/Email/Geocode Services, Auth & User Routes

**Files:**
- Create: `backend/src/app.js`
- Modify: `backend/src/index.js`
- Modify: `backend/src/middleware/auth.js`
- Create: `backend/src/middleware/csrf.js`
- Create: `backend/src/middleware/rateLimit.js`
- Create: `backend/src/middleware/validate.js`
- Modify: `backend/src/middleware/upload.js`
- Create: `backend/src/middleware/errorHandler.js`
- Create: `backend/src/services/storageService.js`
- Create: `backend/src/services/emailService.js`
- Create: `backend/src/services/geocodeService.js`
- Create: `backend/src/services/notificationService.js`
- Create: `backend/src/services/providerRatingService.js`
- Modify: `backend/src/controllers/authController.js`
- Modify: `backend/src/routes/auth.js`
- Modify: `backend/src/routes/user.js`
- Test: `backend/tests/auth.test.js`

**Interfaces:**
- Consumes: `env` (`config/env.js`), `query`, `withTransaction` (`db/pool.js`), `DEMO_ACCOUNTS` (`db/seedDemo.js`).
- Produces: `createApp()` in `backend/src/app.js`; middleware `protect`, `optionalAuth`, `authorize(...roles)`, `csrfProtection`, `validate(schema, target?)`, `upload`, `validateUploadedImages`, `authLimiter`, `apiLimiter`, `AppError`, `errorHandler`; services `storageService` (`getPublicUrl`, `resolveSecureFile`, `deletePublicFile`), `geocodeAddress(query)`, `createNotification(clientOrPool, payload)`, `recalculateProviderStats(client, providerProfileId)`.

- [ ] **Step 1: Write failing auth, CSRF & RBAC security test (`backend/tests/auth.test.js`)**
  - Test cases:
    1. `GET /api/health` returns `200` with `{ status: "ok", db: "connected" }`.
    2. `POST /api/auth/register` without `X-CSRF-Token` returns `403`.
    3. `POST /api/auth/register` with `role: "admin"` returns `400` (privilege escalation blocked).
    4. `POST /api/auth/register` with valid `'user'` role succeeds (`201`), sets `HttpOnly` token cookie, and `GET /api/auth/me` returns user without `password`.
    5. `POST /api/auth/forgot-password` returns identical `200` generic message for existing and non-existent emails (prevents enumeration) and stores SHA-256 hash (not raw token).
    6. `POST /api/auth/demo-login` with `{ role: "provider" }` logs into `demo.provider@mrtasky.my`.
    7. `PUT /api/user/become-provider` upgrades `'user'` to `'provider'` and issues a fresh cookie so immediate provider-authorized calls succeed.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location backend; npm test -- tests/auth.test.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement middleware, shared services, `app.js`, `auth` routes, and `user` routes**
  - `csrf.js`: `issueCsrfToken(res)` sets non-HttpOnly `csrf_token` cookie (`SameSite` from env) and returns token string; `csrfProtection` checks `req.method` not in `GET/HEAD/OPTIONS`, requires matching `req.cookies.csrf_token` and `req.get("x-csrf-token")` using `crypto.timingSafeEqual`.
  - `upload.js`: Multer disk storage (5MB limit, JPEG/PNG/WebP allowlist) + `validateUploadedImages` middleware inspecting file magic bytes (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`) and deleting invalid files immediately with `400`.
  - `storageService.js`: `local` driver (preserving `/uploads/*` and `secure_uploads/*`) with `resolveSecureFile(filename)` using `path.resolve` + `resolved.startsWith(secureRoot + path.sep)` to prevent path traversal, plus S3/R2 env config adapter stub ready for cloud buckets.
  - `emailService.js`: standard TLS Nodemailer transport (no `rejectUnauthorized: false`) with graceful console preview fallback if SMTP creds are missing or `NODE_ENV=test`.
  - `geocodeService.js`: Nominatim lookup with `AbortController` 4s timeout, returns `{ lat, lng }` or `null` gracefully.
  - `auth.js` & `authController.js`: Zod schemas (consistent `>= 8` char strong password policy), `role: z.enum(["user", "provider"]).default("user")`, `bcrypt` cost 12, SHA-256 reset tokens, `demo-login` gated on `env.enableDemoLogin`, `/me` returning `profile_id` when provider.
  - `user.js`: Zod-validated `PUT /profile` (`name`, `phone_number`), `PUT /change-password`, `PUT /become-provider` (rejects `'admin'`, issues new JWT cookie with `role: 'provider'`).
  - `app.js`: `helmet` (CSP allowing Carto/OSM tiles, `crossOriginResourcePolicy: { policy: "cross-origin" }` for `/uploads`), `compression`, `cors` with allowlist, `cookieParser`, `express.json({ limit: "1mb" })`, `apiLimiter`, `csrfProtection`, mounted routes, and `errorHandler`.

- [ ] **Step 4: Run auth test suite and verify pass**
  - Run: `Set-Location backend; npm test -- tests/auth.test.js`
  - Expected: PASS (all 7 tests green; cleanup test user in `afterAll`).

---

### Task 3: Categories CRUD, Public Provider Discovery, Provider Studio Profile & Transactional KYC API

**Files:**
- Modify: `backend/src/services/categoryServices.js`
- Modify: `backend/src/controllers/categoryController.js`
- Modify: `backend/src/routes/categoryRoute.js`
- Modify: `backend/src/routes/providerRoutes.js`
- Modify: `backend/src/routes/providerProfile.js`
- Modify: `backend/src/routes/verificationRoutes.js`
- Modify: `backend/src/app.js` (mount updated routes)
- Test: `backend/tests/discovery-and-admin.test.js`

**Interfaces:**
- Consumes: Task 2 middleware (`protect`, `optionalAuth`, `authorize`, `validate`, `upload`, `validateUploadedImages`) and services (`storageService`, `geocodeAddress`, `createNotification`).
- Produces REST endpoints:
  - `GET /api/category` (`?q=`, `?featured=true`), Admin `POST /api/category`, `PUT /api/category/:categoryid`, `DELETE /api/category/:categoryid`.
  - `GET /api/providers` (`?categoryId=`, `?q=`, `?lat=`, `?lng=`, `?sort=`, `?availableOnly=`, `?page=`, `?limit=`), `GET /api/providers/featured`, `GET /api/providers/:profileId`, `GET /api/providers/:profileId/availability?date=YYYY-MM-DD`, `GET /api/providers/category/:categoryId`.
  - `GET /api/provider/profile`, `POST /api/provider/profile`.
  - `GET /api/verification/status`, `POST /api/verification/submit`, Admin `GET /api/verification/admin/requests?status=`, `GET /api/verification/secure-image/:filename`, `PUT /api/verification/admin/decide/:verificationId`.

- [ ] **Step 1: Write failing discovery, admin protection & KYC test (`backend/tests/discovery-and-admin.test.js`)**
  - Test cases:
    1. `GET /api/category` is publicly accessible and returns `verified_provider_count` per category.
    2. `POST /api/category` without auth returns `401`; as a regular `'user'` returns `403`; as `'admin'` creates and cleans up a category (`201`/`200`).
    3. `GET /api/providers` returns ONLY `verification_status = 'approved'` providers, excludes `email`, supports pagination `{ items, total, page, totalPages }`.
    4. `GET /api/providers/:profileId/availability?date=2027-01-15` returns all 4 canonical slots with `available` booleans.
    5. `GET /api/verification/secure-image/..%2F..%2Fpackage.json` as admin returns `400` or `403` (path traversal blocked).
    6. `GET /api/verification/status` returns the latest verification row (`ORDER BY submitted_at DESC LIMIT 1`), and `POST /api/verification/submit` blocks duplicate submission when already `pending` or `approved` (`409`).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location backend; npm test -- tests/discovery-and-admin.test.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement categories, public providers, provider profile, and transactional verification routes**
  - `categoryServices.js`: single SQL query with `LEFT JOIN` to count approved providers per category; admin create/update/delete returning full row; auto-generate `slug` from `categoryname`.
  - `providerRoutes.js`:
    - `GET /` with parameterized Haversine distance when `lat`/`lng` supplied, filters (`categoryId`, `q`, `availableOnly`), safe allowlisted `ORDER BY` (`distance`, `rating`, `price_low`, `price_high`, `reviews`), `optionalAuth` attaching `is_favorited`, and strict `u.verification_status = 'approved'` filter.
    - `GET /featured` returning top 6 approved providers + platform summary stats.
    - `GET /:profileId` returning full provider details, portfolio photos from latest approved verification, paginated reviews, and `is_favorited`.
    - `GET /:profileId/availability` returning canonical 4 slots (`09:00 - 11:00`, `11:00 - 13:00`, `14:00 - 16:00`, `16:00 - 18:00`) cross-checked against `bookings WHERE status IN ('accepted', 'in_progress')`.
  - `providerProfile.js`: `GET /` includes KPI counts & completed RM revenue; `POST /` validates fields with Zod, geocodes location via `geocodeAddress` (non-blocking fallback), upserts `bio`, `years_experience`, `service_radius_km`, `is_available`, `category_ids`, `service_rates`, `profile_image`.
  - `verificationRoutes.js`: `withTransaction` on submit & decide; `ORDER BY submitted_at DESC LIMIT 1` on `/status`; reject submit if latest status is `'pending'` or user is `'approved'`; admin requests supports `?status=pending|approved|rejected|all`; decide records `reviewed_by`, `reviewed_at`, `admin_remarks`, updates `users.verification_status`, and calls `createNotification`.

- [ ] **Step 4: Run test suite and verify pass**
  - Run: `Set-Location backend; npm test -- tests/discovery-and-admin.test.js`
  - Expected: PASS.

---

### Task 4: Bookings Lifecycle, Slot Locking, Messages, Verified Reviews, Favorites, Notifications & Admin Oversight API

**Files:**
- Create: `backend/src/routes/bookingRoutes.js`
- Create: `backend/src/routes/reviewRoutes.js`
- Create: `backend/src/routes/favoriteRoutes.js`
- Create: `backend/src/routes/notificationRoutes.js`
- Create: `backend/src/routes/adminRoutes.js`
- Modify: `backend/src/app.js` (mount `/api/bookings`, `/api/reviews`, `/api/favorites`, `/api/notifications`, `/api/admin`)
- Test: `backend/tests/bookings-and-reviews.test.js`

**Interfaces:**
- Consumes: Task 2 middleware/services (`withTransaction`, `createNotification`, `recalculateProviderStats`).
- Produces REST endpoints:
  - `/api/bookings`: `POST /`, `GET /`, `GET /:bookingId`, `PATCH /:bookingId/status`, `POST /:bookingId/messages`.
  - `/api/reviews`: `POST /`, `PATCH /:reviewId/reply`.
  - `/api/favorites`: `GET /`, `POST /:profileId`, `DELETE /:profileId`.
  - `/api/notifications`: `GET /`, `PATCH /:id/read`, `PATCH /read-all`.
  - `/api/admin`: `GET /overview`, `GET /users`, `GET /bookings`.

- [ ] **Step 1: Write failing bookings, slot conflict & reviews integration test (`backend/tests/bookings-and-reviews.test.js`)**
  - Test cases:
    1. Provider attempting to book their own profile returns `400`.
    2. Client creates two `pending` bookings on the same provider/date/slot (`201` each); provider accepts Booking #1 (`200`); provider attempting to accept Booking #2 for the same slot returns `409 Conflict`; `GET /api/providers/:profileId/availability` marks that slot `available: false`.
    3. Unrelated third user trying to read or send a message on Booking #1 returns `403`.
    4. Client attempting to submit a review while booking is `in_progress` returns `400`.
    5. Provider transitions Booking #1 `accepted -> in_progress -> completed`; client posts a 5-star review (`201`); duplicate review for Booking #1 returns `409`; `provider_profiles.avg_rating` and `review_count` update accurately; provider replies to review (`200`).
    6. Client saves/unsaves provider in `/api/favorites`, reads notifications, and admin `GET /api/admin/overview` returns platform KPIs.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location backend; npm test -- tests/bookings-and-reviews.test.js`
  - Expected: FAIL.

- [ ] **Step 3: Implement booking, review, favorite, notification, and admin oversight routes**
  - `bookingRoutes.js`:
    - Validate `scheduled_slot` against the 4 canonical slots, `scheduled_date` format `YYYY-MM-DD`, non-empty `service_address` & `service_name`.
    - Check `provider_profiles` joined with `users.verification_status = 'approved'`, reject self-booking (`req.user.id === provider.user_id`), reject if slot already has an `accepted`/`in_progress` booking (`409`), generate `TSK-YYYY-XXXX` booking code, insert + notify provider.
    - `PATCH /:bookingId/status`: strict transition map per role; wrap in `withTransaction`; catch Postgres `err.code === '23505'` on `idx_bookings_exclusive_slot` → `409 Conflict`; on `completed`, increment `provider_profiles.completed_jobs_count`; create notification.
    - `POST /:bookingId/messages`: participant-only, Zod non-empty body (max 1000 chars), insert + notify counterpart.
  - `reviewRoutes.js`:
    - `POST /`: verify `booking.client_id === req.user.id` and `booking.status === 'completed'`; insert review inside `withTransaction` (catch `23505` duplicate booking review → `409`), run `recalculateProviderStats(client, booking.provider_profile_id)`, notify provider.
    - `PATCH /:reviewId/reply`: verify provider owns `review.provider_id`, save reply + timestamp, notify client.
  - `favoriteRoutes.js`, `notificationRoutes.js`, `adminRoutes.js`: parameterized paginated queries, admin-only RBAC on `/api/admin/*`.

- [ ] **Step 4: Run entire backend test suite and verify pass**
  - Run: `Set-Location backend; npm test`
  - Expected: PASS (all backend test suites green).

---

### Task 5: Frontend TypeScript Foundation, Design Tokens, Shared UI Kit & App Shell

**Files:**
- Modify: `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts` (replace `vite.config.js`), `frontend/eslint.config.js`
- Create: `frontend/tsconfig.json`, `frontend/tsconfig.app.json`, `frontend/vitest.config.ts`
- Create: `frontend/public/favicon.svg`
- Create: `frontend/src/styles/tokens.css`
- Modify: `frontend/src/index.css`, `frontend/src/main.tsx` (replace `main.jsx`)
- Create: `frontend/src/types/models.ts`
- Create: `frontend/src/lib/api.ts`, `frontend/src/lib/format.ts`, `frontend/src/lib/categoryIcons.ts`, `frontend/src/lib/schemas.ts`
- Create: `frontend/src/context/AuthContext.tsx`, `frontend/src/context/ToastContext.tsx`
- Create: `frontend/src/components/ui/`: `Button.tsx`, `Input.tsx`, `Select.tsx`, `Textarea.tsx`, `Badge.tsx`, `Modal.tsx`, `Skeleton.tsx`, `EmptyState.tsx`, `ErrorState.tsx`, `StarRating.tsx`, `Avatar.tsx`, `Pagination.tsx`, `ErrorBoundary.tsx`
- Create: `frontend/src/components/layout/`: `AppNavbar.tsx`, `Footer.tsx`, `ProtectedRoute.tsx`, `AdminSidebarLayout.tsx`, `PageMeta.tsx`
- Test: `frontend/src/components/ui/__tests__/ui.test.tsx`

**Interfaces:**
- Produces `api` Axios client (`get`, `post`, `put`, `patch`, `delete`, automatic `X-CSRF-Token` memory bootstrap, `resolveMediaUrl(path)`) in `src/lib/api.ts`.
- Produces `useAuth()` (`user`, `loading`, `demoLoginEnabled`, `login`, `register`, `demoLogin`, `logout`, `refreshUser`) and `useToast()` (`toast.success/error/info`).
- Produces typed domain models (`User`, `Category`, `ProviderSummary`, `ProviderDetail`, `Booking`, `BookingMessage`, `Review`, `NotificationItem`, `VerificationRequest`, `AdminOverview`) in `src/types/models.ts`.
- Produces accessible UI primitives adhering to `DESIGN.md` (`>= 44×44px` touch targets, `focus-visible` outline, `role="img"` on `StarRating`, cross-browser `<Select>`, broken-image initials fallback on `Avatar`).

- [ ] **Step 1: Upgrade `frontend/` to TypeScript & Vitest, remove DaisyUI, and update `index.html` + `vite.config.ts`**
  - Update `frontend/package.json`: remove `daisyui`, add `zod`, devDependencies `typescript`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@types/leaflet`; add `"typecheck": "tsc --noEmit"` and `"test": "vitest run"`. Run `npm install`.
  - Create `frontend/public/favicon.svg` (crisp Navy `#0F2942` + Blueprint Blue `#0D6EFD` geometric mark).
  - Update `frontend/index.html`: non-blocking `Plus Jakarta Sans` + `JetBrains Mono` preload links, meta description, Open Graph tags, `theme-color: #0F2942`, SVG favicon.
  - Replace `vite.config.js` with `vite.config.ts` proxying `/api` and `/uploads` to `http://localhost:5000`.

- [ ] **Step 2: Write failing UI kit accessibility & edge-state test (`frontend/src/components/ui/__tests__/ui.test.tsx`)**
  - Test cases:
    1. `StarRating` renders `role="img"` with accessible `aria-label` (never `aria-label` on unroled `<div>`).
    2. `Avatar` switches cleanly to crisp initials fallback when `<img onError>` fires (Review Focus #1).
    3. `Modal` closes on `Escape` key and renders `role="dialog"` + `aria-modal="true"`.
    4. `Button` disabled state includes accessible reason via `title`/`aria-describedby` when `disabledReason` is provided.

- [ ] **Step 3: Run test to verify it fails**
  - Run: `Set-Location frontend; npm test -- src/components/ui/__tests__/ui.test.tsx`
  - Expected: FAIL.

- [ ] **Step 4: Implement tokens, `lib/`, `context/`, UI kit, and layout components**
  - `tokens.css` & `index.css`: exact CSS custom properties from `DESIGN.md`, `tabular-nums`, `slashed-zero` utility, `prefers-reduced-motion` media rule, cross-browser `<select>` styling.
  - `api.ts`: relative base URL (`import.meta.env.VITE_API_URL || ""`), `withCredentials: true`, in-memory `csrfToken` fetched via `GET /api/auth/csrf` and attached as `X-CSRF-Token` on all mutating calls (auto-retrying once if token refreshed).
  - All `components/ui/*` and `components/layout/*` kept focused (< 200 lines each), zero emojis, real Lucide icons, `AppNavbar` with notifications bell popover (mark read / mark all read) and responsive drawer.

- [ ] **Step 5: Run UI kit tests and typecheck**
  - Run: `Set-Location frontend; npm test -- src/components/ui/__tests__/ui.test.tsx; npm run typecheck`
  - Expected: PASS.

---

### Task 6: Public Marketplace Home, Split Map Explorer, Provider Detail & Auth Pages

**Files:**
- Create: `frontend/src/features/marketing/HomePage.tsx`, `HeroSection.tsx`, `CategoryBento.tsx`, `FeaturedProviders.tsx`, `HowItWorks.tsx`, `ProviderCtaBand.tsx`
- Create: `frontend/src/features/directory/ServicesExplorerPage.tsx`, `ProviderListCard.tsx`, `ServicesMap.tsx`, `ProviderDetailPage.tsx`, `BookServiceModal.tsx`
- Create: `frontend/src/features/auth/LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `DemoRoleBar.tsx`
- Test: `frontend/src/features/__tests__/public-and-auth.test.tsx`

**Interfaces:**
- Consumes: Task 5 `api`, `useAuth`, `useToast`, UI primitives, `PageMeta`, `categoryIcons`, `format`.
- Produces route page components: `HomePage`, `ServicesExplorerPage`, `ProviderDetailPage`, `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`.

- [ ] **Step 1: Write failing public explorer, booking slot & auth test (`frontend/src/features/__tests__/public-and-auth.test.tsx`)**
  - Test cases:
    1. `ServicesExplorerPage` falls back immediately to Klang Valley map center (`3.1390, 101.6869`) when `navigator.geolocation` rejects/unavailable — never stuck on GPS loading (Review Focus #2).
    2. `BookServiceModal` fetches `/api/providers/:id/availability`, disables already-booked slots, and displays `"Already booked"` helper text.
    3. `LoginPage` renders 1-click Demo Login buttons (Client / Verified Provider / Admin) when `demoLoginEnabled` is true and shows actionable validation error when submitted with invalid email.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location frontend; npm test -- src/features/__tests__/public-and-auth.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Marketing Home, Services & Map Explorer, Provider Detail + Book Service Modal, and Auth pages**
  - `HomePage.tsx`: Asymmetric 12-column hero with live search bar (navigating to `/services?q=...`), live featured Klang Valley provider snapshot card, real DB platform stats, Featured Categories Bento + full filterable 20-category catalog, Top-Rated Verified Providers, 3-step numbered booking workflow, and `#0F2942` Become a Provider band.
  - `ServicesExplorerPage.tsx` & `ServicesMap.tsx`: Lazy-loaded Leaflet Carto Voyager map, debounced search (`300ms`), category select, sort (`distance`, `rating`, `price_low`, `price_high`, `reviews`), `Available now` toggle, graceful Klang Valley fallback when GPS declined, desktop split-screen (`h-[calc(100dvh-68px)]`), mobile List/Map segmented pill + slide-up sheet.
  - `ProviderDetailPage.tsx` & `BookServiceModal.tsx`: Verified badge, bio, experience, service radius, portfolio gallery with lightbox, `RM` service rate table, Favorite heart toggle, WhatsApp (`+60`) & Call buttons, verified reviews + provider replies, and Book Service modal querying live slot availability per chosen date.
  - `LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`: Consistent light architectural surfaces, labels above inputs, Zod field-level validation, password strength meter, and `DemoRoleBar` on `/login`.

- [ ] **Step 4: Run tests and typecheck**
  - Run: `Set-Location frontend; npm test -- src/features/__tests__/public-and-auth.test.tsx; npm run typecheck`
  - Expected: PASS.

---

### Task 7: Client Bookings Hub, Saved Providers, Account Settings & Provider Studio + KYC Flow

**Files:**
- Create: `frontend/src/features/bookings/BookingsPage.tsx`, `BookingDetailPage.tsx`, `BookingStatusBadge.tsx`, `ReviewModal.tsx`
- Create: `frontend/src/features/account/SavedProvidersPage.tsx`, `ProfileSettingsPage.tsx`
- Create: `frontend/src/features/provider/ProviderDashboardPage.tsx`, `ProviderVerificationGate.tsx`, `ProviderProfileEditor.tsx`, `ProviderVerificationPage.tsx`
- Test: `frontend/src/features/__tests__/bookings-and-provider.test.tsx`

**Interfaces:**
- Consumes: Task 5 UI kit, `api`, `useAuth`, `useToast`, `format`.
- Produces route page components: `BookingsPage`, `BookingDetailPage`, `SavedProvidersPage`, `ProfileSettingsPage`, `ProviderDashboardPage`, `ProviderVerificationPage`.

- [ ] **Step 1: Write failing booking detail & provider verification gate test (`frontend/src/features/__tests__/bookings-and-provider.test.tsx`)**
  - Test cases:
    1. `BookingDetailPage` shows `"Leave a Verified Review"` button only when booking is `completed` and unreviewed, and renders the message thread.
    2. `ProviderDashboardPage` renders the `VerificationGate` with admin remarks when verification status is `rejected` and renders KPIs + job queue when `approved`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location frontend; npm test -- src/features/__tests__/bookings-and-provider.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Bookings Hub, Saved Providers, Account Settings, Provider Studio & KYC Verification**
  - `BookingsPage.tsx` & `BookingDetailPage.tsx`: Status filter pills (`All`, `Pending`, `Accepted`, `In Progress`, `Completed`, `Cancelled/Declined`), client/provider scope switch when user is a provider, booking timeline, Cancel modal (optional reason), Provider actions (`Accept` handling `409 Conflict` toast, `Decline`, `Start Job`, `Mark Completed`), optimistic message thread, and `ReviewModal` (1–5 interactive stars + comment).
  - `SavedProvidersPage.tsx`: Saved providers grid with instant unsave + quick book link + teaching empty state.
  - `ProfileSettingsPage.tsx`: Update display name & Malaysian phone number, change password with policy hints, and Become a Provider modal calling `PUT /api/user/become-provider` and navigating cleanly to `/dashboard`.
  - `ProviderDashboardPage.tsx` & `ProviderProfileEditor.tsx`: Verification gate (`unverified`, `pending`, `rejected`), KPI cards (Pending, Active, Completed, Est. RM Revenue, Avg Rating), tabbed Incoming Jobs, Services & Rates + Availability editor, and Customer Reviews with inline provider reply form.
  - `ProviderVerificationPage.tsx`: Full legal name, 3 ID document upload dropzones (Front, Back, Selfie with ID), up to 5 portfolio photos, client-side MIME + 5MB validation, preview thumbnails, remove controls, and accessible error/success feedback.

- [ ] **Step 4: Run tests and typecheck**
  - Run: `Set-Location frontend; npm test -- src/features/__tests__/bookings-and-provider.test.tsx; npm run typecheck`
  - Expected: PASS.

---

### Task 8: Admin Console, App Router Wiring, Legacy File Cleanup, Docker & README

**Files:**
- Create: `frontend/src/features/admin/AdminOverviewPage.tsx`, `AdminCategoriesPage.tsx`, `CategoryFormModal.tsx`, `AdminVerificationsPage.tsx`, `VerificationReviewModal.tsx`, `AdminUsersPage.tsx`
- Create: `frontend/src/features/system/NotFoundPage.tsx`
- Replace: `frontend/src/App.tsx` (remove legacy `App.jsx`, `App.css`, `Landing/`, `User/`, `Provider/`, `Admin/` JSX folders after migrating)
- Create: `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`
- Create: `README.md` (at repo root)
- Test: `frontend/src/features/__tests__/admin.test.tsx`

**Interfaces:**
- Consumes: All feature pages from Tasks 5–7 and `AdminSidebarLayout`.
- Produces: Complete lazy-loaded `App.tsx` router (including redirects for legacy `/main`, `/home`, `/admin-dashboard`, `/admin-category`, `/admin/verification`, plus `*` → `NotFoundPage`), Docker production stack, and root `README.md`.

- [ ] **Step 1: Write failing Admin Console & 404 route test (`frontend/src/features/__tests__/admin.test.tsx`)**
  - Test cases:
    1. `AdminVerificationsPage` renders status filter tabs (`Pending`, `Approved`, `Rejected`, `All`) and opens the review modal without using `window.confirm`.
    2. `NotFoundPage` renders a clear 404 heading and link back to `/`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `Set-Location frontend; npm test -- src/features/__tests__/admin.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Implement Admin Console pages, `NotFoundPage`, lazy-loaded `App.tsx`, remove superseded legacy JSX files, and add Docker + `README.md`**
  - `AdminOverviewPage.tsx`: Platform KPI cards (Users, Verified Providers, Pending KYC, Active/Completed Bookings, Est. Booking Volume RM), booking status distribution bar, and recent bookings table.
  - `AdminCategoriesPage.tsx` & `CategoryFormModal.tsx`: Searchable category table with verified provider counts, accessible Create/Edit modal, and styled Delete confirmation modal.
  - `AdminVerificationsPage.tsx` & `VerificationReviewModal.tsx`: Tabbed `Pending` / `Approved` / `Rejected` / `All` audit queue, secure blob image loader (revoking object URLs cleanly on close to prevent memory leaks!), zoom lightbox modal, applicant metadata, remarks textarea, and Approve/Reject action modals.
  - `AdminUsersPage.tsx`: Searchable, filterable users table (role, verification status, joined date) + Bookings oversight tab.
  - `App.tsx`: `BrowserRouter`, `ErrorBoundary`, `AuthProvider`, `ToastProvider`, `React.lazy` route chunks, `Suspense` skeleton fallback, canonical routes + legacy redirects + `*` 404 route. Remove unused old `.jsx` files and `backend/test.js`/`schema_extractor.js` leftovers? Keep `schema.json` untouched or clean up unused `frontend/src/{Landing,User,Provider,Admin}` legacy directories so ESLint/TypeScript compiles with zero dead code.
  - Docker & Docs: `backend/Dockerfile` (Node 22 Alpine, non-root user, healthcheck), `frontend/Dockerfile` (multi-stage build -> Nginx Alpine), `frontend/nginx.conf` (same-origin `/api` & `/uploads` proxy, gzip, immutable asset cache, CSP/HSTS/X-Frame-Options/X-Content-Type-Options, SPA fallback), `docker-compose.yml`, and root `README.md`.

- [ ] **Step 4: Run full frontend test suite, lint, typecheck, and production build**
  - Run: `Set-Location frontend; npm test; npm run typecheck; npm run lint; npm run build`
  - Expected: PASS (0 TS errors, 0 ESLint errors, all Vitest suites green, clean Vite production bundle).

---

### Task 9: Live Full-Stack Verification, Responsive Browser Audit & Quality Checklist Review

**Files:**
- Verification only (fix any issues uncovered in-place)

**Interfaces:**
- Verifies all API contracts (Tasks 1–4) and all UI routes (Tasks 5–8) running live end-to-end.

- [ ] **Step 1: Verify backend tests + fresh migrations/seeding**
  - Run: `Set-Location backend; npm run db:migrate; npm run db:seed; npm test`
  - Expected: All backend Vitest + Supertest specs pass with 0 failures.

- [ ] **Step 2: Verify frontend build, typecheck, lint, and tests**
  - Run: `Set-Location frontend; npm test; npm run typecheck; npm run lint; npm run build`
  - Expected: All checks pass cleanly.

- [ ] **Step 3: Live browser verification across breakpoints (`375px`, `768px`, `1024px`, `1440px`) and all 3 demo roles**
  - Start backend (`PORT=5000`) and frontend (`Vite`) locally.
  - Use browser verification to inspect:
    1. Public Marketplace Home (`/`), Services + Map Explorer (`/services`), and Provider Detail (`/providers/:id`) at `375px`, `768px`, `1024px`, and `1440px` — confirm zero horizontal overflow, zero console errors, zero broken images, and crisp `DESIGN.md` visuals.
    2. Demo Client flow: 1-click Demo Login → book an available slot → view booking & send message → verify `/bookings` and `/saved`.
    3. Demo Provider flow: 1-click Demo Login → Provider Studio KPIs & job queue → accept/progress booking → inspect profile editor.
    4. Demo Admin flow: 1-click Demo Login → Admin Overview KPIs → Categories CRUD list → KYC Verification Audit Console (open pending sample with secure image lightbox).
  - Stop local dev servers cleanly when verification finishes.

- [ ] **Step 4: Run `avoid-ai-slop-build-checklist` self-review**
  - Summarize every checklist area addressed (Visual Design, Responsiveness, Performance, Security, Maintainability, Edge Details, Polish, UX Laws) and explicitly note any items N/A (e.g. live cloud CDN/payment billing in local showcase mode).
