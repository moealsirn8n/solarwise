# SolarWise 1.0.0-rc.12 — Engineering approval

RC12 applies final MPPT and thermal verification to tabular and visual designs. Existing records and the 001–028 migration sequence are retained. See [installation and verification](INSTALLATION.md) and the [release changes](CHANGELOG.md).

# SolarWise 1.0.0-rc.10 — Production Readiness

See [RC10_STATUS.md](RC10_STATUS.md) and [INSTALLATION.md](INSTALLATION.md). Optional equipment serial/warranty details; additive migration 021. Development candidate: stable release blocked until full build and live verification pass. Automatic mounting estimation excluded.

# SolarWise 1.0.0-rc.9 — Commissioning & Handover

See [RC9_STATUS.md](RC9_STATUS.md) and [INSTALLATION.md](INSTALLATION.md). Requires migration 020 after RC8. Development candidate; full local build and integration verification required. No automatic mounting estimation.

# SolarWise 1.0.0-rc.8 — Site Operations

See [RC8_STATUS.md](RC8_STATUS.md) and [INSTALLATION.md](INSTALLATION.md). Requires migration 019 after RC7. Development release candidate; full local build and live verification required. Automatic mounting estimation remains excluded.

# SolarWise 1.0.0-rc.7 — Project & Designer Integration

See [RC7_STATUS.md](RC7_STATUS.md), [INSTALLATION.md](INSTALLATION.md) and [DESIGNER_GUIDE.md](DESIGNER_GUIDE.md). Upgrade from official RC6 requires additive migration 018. No new dependencies or automatic mounting estimation. Development candidate; full build and live acceptance remain required.

# SolarWise 1.0.0-rc.6 — Calibrated roof planning and engineering designer

See [RC6_STATUS.md](RC6_STATUS.md), [INSTALLATION.md](INSTALLATION.md), and [DESIGNER_GUIDE.md](DESIGNER_GUIDE.md). Includes corrected RC5. No migration after 017; no added dependencies. Automatic mounting material estimation is intentionally excluded. Development release candidate; verify locally.

# SolarWise 1.0.0-rc.5 — Global activities and dimension-aware designer

See [RC5_STATUS.md](RC5_STATUS.md), [INSTALLATION.md](INSTALLATION.md), and [DESIGNER_GUIDE.md](DESIGNER_GUIDE.md). Upgrade from RC4 requires migration 017. No new dependency versions. Development release candidate; run the full build and live checks before relying on it.

# SolarWise 1.0.0-rc.4 — Equipment and project design management

See `RC4_STATUS.md`, `INSTALLATION.md` and `DESIGNER_GUIDE.md`. RC3 upgrade requires migrations 015 and 016. No new dependencies. Not production certified.

# SolarWise 1.0.0-rc.3 — Enhanced Visual Designer

See `RC3_STATUS.md`, `INSTALLATION.md` and `DESIGNER_GUIDE.md`. Cumulative RC2 update; no additional dependencies or migrations. Not production certified.

# RC2 update

See `INSTALLATION.md` for the non-destructive RC1-to-RC2 upgrade (migration 014), and `RC2_STATUS.md` for the implemented changes and validation limits.

# SolarWise 1.0.0-rc.1

**Release candidate: not production certified.** Start with [FINAL_VERIFICATION.md](FINAL_VERIFICATION.md) and [INSTALLATION.md](INSTALLATION.md). The entire v0.9.0 project is included. No database migration is added.

# SolarWise v0.9.0 — Release readiness preview

See `INSTALLATION.md`, `RELEASE_GUIDE.md`, `PHASE9_STATUS.md`, and `RELEASE_CHECKLIST.md`. Optional S3 storage, fail-closed scanning, scheduled opt-in digests, printable reports and approved handover ZIPs have been added. Full runtime and production validation remain open.

# SolarWise v0.8.0 — Workspace & readiness (development preview)

