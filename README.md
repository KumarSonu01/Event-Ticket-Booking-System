# Stage Pass

Stage Pass is a full-stack event ticket booking system for live concerts, comedy,
theatre, sports, conferences and festivals in Chakradharpur. Customers can search
the catalogue, lock seats or standing passes, and receive an instant digital QR
door pass. Administrators use a separate password-protected console for creating,
editing, publishing, cancelling and removing events.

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
- **Admin console**: create draft, published or cancelled events with artwork;
  search and filter by status or date; edit any detail, expand seat inventory,
  publish/unpublish/cancel, and delete. Events with confirmed bookings are
  soft-deleted so ticket holders keep their passes.
- **Role separation**: customer bearer tokens and administrator cookie sessions
  have different audiences and API guards. Admin accounts are provisioned only
  by the platform team.

## Tech stack

| Layer | Tools |
|-------|-------|
| Backend | Node.js 20+, TypeScript (strict), Express 5, Prisma 6, PostgreSQL 16, Zod, bcrypt, jsonwebtoken, sharp, Helmet, CORS |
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

These steps take a fresh clone to a working customer site and admin console on
your own machine.

### Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL 16 (via Docker or a local install)

### 1. Clone the repository

```bash
git clone https://github.com/KumarSonu01/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
```

### 2. Start PostgreSQL

Using Docker:

```bash
cp .env.example .env         # Windows: copy .env.example .env
# Set private POSTGRES_* values in .env before starting Docker
docker compose up -d
```

Or create the two databases in an existing PostgreSQL install:

```sql
CREATE DATABASE stage_pass;
CREATE DATABASE stage_pass_test;
```

`stage_pass` is the development database. `stage_pass_test` is dedicated to the
Jest suite, which truncates its tables. Never point `TEST_DATABASE_URL` at
`stage_pass`.

### 3. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env` and set every value used below:

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL="postgresql://postgres:YOUR_DATABASE_PASSWORD@localhost:5432/stage_pass?schema=public"
TEST_DATABASE_URL="postgresql://postgres:YOUR_DATABASE_PASSWORD@localhost:5432/stage_pass_test?schema=public"
SESSION_SECRET="GENERATE_A_RANDOM_SECRET"
SESSION_EXPIRES_IN="7d"
FRONTEND_URL="http://localhost:5173"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="CHOOSE_A_STRONG_PASSWORD_WITH_12_PLUS_CHARACTERS"
```

Generate `SESSION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

If you used the Docker option, use the `POSTGRES_USER`, `POSTGRES_PASSWORD` and
`POSTGRES_DB` values from the root `.env` in `DATABASE_URL` instead of the
placeholders above.

Create the schema, seed the administrator and start the API:

```bash
npm run prisma:generate
npm run prisma:migrate      # applies migrations and creates the schema
npm run seed:admin          # creates or updates the administrator from .env
npm run dev                 # http://localhost:4000
```

`npm run seed:admin` prints `Created administrator <email>` or
`Updated administrator <email>`, never the password. Sign in with exactly the
`ADMIN_EMAIL` and `ADMIN_PASSWORD` values in `backend/.env`. To change the admin
password later, edit `ADMIN_PASSWORD`, run `npm run seed:admin` again and use the
new value at the login screen.

### 4. Configure and start the frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

`frontend/.env` contains only `VITE_API_URL=http://localhost:4000/api`. It is
public configuration, not a credential. Never put database, session, or admin
secrets in a `VITE_` variable: Vite bundles those values into the browser code.

### 5. Open the app and sign in

| Page | URL |
|------|-----|
| Customer site | `http://localhost:5173` |
| Admin console | `http://localhost:5173/admin` |
| API health check | `http://localhost:4000/api/health` |

