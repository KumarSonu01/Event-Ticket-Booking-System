# Stage Pass

Stage Pass is a full-stack event ticket booking system for live concerts, comedy,
theatre, sports, conferences and festivals in Chakradharpur. Customers can search
the catalogue, lock seats or standing passes, and receive an instant digital QR
door pass. Organisers get a separate, credential-protected console for creating,
editing, expanding and removing events.

The UI is a pixel-faithful implementation of the eight reference screens in
`design/stitch/`. The API is built with strict TypeScript, Express, Prisma and
PostgreSQL, and both sides are developed test-first.

## Screens

| Reference | Live route |
|-----------|------------|
| Home | `/` |
| Events catalogue | `/events` |
| Book tickets | `/book/:eventId` |
| My bookings | `/my-bookings` |
| Profile | `/profile` |
| Privacy policy | `/privacy` |
| Sign in / sign up | `/login` |
| Admin portal | `/admin` |

Side-by-side reference comparisons are in
`docs/screenshots/fidelity/`; full-page captures are in
`docs/screenshots/app/` and `docs/screenshots/reference/`.

## Features

- **Catalogue search** by name or event code, venue, category, date range and
  price range, with grouped category filters and a seated/standing layout toggle.
- **Atomic booking** of 1–6 tickets. Seat inventory can never be oversold, even
  under concurrent requests.
- **Simulated payment** where the total is ticket price × ticket count.
- **Digital door pass** with a scannable QR code, event details and seat/section
  allocation.
- **Fair cancellation** before showtime, releasing seats back into inventory
  exactly once.
- **Profile management**: name, age, email, avatar and password.
- **Admin console**: create events, edit details, add seats and delete cancelled
  shows. Events with confirmed bookings are protected.
- **Role separation**: customer and admin routes, guards and API permissions are
  independent. Admins sign in with a password plus a six-digit TOTP code and keep
  a short-lived httpOnly cookie session; customer accounts use bearer tokens.
  Admin accounts are provisioned only by the platform team.

## Tech stack

| Layer | Tools |
|-------|-------|
| Backend | Node.js 20+, TypeScript (strict), Express 5, Prisma 6, PostgreSQL 16, Zod, bcrypt, jsonwebtoken, Helmet, CORS |
| Backend tests | Jest, ts-jest, Supertest, real PostgreSQL test database |
| Frontend | Vite, React 18, TypeScript (strict), React Router 6, TanStack Query 5, qrcode.react, Tailwind CSS with PostCSS |
| Frontend tests | Vitest, Testing Library, jsdom, V8 coverage |
| Design | Stitch export, Tailwind tokens, Alata / Instrument Sans / Source Code Pro, Material Symbols |

## Repository layout

```
.
├── backend/                 # Express API, Prisma schema, migrations, seed, Jest tests
│   ├── prisma/
│   ├── src/
│   │   ├── common/          # errors, middleware, jwt, dates
│   │   ├── config/          # validated environment
│   │   ├── modules/         # auth, admin, catalog, customer, events, users
│   │   └── app.ts / server.ts
│   └── tests/               # integration + unit suites
├── design/stitch/           # read-only reference screens and design system
├── docs/                    # decisions, design mapping, test report, screenshots
├── frontend/                # Vite React app, feature modules, Vitest tests
├── prompts/                 # AI working prompt log
├── AGENTS.md
├── docker-compose.yml       # PostgreSQL 16 for local development
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL 16 (via Docker or a local install)

### 1. Start PostgreSQL

Using Docker:

```bash
docker compose up -d
```

Or create a local database and user matching the connection string:

```
postgresql://postgres:postgres@localhost:5432/stage_pass?schema=public
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run prisma:generate
npm run prisma:migrate      # applies migrations and creates the schema
npm run seed                # demo customer, events and bookings (no admin)
npm run create-admin        # optional: provision a TOTP-enrolled admin
npm run dev                 # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The API base URL defaults to `http://localhost:4000/api`. See
`frontend/src/shared/api.ts` if you need to point it elsewhere.

