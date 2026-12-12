# Decisions

This file records design and implementation choices made while building Stage Pass.

## Required choices (from brief)

- **Event categories:** CONCERT, COMEDY, THEATRE, SPORTS, CONFERENCE, FESTIVAL (Prisma enum). UI labels map to the reference (e.g. "Live Music & Comedy" -> CONCERT/COMEDY context handled via filter groupings; events store one enum value). Layout field added: SEATED | STANDING as required by the reference design.
- **Search parameter names:** 
ame, enue, category, dateFrom, dateTo, minPrice, maxPrice (exact). 
ame performs case-insensitive partial match on event name OR event code (so SP-100 finds that event). category accepts a single value or comma-separated enum values. dateFrom/dateTo are ISO YYYY-MM-DD dates, inclusive, interpreted as calendar dates in Asia/Kolkata.
- **Admin access code:** Verified server-side on login (passed as ccessCode to POST /api/auth/login). It is never compared in the browser. Admin sign-up is disabled in the UI; admin accounts are created only by the seed script from env vars.
- **Date and time fields:** Added to the admin event form as a datetime-local input (required by the brief for event creation/editing).
- **Extra endpoints (UI-required, logged here):** GET /api/events/:id (single event for booking page), GET /api/admin/events (all events including past/sold-out for admin console, supports 
ame/venue/category filters), GET /api/users/me, PATCH /api/users/me, POST /api/users/me/password, PUT /api/users/me/avatar.
- **Seat map:** Visual only. Booking sends a ticket count (	ickets). Seat labels are not stored. Taken seats are derived deterministically from event id for display; a note indicates labels are visual reference only.
- **Standing zones:** Zone price tiers removed. Each event has one price (as in the brief). Standing booking uses a pass count stepper.
- **Per-booking cap:** MAX_TICKETS_PER_BOOKING = 6 (matches reference "Maximum 6 passes per booking").
- **Status codes:** 400 VALIDATION_ERROR for malformed/invalid input (including search param errors); 401 UNAUTHENTICATED for missing/malformed/expired token or wrong login password (login failures do not reveal whether email exists); 403 FORBIDDEN for wrong role or non-owner cancellation; 404 NOT_FOUND for unknown resources; 409 with codes DUPLICATE_EVENT_CODE, INSUFFICIENT_SEATS, EVENT_STARTED, ALREADY_CANCELLED, EVENT_HAS_BOOKINGS. 422 is not used.
- **Age:** Optional at sign-up (integer 13-120 when provided), stored on user.
- **Image downloads:** Attempted during frontend build; any that fail fall back to a g-subnav-bg block with same aspect ratio (recorded below if applicable).
- **Delete behaviour for events with bookings:** DELETE /api/events/:id returns 409 EVENT_HAS_BOOKINGS when the event has any CONFIRMED bookings. This prevents orphaning confirmed bookings/tickets.
- **Feature drops (section 10):** None planned; brief features prioritized first.

## Other deviations / notes

- Reference HTML screens were provided as a local Stitch export at C:\Users\nobin\Downloads\stitch_stage_pass_ticket_booking_platform\... and copied into design/stitch/ (read-only). dmin-portal.html was extracted from the export's index.html because it was not present as a separate code.html file; no visual/content changes were made.
- Category mapping: the reference shows grouped labels like "Live Music & Comedy" and "Tech & Business". The API stores a single enum category per event; the UI maps filter chips to enum values (Music & Comedy chip filters CONCERT,COMEDY; Theatre & Arts -> THEATRE; Sports -> SPORTS; Tech & Business -> CONFERENCE; Festivals -> FESTIVAL).
- "Forgot password?" shows an informational message only (email reset out of scope).
- The admin "Add Seats" custom input is supported in addition to quick +10/+25 buttons from the reference.
- Customer "Simulated ticketing demo. No real money moves." / "Payment is simulated..." copy retained per reference.
- Concurrency uses Prisma interactive transactions with conditional row-count checks (portable across PostgreSQL) to prevent overselling / double-cancel.
