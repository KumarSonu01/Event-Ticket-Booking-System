# Screenshots

## `reference/`

The eight `design/stitch/*.html` files rendered with Chrome at two viewports:

- `desktop-*.png` — 1440 × 900 viewport, full page.
- `mobile-*.png` — 390 × 844 viewport, full page.

These are renderings of the read-only reference export. External artwork URLs in
the export have expired, so images appear broken; this is expected and is why the
implementation uses placeholders.

## `app/`

The running Stage Pass frontend (Vite dev server + API + seed data) captured with
Playwright at the same two viewports:

- `desktop-home`, `desktop-events`, `desktop-book`, `desktop-my-bookings`,
  `desktop-profile`, `desktop-privacy`, `desktop-login`, `desktop-admin`,
  and `desktop-admin-locked`.
- `mobile-*` equivalents for each customer screen plus the unlocked admin view.

<<<<<<< HEAD
The current admin flow uses privately provisioned per-admin credentials and a
TOTP authenticator. Historical screenshots are visual references only; no
credentials should be inferred from them.
=======
The demo customer is `aarav.sharma@stagepass.in` / `StagePass123!`. Admins are
created individually with `npm run create-admin` and authenticate using their
password plus an authenticator code.
>>>>>>> origin/main

## `fidelity/`

Side-by-side comparisons labelled with the reference file and the implementation
screen. Each image places the reference render on the left and the app render on
the right at the same viewport. There is one comparison per reference screen per
viewport.