## Environment variables

Create `backend/.env` from `backend/.env.example`.

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | no | `development`, `test` or `production` (default `development`) |
| `PORT` | no | API port (default `4000`) |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | At least 16 characters; use a long random value |
| `JWT_EXPIRES_IN` | no | Token lifetime (default `7d`) |
| `CLIENT_ORIGIN` | no | Allowed CORS origin (default `http://localhost:5173`) |
| `ADMIN_TOTP_ENCRYPTION_KEY` | yes | At least 32 characters; encrypts admin TOTP secrets at rest |
| `TRUST_PROXY` | no | `true` only when the API runs behind a trusted reverse proxy |

Generate the TOTP encryption key once and keep it out of version control:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Demo accounts

| Role | Email | Password | Extra |
|------|-------|----------|-------|
| Customer | `aarav.sharma@stagepass.in` | `StagePass123!` | Owns the reference bookings |
| Admin | created by you | your choice (12+ chars) | Enrol with `npm run create-admin` |

`npm run seed` creates only the demo customer, events and bookings. Admins are
never seeded and never created through public sign-up.

## Security model

Stage Pass runs two deliberately separate authentication pipelines.

### Customer pipeline (bearer token)

- `POST /api/auth/login` accepts `{ email, password }` and issues a JWT with
  `aud: "customer"` and a 7-day expiry.
- The token is sent as `Authorization: Bearer <token>`.
- Admin accounts are refused on this endpoint, and customer tokens sent to an
  `/api/admin/*` route are rejected with `403`.

### Admin pipeline (password + TOTP + cookie)

- `npm run create-admin` is the only supported way to create an ADMIN account.
  It prompts for email and password (minimum 12 characters), hashes with bcrypt
  cost 12, generates a TOTP secret, and prints the otpauth URI **once**.
- The TOTP secret is encrypted with AES-256-GCM using
  `ADMIN_TOTP_ENCRYPTION_KEY` before it is stored.
- `POST /api/admin/auth/login` accepts `{ email, password, totpCode }` and
  verifies password **and** TOTP (`otplib`, one 30-second step of drift).
- On success it sets an `httpOnly`, `Secure`, `SameSite=Strict` cookie named
  `sp_admin`. The cookie holds a JWT with `aud: "admin"` and a `jti` session id,
  expires after 15 minutes, and is backed by an `AdminSession` row that logout
  revokes.
- Every admin request re-reads the user from PostgreSQL. Deleting or demoting an
  admin invalidates their next request immediately.
- Admin tokens are never accepted on customer routes (`403`).
- State-changing admin requests must send `X-Requested-With: XMLHttpRequest`, so
  a cross-site form cannot replay the cookie.

### Production deployment safeguards

- Serve the frontend and API only over HTTPS. The `sp_admin` cookie is marked
  `Secure` and is intended for HTTPS deployments.
- Set `CLIENT_ORIGIN` to the exact deployed frontend origin. Set `TRUST_PROXY=true`
  only when requests pass through a trusted reverse proxy configured by your
  deployment.
- Inject `JWT_SECRET` and `ADMIN_TOTP_ENCRYPTION_KEY` from the hosting
  provider's secret manager. Never place them in frontend environment variables,
  source code, build arguments or browser-visible configuration.
- Treat the former shared admin code as compromised; it is no longer accepted.
  Use individual accounts and revoke any legacy admin credentials before
  deployment.
- Keep admin account provisioning limited to trusted operators and protect the
  one-time authenticator enrollment URI as a credential.

### TOTP enrolment

```bash
cd backend
npm run create-admin
# Admin email: organiser@example.com
# Admin password (minimum 12 characters): ************
```

Add the printed `otpauth://` URI to an authenticator app immediately. It
contains the enrollment secret and is displayed only during account creation;
the platform team cannot retrieve it later.

