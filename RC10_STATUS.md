# RC10 — Production readiness and optional equipment details

## Implemented
- Optional serials end-to-end: missing, null, blank and whitespace normalize to null. Migration 021 retains previous data and scoped uniqueness for supplied serials. Warranty dates, reference, files and registration remain optional. Supplied reversed warranty dates remain invalid. No changes to required commissioning and handover evidence or engineering approvals.
- Extended authenticated readiness checks for RC5–RC9 schema and migration 021 serial nullability. Read-only `audit:database` checks expected roles, role membership, schema creation privileges, RLS and recent table access. Catalog audit is not a penetration test.
- `backup:verify` validates completed version 2 manifests, required file names, size/hash, object counts and unexpected paths/symlinks; `--catalogs` adds archive catalog checks. Not a restore or authenticity guarantee. Existing backup process and deployment templates retained.
- Existing isolated verification runner calls database audit before integration fixtures. Existing commissioning live suite includes absent/blank serials, duplicate checks, update/clear and archive/restore.
- Source package, pre-upgrade database backup script, updated installation guide and release checklist.

## Verified here
- 203/203 unit/static tests (195 earlier + 8 RC10 tests).
- Prior 20 SQL migration files remain byte-identical. Migration 021 added.
- Full `npm run build` attempted: failed due to missing npm dependencies/types. No full compilation claim. Docker/psql and PowerShell are unavailable here; no live migration, database catalog audit, isolated API/browser test, real backup restore, or installer execution performed.

## Before stable release
Install dependencies and resolve compilation; run isolated verification including live optional-register tests, actual database audit and backup/restore; perform manual end-to-end checks, large drawing performance, security review, deployment and full CRUD audit. Existing limits and project closure gates remain intact. Production certification and V1.0 release remain pending. Automatic mounting estimation excluded. No new npm package dependencies.