Current guide: [INSTALLATION.md](INSTALLATION.md), [PHASE8_STATUS.md](PHASE8_STATUS.md). Earlier release notes below are historical.

# SolarWise v0.6.0 — Timeline & Commissioning (development preview)

Start with [INSTALLATION.md](INSTALLATION.md), migration 010. See [TIMELINE_COMMISSIONING_GUIDE.md](TIMELINE_COMMISSIONING_GUIDE.md) and [PHASE6_STATUS.md](PHASE6_STATUS.md). Run `npm run verify:commissioning` on disposable data only. Full runtime validation is pending; do not use production data. Historical notes follow.

# SolarWise v0.5.0 — Daily Activities & Project Library (development preview)

Begin with [INSTALLATION.md](INSTALLATION.md). Upgrade through migration 009; migrations 001–008 remain unmodified. Read [PHASE5_STATUS.md](PHASE5_STATUS.md) and [ACTIVITIES_LIBRARY_GUIDE.md](ACTIVITIES_LIBRARY_GUIDE.md). Run `npm run verify:library` with a disposable local database AND disposable private file root. Full runtime validation remains open. Do not deploy with production data. Historical notes follow.

# SolarWise 0.1.1 — Phase 1 Foundation (development preview)

See [INSTALLATION.md](INSTALLATION.md) for the current setup and [VERIFICATION.md](VERIFICATION.md) for the acceptance gate. This is a revised implementation increment, not a production release or a mock dashboard. It preserves the approved v1.0 product/database/API design in `solarwise_design/` and `solarwise_api/`. The original 88-table DDL is copied byte-for-byte into `database/migrations/001_baseline.sql`. SQL migrations are canonical; never run Prisma db push or a second baseline over this database.

## Local startup (Windows PowerShell)

Prerequisites: Node.js 22+, npm, Docker Desktop running Linux containers. Extract the ZIP and open PowerShell in the extracted `solarwise` directory.

```powershell
Copy-Item .env.example .env
npm install
 docker compose up -d
 docker compose ps
npm run test
npm run build
```

Wait until the PostgreSQL service is healthy before starting the API. In separate terminals, from the same folder:

```powershell
npm run dev:api
```

```powershell
npm run dev:web
```

Open **http://localhost:5173** (use this exact host for origin checks). API liveness: http://127.0.0.1:3000/api/v1/health/live. Test email inbox: http://localhost:8025. Register your first company, create a second company using a separate email, and test independent settings. No seed company or example records are created. A first registration creates the protected owner and role defaults from the 87-permission catalog in one transaction. Invitations are emailed via local Mailpit; click the link, provide a name and password if new, or sign in before accepting if the account already exists. There is no real SMTP configured in this package.

## Run tests

```powershell
npm test
npm run schema:validate
npm run build

$env:SOLARWISE_TEST_DISPOSABLE="1" # test database only
npm run test:integration
```

The last command requires running local API and PostgreSQL; creates two test companies and leaves the records in the disposable database. It exercises company reads, cross-tenant resource rejection, membership selection, CSRF, stale updates, idempotency, protected role, cursor scope, restricted DB grants, pooled RLS and logout. `schema:validate` checks the unchanged original Prisma mirror, not the additional Phase 1 SQL. It may identify issues in the original draft. No Prisma-generated migration is applied. `npm test` checks static artifacts only. Exact top-level dependency versions are pinned; a resolved npm lockfile is not included because registry access was unavailable. Generate and commit it after a successful installation.

## Structure

- `apps/api`: NestJS TypeScript API; authentication, tenant transaction scope, company settings, members, roles, invitations, audit, health.
- `apps/web`: React/TypeScript responsive login, registration and settings shell. Role editing via API; UI currently shows role definitions, not an advanced role editor.
- `database/migrations`: original baseline plus foundation and permission seeds. `database/scripts`: local Docker database bootstrap and separate restricted database roles.
- `tests`: ten static specification checks and live integration smoke script.
- `solarwise_design`, `solarwise_api`: all original approved design files preserved.
- `IMPLEMENTATION_STATUS.md`: what is ready for local verification, decisions and blockers.

