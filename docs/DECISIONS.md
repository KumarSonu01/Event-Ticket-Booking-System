# Decisions

This file records design and implementation choices made while building Stage Pass.

## Required choices (from brief)

- **Event categories:** `CONCERT`, `COMEDY`, `THEATRE`, `SPORTS`, `CONFERENCE`, `FESTIVAL` (Prisma enum). The UI maps grouped reference labels onto these values (Music & Comedy filters `CONCERT,COMEDY`; Theatre & Arts -> `THEATRE`; Sports -> `SPORTS`; Tech & Business -> `CONFERENCE`; Festivals -> `FESTIVAL`). A `layout` field (`SEATED | STANDING`) was added because the reference design needs it.
- **Search parameter names:** `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` (exact). `name` performs a case-insensitive partial match on event name OR event code (so `SP-100` finds that event). `category` accepts one value or comma-separated enum values. `dateFrom`/`dateTo` are ISO `YYYY-MM-DD` dates, inclusive, interpreted as calendar dates in `Asia/Kolkata` (+05:30).
<<<<<<< HEAD
- **Admin authentication:** The shared access code was replaced by per-admin email/password credentials, and the later TOTP requirement was removed in favour of a straightforward email + password login. Administrators are provisioned only through `npm run seed:admin`, which reads `ADMIN_EMAIL` / `ADMIN_PASSWORD`, hashes with bcrypt cost 12, is safe to re-run and refuses to promote customer accounts. A short-lived, revocable admin cookie is separate from customer bearer tokens so leaked customer tokens cannot authorize admin actions. Removing TOTP removed a tooling dependency and the shared `ADMIN_TOTP_ENCRYPTION_KEY`, which the TDD brief had copied from the earlier access-code design; the two-pipeline cookie/token isolation and per-request role re-check remain.
=======
- **Admin authentication:** The original shared access code was replaced by per-admin credentials with mandatory TOTP. Each admin is created by `npm run create-admin` (bcrypt cost 12, encrypted TOTP secret) and signs in through a separate `POST /api/admin/auth/login` that accepts `{ email, password, totpCode }`. Success sets a 15-minute httpOnly, Secure, SameSite=Strict `sp_admin` cookie backed by an `AdminSession` row; logout revokes it. Every admin request re-reads the user to confirm the account still exists and is still ADMIN. The reason for the change: the shared code was rendered in the browser, could not identify which admin acted, could not be revoked per person, and lacked a second factor. The old `accessCode` field is now rejected by strict validation.
>>>>>>> origin/main
- **Date and time fields:** Added to the admin event form as a `datetime-local` input (required by the brief for event creation/editing).
- **Extra endpoints (UI-required):** `GET /api/events/:id` (booking page), `GET /api/admin/events` (all events, including past/sold-out, supports `name/venue/category`), `GET /api/users/me`, `PATCH /api/users/me`, `POST /api/users/me/password`, `PUT /api/users/me/avatar`.
- **Seat map:** Visual only. Booking sends a ticket count (`tickets`). Seat labels are not stored. Taken seats are derived deterministically from the event id for display; the UI notes that labels are for visual reference only.
- **Standing zones:** Zone price tiers removed. Each event has one price (as in the brief). Standing bookings use a pass-count stepper.
- **Per-booking cap:** `MAX_TICKETS_PER_BOOKING = 6` (matches "Maximum 6 passes per booking" in the reference). Exceeding it returns `400 INVALID_TICKET_COUNT`.
- **Status codes:** `400 VALIDATION_ERROR` for malformed/invalid input (including search errors); `401 UNAUTHENTICATED` for missing/malformed/expired credentials, missing admin cookie, bad login details or a bad TOTP code (login failures always use the same message); `403 FORBIDDEN` for a wrong role, wrong token audience, missing anti-CSRF header, or non-owner cancellation; `404 NOT_FOUND` for unknown resources; `409` with `DUPLICATE_EVENT_CODE`, `INSUFFICIENT_SEATS`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS`; `429 TOO_MANY_ATTEMPTS` after five login failures in 15 minutes. `422` is not used.
- **Age:** Optional at sign-up (integer 13-120 when provided), stored on the user.
- **Image downloads:** All `lh3.googleusercontent.com` URLs in the Stitch export now redirect to a Google sign-in page (assets expired), so downloads produced HTML rather than images. Per section 6.2.7, the UI uses an `EventImage` placeholder block in `bg-subnav-bg` with the same aspect ratio and a Material Symbol watermark. No downloaded image files were committed.
- **Delete behaviour for events with bookings:** `DELETE /api/admin/events/:id` soft-deletes an event when it has confirmed bookings: it sets `archivedAt`, changes the status to `CANCELLED` and preserves every booking. Events without confirmed bookings are hard-deleted, including their cancelled bookings. This keeps ticket holders' passes valid while still letting organisers remove dead shows.
- **Event lifecycle:** `EventStatus` is `DRAFT | PUBLISHED | CANCELLED`. Public catalogue queries only return `PUBLISHED` events that are not archived; the admin console lists every state. `PATCH /api/admin/events/:id` changes a single field such as `status`, while `PUT` replaces details. Admin writes are validated with Zod and audited.
- **Static event data removed:** Every hardcoded/mock event array and code-based fallback was deleted. Home and Events read the API only and show `No events yet. Check back soon.` when the database is empty.
- **Feature drops (section 10):** None; all brief and extension features were implemented.

## Other deviations / notes

- The reference HTML screens were a local Stitch export. They were copied into `design/stitch/` unchanged. `admin-portal.html` was extracted from the export's combined `index.html` because the export had no separate admin `code.html`; the markup/content is untouched. The Stitch project is <https://stitch.google.com/projects/7237795744070775510>.
- Grouped UI filter chips map onto the single enum as described above. The events page layout toggle (All/Seated/Standing) filters the fetched result client-side because the brief fixes the search API to exactly the seven documented parameters; no undeclared `layout` query parameter is sent.
- "Forgot password?" shows an informational message only (email reset is out of scope).
- The admin "Add Seats" custom input is supported in addition to the quick +10/+25 buttons from the reference.
- Reference copy such as "Simulated ticketing demo. No real money moves." and "Fair cancellation available before showtime." is retained.
- Concurrency uses Prisma transactions plus conditional `updateMany` row-count checks, which PostgreSQL executes atomically. This prevents overselling and double-cancel seat inflation.
- The admin route is reachable while locked so the Access Gate can render; a customer visiting `/admin` sees the TOTP gate and a customer whose browser holds only a customer token sees a 403 page on admin actions, while an unauthenticated visitor sees the locked gate.
- The backend also has a small `catalog/` module for the shared authenticated `GET /api/events*` routes. This keeps `events/` free of HTTP code, as required, while allowing both roles to browse.
<<<<<<< HEAD
- `.env` files are gitignored. The backend example contains placeholders only; no admin credentials or shared access code are seeded or bundled.
=======
- `.env.example` contains no admin email, password or access code: admins are provisioned interactively by `npm run create-admin`, and `.env` is gitignored.
>>>>>>> origin/main
- Session notes: the local PostgreSQL binaries (theseus-rs build 16.4.0) were used for development because Docker was unavailable in the build environment. `docker-compose.yml` remains the documented developer path.
