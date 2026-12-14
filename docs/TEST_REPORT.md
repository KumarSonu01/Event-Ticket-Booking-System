# Test Report

## Verification performed

| Check | Result |
|---|---|
| `backend`: `npx tsc --noEmit` | Passed |
| `backend`: `npm run build` | Passed |
| `backend`: `npm test` | Passed: 11 suites, 158 tests against PostgreSQL |
| `backend`: `npx prisma validate` | Passed |
| `backend`: `npm run seed:admin` | Passed: created `admin@stagepass.local` |
| `frontend`: `npx tsc --noEmit` | Passed |
| `frontend`: `npm test -- --run` | Passed: 11 files, 42 tests |
| `frontend`: `npm run build` | Passed: TypeScript, Vite production build, and built-client credential scan |
| Required source scan: `rg "STAGEPASS\|ADMIN_PASSWORD\|ADMIN_ACCESS_CODE" frontend --glob "!node_modules/**"` | No matches |
| `rg -i "totp\|otplib" backend/src backend/scripts frontend/src` | No matches |
| Hardcoded production event data scan | No matches outside deterministic test fixtures |
| Malformed JSON request | `400 VALIDATION_ERROR`, not a 500 |

<<<<<<< HEAD
## Runtime verification
=======
| Suite | Test files | Tests | Result |
|-------|-----------:|------:|--------|
| Backend (Jest + Supertest) | 10 | 157 | ✅ 157 passing |
| Frontend (Vitest + Testing Library) | 12 | 45 | ✅ 45 passing |
| **Total** | **22** | **202** | **✅ 202 passing** |
>>>>>>> origin/main

The API was started with `npm run dev` and exercised end to end against the
development PostgreSQL database.

| Scenario | Result |
|---|---|
| Customer registration | `201`, role `CUSTOMER` |
| Customer login | `200`, bearer token issued |
| Customer event search | `200` |
| Seeded admin login (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) | `200`, `sp_admin` cookie set |
| `GET /api/admin/auth/session` with cookie | `200` with the admin profile |
| Create event as `DRAFT` | `201`; absent from public search |
| `PATCH` status to `PUBLISHED` | `200`; immediately present in public search |
| `PATCH` status to `CANCELLED` | `200`; absent from public search |
| Delete event without bookings | `204`; removed from the admin list |
| Customer token on `/api/admin/events` | `403` |
| Admin cookie on `/api/users/me` | `403` |
| No cookie on `/api/admin/events` | `401` |
| Admin logout | `204`; the next session check returns `401` |

No `500` response occurred in any normal customer or admin flow. The only 500
found during verification came from a deliberately malformed JSON body; a
regression test now pins that case to `400 VALIDATION_ERROR`.

<<<<<<< HEAD
## Behaviour coverage

Backend Jest suites cover customer registration/login/logout sessions, duplicate
and invalid registration, login throttling, bearer-token authentication, role
separation, admin cookie sessions, logout revocation, audit rows, event CRUD,
draft/published/cancelled visibility, seat expansion, soft deletion when
bookings exist, booking atomicity, cancellation, profile updates, search filters,
and image/JSON validation.

Frontend Vitest suites cover the locked admin gate, email + password admin login
with no authenticator field, event creation, publish/unpublish/cancel, deletion
confirmation, status filtering, generic login errors, customer route guards,
customer sign-in, bookings, profile updates, the empty events state, and shared
API behaviour.

## Remaining notes

- Dependency installation reports 24 audit findings (19 moderate, 5 high);
  dependency remediation was not part of this verification.
- Test-only fixtures in `frontend/src/test/utils.tsx` continue to create sample
  event objects for component tests. They are never bundled into the app and are
  not a source of runtime event data.
=======
```
Statements   : 95.03%
Branches     : 80.23%
Functions    : 98.05%
Lines        : 95.39%
```

Target: ≥ 85% lines — **met** (95.39%).

