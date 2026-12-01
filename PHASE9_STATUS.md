# Phase 9 — v0.9.0 Release readiness

Baseline: v0.8.0 Workspace Readiness. Migration 013 adds per-object storage backend and per-member reminder preference/delivery records. Migration 001–012 are unchanged. Source additions:

- Local/S3 adapter with existing local object compatibility, validated keys, size/hash checks, optional required clamd streaming scan, fixed 8 MiB upload cap. New pinned AWS SDK dependency; dependency resolution not yet verified. Production configuration enforces scan when NODE_ENV=production.
- Separate CLI reminder worker, opt-in per member/company, company-local hour, database daily claim, reuse of existing scoped queue, count-only email with sign-in link. Systemd service/timer examples, no background delivery unless operator enables and schedules. At-most-one attempt per day; SMTP may fail or crash after claim, no automatic retry.
- Permission-scoped printable project summary (browser PDF), bounded archive of approved immutable handover record, document versions, linked photos, commissioning attempts and linked test evidence. Includes report.html and JSON manifest. Direct server PDF generation and large background exports are deferred. File archive integrity checks are per object, ZIP CRC verified by unit test.
- Backup format 2 includes database/local storage and referenced S3 READY object bytes, requires AWS CLI for S3. Restore procedure is manual and untested.
- All existing dashboard, task priorities, procurement, battery rules, timeline and engineering functionality preserved in source; runtime regressions not ruled out.

## Validation status

Static/unit results recorded in this package. Full dependency installation, build, PostgreSQL migration and integration tests, S3, SMTP, clamd, browser flows and restore rehearsal are still required. No deployment or migration against user data performed. Additional blockers: production rate limits/quotas, orphan reconciliation, historical file scanning, dependency security review, operational monitoring, configurable test templates, native PDF and offline/advanced designer integrations. The existing SQL migrations are authoritative; Prisma design mirror remains unchanged. No certification of electrical or authority compliance.

See `VALIDATION_RESULTS_v0.9.0.md` for actual packaging-session results: 88/88 tests, 40 source files syntax-checked, 12 previous migrations unchanged.
