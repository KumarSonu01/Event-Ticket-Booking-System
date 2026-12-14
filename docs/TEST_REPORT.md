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

## Runtime verification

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