All business-critical modules are at or above 87% line coverage:

| Module | Line coverage |
|--------|--------------:|
| `modules/auth` | 100% |
| `modules/admin` (controller, routes, service, audit) | 100% |
| `modules/admin-auth` (TOTP login, cookie sessions) | 95.55% |
| `modules/events` (repository, schemas) | 100% |
| `modules/users` | 97.46% |
| `modules/catalog` | 96.42% |
| `modules/customer` (bookings) | 91.56% |
| `common/middleware` | 90.09% |
| `common/utils` (crypto, JWT, login attempts, dates) | 92.94% |

### Frontend

```
Statements   : 89.00%
Branches     : 82.82%
Functions    : 68.78%
Lines        : 89.00%
```

Target: ≥ 70% lines — **met** (89.00%).

Coverage is collected with V8 for `src/shared/**` and `src/features/**`, excluding
type-only files and test files.

## Backend coverage by behaviour

| Area | What is verified |
|------|------------------|
| Auth | Registration always creates `CUSTOMER`; a `role` field is rejected; duplicate email returns `400`; login returns a customer-audience JWT; wrong password and unknown email share one generic `401`; customer login refuses ADMIN accounts; five failures lock the email plus IP for 15 minutes (`429 TOO_MANY_ATTEMPTS`). |
| Admin auth (S3) | `POST /api/admin/auth/login` requires email, password **and** a valid TOTP; the response sets an `httpOnly`, `Secure`, `SameSite=Strict` `sp_admin` cookie and returns no token; logout revokes the `AdminSession` row and clears the cookie; a deleted or demoted admin is refused on the next request. |
| Admin provisioning | `createAdminAccount` rejects passwords under 12 characters, hashes with bcrypt cost 12, stores the TOTP secret encrypted (AES-256-GCM) and returns the otpauth URI once; existing emails are refused. |
| Audience separation (S3, S7) | No cookie → every `/api/admin/*` route returns `401`; a customer JWT on every admin route returns `403`; an admin JWT on customer booking and profile routes returns `403`. |
| CSRF (S5) | Cookie-authenticated state-changing requests without `X-Requested-With: XMLHttpRequest` return `403` and create nothing. |
| Audit log (S6) | `AdminAuditLog` rows are written for successful and failed admin logins, logout, event create, update, delete and add-seats, with admin id, IP and entity id. |
| Hardening (S5) | Helmet sends `Content-Security-Policy: default-src 'none'`; CORS never grants an unknown origin; route params are UUID-validated; every body, param and query is Zod-validated. |
| Middleware | Missing, malformed and expired tokens → `401`; role guards return `403`; validation errors use the `VALIDATION_ERROR` envelope. |
| Events / admin CRUD | Admin-only create/update/delete/add-seats, authenticated by the admin cookie; customers get `403`; duplicate `eventCode` → `409`; past dates → `400`; delete with confirmed bookings → `409`; cancelled bookings are removed with the event. |
| Search | Partial name matches event name **and** event code; venue, category (single and comma-separated), `dateFrom`/`dateTo` inclusive Asia/Kolkata boundaries, min/max price conversion, invalid ranges → `400`; only upcoming events are returned. |
| Bookings | Ticket count is integer 1–6 (`400 INVALID_TICKET_COUNT` otherwise); insufficient seats → `409 INSUFFICIENT_SEATS`; started events → `409 EVENT_STARTED`; unique booking reference; total = price × tickets; customer-only access; owners see only their bookings. |
| Cancellation | Owner-only; restores seats exactly once; double cancel → `409 ALREADY_CANCELLED`; started events → `409 EVENT_STARTED`; another customer's booking → `403`. |
| Concurrency | Parallel booking requests never oversell; parallel cancellation never inflates inventory (conditional `updateMany` inside a transaction). |
| Users | Get/update profile, email uniqueness, password change with current-password check, avatar data-URL validation, actual image decoding (PNG/JPEG/WebP), malformed-image rejection and the 300 KB limit. |
| Unit | Ticket-count schema, date boundary conversion, search schema normalisation, JWT/auth middleware. |

