# Design Mapping

Stage Pass reproduces the eight reference screens in `design/stitch/` with the
design tokens, typography scale, spacing variables and copy from the Stitch
export. The reference HTML files are read-only. Every route below was rendered at
1440 × 900 and 390 × 844 and compared side by side with the reference export.

- Reference renders: `docs/screenshots/reference/`
- Implementation renders: `docs/screenshots/app/`
- Side-by-side comparisons: `docs/screenshots/fidelity/`

## Screen-by-screen mapping

| # | Reference screen | Route | Main components | Fidelity notes |
|---|------------------|-------|-----------------|----------------|
| 1 | `home.html` | `/` | `app/chrome.tsx` (`CustomerLayout`, header, sub-nav, footer), `features/customer/HomePage.tsx`, `features/events/EventCard.tsx`, `shared/ui.tsx` (`EventImage`) | Hero badge, event code `MB-201`, headline, both hero buttons, recommended grid, five category tiles and the theatre/festival split cards are reproduced. Recommended cards come from live API data (upcoming, soonest first) rather than the static export mock, so a newly created event can enter the list. Artwork is a token-styled placeholder because the exported image URLs expired. |
| 2 | `events.html` | `/events` | `features/customer/EventsPage.tsx`, `features/events/EventCard.tsx`, `features/events/events.api.ts` | Header search, seven category links, category chips, layout toggle, search panel, result count, cards, seat/price footer and "Clear all filters" are present. The past `FC-044` row from the static mock is intentionally absent from the public catalogue (business rule: only upcoming events are searchable); it remains visible in My Bookings and the admin console. |
| 3 | `book-tickets.html` | `/book/:eventId` | `features/customer/BookPage.tsx`, `shared/format.ts`, `shared/ui.tsx` | Two-column checkout with "Select Your Seats" / "Choose Standing Section", stage, legend, seat grid, quantity stepper, ticket limit notice, summary card, price breakdown, simulated-payment note and confirmation CTA. Seat labels are visual only and derived deterministically; the API stores the ticket count. |
| 4 | `my-bookings.html` | `/my-bookings` | `features/customer/MyBookingsPage.tsx`, `features/bookings/bookings.api.ts` | Stats (Upcoming Shows, Active Tickets, Past Attended), Upcoming/Past tabs, booking cards with event code, reference, seats/section, totals, View Digital Pass, cancellation flow and the right-hand Digital Door Pass with QR code and venue details. The demo seed produces the reference counts (2 upcoming, 4 active tickets, 1 past). |
| 5 | `profile.html` | `/profile` | `features/customer/ProfilePage.tsx`, `features/users/users.api.ts` | Profile summary card, avatar upload, personal information form, email change, password change and account sidebar match the reference structure and field labels. |
| 6 | `privacy-policy.html` | `/privacy` | `features/customer/PrivacyPage.tsx` | Breadcrumb, company row, four numbered sections, footer links and the same fair-cancellation copy are reproduced verbatim. |
| 7 | `sign-in-sign-up.html` | `/login` | `features/auth/LoginPage.tsx`, `features/auth/auth.api.ts`, `shared/auth.tsx` | Centered auth card, Sign In / Create Account tabs, email, password visibility toggle, sign-up name/age fields, demo credentials, links to privacy and admin, trust markers and footer are reproduced. Admin sign-up remains visible but is disabled because admin accounts are seed-provisioned. |
| 8 | `admin-portal.html` | `/admin` | `features/admin/AdminPage.tsx`, `features/admin/admin.api.ts` | Organiser header, Lock Session action, left Admin Access Gate card with email + password login, right workspace with three metrics, event creation form and the Manage Events & Expand Seats table with search, status/date filters, edit, publish/unpublish/cancel, add-seat and delete actions. Anonymous visitors see the locked gate; signed-in customers get the 403 route. The TOTP field from the original reference is intentionally removed. |

## Shared design system

- `frontend/tailwind.config.ts` is copied from the reference inline config:
  header/sub-nav/footer colours, the `light-*` and `dark-*` palettes, gutter
  spacing tokens, radius tokens, state-change durations, and the Alata /
  Instrument Sans / Source Code Pro font families.
- `frontend/src/index.css` loads the same Google Fonts and Material Symbols
  stylesheet used by the export and defines the component layer for inputs,
  focus rings and icon sizing.
- `@tailwindcss/forms` and `@tailwindcss/container-queries` are enabled through
  the PostCSS pipeline, exactly like the reference CDN query string.
- The `Icon` component renders Material Symbols with `aria-hidden`, matching the
  reference markup.

## Intentional deviations

1. **Expired artwork.** Reference `lh3.googleusercontent.com` links now redirect
   to Google sign-in, so they cannot be bundled. `EventImage` renders an
   aspect-ratio-matched `bg-subnav-bg` placeholder with a category watermark.
2. **Live data instead of static mock lists.** Counts, availability badges and
   statuses come from the API. The seed mirrors the reference events so the
   default screenshots still match the export.
3. **Past events in the public catalogue.** The reference mock lists the past
   Derby Night match; the implementation keeps the documented search contract
   ("upcoming events only") and shows the past booking in My Bookings instead.
4. **Admin authentication.** The gate is a real server-verified flow. The
   reference's sample values are placeholders; valid demo credentials are
   documented in the README and `backend/.env.example`.
5. **No unmatched screens.** All eight reference screens have a live route. The
   only additional screens are the locked admin gate state, the 403 page and the
   404 page, which support the required access rules.

## Responsive verification

Both viewport sets are captured in `docs/screenshots/fidelity/`:

- `desktop-*.png` — 1440 px wide, matching the reference desktop layout.
- `mobile-*.png` — 390 px wide, verifying the stacked cards, horizontally
  scrollable category nav, single-column checkout and mobile admin table.
