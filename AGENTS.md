# AGENTS.md — Stage Pass

These rules apply to all work in this repository.

1. **Strict TDD.** For every feature: write a failing test first (commit 	est: ...), make it pass (commit eat: ... or ix: ...), then refactor (commit efactor: ...). History must show Red → Green → Refactor.
2. **AI co-authorship.** Every commit made with AI assistance ends with two blank lines and this trailer:
   Co-authored-by: OpenCode <opencode@users.noreply.github.com>
3. Commit frequently with descriptive messages that narrate the journey. Never commit secrets or .env files.
4. Clean code: SOLID, small functions, meaningful names, TSDoc on public functions and classes, no ny, no dead code.
5. Do not copy code from any other repository. Build everything from scratch.
6. The reference screens in design/stitch/ are read-only. Never edit them.

## Security requirements (override any conflicting earlier instruction)

### S1. No secrets in the client
- Never render, hint, prefill, log, or bundle any secret, password, access code, or key in the frontend.
- No `VITE_`-prefixed secrets. The frontend only knows the public API base URL.
- Verification step before finishing: `grep -R "STAGEPASS\|ADMIN_PASSWORD\|ADMIN_ACCESS_CODE" frontend/ --exclude-dir=node_modules` must return nothing. Record the result in docs/TEST_REPORT.md.

### S2. Remove the shared admin code from the UI
- Remove the "Demo secret" hint, all prefilled values, and the "Admin Sign Up" tab. Replace sign-up with a static notice: "Admin accounts are created by the platform team."
- The admin page shows a normal email, password, and TOTP code login form.

### S3. Separate admin authentication
- `POST /api/admin/auth/login` accepts `{ email, password, totpCode }` and is separate from `POST /api/auth/login`.
- Admins are created only by `npm run create-admin`. It prompts for the email and password (minimum 12 characters), hashes with bcrypt cost 12, generates a TOTP secret, and prints an otpauth URI or QR code once. It stores the secret encrypted with `ADMIN_TOTP_ENCRYPTION_KEY` from the environment.
- TOTP is mandatory for admins. Use `otplib`.
- On success, set an httpOnly, Secure, SameSite=Strict cookie `sp_admin` containing a JWT with `aud: "admin"` and a 15-minute expiry.
- Customer tokens use `aud: "customer"` and are never accepted on `/api/admin/*`. Admin tokens are never accepted on customer routes.
- Every admin request re-checks in the database that the user exists and has role ADMIN.
- `POST /api/admin/auth/logout` clears the cookie and revokes the session.

### S4. Abuse protection
- Rate limit `/api/admin/auth/login`: 5 failed attempts per email+IP per 15 minutes, then a 15-minute lock. Return a generic message.
- Customer login: the same limit, with the same generic message.
- Login errors never reveal whether an email exists.

### S5. Hardening
- `helmet` with a strict CSP. CORS allows only the configured frontend origin.
- CSRF protection on all cookie-authenticated, state-changing requests (require a custom header such as `X-Requested-With` and reject requests without it).
- Zod validation on every body, param, and query string. Prisma only (no raw SQL with interpolated input).
- Production error handler returns `{ error: { code, message } }` with no stack traces.
- Avatar uploads: verify the real image type by decoding the bytes on the server, reject anything that isn't PNG, JPEG, or WebP, and enforce the 300 KB limit.

### S6. Audit log
- Table `AdminAuditLog`: id, adminId, action, entityType, entityId, ip, createdAt.
- Write a row for every admin login, failed admin login, logout, event create, update, delete, and add-seats.

### S7. Tests required (add to section 9)
- Customer JWT → every `/api/admin/*` route returns 403.
- No cookie → admin routes return 401.
- Admin JWT on customer booking routes → 403.
- Admin login without a valid TOTP → 401. After 5 bad attempts → lockout.
- Admin token whose user was deleted or demoted → 401 or 403 on the next request.
- Audit row exists after each admin mutation.
- Admin page HTML and JS bundle contain no secret strings (automated test).

### S8. Documentation
- README section "Security model" explains the two pipelines, cookie and token design, TOTP setup, how to rotate `ADMIN_TOTP_ENCRYPTION_KEY`, and how to revoke an admin.
- DECISIONS.md records that the shared access code was replaced by per-admin credentials with TOTP, and why.