## Frontend coverage by behaviour

| Area | What is verified |
|------|------------------|
| Home | Hero content, featured event, recommended cards, category tiles, loading/error states. |
| Events | Search, category and layout filters, clear-all, empty state, result count, disabled actions for sold-out/started events. |
| Book | Seated vs standing copy, seat selection, ticket stepper, max-six enforcement, summary totals, successful booking redirect, 409 error alert. |
| My Bookings | Stats, tabs, digital QR pass, cancellation confirmation and success, duplicate event names rendered in card and pass. |
| Profile | Profile load, personal info save, avatar upload, password change, API errors. |
| Auth | Sign-in, account creation, password visibility, validation errors, no session stored on failure. |
| Admin | TOTP gate with email, password and authenticator code; no demo secret, prefill or sign-up tab; generic TOTP failure alert; cookie session unlock; event list and publish via `credentials: 'include'` with the anti-CSRF header. |
| Guards | Anonymous visitors are redirected to sign-in, customers reach customer routes, the cookie-backed admin session reaches the console, and a customer on an admin route sees 403. |
| Privacy | Headings, cancellation copy and navigation link. |
| Shared | `ApiError`/token handling in `api.ts`, separate customer/admin storage, `adminFetch` credentials and CSRF header, date/money/status formatting in `format.ts`. |
| No client secrets (S1, S2) | Automated scan of `src/`, `dist/` and `index.html` proves no shared admin code, password or TOTP key ships; no `VITE_`-prefixed admin secret exists. |

## Delivery check: no client secrets (S1)

```bash
grep -R "STAGEPASS\|ADMIN_PASSWORD\|ADMIN_ACCESS_CODE" frontend/ --exclude-dir=node_modules
```

**Result (13 December 2026):** no matches (grep exit code 1). The frontend tree
contains no shared admin code, admin password or admin access-code environment
variable, and `src/app/no-secrets.test.ts` re-checks every source, `dist/` and
`index.html` asset for those strings on each test run.

The equivalent `VITE_` check also passes: no `.env*` file in `frontend/` defines
a `VITE_`-prefixed secret, password or admin key. The browser only knows the
public API base URL.

## Manual verification

- Playwright rendered the eight reference screens and the live app at 1440 × 900
  and 390 × 844; comparisons are stored in `docs/screenshots/fidelity/`.
- Customer flow exercised end to end against the running API: sign in, browse,
  book, view QR pass, cancel, update profile, read privacy policy.
- Admin flow exercised end to end: provision an admin with `npm run create-admin`,
  enrol the one-time otpauth URI in an authenticator, unlock `/admin` with email,
  password and TOTP, create an event, edit it, add seats, lock the session and
  confirm the audit rows in `AdminAuditLog`.
- Backend Jest: **157 passing**; coverage 95.39% lines.
- Frontend Vitest: **45 passing**; coverage 89.00% lines.
- `npm run build` in both `backend/` and `frontend/` succeeds.
- Seed script runs twice safely (idempotent upserts).

## Known gaps

- Artwork uses placeholders because the Stitch image URLs expired; this is
  documented in `docs/DECISIONS.md` and `docs/DESIGN_MAPPING.md`.
- `npm audit --omit=dev` reports four high-severity advisories in Prisma 6.16.2's
  `@prisma/config` dependency chain (`deepmerge-ts` and `effect`). The suggested
  automatic fix is a Prisma 7 major upgrade, so it was not applied in this
  security patch; assess the Prisma upgrade before production deployment.
- There is no automated browser E2E suite in CI; the Playwright captures are a
  verification artifact, while all behaviour is covered by Jest/Vitest tests.
- Password reset by email is out of scope; the UI shows an informational notice.
>>>>>>> origin/main
