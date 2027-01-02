# QuickRide — Implementation Roadmap

**Canonical roadmap** · 2026-12-14 · **NOT ASSESSED**

Repository: `binesheb/QuickRide`. Document actual scope, users, platforms, data classification, interfaces, integrations and lifecycle from repository evidence; unknowns remain NOT ASSESSED.

## Industry baseline

- [NIST SSDF SP 800-218 v1.1](https://csrc.nist.gov/pubs/sp/800/218/final): secure SDLC.
- [OWASP ASVS 5.0.0](https://asvs.owasp.org/), [OWASP Top 10](https://owasp.org/www-project-top-ten/) and [Cheat Sheets](https://cheatsheetseries.owasp.org/): web/API controls, with verification level chosen by risk.
- [CWE](https://cwe.mitre.org/): weakness classification.
- [SLSA v1.2](https://slsa.dev/spec/v1.2/) and [OpenSSF Scorecard](https://scorecard.dev/): source/build/release supply chain.
- Applicable [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks) and vendor hardening guidance.
- Adapt for installer, desktop, mobile, embedded, network, library or docs-only systems; this is not a certification claim.

## Requirements and architecture

- [ ] Locate authoritative PRD/product brief or record absence and whether needed.
- [ ] Trace requirements to source/config, tests and acceptance evidence.
- [ ] Reconcile stale/conflicting documentation and establish one authoritative source per topic.
- [ ] Document architecture, data flows, interfaces, trust boundaries, threat model and ADRs.
- [ ] Link related project, security, release, install and operations plans.

## Phased plan

| Phase | Deliverable / gate | Status |
|---|---|---|
| P0 Discovery | Inventory PRD, code, tests, dependencies, CI, deployment and docs | NOT ASSESSED |
| P1 Design | Architecture, threat model, data flows, ADRs, acceptance criteria | NOT ASSESSED |
| P2 Foundation | Reproducible build, config/secrets model, CI and test harness | NOT ASSESSED |
| P3 Implementation | Traceable delivery and acceptance tests | NOT ASSESSED |
| P4 Assurance | Security, SCA, static, integration, resilience and recovery checks | NOT ASSESSED |
| P5 Release | Version, release notes, SBOM, provenance/signing where feasible, deploy/rollback | NOT ASSESSED |
| P6 Operations | Monitoring, backup/restore, support and vulnerability response | NOT ASSESSED |

## Security and privacy

- [ ] Threat model assets, entry points, trust boundaries and abuse cases.
- [ ] Review authentication, authorization, least privilege and isolation where applicable.
- [ ] Validate inputs, file formats, injection defenses, rate limits and abuse controls.
- [ ] Scan secrets; protect credentials in source, logs, images, CI and artifacts.
- [ ] Review cryptography, key lifecycle, data minimization, retention, deletion and audit.
- [ ] Review dependencies, licenses, provenance, patch policy, CI permissions, protected branches and pinned workflows.
- [ ] Review host/container/network exposure, service accounts, filesystem permissions and backups.
- [ ] For firmware/device/installer: review signing, update integrity, rollback, privilege boundaries and recovery as relevant.
- [ ] Record findings with ID, severity, confidence, path/line, evidence, impact, control mapping, remediation, verification and residual risk.

## Quality and release gates

- [ ] Unit/integration/end-to-end and negative/authorization tests as relevant.
- [ ] Static analysis, lint/type checks, dependency/SCA, license and secret scans.
- [ ] IaC/container/device/configuration checks where applicable.
- [ ] SBOM and artifact integrity/provenance; signing where supported.
- [ ] Compatibility, performance and resilience checks as appropriate.
- [ ] Backup/restore, migration, rollback and DR rehearsal for stateful systems.
- [ ] Release requires CI evidence and no unresolved release-blocking findings.

## Operations and docs

Document prerequisites, install/configuration, ports/network flows, secrets, persistence, migrations, health checks, monitoring, backups/restore, updates, rollback, support and EOL. Maintain authoritative PRD, architecture/ADR, SECURITY, testing, deployment, operations and troubleshooting documents as needed; cross-link and avoid conflicting copies.

## Task register

Statuses: **NOT ASSESSED, OPEN, PLANNED, IN PROGRESS, BLOCKED, FIXED—UNVERIFIED, VERIFIED, ACCEPTED RISK**. VERIFIED requires implementation and test evidence, reviewer and date. Accepted risk requires rationale, approver and review date.

| ID | Task | Priority | Status | Acceptance evidence |
|---|---|---|---|---|
| ENG-001 | Repository and requirements baseline | High | NOT ASSESSED | Inventory and traceability |
| SEC-001 | Threat model and applicable security review | High | NOT ASSESSED | Threat model and mapped tests |
| QA-001 | Automated quality/security gates | High | NOT ASSESSED | Passing CI reports |
| OPS-001 | Deployment, rollback and recovery validation | High | NOT ASSESSED | Rehearsal or justified N/A |

For each finding include severity, confidence, exact path/line, evidence, impact, standard mapping, remediation, verification, dependency, known owner and residual risk.

## Change control

Documentation-only changes may proceed. Production, credentials, personal data, network exposure, firmware, destructive migrations and persistent storage changes require explicit approval, backup, change plan and rollback. Do not claim fixes without implementation and verification. Reassess every audit cycle; preserve history.

## Review log

| Date | Result |
|---|---|
| 2026-12-14 | Baseline created; project-specific status NOT ASSESSED pending evidence-based audit |


## Security remediation register

See the canonical [Security Remediation Roadmap](SECURITY-REMEDIATION-ROADMAP.md) for QR-SEC-001, QR-SEC-002 and QR-QA-001. All remain OPEN; no code or production configuration was changed.


## Deployment lifecycle review — 2026-12-25

DEPLOY-DOC-001: documented clean main fast-forward, npm ci against both committed lockfiles, actual frontend lint/build, backend test placeholder limitation. Docs reviewed against manifests. No npm install/startup run.

Status: FIXED—UNVERIFIED for runtime/code items until the acceptance tests pass; documentation changes and static checks only verified. Reviewer: automated maintenance. No production execution or destructive operations.

## QR-QA-001A — Fare input validation and first real backend regression gate (2027-01-01)

Verified source `5f4d0b6fa76cf2dab2eefbfcc07394c487987873`: reject absent, nonnumeric, negative and nonfinite route distance/duration before fare calculation and ride creation. Valid zero measurements and the existing tariffs, rounding and persistence fields are unchanged. The offline test harness executes the actual service with explicit synthetic map/model dependencies, never contacting a real Maps API or database. [Backend tests 53029789866](https://github.com/binesheb/QuickRide/actions/runs/53029789866) succeeded on Node 24.24.0: 12 tests passed, zero failed, including 9 invalid-route cases and no synthetic ride creation on rejection. The test entry point is `cd Backend && npm test`; a lightweight read-only CI workflow runs on relevant source changes.

QR-QA-001 remains partially implemented: real authentication/session and route authorization tests, ride state/concurrency, location privacy, socket identity and room authorization, integration with actual database/map APIs, dependency remediation and production acceptance are not verified. Existing QR-SEC-001/002 remain OPEN. No production deployment or release.

## QR-QA-001B — Captain-bound atomic ride start (2 Jan 2027)

Existing ride-state and object authorization requirements: the authenticated captain supplied to startRide was previously unused in the lookup and the write checked only the ride ID after a separate state/OTP read. Match assigned captain, accepted state, exact numeric six-digit OTP and ride ID in one conditional update, and return the actual updated state. Missing captain and malformed OTP fail before model access; unmatched or stale requests return the same generic error without changing the ride. The existing route/auth/controller/socket contract is unchanged; valid starts still return populated user/captain for the authorized event. Twelve tests exercise the actual service and an isolated conditional-write model double with synthetic IDs, including invalid identity/OTP/state and two competing starts. No real MongoDB, socket, map API, payment or production operation. Base `d6f1d262a67ff9d95066d024bc151b71324e6dbf`; exact CI pending. Confirm/end/cancel/chat ownership, transaction and database-level concurrency, other route and socket authorization, and full QR-QA-001 remain separate open gates.

Verification — 2 Jan 2027: exact source `0476c02f5c9c8a754bcba241658f3e42b8f1a169`, [Backend tests 53257915272](https://github.com/binesheb/QuickRide/actions/runs/53257915272) PASS: all 24 dependency-free tests passed, including 12 new start-transition cases and existing fare cases, with no failures. Synthetic test double checks atomic conditional update predicate, actual updated state, denial without change, malformed input without model access, and one success out of two attempts. Actual MongoDB concurrency, route and socket integration, live deployments and data/financial behavior remain unverified. QR-QA-001B VERIFIED SOURCE/CI; broader QR-QA-001 open. Unauthenticated cancel/chat routes and confirm/end transition ownership/atomicity remain separate findings to scope and verify; this commit does not claim those controls fixed.
