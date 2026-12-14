# Test Report

## Verification performed

| Check | Result |
|---|---|
| `backend`: `npm run build` | Passed |
| `backend`: `npx prisma validate` | Passed |
| `frontend`: `npm test -- --run` | Passed: 11 files, 40 tests |
| `frontend`: `npm run build` | Passed: TypeScript, Vite production build, and built-client credential scan |
| Frontend secret-marker source scan (`STAGEPASS`, `ADMIN_PASSWORD`, `ADMIN_ACCESS_CODE`) | No matches |
| Backend admin-auth integration test | Not run: Jest global setup requires `TEST_DATABASE_URL`, which is not configured in this environment |

The backend integration test command was
`npm test -- --runTestsByPath tests/integration/admin-auth.test.ts`. It stopped
before test execution with the explicit error that `TEST_DATABASE_URL` must
point to a dedicated PostgreSQL test database. Therefore, database-backed auth,
authorization, audit, event CRUD, and booking-integrity cases are not claimed
as passing here. Configure a disposable PostgreSQL test database and rerun
`npm test` from `backend/` to verify them.

The frontend test suite covers the admin login form, event creation, archive
workflow, customer route guards, customer sign-in, bookings, profile updates,
and shared API behavior. The production build's scanner examines generated
HTML and JavaScript for private/admin credential markers.

## Security test coverage added

Backend integration tests cover the separate admin cookie login and session
pipeline, audience/role authorization, throttling, logout/revocation, audit
records, event mutations, archive behavior, and preservation of bookings when
event deletion is prohibited. They require a PostgreSQL test database and were
not executable in this run.

## Remaining verification

- Run backend Jest integration tests with an isolated `TEST_DATABASE_URL`.
- Verify migrations against that database and exercise the create-admin and
  TOTP-key rotation scripts with controlled credentials.
- Dependency installation reported 24 audit findings (19 moderate, 5 high);
  dependency remediation was not part of this verification.
