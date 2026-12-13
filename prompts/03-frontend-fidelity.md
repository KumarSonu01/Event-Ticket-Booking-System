# 03 — Frontend fidelity

Build the Stage Pass React frontend in `frontend/` against the eight reference
screens in `design/stitch/`. The reference HTML is the source of truth; do not
edit it.

Setup:

- Copy the Tailwind theme from `design/stitch/home.html` verbatim into
  `frontend/tailwind.config.ts` (colours, fonts, gutter spacing, radii, state
  change durations). Load Alata, Instrument Sans, Source Code Pro and Material
  Symbols in the same way as the export. Use PostCSS with `@tailwindcss/forms`
  and `@tailwindcss/container-queries`.
- Use Vite, React 18, TypeScript strict, React Router and TanStack Query.

Screens and behaviours:

1. **Home** `/` — hero, recommended cards, category tiles, theatre/festival split.
2. **Events** `/events` — search, venue/category/date/price filters, layout
   toggle, empty state, out-of-scope `layout` filtering on the client.
3. **Book** `/book/:eventId` — seated seat map or standing stepper, quantity
   limits, summary, simulated payment and confirmation.
4. **My Bookings** `/my-bookings` — stats, upcoming/past tabs, cancellation, QR
   digital door pass.
5. **Profile** `/profile` — profile form, avatar, password change.
6. **Privacy** `/privacy` — static policy, exact copy.
7. **Sign in / Sign up** `/login` — both tabs, validation, demo credentials,
   redirect to the original destination.
8. **Admin** `/admin` — locked access gate, then metrics, add-event form and the
   manage table with edit, add seats and delete.

Rules:

- Customers and admins use separate routes and guards. Admin accounts are only
  provisioned by the seed script; the admin sign-up UI is visible but disabled.
- The browser never checks the secret admin code; the API does.
- Do not hard-code event data in components; load it through TanStack Query.
- Write Vitest + Testing Library tests first for every screen and shared helper.
- The Stitch image URLs have expired. Use an `EventImage` placeholder with the
  same aspect ratio and a Material Symbol watermark.
- Run `npm test`, `npm run test:coverage` (≥ 70% lines) and `npm run build`.
