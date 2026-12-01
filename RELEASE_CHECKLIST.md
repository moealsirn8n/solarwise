# RC10 release gate (current)

203 unit/static tests pass; full build fails because npm dependencies are missing. Live database, migration, browser, security, backup restore and deployment gates remain OPEN. Do not label V1.0 stable yet.

- [ ] Apply migration 021 to disposable RC9 data; compare prior serial/warranty rows and verify missing serials, uniqueness and archive/restore.
- [ ] Fresh migration 001–021, RC9 upgrade, source patch and PowerShell execution.
- [ ] Full dependency install, locked/reproducible build and dependency vulnerability review.
- [ ] `npm run audit:database` against actual runtime/auth roles, plus behavioral tenant and project isolation in live suites.
- [ ] `npm run verify:release:isolated` all API/browser checks; test production reverse proxy, mobile UI and large drawings.
- [ ] Full backup, `npm run backup:verify`, isolated restore rehearsal and verify application data and file hashes.
- [ ] Complete retained checklist below, including all CRUD paths, project lifecycle and commissioning approvals. Confirm no automatic mounting estimation.

## Historical checklist (retain existing gates)

# SolarWise 1.0.0-rc.1 — Pre-production release gate

Status: release candidate; 96 tests passed locally; full build and all live checks pending. Check off items only after recording real observations and evidence.

- [ ] Resolve `npm install`, generate lockfile, audit/patch dependencies and document accepted risks.
- [ ] Full TypeScript/Vite/NestJS compilation and all static/unit tests.
- [ ] PostgreSQL 16 fresh migration 001–013, upgrade from 012 with populated data, SQL permission and RLS verification.
- [ ] `npm run verify:release` with disposable fixtures; validate historical Prisma mirror separately (never `db push`).
- [ ] Register, invite, authenticate, revoke, switch tenants; test company/project isolation and all private file URLs.
- [ ] Create client/project, default and custom workflows, priority task creation, stage gates, engineering and multiple strings per MPPT across structures; test save/reopen, polarity and export.
- [ ] On-grid without batteries, hybrid/off-grid; direct purchasing/partial deliveries and warehouse workflows.
- [ ] Submit/review reports, all five timeline views, equipment images/datasheets, task lists, all dashboard filters.
- [ ] Commissioning, approvals, immutable handover; approved ZIP includes exactly its historical docs and linked tests/evidence, corrupted/missing bytes reject export; reject draft/cross-tenant archives.
- [ ] Print summary to PDF on desktop and mobile; validate Unicode, escaping, page layout, permission-scoped content and stated report limits.
- [ ] S3 upload/download, local file compatibility, private bucket, IAM, TLS, size/hash mismatch, service outage, and cross-tenant denied.
- [ ] Malware scanner accepts clean fixture, rejects authorized scanner test fixture, and fails closed on outage; ensure signatures current and scanner network private.
- [ ] Reminder timer, company-local window, user opt-in/out, suspension, count/link, duplicate claims, SMTP failure, no private details in message.
- [ ] Stop writers, generate backup, test both storage backends, verify all manifest hashes, restore into an isolated environment, exercise tenant boundaries.
- [ ] Load/concurrency tests on dashboard, file upload/download and archives; add production rate limits, quotas, monitoring and alerting.
- [ ] Verify HTTPS, secure cookies, origin/CSRF, credential management, file and object security, least privilege; complete independent security review.
- [ ] Test error recovery and UI on desktop/tablet/mobile with representative real project data; obtain user acceptance.
- [ ] Review release blockers, confirm rollback and disaster recovery plans, and record sign-off before v1.0.

- [ ] Run `npm run verify:release:isolated` and retain output; browser smoke and stale workspace checks must pass.