## Security and implementation boundaries

The runtime pool uses `sw_runtime` with no BYPASSRLS, no global user/session reads, limited table/column privileges and transaction-local company context. Each company query checks current membership and permissions. The separate `sw_auth` pool has narrowly granted table privileges and BYPASSRLS to perform identity lookup, atomic provisioning and invitation acceptance. Never use auth credentials for business modules; a compromised auth process is a privileged boundary. Protect both database credentials and do not expose database ports publicly. RLS is defense against accidental query omission; an attacker able to execute arbitrary SQL as runtime can change the transaction setting, so it does not protect against unrestricted SQL injection. All user values must be parameterized. No general SQL endpoint.

Protected owner role cannot be removed or assigned via the current API. The inaugural owner is deliberately immutable in Phase 1; ownership transfer/multiple owners are not implemented, pending a reviewed workflow. Tenant writes serialize on company advisory locks for governance consistency. This is conservative and should be narrowed to aggregate-specific locks for high-throughput later modules. Session tokens are random and hashed, expire after 30 minutes idle / 12 hours absolute (rotation on company selection), and use HttpOnly cookies. Local HTTP cookies are allowed only with a loopback origin. Use HTTPS, secure cookies, trusted origin, reverse proxy and a real mail service before any deployment.

No production database or application deployment has been performed. Only use local test credentials and test data. Backup/restore, migrations on real PostgreSQL, dependency audit, an independent security review, end-to-end invitation and suspension races and broader Phase 1 acceptance suite must pass before production. No workflows, clients, engineering, inventory, projects or dashboard features are activated yet; the initial data model is already present.

## Database lifecycle

Docker init scripts apply once on a fresh volume. `docker compose down` retains data. If a fresh initialization fails, inspect `docker compose logs postgres`; do not reapply baseline to partially initialized database. **Only for a disposable local database**: `docker compose down -v` deletes all database data; then reinitialize. For existing company data, take a backup and use forward migrations, not volume deletion. The included init shell script uses LF line endings.

See [DESIGNER_GUIDE.md](DESIGNER_GUIDE.md) and [PHASE31_STATUS.md](PHASE31_STATUS.md) for visual drawing usage and release limitations.

## Direct procurement

See [DIRECT_PROCUREMENT_GUIDE.md](DIRECT_PROCUREMENT_GUIDE.md) and [PHASE41_STATUS.md](PHASE41_STATUS.md). New companies default to direct-to-site purchasing; warehouse workflows remain supported.

## Current development release — v0.7.0

Phase 7 adds Dashboard, Requirements and Locations views and selectable task priorities. See [DASHBOARD_GUIDE.md](DASHBOARD_GUIDE.md), [PHASE7_STATUS.md](PHASE7_STATUS.md) and [INSTALLATION.md](INSTALLATION.md) for migration 011. Run `npm test` for local checks and `npm run verify:dashboard` for the entire verification suite on a disposable local database. Earlier runtime acceptance gates remain open. Do not deploy with production data until all checks are complete.

## v0.8.0 — Workspace and readiness

See [WORKSPACE_GUIDE.md](WORKSPACE_GUIDE.md), [PHASE8_STATUS.md](PHASE8_STATUS.md), and [INSTALLATION.md](INSTALLATION.md). Adds search, in-app reminders, loaded-row dashboard CSV, backup tooling and staging examples. Migration 012 is required. Use `npm run verify:workspace` only on a disposable local database. All previous validation gates remain open; do not deploy commercially until successful verification and security review.

### RC11 final verification candidate
Run `npm run verify:final` after dependency installation and browser setup. See `INSTALLATION.md` and `RC11_STATUS.md`. This release is not certified stable.
