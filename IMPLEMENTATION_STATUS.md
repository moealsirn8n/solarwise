# RC1 verification status

96 static and unit tests passed. Full build attempted, blocked by missing npm packages; registry DNS resolution failed. Docker/PostgreSQL binaries absent. Isolated verification and Chromium smoke are provided but not executed. See FINAL_VERIFICATION.md and VALIDATION_RESULTS_RC1.md. No new database changes.

# v0.9.0 update

Release readiness source prepared. See `PHASE9_STATUS.md` and `RELEASE_CHECKLIST.md`. All preceding limitations remain open unless explicitly updated; new external service adapters require runtime testing.

# Current release: v0.8.0

See PHASE8_STATUS.md, WORKSPACE_GUIDE.md and INSTALLATION.md. Source implementation only; full runtime tests are pending. Earlier status entries are historical.

# v0.4.1 status

See PHASE41_STATUS.md for current validation and limitations.

# Current release: v0.3.0

See [PHASE3_STATUS.md](PHASE3_STATUS.md) for the new module status. The earlier foundation and Phase 2 notes below are historical. Live validation remains pending for all three phases.

# Current release status

Phase 2 partial source implementation is documented in [PHASE2_STATUS.md](PHASE2_STATUS.md). Phase 1 runtime acceptance remains pending. Historical Phase 1 status follows.

# Phase 1 — Implementation status (0.1.1)

Status: source-code development preview; not build- or live-verified. Phase 1 acceptance gate remains open.

| Area | Included | Remaining / limitations |
|---|---|---|
| Repository | npm workspaces, React, NestJS, Docker Compose local PostgreSQL and Mailpit | npm install, full type-check/build, lockfile, CI/lint and reproducible production image |
| Schema | 88 original tables unchanged, separate additions: auth_sessions, auth_rate_limits, schema_migrations, is_owner, invite revocation/version, idempotency response | execute on actual PostgreSQL, validate original Prisma mirror, update mirror for new SQL; verify backup/restore |
| Authentication | registration/login/me/company switch/logout, Argon2id, token hashes, idle/absolute expiry, per-IP/account DB-backed limits, CSRF and Origin | email verification/account recovery, rate-limit cleanup, production proxy trust, session races and full auth tests |
| Isolation | RLS baseline, restricted runtime grants, transaction-scoped tenant and role checks, no business data under auth pool | live two-tenant and composite FK tests under restricted roles, independent security review |
| Company management | profile GET/PATCH, members/list/details/role assignment/state changes, invite create/list/revoke/accept, permission catalog, role CRUD/archive | company settings JSON editing deferred; currency restriction against future finance data not yet implemented; owner transfer deferred; correct future project access checks |
| Audit | append-only audit logging for company mutations, paginated metadata read | project authorization and audit export are later; redaction verification; detailed audit UI later |
| Frontend | live API login/registration, company picker, profile, member role/suspend/reactivate controls, invite form/history and audit/role lists | custom role editor, member deactivation UI, fine-grained visibility and accessibility tests |
| Idempotency | durable JSON response for company POST/PATCH, canonical input hash, authorization recheck, ETags for versioned edits | post-commit SMTP is best-effort; crash between commit and email can leave undelivered invite; production transactional outbox, retention and delivery repair required. Failed SMTP revokes invitation; retry with new key after checking history. An identical key may replay pre-delivery metadata. |
| Tests | 10 static tests and live smoke suite included | 10 static checks passed; live integration NOT run; no full acceptance claim |

## Implementation choices / deviations

- Phase 1 uses parameterized `pg` SQL and explicit connection-bound transactions, not Prisma Client at runtime. This is a provisional implementation to make transaction-local RLS and separate database roles explicit. The approved full Prisma schema remains unchanged, and a pinned Prisma validator is included. Adopt Prisma Client only after validating its mirror and preserving same-connection context and grants. This differs from the previously approved ORM plan; no change to the canonical database architecture is implied.
- Owner is immutable rather than allowing owner demotion/transfer. This avoids last-owner risk in the initial release and needs a business decision before enabling transfer.
- Initially only one user email can self-register once; additional company memberships can be added through a separate invitation. No cross-company business collaboration. Company selection grants no access without active membership.
- Local database bootstrap runs with postgres owner; separate restricted runtime and scoped auth login roles. Auth uses BYPASSRLS with limited grants for cross-company identity queries. Treat it as privileged infrastructure. No direct API for global account records.
- HTTP error codes generic HTTP_<status> rather than full domain code list. PATCH also requires an idempotency key. Invite acceptance does not automatically log in. No dashboard or mock project records.
- Source syntax was parsed with the preinstalled TypeScript compiler; dependencies could not be installed (registry network timeout). Type-checking with actual declarations and database execution were not possible. Docker/PostgreSQL binaries are unavailable in the authoring environment. No claim of runtime readiness.

## Gate before Phase 2

Install dependencies, build, validate schema, initialize disposable PostgreSQL, run live tests, then complete the original `solarwise_api/PHASE_1_ACCEPTANCE.md` test matrix (including invitation races and cross-project composite FKs), backup/restore, dependency/security checks and address issues. Do not deploy with production data until this gate passes.

## 0.1.1 validation increment
Added DOM.Iterable to the web compiler, HTTP method to idempotency scope, database-relation readiness probes, TCP healthcheck, invitation account-switch UX, opt-in guarded expanded live testing and an automated verification runner plus CI definition. The runner and CI have not been executed here. The new idempotency namespace is intended for disposable development installations; do not replay in-flight v0.1.0 requests after updating. No schema migrations were changed. See VERIFICATION.md for remaining gates.

## Phase 3.1
Visual Designer source prepared. See PHASE31_STATUS.md for exact status and deferred features; no runtime certification.

## Phase 4 update
See PHASE4_STATUS.md for the current scope and validation status. 44 local pure/static tests passed. Full build, migration execution, live API, browser and CI verification are pending. No production deployment claim.

## Phase 5 update
See PHASE5_STATUS.md. 57 local unit/static tests and syntax checks pass. Full build, live DB/API/browser tests and private storage validation pending. The development file adapter is local/private, not S3, and must not be exposed publicly.

## Phase 6 update

See `PHASE6_STATUS.md`. Source implemented, 64 static/unit checks passed and syntax checks passed; all live validation remains open. Timeline views use paginated reports. Current handover manifests are metadata exports rather than assembled PDFs/files.

## Phase 7 update

See PHASE7_STATUS.md. Dashboard and priority queue source prepared. 70 local static/unit tests passed. Runtime migration, full build and live API/browser validation remain pending. Area is optional; coordinate plot is schematic, not a map provider. Requirements are sourced from existing records and do not override verification or procurement workflows.
