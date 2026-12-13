# Test Report

**Run date:** 13 December 2026  
**Environment:** Windows 11, Node.js 20+, PostgreSQL 16.4 (local), Chrome 143  
**Commands:** `npm test`, `npm run test:coverage` in `backend/` and `frontend/`

## Summary

| Suite | Test files | Tests | Result |
|-------|-----------:|------:|--------|
| Backend (Jest + Supertest) | 9 | 130 | ✅ 130 passing |
| Frontend (Vitest + Testing Library) | 10 | 36 | ✅ 36 passing |
| **Total** | **19** | **166** | **✅ 166 passing** |

No skipped, todo or focused tests. Backend tests run serially (`--runInBand`)
against the real PostgreSQL database `stage_pass_test`; the global setup applies
Prisma migrations before the suite starts.

## Coverage

### Backend

```
Statements   : 94.16% ( 500/531 )
Branches     : 80.40% ( 119/148 )
Functions    : 96.25% ( 77/80 )
Lines        : 94.18% ( 486/516 )
```

Target: ≥ 85% lines — **met** (94.18%).

All business-critical modules are at or above 88% line coverage:

| Module | Line coverage |
|--------|--------------:|
| `modules/auth` | 100% |
| `modules/admin` (controller, routes, service) | 100% |
| `modules/events` (repository, schemas) | 100% |
| `modules/catalog` | 96.29% |
| `modules/users` | 95.71% |
| `modules/customer` (bookings) | 91.56% |
| `common/middleware` | 81.35% |
| `common/utils` | 91.66% |

### Frontend

```
Statements   : 88.89% ( 2617/2944 )
Branches     : 82.67% ( 377/456 )
Functions    : 66.66% ( 122/183 )
Lines        : 88.89% ( 2617/2944 )
```

Target: ≥ 70% lines — **met** (88.90%).

Coverage is collected with V8 for `src/shared/**` and `src/features/**`, excluding
type-only files and test files.

## Backend coverage by behaviour

| Area | What is verified |
|------|------------------|
| Auth | Registration always creates `CUSTOMER`; a `role` field is rejected; duplicate email returns `400`; login returns a JWT; wrong password and unknown email share one generic `401`; admin login requires the server-side access code. |
| Middleware | Missing, malformed and expired tokens → `401`; role guards return `403`; validation errors use the `VALIDATION_ERROR` envelope. |
| Events / admin CRUD | Admin-only create/update/delete/add-seats; customers get `403`; duplicate `eventCode` → `409`; past dates → `400`; delete with confirmed bookings → `409`; cancelled bookings are removed with the event. |
| Search | Partial name matches event name **and** event code; venue, category (single and comma-separated), `dateFrom`/`dateTo` inclusive Asia/Kolkata boundaries, min/max price conversion, invalid ranges → `400`; only upcoming events are returned. |
| Bookings | Ticket count is integer 1–6 (`400 INVALID_TICKET_COUNT` otherwise); insufficient seats → `409 INSUFFICIENT_SEATS`; started events → `409 EVENT_STARTED`; unique booking reference; total = price × tickets; customer-only access; owners see only their bookings. |
| Cancellation | Owner-only; restores seats exactly once; double cancel → `409 ALREADY_CANCELLED`; started events → `409 EVENT_STARTED`; another customer's booking → `403`. |
| Concurrency | Parallel booking requests never oversell; parallel cancellation never inflates inventory (conditional `updateMany` inside a transaction). |
| Users | Get/update profile, email uniqueness, password change with current-password check, avatar data-URL validation and size limit. |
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
| Admin | Locked gate for anonymous visitors, access-code unlock, event list, publish event, failed access-code alert. |
| Guards | Anonymous visitors are redirected to sign-in, customers reach customer routes, admins are redirected to the console, customers on admin routes see 403. |
| Privacy | Headings, cancellation copy and navigation link. |
| Shared | `ApiError`/token handling in `api.ts`, date/money/status formatting in `format.ts`. |

## Manual verification

- Playwright rendered the eight reference screens and the live app at 1440 × 900
  and 390 × 844; comparisons are stored in `docs/screenshots/fidelity/`.
- Customer flow exercised end to end against the running API: sign in, browse,
  book, view QR pass, cancel, update profile, read privacy policy.
- Admin flow exercised end to end: unlock with the secret code, create an event,
  edit it, add seats, and delete a cancelled show.
- `npm run build` (TypeScript strict + Vite production build) succeeds.
- Seed script runs twice safely (idempotent upserts).

## Known gaps

- Artwork uses placeholders because the Stitch image URLs expired; this is
  documented in `docs/DECISIONS.md` and `docs/DESIGN_MAPPING.md`.
- There is no automated browser E2E suite in CI; the Playwright captures are a
  verification artifact, while all behaviour is covered by Jest/Vitest tests.
- Password reset by email is out of scope; the UI shows an informational notice.
