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

## QR-QA-001 — Medium — backend has no executable test suite
- **Status:** OPEN
- **Confidence:** High.
- **Evidence:** `Backend/package.json` defines `test` as an echo of “Error: no test specified” followed by exit code 1.
- **Impact:** Authentication, authorization, ride state, payment/booking flows, location handling and data access changes have no standard backend test gate.
- **Mapping:** NIST SSDF PW.8; secure SDLC verification gate.
- **Remediation:** Establish unit and integration tests for auth/session, route authorization, input validation, ride state transitions, location privacy and failure cases; wire them into CI.
- **Verification:** `npm test` runs a real test suite and passes in a clean CI environment; security-negative cases are included.

## Review limitations
The full frontend, all backend routes, JWT generation/expiry, password reset lifecycle, socket authorization, dependency lockfiles and production proxy were not exhaustively reviewed. Do not treat this as a complete security assessment.