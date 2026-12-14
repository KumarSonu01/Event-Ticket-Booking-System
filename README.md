# Stage Pass

Stage Pass is a full-stack event ticket booking system for live concerts, comedy,
theatre, sports, conferences and festivals in Chakradharpur. Customers can search
the catalogue, lock seats or standing passes, and receive an instant digital QR
door pass. Administrators use a separate TOTP-protected console for creating,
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
- **Role separation**: customer bearer tokens and administrator cookie sessions
  have different audiences and API guards. Admin accounts are provisioned only
  by the platform team.

## Tech stack

| Layer | Tools |
|-------|-------|
| Backend | Node.js 20+, TypeScript (strict), Express 5, Prisma 6, PostgreSQL 16, Zod, bcrypt, jsonwebtoken, otplib, sharp, Helmet, CORS |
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
├── .env.example             # Local PostgreSQL container placeholders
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
cp .env.example .env         # Windows: copy .env.example .env
# Set private database values in .env before starting Docker
docker compose up -d
```

Or create a local database and user, then set `DATABASE_URL` to your own
connection string (do not use these placeholders literally):

```
postgresql://db-user:db-password@localhost:5432/stage_pass?schema=public
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
# Set DATABASE_URL, JWT_SECRET and a random 64-character hex
# ADMIN_TOTP_ENCRYPTION_KEY in backend/.env
npm run prisma:generate
npm run prisma:migrate      # applies migrations and creates the schema
npm run seed                # creates sample events; optional demo customer data is env-configured
npm run create-admin        # securely provisions a per-admin password and TOTP secret
npm run dev                 # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Set the public API base URL in `frontend/.env` using
`frontend/.env.example` (`VITE_API_URL`). It is the only frontend environment
setting and is public configuration, not a credential.

## Environment variables

Create `backend/.env` from `backend/.env.example`.

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | no | `development`, `test` or `production` (default `development`) |
| `PORT` | yes | API listening port |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `TEST_DATABASE_URL` | tests | Dedicated PostgreSQL test database URL |
| `JWT_SECRET` | yes | Private random signing key, minimum 16 characters |
| `JWT_EXPIRES_IN` | no | Customer token lifetime (default `7d`) |
| `CLIENT_ORIGIN` | yes | Exact allowed frontend origin |
| `ADMIN_TOTP_ENCRYPTION_KEY` | yes outside tests | 32-byte key encoded as 64 hex characters |
| `DEMO_CUSTOMER_NAME` | no | Optional demo customer name for `npm run seed` |
| `DEMO_CUSTOMER_EMAIL` | no | Optional demo customer email for `npm run seed` |
| `DEMO_CUSTOMER_PASSWORD` | no | Optional demo customer password (minimum 12 characters) |

Never put backend credentials in `frontend/.env`; Vite bundles `VITE_` values
into public JavaScript. The frontend receives only `VITE_API_URL`.

## API reference

All responses are JSON. Customer-protected routes expect
`Authorization: Bearer <customer-token>`. Admin operations use the HTTP-only
`sp_admin` cookie and never accept customer bearer tokens.

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| `GET` | `/api/health` | public | Health check |
| `POST` | `/api/auth/register` | public | Create a customer account |
| `POST` | `/api/auth/login` | public | Customer sign in |
| `POST` | `/api/admin/auth/login` | public | Admin email, password and TOTP login; sets `sp_admin` |
| `GET` | `/api/admin/auth/session` | admin cookie | Validate the current admin session |
| `POST` | `/api/admin/auth/logout` | admin cookie + CSRF header | Revoke the current admin session |
| `GET` | `/api/events` | authenticated | List upcoming events |
| `GET` | `/api/events/search` | authenticated | Search upcoming events |
| `GET` | `/api/events/:id` | authenticated | Fetch one event |
| `POST` | `/api/events` | admin | Create an event |
| `PUT` | `/api/events/:id` | admin | Update an event |
| `DELETE` | `/api/events/:id` | admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | admin | Expand seat inventory |
| `POST` | `/api/events/:id/archive` | admin | Hide an event while preserving existing bookings |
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
| `401` | `UNAUTHENTICATED` | Missing/expired token or bad credentials |
| `403` | `FORBIDDEN` | Wrong role or non-owner cancellation |
| `404` | `NOT_FOUND` | Unknown route or resource |
| `409` | `DUPLICATE_EVENT_CODE` | Event code already exists |
| `409` | `INSUFFICIENT_SEATS` | Not enough seats left |
| `409` | `EVENT_STARTED` | Event has started |
| `409` | `ALREADY_CANCELLED` | Booking was already cancelled |
| `409` | `EVENT_HAS_BOOKINGS` | Event still has confirmed bookings |
| `409` | `EVENT_ARCHIVED` | Archived event cannot accept new bookings |

## Security model

Customer authentication uses `POST /api/auth/login` and returns a JWT with
`aud: "customer"`. Customer routes require that bearer token and re-check the
account role in PostgreSQL. Admin credentials cannot authenticate through this
pipeline, and admin JWTs are rejected on customer routes.

Administrators use a separate `POST /api/admin/auth/login` pipeline with email,
password and a mandatory six-digit TOTP code. Provision accounts interactively
with `cd backend && npm run create-admin`; the password is hidden at the prompt,
must be at least 12 characters and is hashed with bcrypt cost 12. The command
prints the one-time `otpauth://` URI for authenticator enrollment. TOTP secrets
are encrypted at rest with AES-256-GCM using the server-only
`ADMIN_TOTP_ENCRYPTION_KEY`.

Successful admin login sets an HTTP-only, Secure, SameSite=Strict `sp_admin`
cookie containing a JWT with `aud: "admin"` and a 15-minute expiry. The server
stores a revocable session and re-checks both that session and the user's ADMIN
role on every admin request. State-changing cookie requests also require the
`X-Requested-With: Stage-Pass` CSRF header. Login attempts are limited to five
failures per email/IP pair per 15 minutes; errors do not reveal whether an
account exists. Admin logins, failures, logout and event mutations are recorded
in `AdminAuditLog`.

Generate a new 32-byte key for key rotation and back up the database. Stop the
API, set `ADMIN_TOTP_ENCRYPTION_KEY` to the new 64-character hex value and
temporarily set `ADMIN_TOTP_ENCRYPTION_KEY_OLD` to the existing value, then run
`cd backend && npm run rotate-admin-totp-key`. This transactionally re-encrypts
all stored TOTP secrets. Remove the old variable and restart the API only after
the command succeeds. If an administrator must be revoked, demote the account
from ADMIN or delete it in the database; role checks invalidate its sessions
immediately, and deleting the user cascades its stored sessions.

## Testing

### Backend

```bash
cd backend
npm test
npm run test:coverage
```

Jest applies Prisma migrations to the database in `TEST_DATABASE_URL` and runs
serially against PostgreSQL. Set it to a dedicated test database, never a
production database. `TEST_DATABASE_URL` must be explicitly configured.

The security and event-management tests are in the backend integration suite.
The test database must be reachable at `TEST_DATABASE_URL`; tests apply Prisma
migrations before running.

### Frontend

```bash
cd frontend
npm test
npm run test:coverage
npm run build
```

Run `npm run test:security` after the frontend build to scan generated HTML and
JavaScript for private/admin credential markers.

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

All code was written for this repository; nothing was copied from other projects.
The reference HTML was used only as a visual specification and is kept read-only.

## License

Demo project for the Incubyte TDD kata. Not affiliated with any real venue.
