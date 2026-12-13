# Stage Pass

Stage Pass is a full-stack event ticket booking system for live concerts, comedy,
theatre, sports, conferences and festivals in Chakradharpur. Customers can search
the catalogue, lock seats or standing passes, and receive an instant digital QR
door pass. Organisers get a separate, secret-code-protected console for creating,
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
  independent. Admin accounts are seed-provisioned only.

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
npm run seed                # creates the admin, demo customer, events and bookings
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
| `ADMIN_NAME` | no | Display name for the seeded admin |
| `ADMIN_EMAIL` | yes (seed) | Admin login email |
| `ADMIN_PASSWORD` | yes (seed) | Admin password, minimum 8 characters |
| `ADMIN_ACCESS_CODE` | yes (admin login) | Secret code checked server-side |

### Demo accounts

| Role | Email | Password | Extra |
|------|-------|----------|-------|
| Customer | `aarav.sharma@stagepass.in` | `StagePass123!` | Owns the reference bookings |
| Admin | `admin@stagepass.in` | `Admin@12345` | Secret code `STAGEPASS-ADMIN-2026` |

The values above match `backend/.env.example`. Never commit a real `.env`.

## API reference

All responses are JSON. Protected routes expect
`Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|--------|----------|--------|---------|
| `GET` | `/api/health` | public | Health check |
| `POST` | `/api/auth/register` | public | Create a customer account |
| `POST` | `/api/auth/login` | public | Sign in (admin login also verifies the access code) |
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
| `401` | `UNAUTHENTICATED` | Missing/expired token or bad credentials |
| `403` | `FORBIDDEN` | Wrong role or non-owner cancellation |
| `404` | `NOT_FOUND` | Unknown route or resource |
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

**Current result:** 9 suites, **130 tests passing**;
**94.18% line coverage** (statements 94.16%, branches 80.40%, functions 96.25%).

### Frontend

```bash
cd frontend
npm test
npm run test:coverage
npm run build
```

**Current result:** 11 suites, **39 tests passing**;
**88.89% line coverage** (statements 88.89%, branches 82.67%, functions 66.66%).

**Combined:** 20 suites / **169 tests passing**.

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
