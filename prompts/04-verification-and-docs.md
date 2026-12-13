# 04 — Verification and documentation

Finish Stage Pass as a reviewable submission.

Verification:

1. Run `npm test` and `npm run test:coverage` in `backend/`; confirm ≥ 85% lines.
2. Run `npm test`, `npm run test:coverage` and `npm run build` in `frontend/`;
   confirm ≥ 70% lines and a clean TypeScript build.
3. Seed the database and run both servers. Exercise the customer flow (sign in,
   browse, book, view QR pass, cancel, update profile) and the admin flow (unlock,
   create, edit, add seats, delete).
4. Capture every screen at 1440 × 900 and 390 × 844 with Playwright. Render the
   reference HTML at the same viewports and compose labelled side-by-side images
   in `docs/screenshots/fidelity/`.

Documentation:

- `docs/DECISIONS.md` — every required choice, deviation and trade-off.
- `docs/DESIGN_MAPPING.md` — reference screen → route/component mapping, notes on
  intentional deviations and unmatched screens.
- `docs/TEST_REPORT.md` — totals, coverage, behaviour coverage and known gaps.
- `prompts/` — the working prompt log.
- `README.md` — overview, stack, setup, environment variables, demo credentials,
  API endpoint table, scripts, testing, coverage, design mapping link, decisions
  link, screenshots and an exact `## My AI Usage` section.

Packaging:

- Confirm `git status` is clean and every commit ends with the required
  co-author trailer.
- Create `<full-name>.bundle` with `git bundle create`, verify it with
  `git bundle verify`, and report the filename, test totals, coverage, decisions,
  unmatched screens and bundle path in the final answer.
