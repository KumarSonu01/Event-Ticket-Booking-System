# 02 — Backend TDD

Implement the Stage Pass API in `backend/` with strict TDD. Read the brief and the
existing specs before writing code.

Test-first sequence:

1. `test:` define the contract for auth, events, search, bookings, cancellation,
   profile and admin CRUD. Include happy paths, validation, `401`/`403`/`404`/`409`
   cases, the ticket-count rules, the max-six rule, past-event rejection, and
   concurrency (parallel booking must not oversell; parallel cancellation must not
   inflate seats).
2. `feat:` implement the minimum to pass:
   - `POST /api/auth/register`, `POST /api/auth/login` with bcrypt + JWT.
   - Admin-only `POST /api/events`, `PUT /api/events/:id`,
     `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`.
   - Authenticated `GET /api/events`, `GET /api/events/search`,
     `GET /api/events/:id`.
   - Customer `POST /api/events/:id/book`, `GET /api/bookings/me`,
     `POST /api/bookings/:id/cancel`.
   - Customer `GET/PATCH /api/users/me`, `POST /api/users/me/password`,
     `PUT /api/users/me/avatar`.
   - `GET /api/admin/events` for the admin workspace.
3. Use Zod schemas for every input. Search supports exactly `name`, `venue`,
   `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`; `name` matches event
   name or event code; dates are inclusive Asia/Kolkata calendar days; prices are
   rupees in the query and paise in the database.
4. Add the seed script with the reference events and a demo customer who owns
   `TKT-8842`, `TKT-8910` and `TKT-7410`. Admin credentials come from env vars.
5. Run `npm test` and `npm run test:coverage` until green with ≥ 85% lines.
6. `refactor:` extract the shared catalog module, tighten types and document each
   public function with TSDoc. Commit and push after each step.