### Rotating `ADMIN_TOTP_ENCRYPTION_KEY`

Changing this key makes existing TOTP secrets unreadable. Plan a maintenance
window and take a protected database backup first:

1. Generate a new key and provision replacement admin accounts with
   `ADMIN_TOTP_ENCRYPTION_KEY` set to the new value for that CLI invocation.
   Use temporary email aliases if the old accounts still exist.
2. Deploy the API with the new key and verify that each replacement admin can
   sign in with TOTP.
3. Revoke/delete the old admin accounts. If retaining the original email
   addresses, update the replacement account emails after deleting the old
   accounts.
4. Keep the backup and old key protected until every replacement login is
   confirmed; then securely remove the old key and backup per your retention
   policy.

Do not simply replace the key in production before provisioning and verifying
replacement accounts: existing admin sessions and TOTP enrollments will stop
working.

### Revoking an admin

- Ask the admin to use **Lock Session**, or `POST /api/admin/auth/logout`.
- Delete the user or change the role to `CUSTOMER` in Prisma Studio; the next
  admin request fails.
- To invalidate every outstanding session at once, delete that admin's
  `AdminSession` rows or set `revokedAt`.

### Abuse protection and audit

- Both login endpoints allow five failures per email plus IP in a 15-minute
  window, then lock the pair for 15 minutes and return `429 TOO_MANY_ATTEMPTS`.
- Login failures always return one generic message, so the API never reveals
  whether an email exists.
- `AdminAuditLog` records every admin login, failed login, logout, event create,
  update, delete and add-seats action with the admin id and IP.
- Helmet sets a strict CSP (`default-src 'none'`), CORS allows only
  `CLIENT_ORIGIN`, every body/param/query is Zod-validated, and avatar uploads
  are decoded as PNG/JPEG/WebP with a 300 KB limit.

## API reference

All responses are JSON. Customer routes expect
`Authorization: Bearer <token>`. Admin routes expect the `sp_admin` cookie and,
for mutations, `X-Requested-With: XMLHttpRequest`.

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| `GET` | `/api/health` | public | Health check |
| `POST` | `/api/auth/register` | public | Create a customer account |
| `POST` | `/api/auth/login` | public | Customer sign-in (bearer token) |
| `POST` | `/api/admin/auth/login` | public | Admin sign-in (password + TOTP, sets cookie) |
| `GET` | `/api/admin/auth/me` | admin cookie | Rehydrate the admin profile |
| `POST` | `/api/admin/auth/logout` | admin cookie | Revoke the session and clear the cookie |
| `GET` | `/api/events` | authenticated | List upcoming events |
| `GET` | `/api/events/search` | authenticated | Search upcoming events |
| `GET` | `/api/events/:id` | authenticated | Fetch one event |
| `POST` | `/api/events` | admin | Create an event |
| `PUT` | `/api/events/:id` | admin | Update an event |
| `DELETE` | `/api/events/:id` | admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | admin | Expand seat inventory |
| `GET` | `/api/admin/events` | admin | List all events including past |
| `POST` | `/api/events/:id/book` | customer | Book 1–6 tickets |
| `GET` | `/api/bookings/me` | customer | List the current customer's bookings |
| `POST` | `/api/bookings/:id/cancel` | customer | Cancel a booking |
| `GET` | `/api/users/me` | customer | Read profile |
| `PATCH` | `/api/users/me` | customer | Update name, age or email |
| `POST` | `/api/users/me/password` | customer | Change password |
| `PUT` | `/api/users/me/avatar` | customer | Update avatar data URL |

### Search parameters

`name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`.

- `name` is a case-insensitive partial match against event name **or** event code.
- `category` accepts one enum value or a comma-separated list.
- `dateFrom` / `dateTo` are inclusive `YYYY-MM-DD` calendar dates in
  `Asia/Kolkata` (+05:30).
- Prices are rupees in the query string and stored as paise.

## Error contract

