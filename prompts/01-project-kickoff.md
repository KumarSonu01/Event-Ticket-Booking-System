# 01 — Project kickoff

You are building an event ticket booking system called **Stage Pass** from
scratch. The repository is `C:\Users\nobin\OneDrive\Desktop\Stage Pass` and the
remote is `https://github.com/KumarSonu01/Event-Ticket-Booking-System.git`.

Constraints:

- This is a strict TDD exercise. For every feature, commit a failing test first
  (`test:`), then the minimum implementation (`feat:` or `fix:`), then any
  refactor (`refactor:`). History must show Red → Green → Refactor.
- Every commit ends with two blank lines and:
  `Co-authored-by: OpenCode <opencode@users.noreply.github.com>`
- Do not copy code from other repositories. Build everything from scratch.
- The eight screens in `design/stitch/` are the single source of truth for UI and
  UX. They are read-only; never edit them.
- Backend: Node 20+, TypeScript strict, Express, Prisma, PostgreSQL (not SQLite
  or in-memory), Zod, bcrypt, jsonwebtoken, Jest + Supertest.
- Frontend: Vite, React 18, TypeScript, Tailwind through PostCSS (not the CDN),
  React Router, TanStack Query, qrcode.react, Vitest + Testing Library.
- Separate customer and admin pipelines. Admin accounts are created only by the
  seed script. `POST /api/auth/register` always creates a CUSTOMER and rejects a
  `role` field.
- Required coverage: backend ≥ 85% lines, frontend ≥ 70% lines.

First steps:

1. Inspect the brief and the `design/stitch/` export. Summarise what is present.
2. Scaffold the repository, `.gitignore`, `docker-compose.yml` for PostgreSQL and
   `docs/DECISIONS.md`.
3. Make the initial commits and push to the remote after each step.