Register a customer from the sign-in page, or sign in to the admin console with
the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`. There is no default
admin password in the repository.

### 6. Stop the servers

Press `Ctrl+C` in the backend and frontend terminals. Stop PostgreSQL with
`docker compose down` for Docker, or `pg_ctl stop` for a local install.

## Environment variables

Create `backend/.env` from `backend/.env.example`.

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | no | `development`, `test` or `production` (default `development`) |
| `PORT` | yes | API listening port |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `TEST_DATABASE_URL` | tests | Dedicated PostgreSQL test database URL |
| `SESSION_SECRET` | yes | Private random signing key, minimum 16 characters |
| `SESSION_EXPIRES_IN` | no | Customer token lifetime (default `7d`) |
| `FRONTEND_URL` | yes | Exact allowed frontend origin |
| `ADMIN_EMAIL` | for `seed:admin` | Administrator email written by the seed script |
| `ADMIN_PASSWORD` | for `seed:admin` | Administrator password, minimum 12 characters |

The API refuses to start when a required variable is missing or still contains
the `replace-with` placeholder from the example file.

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
| `POST` | `/api/admin/auth/login` | public | Admin email and password login; sets `sp_admin` |
| `GET` | `/api/admin/auth/session` | admin cookie | Validate the current admin session |
| `POST` | `/api/admin/auth/logout` | admin cookie + CSRF header | Revoke the current admin session |
| `GET` | `/api/events` | authenticated | List published upcoming events |
| `GET` | `/api/events/search` | authenticated | Search published upcoming events |
| `GET` | `/api/events/:id` | authenticated | Fetch one published event |
| `GET` | `/api/admin/events` | admin | List all events, including drafts, cancelled and past |
| `POST` | `/api/admin/events` | admin | Create a draft, published or cancelled event |
| `GET` | `/api/admin/events/:id` | admin | Read one event, including unpublished ones |
| `PUT` | `/api/admin/events/:id` | admin | Replace event details |
| `PATCH` | `/api/admin/events/:id` | admin | Update selected fields, such as `status` |
| `DELETE` | `/api/admin/events/:id` | admin | Delete, or soft-delete when bookings exist |
| `POST` | `/api/admin/events/:id/add-seats` | admin | Expand seat inventory |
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
| `409` | `EVENT_NOT_PUBLISHED` | Draft or cancelled event cannot be booked |
| `429` | `TOO_MANY_ATTEMPTS` | Login throttled after five failures in 15 minutes |

## Security model

Customer authentication uses `POST /api/auth/login` and returns a JWT with
`aud: "customer"`. Customer routes require that bearer token and re-check the
account role in PostgreSQL. Admin credentials cannot authenticate through this
pipeline, and admin JWTs are rejected on customer routes.

Administrators use a separate `POST /api/admin/auth/login` pipeline with email
and password only. Provision the configured account with
`cd backend && npm run seed:admin`, which reads `ADMIN_EMAIL` and
`ADMIN_PASSWORD` from the environment, enforces a 12-character minimum and
hashes the password with bcrypt cost 12. The command is safe to re-run: it
creates the account when missing, updates the password when present, refuses to
promote an existing customer account and revokes that administrator's sessions.
It never prints the password.

Successful admin login sets an HTTP-only, Secure in production, SameSite=Strict
`sp_admin` cookie containing a JWT with `aud: "admin"` and a 15-minute expiry.
The server stores a revocable session and re-checks both that session and the
user's ADMIN role on every admin request. State-changing cookie requests also
require the `X-Requested-With: Stage-Pass` CSRF header. Login attempts are
limited to five failures per email/IP pair per 15 minutes; the lockout response
and the login failure message are generic and do not reveal whether an account
exists. Admin logins, failed logins, logout and every event mutation are
recorded in `AdminAuditLog`.

The two pipelines are fully separate: customer tokens carry `aud: "customer"`
and are rejected on `/api/admin/*`; admin cookies carry `aud: "admin"` and are
never accepted on customer routes. To revoke an administrator, delete the user
or change its role away from ADMIN in PostgreSQL; the per-request database check
invalidates the next request and the user's stored sessions are removed. Rotate
`SESSION_SECRET` to invalidate every outstanding customer token and admin cookie
session at once.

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