Errors use `{ "error": { "code": "...", "message": "...", "details": [...] } }`.

| Status | Code | When |
|--------|------|------|
| `400` | `VALIDATION_ERROR` | Malformed input, invalid search, invalid ticket count |
| `401` | `UNAUTHENTICATED` | Missing/expired token, bad credentials or missing admin cookie |
| `403` | `FORBIDDEN` | Wrong role, audience or non-owner cancellation |
| `403` | `CSRF_FAILED` | Missing `X-Requested-With` on a cookie-authenticated mutation |
| `404` | `NOT_FOUND` | Unknown route or resource |
| `429` | `TOO_MANY_ATTEMPTS` | Login locked after five failures for 15 minutes |
| `409` | `DUPLICATE_EVENT_CODE` | Event code already exists |
| `409` | `INSUFFICIENT_SEATS` | Not enough seats left |
| `409` | `EVENT_STARTED` | Event has started |
| `409` | `ALREADY_CANCELLED` | Booking was already cancelled |
| `409` | `EVENT_HAS_BOOKINGS` | Event still has confirmed bookings |

## Testing

### Backend

```bash
cd backend
npm test
npm run test:coverage
```

Jest applies Prisma migrations to `stage_pass_test` and runs serially against a
real PostgreSQL database. Override the test database with `TEST_DATABASE_URL` if
needed.

**Current result:** 10 suites, **157 tests passing**;
**95.39% line coverage** (statements 95.03%, branches 80.23%, functions 98.05%).

### Frontend

```bash
cd frontend
npm test
npm run test:coverage
npm run build
```

**Current result:** 12 suites, **45 tests passing**;
**89.00% line coverage** (statements 89.00%, branches 82.82%, functions 68.78%).

**Combined:** 22 suites / **202 tests passing**.

See `docs/TEST_REPORT.md` for the full behaviour coverage matrix.

## Design fidelity

The eight screens in `design/stitch/` are reproduced with the same Tailwind tokens
and copy. Intentional deviations — expired artwork, live data instead of static
mocks, and the public catalogue excluding past events — are documented in
`docs/DESIGN_MAPPING.md`.

## Decisions

Implementation choices, trade-offs and deviations are recorded in
`docs/DECISIONS.md`.

## My AI Usage

I used OpenCode with the Big Pickle model as a TDD pair throughout this project.

- **Planning:** the AI read the brief and the Stitch export, proposed the module
  boundaries (auth, events, catalog, customer bookings, users, admin), the search
  contract and the status-code matrix. I reviewed and adjusted the choices before
  coding.
- **Red → green → refactor:** for each backend and frontend feature, the AI wrote
  the failing tests first, then the smallest implementation, then the refactor.
  Each step was committed separately with a descriptive message and the
  `Co-authored-by` trailer.
- **Fidelity:** the AI copied the reference Tailwind theme verbatim, mapped each
  reference screen to a React route, and captured Playwright screenshots at
  1440 px and 390 px for side-by-side comparison. I checked the rendered screens
  and requested adjustments where copy or structure drifted.
- **Verification:** the AI ran the full Jest and Vitest suites, coverage reports
  and the production build, and fixed the failures it found (test fixtures,
  route params, test database expectations).
- **Documentation:** the AI drafted `DECISIONS.md`, `DESIGN_MAPPING.md`,
  `TEST_REPORT.md`, the prompt log and this README from the actual code and test
  runs. I reviewed the final text.
- **Security hardening:** after spotting the shared admin code on `/admin`, I
  asked the AI to remove every client-visible secret and move admins to a
  password + TOTP pipeline with httpOnly cookie sessions, rate limiting, CSRF
  checks and an audit trail. It wrote the failing tests first, implemented the
  changes, and documented the result.

All code was written for this repository; nothing was copied from other projects.
The reference HTML was used only as a visual specification and is kept read-only.

## License

Demo project for the Incubyte TDD kata. Not affiliated with any real venue.
