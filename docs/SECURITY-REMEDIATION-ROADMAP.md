# QuickRide — Security Remediation Roadmap

**Review date:** 2026-12-14  
**Scope:** Selected backend authentication middleware, user/captain login controllers, Express setup and package scripts. No runtime deployment, full route audit, dependency scan or penetration test was performed.

## QR-SEC-001 — Medium — authentication cookie lacks explicit browser security attributes
- **Status:** OPEN
- **Confidence:** High.
- **Evidence:** `Backend/controllers/user.controller.js` and `Backend/controllers/captain.controller.js` call `res.cookie("token", token)` without explicit `httpOnly`, `secure`, `sameSite`, expiry or path attributes. `Backend/server.js` enables cookie parsing and the auth middleware reads the cookie.
- **Impact:** Browser-managed JWT cookies may be accessible to client-side scripts and may be sent in cross-site contexts depending on browser defaults/deployment. A successful XSS or CSRF path could compromise user/captain sessions.
- **Mapping:** CWE-1004, CWE-352; OWASP ASVS 5.0 V3 Session Management.
- **Remediation:** Set HttpOnly, Secure in production, SameSite=Lax or Strict as compatible with the product flow, narrow Path/Domain, and explicit expiry. Prefer cookie-only browser sessions; do not also return long-lived JWTs to browser JavaScript unless a documented architecture requires it. Add CSRF defenses for state-changing cookie-authenticated requests.
- **Verification:** inspect Set-Cookie in production-mode integration tests; browser tests confirm JS cannot read the cookie; cross-site state-changing requests are rejected; HTTPS is mandatory in production.

## QR-SEC-002 — Medium — login and registration routes lack application-level abuse controls
- **Status:** OPEN
- **Confidence:** High for selected routes.
- **Evidence:** `Backend/routes/user.routes.js` and `Backend/routes/captain.routes.js` expose `POST /login` and `POST /register` without rate-limit middleware. `Backend/server.js` shows no global rate limiter in the inspected middleware chain.
- **Impact:** Credential stuffing, password guessing and automated account creation can consume resources and target user/captain accounts.
- **Mapping:** CWE-307; OWASP ASVS 5.0 V2 Authentication.
- **Remediation:** Add distributed per-account and per-source throttling, progressive delay, abuse monitoring and registration controls; account lockout must not create trivial denial of service.
- **Verification:** automated tests enforce thresholds across workers; successful login and account recovery remain usable; proxy IP handling is trusted and spoof-resistant.

## QR-QA-001 — Medium — backend test coverage incomplete
- **Status:** PARTIALLY IMPLEMENTED (QR-QA-001A verified; broader gates open)
- **Confidence:** High.
- **Evidence:** the previous placeholder has been replaced by `node --test` for fare validation; broader backend coverage remains incomplete.
- **Impact:** Authentication, authorization, ride state, payment/booking flows, location handling and data access changes have no standard backend test gate.
- **Mapping:** NIST SSDF PW.8; secure SDLC verification gate.
- **Remediation:** Establish unit and integration tests for auth/session, route authorization, input validation, ride state transitions, location privacy and failure cases; wire them into CI.
- **Verification:** `npm test` runs a real test suite and passes in a clean CI environment; security-negative cases are included.

## Review limitations
The full frontend, all backend routes, JWT generation/expiry, password reset lifecycle, socket authorization, dependency lockfiles and production proxy were not exhaustively reviewed. Do not treat this as a complete security assessment.

## QR-QA-001A — Fare input validation and first real backend regression gate (2027-01-01)

Verified source `5f4d0b6fa76cf2dab2eefbfcc07394c487987873`: reject absent, nonnumeric, negative and nonfinite route distance/duration before fare calculation and ride creation. Valid zero measurements and the existing tariffs, rounding and persistence fields are unchanged. The offline test harness executes the actual service with explicit synthetic map/model dependencies, never contacting a real Maps API or database. [Backend tests 53029789866](https://github.com/binesheb/QuickRide/actions/runs/53029789866) succeeded on Node 24.24.0: 12 tests passed, zero failed, including 9 invalid-route cases and no synthetic ride creation on rejection. The test entry point is `cd Backend && npm test`; a lightweight read-only CI workflow runs on relevant source changes.

QR-QA-001 remains partially implemented: real authentication/session and route authorization tests, ride state/concurrency, location privacy, socket identity and room authorization, integration with actual database/map APIs, dependency remediation and production acceptance are not verified. Existing QR-SEC-001/002 remain OPEN. No production deployment or release.

## QR-QA-001B — Captain-bound atomic ride start (2 Jan 2027)

Existing ride-state and object authorization requirements: the authenticated captain supplied to startRide was previously unused in the lookup and the write checked only the ride ID after a separate state/OTP read. Match assigned captain, accepted state, exact numeric six-digit OTP and ride ID in one conditional update, and return the actual updated state. Missing captain and malformed OTP fail before model access; unmatched or stale requests return the same generic error without changing the ride. The existing route/auth/controller/socket contract is unchanged; valid starts still return populated user/captain for the authorized event. Twelve tests exercise the actual service and an isolated conditional-write model double with synthetic IDs, including invalid identity/OTP/state and two competing starts. No real MongoDB, socket, map API, payment or production operation. Base `d6f1d262a67ff9d95066d024bc151b71324e6dbf`; exact CI pending. Confirm/end/cancel/chat ownership, transaction and database-level concurrency, other route and socket authorization, and full QR-QA-001 remain separate open gates.

Verification — 2 Jan 2027: exact source `0476c02f5c9c8a754bcba241658f3e42b8f1a169`, [Backend tests 53257915272](https://github.com/binesheb/QuickRide/actions/runs/53257915272) PASS: all 24 dependency-free tests passed, including 12 new start-transition cases and existing fare cases, with no failures. Synthetic test double checks atomic conditional update predicate, actual updated state, denial without change, malformed input without model access, and one success out of two attempts. Actual MongoDB concurrency, route and socket integration, live deployments and data/financial behavior remain unverified. QR-QA-001B VERIFIED SOURCE/CI; broader QR-QA-001 open. Unauthenticated cancel/chat routes and confirm/end transition ownership/atomicity remain separate findings to scope and verify; this commit does not claim those controls fixed.
