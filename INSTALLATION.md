## RC12 upgrade from RC11/UI-18

Stop the API and web service before switching builds. Retain the previous application build, configuration, private files and database. Use the existing backup and recovery procedure below before deployment. RC12 uses the existing revision JSON and audit history; there is no SQL migration or data backfill. Deploy the API and web build together.

From the RC12 project directory in PowerShell, run the following commands individually and stop on any error. Use Node 22+ and the supplied lockfile. The release verifier uses a disposable Docker project and requires its local test ports to be available.

```powershell
npm.cmd ci
npm.cmd run verify:final
```

Restart using your installation’s existing service configuration. Open Engineering, select a submitted revision and verify the temperature sources and frozen equipment specifications before signing. Existing approvals retain their original status. If rolling back application binaries, stop approval processing until the RC12 checks are restored. Preserve all records and approval evidence produced after the update.

## UI-15.2.2 — Designer control rendering isolation

Save any unsaved draft, stop both dev servers, extract the hotfix, then run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI1522.ps1" -ProjectPath "<original solarwise folder>"`. Accepts UI-15.2 or UI-15.2.1, creates a source backup and stops on unexpected file hashes. No migrations or dependencies changed. From the original project run `npm run verify:source`, `npm test`, `npm run build`, then `node tests/designer-controls.browser.mjs`. The latter uses the actual Designer and a local in-memory fixture, never writes to a database and requires the existing Vite, React and Playwright installation. Close the old Designer browser tab, restart the servers, open a fresh tab and hard refresh. Open a saved drawing with one combiner and confirm just one combiner heading remains after repeated zoom, wheel, middle drag, tool toggles and revision changes. Final acceptance must be repeated before stable release.

## UI-15.2.1 — Designer duplicate controls hotfix

Save any unsaved drawing, stop the dev servers, extract the hotfix and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI1521.ps1" -ProjectPath "<original solarwise folder>"`. Requires UI-15.2 / UI-14.1. The installer backs up changed source files and rejects unexpected hashes. From the original project run `npm run verify:source`, `npm test`, and `npm run build`; restart and fully reload the browser. Open a saved drawing with a combiner, scroll the page and zoom/pan the canvas repeatedly, and confirm exactly one combiner section remains. Switch revisions and confirm the controls still work. No migrations or dependencies changed. Re-run final acceptance before stable release.

# SolarWise 1.0.0-rc.11 — Installation and operation

## UI-14.1 / UI-15.2 — Designer usability

Install on the resolved UI-18 baseline after the browser acceptance fix. Stop the development servers and verify your backups. Extract the update separately and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI152.ps1" -ProjectPath "C:\path\to\solarwise"`. No new migration or dependencies; preserve migration 028, private files, configuration and lockfile. Run `npm run verify:source`, `npm test`, `npm run build` and `npm run audit:database` separately. Re-run `npm run verify:final` and document manual acceptance before stable release promotion. See `UI152_DESIGNER_USABILITY_GUIDE.md`.


## UI-07.2.1 — Archived equipment cleanup hotfix

Install over UI-07.2 with existing migration 025 already applied. Stop API and frontend. Back up the database and private files using the backup instructions below. Extract the hotfix separately, then run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI0721.ps1" -ProjectPath "C:\path\to\solarwise"
```

From your original project root, run `npm test`, then `npm run build`. Stop on any error. Restart API and web using the existing `npm run dev:api` and `npm run dev:web` commands. No new migrations or dependencies; preserve existing database, lockfile and configuration. No data is removed during installation. See `UI0721_HOTFIX_GUIDE.md`.

## UI-07.2 — Equipment and drawing cleanup (RC11)

Apply only over resolved UI-07.1 with database migrations 001–024. Stop the API, frontend and workers; verify a full database and private-file backup using the backup section below. Extract the update separately and run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI072.ps1" -ProjectPath "C:\path\to\solarwise"
```

From the original project root, run each command separately, stopping on error:

```powershell
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI072-Database.ps1"
npm run schema:validate
npm test
npm run build
npm run audit:database
```

Migration 025 creates a guarded draft deletion capability, with no deletion on install. The upgrade script takes a database backup and verifies the migration ledger; fresh installations apply all 25 migrations. Start `npm run dev:api` and `npm run dev:web` separately. See `UI072_CLEANUP_GUIDE.md` for actual cleanup steps and acceptance checks. Never bypass conflict reports or run integration tests on production data. Full compilation, Windows execution, database and browser verification remain pending.

## UI-07.1 — Equipment management (RC11)

Upgrade only from the resolved UI-07 source and database (001–023). Stop API/web/workers, back up the existing project and verify a full database/private-file backup as described below. Extract the UI-07.1 update separately; run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI071.ps1" -ProjectPath "C:\path\to\solarwise"`. Do not overwrite `.env`, lockfile, private files or Docker volumes. The updater refuses unexpected local source edits and creates a conflict ZIP; do not bypass its checks.

From the original project root, run separately, stopping on any error:

```powershell
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI071-Database.ps1"
npm run schema:validate
npm test
npm run build
npm run audit:database
```

Migration 024 takes a PostgreSQL backup before enabling guarded deletion of unused catalog revisions. It does not delete or rewrite any existing equipment or drawing. Fresh installations apply all 24 migrations. Start `npm run dev:api` and `npm run dev:web` in separate terminals. See `UI071_EQUIPMENT_GUIDE.md` for the Falcon City correction and review steps. Full build, PostgreSQL, PowerShell and browser acceptance must pass locally before calling this stable.

## UI-07 consolidated release (RC11, 2026-11-20)

Use the UI-07 consolidated archive for new installations or the separate UI-07 source update for your existing RC11 folder. The npm version remains `1.0.0-rc.11` for lockfile and installer compatibility. This is a release candidate, not a stable V1.0 sign-off.

**Existing installation:** stop the API and web processes, leave the original `.env`, private files, and Docker volume in place. Create a verified full backup (`$env:SOLARWISE_BACKUP_WRITERS_STOPPED = '1'`, `npm run backup`, `Remove-Item Env:SOLARWISE_BACKUP_WRITERS_STOPPED`, then `npm run backup:verify -- "backups/<completed-timestamp>"` following the backup section below). Extract the UI-07 update into a separate folder and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI07.ps1" -ProjectPath "C:\path\to\solarwise"` from that folder. The source updater checks the RC11 version and known official hashes before any write; it backs up changed source and rolls back on copy errors. It does not replace your lockfile, `.env`, private files, or database. If it reports unexpected edits, stop and compare them rather than forcing the patch.

From the **original** project folder, run each command separately, stopping on failure:

```powershell
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI07-Database.ps1"
npm run schema:validate
npm test
npm run build
npm run audit:database
```

The database updater requires migrations 001–021, backs up and validates a PostgreSQL archive before applying any missing 022 and 023, checks the ledger, and skips already-applied migrations. Never run `docker compose down -v` on the live project. Use the previously installed dependencies; if missing, install with Node.js 22 LTS and preserve the resulting lockfile. Start `npm run dev:api` and `npm run dev:web` in separate terminals, using the trusted APP_ORIGIN already configured.

**Fresh installation:** extract the full archive, enter `solarwise`, and follow the base setup below (`.env.example` to `.env`, unique secrets, Node 22, `npm install`, Docker Compose). Fresh PostgreSQL initialization applies all 23 migrations. Do not initialize a fresh database over existing data. A lockfile was not provided in the original source; generate and retain it with `npm install`, then use `npm ci` for reproducible subsequent builds.

**Final acceptance:** stop both dev servers, install browser runtime with `npx playwright install chromium`, run `npm run verify:final` in the project directory; inspect retained evidence. This runs disposable integration and browser checks, dependency audit, and backup/restore checks without using working company data. Review `UI07_RELEASE_GUIDE.md` for manual checks. Stable V1.0 is gated on successful local build, database/isolated tests and independent/manual sign-off.


**Development candidate, not a certified production release.** Upgrade from official RC9 with migration 021; do not reset the existing database or private files. Automatic mounting estimation is excluded.

## RC9 → RC10 in-place upgrade

Save drafts, stop the API, web, scheduled workers and any other writers. Preserve `.env`, private storage, and the original Compose project/volumes. Take a full backup using your existing installation and keep an offsite copy. Extract the RC10 update archive and open PowerShell in the directory containing `Apply-RC10.ps1`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC10.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC10-Database.ps1"
npm test
npm run build
npm run audit:database
```

Stop on any failure. Use Node 22 LTS and install dependencies with `npm install` if missing. The source installer verifies hashes, preserves local configuration and backs up modified source files; the database updater requires migrations 001–020, checks the existing ledger, backs up the database, applies migration 021 if absent and checks all 21 versions. Migration 021 makes serial numbers nullable without modifying existing serials or warranty data. A fresh database initializes migrations 001–021. Migration 020 has not been changed.

Start `npm run dev:api` and `npm run dev:web` in separate terminals only after checks succeed, and use the configured browser origin (for example http://127.0.0.1:5173). Ctrl+F5 reloads the updated frontend. Do not change the origin or disable RLS to bypass errors.

## RC10 optional equipment registration

Project → Testing → Equipment serials & warranties. The entire register is optional. Select an approved equipment line only when registering a unit; serial, installation date, warranty start/end, reference, warranty file and notes are all optional. Blank serials become NULL, multiple units without serials are accepted, and populated serials stay unique among active units in a revision (case-insensitive). Quantity limits, edit/archive permissions and historical handover snapshots remain enforced. Add details later by editing an active register entry; no fabricated serials are needed. Dates must be in chronological order when both are provided. Existing handover approval and project closure requirements are unchanged. If optional records are changed after a handover is approved, the existing current-handover checks may require a new approval; historical exports are not rewritten.

## RC10 verification and release gates

1. Check the production checklist in `RELEASE_CHECKLIST.md` and `RC10_STATUS.md`. Run the read-only catalog audit with `npm run audit:database` using configured application roles. It checks role privileges, forced tenant RLS and recent schema access; it does not prove behavioral isolation. The API's authenticated readiness probe also checks the new tables and nullable serial column.
2. Stop regular API/web servers and execute `npx playwright install chromium` and `npm run verify:release:isolated`. The isolated verifier creates a disposable Compose project, not your company database; it runs compilation, the database catalog audit, existing live API suites and browser checks. Never set the disposable flag against real data. Migration history diagnostic (admin):

```powershell
docker compose exec -T postgres psql -U postgres -d solarwise -c "SELECT version FROM solarwise.schema_migrations ORDER BY version;"
```

3. With application writers stopped, set `$env:SOLARWISE_BACKUP_WRITERS_STOPPED = '1'`, run `npm run backup`, then clear the variable with `Remove-Item Env:SOLARWISE_BACKUP_WRITERS_STOPPED`. The completed backup folder is printed. Verify it using `npm run backup:verify -- "backups/<completed-timestamp>"`; add `--catalogs` to check the dump and tar catalogs too (requires Docker PostgreSQL and tar). Do not use a `.partial` backup. Keep all files and the manifest. The verifier checks listed file sizes and SHA-256, not authenticity, actual restore success or deployment security. Perform a separate isolated restore rehearsal per the historical instructions below.
4. Execute the remaining manual desktop/mobile, procurement, designer, commissioning, S3/scanner, email, production reverse proxy/TLS and large-drawing acceptance checks. Retain evidence and resolve dependency vulnerabilities before tagging V1.0. `npm run build` and live tests have not passed in the authoring environment due to missing npm packages and unavailable Docker/PostgreSQL.

## Historical RC9 instructions

# SolarWise 1.0.0-rc.9 — Installation and operation

**Development candidate. Full compilation, live migration, browser and integration verification are required before production use.**

## Existing RC8 installation — RC9 upgrade (recommended)

RC9 adds the equipment serial/warranty register, commissioning result filters/CSV, optional Isc tests in newly generated packages and handover snapshot enhancements. It requires additive migration `020_commissioning_assets`. Automatic mounting estimation is excluded. The source installer expects official RC8 (or the same RC9 patch already installed); the database updater verifies all 19 prerequisite migrations. Keep your original `.env`, private storage and Compose project/volumes. Save drafts, stop API/web and other writers, keep Docker Desktop running. Back up `.env` and private files using the documented backup procedure before upgrade.

Extract `SolarWise_RC8_to_RC9_Commissioning_Handover_Update.zip` and open PowerShell in the folder containing `Apply-RC9.ps1`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC9.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC9-Database.ps1"
npm test
npm run build
```

Stop on any error. The source updater checks checksums, backs up changed source files and refuses unknown local edits. The database updater checks the old ledger, creates a custom-format backup under `backups/`, checks the dump catalog and hashes the local copy, applies 020 if missing and verifies all 20 migration markers. No new npm dependencies. If dependencies are missing, use Node 22 LTS and `npm install` before building. After success, start `npm run dev:api` and `npm run dev:web` in separate terminals. Use your existing trusted browser origin (`http://127.0.0.1:5173` if configured) and Ctrl+F5. If 5173 is occupied, stop the old Vite instance rather than changing origin. Fresh installation follows the base procedure below and initializes migrations 001–020.

## RC9 verification and troubleshooting

- Stop normal application servers and run `npm run verify:release:isolated` for disposable full integration checks. The existing commissioning suite now includes RC9 serial/warranty API checks. Never run disposable tests against real data. RC9 code and tests are not production-certified.
- Approve an engineering design, activate the test project, then navigate to Project → Testing → Equipment serials & warranties. Users need test.read + engineering.read to view, test.write + engineering.read to edit, and valid project access. Historical design serials are read-only and no automatic carry-forward occurs.
- Existing commissioning packages remain unchanged; generate a new package for the new optional Isc test. Engineer decides measurements and criteria. See RC9_STATUS.md for exact handover behavior and acceptance checks.
- If permission/missing relation errors appear (42501, 42P01), confirm migration 020 and the earlier ledger; do not disable tenant RLS or grant broad privileges. Review sanitized PostgreSQL logs. If a DB migration or build fails, stop; preserve source and DB backups and rehearse recovery on an isolated copy. Do not remove live database volumes or overwrite your existing private files or .env.
- Approved handover packages remain immutable. Changes to the register or as-built designation may require a fresh approved handover before project closure. Previous approved ZIPs retain their saved content; no implicit backfill.

## Historical RC8 instructions

# SolarWise 1.0.0-rc.8 — Installation and operation

**Development candidate. Full compilation, migration, local browser and integration verification are required before production use.**

## Existing RC7 installation — RC8 upgrade (recommended)

RC8 adds Site Operations, field tasks and history, site-specific issue planning, quick material requests and weekly reports. It uses additive migration `019_site_operations`. Automatic mounting estimation is not included. The source installer expects official RC7 (or the same RC8 patch already installed), and the database updater checks all 18 prerequisite migrations. Keep your existing `.env`, private storage and Compose project/volumes. Save all drafts, stop API/web and other writers, keep Docker Desktop running. Take a verified backup of `.env` and all private files as described below; the updater separately backs up the database.

Extract `SolarWise_RC7_to_RC8_Site_Operations_Update.zip` and use PowerShell inside the extracted folder containing `Apply-RC8.ps1`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC8.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC8-Database.ps1"
npm test
npm run build
```

Stop on any error. Use your actual existing folder if different. The source installer verifies hashes and backs up changed source files before writing, and refuses unexpected edits. The migration script verifies the old ledger, creates a custom-format PostgreSQL dump under `backups/`, checks the dump's catalog and hashes the local copy, applies 019 only if absent and verifies all 19 migration markers. No new npm dependencies; if missing, use Node 22 LTS and `npm install` before build. Start `npm run dev:api` and `npm run dev:web` in separate terminals after success. Keep your trusted address (`http://127.0.0.1:5173` if configured), hard refresh Ctrl+F5. If port 5173 is occupied, stop the previous frontend instead of changing origin. Fresh installation follows the base procedure below and initializes all 19 migrations.

## RC8 verification and troubleshooting

- `npm run verify:release:isolated` is the recommended full local verification using a disposable Docker project. Stop the running API and web server before invoking. It now runs `test:rc8` with all previous suites. Never run disposable tests against real project data.
- Site Operations is a tab inside Projects for users with `project.site.read`. Permission to create, edit and archive field tasks uses `task.assign`; updating task status requires `task.work` and assignee or assignment manager. Activate the project before recording work or creating/working on snags. Task planning is allowed for draft/active/on-hold projects. Check role and project membership if a control is missing.
- If the readiness probe or a query returns 42501 / missing relation after an upgrade, confirm migration 019 and prior migration markers using the database updater. Do not disable RLS, grant broad privileges, reset or delete the database. Capture sanitized PostgreSQL logs for diagnosis. Restore/rehearse using the verified backup and source backup on an isolated copy if a migration or build fails.
- Weekly reports are generated on demand; CSV contains displayed rows (up to 100 per category). See `RC8_STATUS.md` for full behavior and acceptance checklist. Existing workflow tasks, inspection approvals, installation observations and material requests retain their own history.

## Historical RC7 instructions

# SolarWise 1.0.0-rc.7 — Installation and operation

**Scope: unvalidated release candidate. Do not connect production data or expose this version to the Internet.** No production deployment has been tested. This guide is the dedicated installation file and will remain part of each release.

## Existing RC6 installation — RC7 upgrade (recommended)

RC7 adds design integration, installation observations, reviewable equipment requirements and original/as-built designations. Automatic mounting estimation is excluded. Migration `018_design_integration` is required. Source migration 017 and the RC6 patch must already be installed. Save drawings, stop API and web terminals (Ctrl+C), keep Docker Desktop running, and back up `.env` and private storage in addition to the database. Do not delete the existing Compose volumes or change the browser origin.

Extract `SolarWise_RC6_to_RC7_Design_Integration_Update.zip`, then run from the extracted folder containing `Apply-RC7.ps1`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC7.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC7-Database.ps1"
npm test
npm run build
```

The source installer checks official RC6 file hashes and backs up changed files. The database updater verifies migrations 001–017, creates and validates a PostgreSQL custom-format backup under `backups/`, applies 018 if missing and checks all 18 migration markers. Stop on any error. Never run the migration directly twice. No new dependencies are introduced; if missing, run `npm install` with Node 22 LTS before `npm run build`. After successful build, start `npm run dev:api` and `npm run dev:web` in separate PowerShell windows and open `http://127.0.0.1:5173` (or your existing configured APP_ORIGIN). Hard refresh with Ctrl+F5. If port 5173 is occupied, stop the previous frontend rather than changing the origin. Fresh installation follows the base setup below and initializes migrations 001–018 through Docker.

For acceptance, use an isolated database first. `npm run verify:release:isolated` includes RC7's disposable integration tests; stop normal servers before invoking. Do not run `npm run test:rc7` against the FEFCO or any other real workspace. See `RC7_STATUS.md` for limitations and manual acceptance tests; `DESIGNER_GUIDE.md` explains the installation overlay.

## Historical RC6 upgrade instructions

## Existing RC5 installation — RC6 upgrade (recommended)

RC6 includes the RC5 corrective hotfix. It adds optional roof and climate fields to the existing JSONB design layout and optional module Vmp coefficient to catalog JSON; no new database migration or npm dependency is required. Migration `017_global_activities_files` from RC5 must already be installed. Preserve the original `.env`, Compose project/volumes and private files. Save drawings and stop the API and frontend with Ctrl+C. Keep Docker Desktop running. Back up the database and private files using the documented backup procedure before upgrade.

Extract `SolarWise_RC5_to_RC6_Engineering_Designer_Update.zip`, open PowerShell in the folder containing `Apply-RC6.ps1`, and run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC6.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
npm test
npm run build
```

Use the actual project path if different. The installer validates checksums against either official RC5 or its corrective release and backs up the changed source files. Stop on a conflict or build error; do not overwrite custom code. If dependencies are missing, install the versions in the existing package manifests with `npm install` (Node 22 LTS). No new dependencies are introduced. Start `npm run dev:api` and `npm run dev:web` in separate terminals. Keep the same trusted origin (`http://127.0.0.1:5173` for the previous setup) and hard refresh. If a port is occupied, stop the old process rather than changing the origin. Never delete Docker volumes.

**Acceptance:** open an existing saved project design, copy to a draft and upload a PNG/JPEG roof plan in Components → Roof plan & calibration; select two known points and enter their real distance, then enable Footprints in Drawing layers. Save and reload the draft. Set project-specific cold/hot module temperatures and verify warnings. Try template export/import into a new draft and A3/A4 print preview. See `RC6_STATUS.md` and `DESIGNER_GUIDE.md` for limits. For fresh installation follow the base instructions below through migration 017. Full browser/API verification must be run locally on an isolated disposable database; `npm run test:rc6` is an additional disposable-only API suite. Never run it on the existing FEFCO database.

## Historical RC5 upgrade instructions

## RC5 corrective hotfix — visual string clarity and activities navigation

This is an RC5-only correction; RC6 is not included. Apply to an existing official RC5 source tree after saving drawings and stopping the web development server (Ctrl+C). The API may remain running. Extract the hotfix and run from its extracted folder:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC5-Designer-Clarity.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

Then return to the original project folder, run `npm test` and `npm run build`; stop on errors. Run `npm run dev:web` and hard-refresh the browser (Ctrl+F5). If port 5173 is already occupied, stop the old frontend process first. Keep your existing origin and `.env`. No new database migration or dependencies are required; migration 017 must already be installed from RC5. The hotfix backs up source files and verifies their hashes; it never modifies your database or saved designs.

Global daily activities is in Project Management for members with `report.read`. If it is still absent, check the assigned company role; do not loosen access controls. On a legacy draft, select **Enable legacy structure dimensions** to explicitly apply 20 mm defaults to eligible rectangular arrays with known equipment dimensions. Verify actual gaps and end allowances. Click a dimension label to open the structure editor; read-only designs must be copied to a draft before changing settings.

## Existing RC4 installation — RC5 upgrade (recommended)

RC5 introduces one additive migration: `017_global_activities_files`. Save your designs and stop the API and frontend (Ctrl+C). Keep Docker Desktop running. Back up your `.env` and private storage (including S3 if configured). Extract `SolarWise_RC4_to_RC5_Activities_Dimensions_Update.zip`, then run from the extracted folder:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC5.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

Use your actual existing `solarwise` directory if the path differs. The source installer verifies official RC4 file hashes, copies changed files into a timestamped backup and refuses conflicting local changes. It does not replace `.env`, uploaded files, lockfiles, Docker volumes or dependencies. Do not run `docker compose down -v`.

In the original project directory:

```powershell
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC5-Database.ps1"
npm test
npm run build
```

Stop on any error. The database updater checks all 16 prerequisite migrations, saves and validates a PostgreSQL custom-format backup under `backups/`, applies migration 017 only if absent, and verifies the ledger. It does not automatically resolve a missing prerequisite. If you still have RC3, apply the RC4 source and database upgrade first. The previous RC4 database script expects the RC4 source tree, so complete that upgrade before applying RC5.

Start `npm run dev:api` and `npm run dev:web` in separate terminals only after build success. Open your trusted existing address (usually `http://127.0.0.1:5173`); refresh with Ctrl+F5. Fresh installations initialize all 17 migrations. Dependency versions are unchanged. `npm install` is only needed if dependencies are missing or to update local lockfile metadata. The SQL migrations, not the historical Prisma mirror, are authoritative.

Before using actual project data, run the isolated verification harness (`npm run verify:release:isolated`) with both existing dev servers stopped and Chromium installed (`npx playwright install chromium`). The harness creates a separate disposable Compose project; it includes new RC5 activity and equipment attachment API checks. Never set the disposable flag on the working company database. See `RC5_STATUS.md` for limitations and manual acceptance checks.

## Existing RC3 installation — RC4 upgrade (recommended)

1. Save any unsaved designs and stop both dev servers (Ctrl+C). Keep Docker Desktop running. Retain your original project directory, database volume, `.env`, `node_modules`, lockfile and uploaded private files. Back up the private files and `.env` securely before applying the patch.
2. Extract `SolarWise_RC3_to_RC4_Equipment_Design_Update.zip`. In the extracted folder run the source installer (substitute your actual project path if different):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-RC4.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

The installer verifies checksums against official RC3 and backs up original sources. It refuses unexpected local changes. Existing data is not changed by the source installer.

3. Open PowerShell in the original SolarWise project directory. Run the database updater while API/web are stopped:

```powershell
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC4-Database.ps1"
```

The database updater checks migrations 001–014, saves a custom-format PostgreSQL dump under `backups/`, checks that it can be listed, applies only missing `015_equipment_crud` and `016_project_design`, and verifies the ledger. Stop on any error; a completed 015 can be retained while troubleshooting 016. The updater is safe to rerun after a successful upgrade. Do not run `docker compose down -v`, `prisma db push` or overwrite your database. Protect backup files; they may contain sensitive records.

4. Run `npm test`, then `npm run build`. Dependency versions are unchanged. Use `npm install` only if dependencies are missing or to refresh local package-lock metadata. Stop on build errors. Open separate terminals in the original project folder and run `npm run dev:api` and `npm run dev:web`. Preserve your existing trusted origin, usually `http://127.0.0.1:5173` for the previously configured installation. Press Ctrl+F5 in the browser. If 5173 is occupied, stop the old Vite process instead of changing the origin.
5. Verify equipment View/Edit/Archive/Restore, replacement of the inverter in a saved draft, automatic drawing reopening, publication, revision management, and existing project overview. See `RC4_STATUS.md` and `DESIGNER_GUIDE.md`. Run `npm run verify:release:isolated` only in a disposable verification environment.

For a new installation, use the complete RC4 archive and follow the fresh installation steps below. The initialization script automatically applies all 16 migrations to an empty database. Do not run the older RC1/RC2 upgrade commands on an already updated database. RC4 is an unvalidated release candidate; the full build and live database/browser tests must pass locally before reliance.

## Existing RC2 installation — upgrade to RC3

Save and close the designer; stop both dev terminals with Ctrl+C. Keep Docker running. Extract the separately supplied RC3 update and run `Apply-RC3-Designer.ps1` from the directory containing it with `-ProjectPath` pointing to your original SolarWise project. The installer checks hashes and backs up replaced files, preserves the database and `.env`, and does not touch dependencies or `package-lock.json`. RC3 includes the RC2 layout and zoom/polarity patches. No new migration is required if RC2 migration 014 is already installed. Run `npm test`, `npm run build`, then restart the API and Vite in separate terminals. Preserve the previously configured trusted origin (for your existing setup, http://127.0.0.1:5173). If port 5173 is occupied, stop the previous Vite process rather than changing origins. The package metadata is RC3; installed dependency versions are unchanged. See `RC3_STATUS.md` for manual browser tests and limits.

## Existing RC1 installation — upgrade here first

Stop both development processes before upgrading. Preserve your existing `.env`, Compose project directory, database volume, private files and `node_modules`. Use the separately supplied RC2 patch installer, or copy the RC2 source into your original project after reviewing changes. Do not extract RC2 into a different running Compose project and expect it to find your existing database. Take a database and file backup (section 6 and the later backup guide) before applying migration 014.

From the original project directory in PowerShell, ensure Docker is running, then check the migration ledger:

```powershell
docker compose up -d --wait
docker compose exec -T postgres psql -U postgres -d solarwise -c "SELECT version FROM solarwise.schema_migrations ORDER BY version;"
```

If 001–013 are present and `014_creation_ux` is absent, execute **once**:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/014_creation_ux.sql
```

Check that 014 appears. If any command fails, stop and review the output before starting the application. Do not run `docker compose down -v` or `prisma db push`. For a fresh empty volume, Compose applies 014 automatically. The migration adds only two company preferences and restricted grants on the existing tenant-scoped contacts table. Existing project references, passwords, users and data are unchanged.

Run `npm run build`. Existing dependencies are unchanged; run `npm install` only if dependencies are missing or to refresh lockfile metadata. Restart `npm run dev:api` and `npm run dev:web` in separate terminals. Open the URL matching your preserved `.env` `APP_ORIGIN` exactly. Do not overwrite `.env` with the example on an existing installation.

## Quick verification before installation

For a clean isolated release check, follow [FINAL_VERIFICATION.md](FINAL_VERIFICATION.md). Run `npm install`, `npx playwright install chromium`, then `npm run verify:release:isolated` from this folder. This uses a new random Docker project and separate ports; stop regular API/web processes first. If you already have a SolarWise database, never run verification against its records.

## 1. Prerequisites

- Node.js 22 LTS and npm (check `node --version` and `npm --version`).
- Windows: Docker Desktop running Linux containers, PowerShell. Linux: Docker Engine with Compose v2, bash, and permission to use Docker.
- Internet access to npm and Docker image registries. Reserve local ports 5173, 3000, 5435, 8025 and 1025.
- Extract the ZIP into a writable folder. Open a terminal in the extracted `solarwise` directory containing `package.json` and `compose.yaml`. The original ZIP is not modified.

## 2. Configure and initialize

Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm install
docker compose up -d --wait
docker compose ps
```

Linux:

```bash
cp .env.example .env
npm install
docker compose up -d --wait
docker compose ps
```

`npm install` resolves dependencies; the package does not contain a tested lockfile because registry access was unavailable in the authoring environment. Keep the generated package-lock.json and use `npm ci` for subsequent clean installs once validated. Do not automatically upgrade dependencies or use `npm audit fix --force`.

Compose mounts the SQL files and applies `001_baseline`, `002_foundation`, `003_permissions`, restricted database grants, `004_projects`, and `005_engineering`, `006_visual_designer`, `007_inventory`, `008_direct_procurement`, `009_reports_library`, `010_commissioning`, `011_dashboard`, `012_workspace`, `013_release_readiness`, `014_creation_ux`, `015_equipment_crud`, and `016_project_design` on **first initialization of an empty PostgreSQL volume**. Do not run `prisma db push`. The Prisma file is an unchanged design mirror, not the runtime authority.

### Environment settings

| Variable | Purpose |
| --- | --- |
| POSTGRES_PASSWORD | Local database owner password; not used by the API |
| RUNTIME_PASSWORD / DATABASE_URL | Restricted tenant runtime role and connection URL; passwords must match |
| AUTH_PASSWORD / AUTH_DATABASE_URL | Separately restricted privileged identity role and URL; passwords must match |
| APP_ORIGIN | Use `http://localhost:5173` exactly for local browser requests |
| COOKIE_SECURE | false only for loopback HTTP; true for HTTPS |
| SMTP_HOST / SMTP_PORT / SMTP_FROM | Local Mailpit SMTP configuration |
| PORT | API port; keep 3000 locally for Vite proxy and tests |
| READINESS_TOKEN | Private bearer token for readiness checks |

The local postgres port is 5435, mapped to the container's 5432. For custom credentials edit the passwords before first startup and percent-encode special characters in connection URL passwords. Changing `.env` does not rotate roles in an already initialized database. Never commit `.env`.

## 3. Verify Phases 1–3 before using it

Use an isolated disposable local database with no business data. Stop any running API on port 3000. Keep Docker running. Windows:

```powershell
$env:SOLARWISE_TEST_DISPOSABLE = '1'
npm run verify:phase3
Remove-Item Env:SOLARWISE_TEST_DISPOSABLE
```

Linux:

```bash
SOLARWISE_TEST_DISPOSABLE=1 npm run verify:phase3
```

The runner executes static tests and standalone engineering-rule unit tests, builds both apps, validates the original Prisma mirror, starts the compiled API, waits for readiness, runs the live API/DB test subset and shuts down the API it started. It fails on any failed command. Test tenants remain in the database. The test subset is not the complete acceptance gate; see `VERIFICATION.md`. If the original Prisma mirror fails validation, preserve the SQL and investigate the mirror rather than pushing Prisma changes into the database.

## 4. Start the application

From separate terminals in the project root:

```bash
npm run dev:api
```

```bash
npm run dev:web
```

Open http://localhost:5173 (not 127.0.0.1 in the browser, because origin checks use localhost). API liveness: http://127.0.0.1:3000/api/v1/health/live. Mailpit inbox: http://localhost:8025. No default company or password exists. Register a company using your own test email, a unique URL slug, timezone (e.g. Asia/Dubai), currency (AED), and password of at least 12 characters. The account becomes protected owner. Use Members and Invitations to add a colleague. Mailpit delivers to a local inbox, not a real recipient.

Stop dev processes with Ctrl+C; `docker compose down` stops containers and retains the data volume. Restart with `docker compose up -d --wait`.

## 5. Updates and migrations

Use a different directory for each archive until verified. Save `.env` securely. Docker Compose names volumes by project directory unless configured otherwise: use the original Compose project/volume association. This release introduces **migration 007_inventory** (inventory grants, draft BOQ guard and lookup index); migrations 001–006 remain prerequisites. Stop the old API/web processes and back up the database (section 6); rehearse the upgrade on isolated data. Copy the new source into the original Compose directory while retaining `.env` and data. Start PostgreSQL, then check migration history:

```bash
docker compose up -d --wait
docker compose exec -T postgres psql -U postgres -d solarwise -c "SELECT version FROM solarwise.schema_migrations ORDER BY version;"
```

If `004_projects` is missing and `001_baseline`, `002_foundation`, `003_permissions` are present, run exactly once:

```bash
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/004_projects.sql
```

Recheck history. If 004 is already present, do not replay it. When 001–004 are present and `005_engineering` is absent, run exactly once:

```bash
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/005_engineering.sql
```

Recheck migration history. Do not replay 005 if already present. If any migration fails, stop and investigate (do not start the API against a partially upgraded database). The existing 88-table migration has not changed; 005 adds no business tables. An existing database containing duplicate verified inspections for the same site/type would fail the new unique index and needs a reviewed reconciliation before retrying. When 001–005 are present and `006_visual_designer` is absent, apply the following exactly once:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/006_visual_designer.sql
```

Recheck migration history; do not replay 006. When 001–006 are present and `007_inventory` is absent, apply exactly once:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/007_inventory.sql
```

Check that all seven migrations appear before restarting the API. Run `npm install` and `npm run build`; validate in a separate disposable environment using `npm run verify:inventory`. The original Prisma mirror intentionally excludes the later SQL-only additions; SQL migrations are authoritative.

Never run `docker compose down -v` against valuable data. It deletes the database volume. Only for a disposable test setup, after verifying the intended Compose project, use it to reset an incomplete initial migration.

## 6. Backup and recovery rehearsal

Use a custom-format dump inside the container, then copy the file to your host. This avoids PowerShell binary redirection corruption.

```bash
docker compose exec -T postgres pg_dump -U postgres -d solarwise -Fc -f /tmp/solarwise.dump
docker compose cp postgres:/tmp/solarwise.dump ./solarwise.dump
```

Protect the backup: it contains sensitive data, including identity and session-related records. Roles are cluster-level objects; a database dump is not a substitute for securely backing up or recreating role configuration. Rehearse restoration only in a separately isolated PostgreSQL 16 cluster with the role names recreated and a fresh target database. Use `pg_restore --exit-on-error`, verify ownership, grants, migrations, RLS, login and tenant isolation. Never overwrite the source database during a restore rehearsal. Document results. From v0.5.0 onward, back up the private file directory together with the database as described in section 10.

## 7. Production deployment plan (not enabled)

Future production setup will require pinned verified dependencies and images, reproducible API/web builds, HTTPS reverse proxy (Nginx or equivalent), an exact HTTPS APP_ORIGIN, secure cookies, trusted proxy configuration, API routing under /api/v1, isolated databases with backups, authenticated encrypted SMTP, secrets management, email verification/recovery, monitoring and security testing. Production service configuration and deployment validation remain open. This local Compose configuration is NOT a production deployment recipe. Keep database, mailpit and application ports private. Do not expose the development Vite server or Mailpit publicly.

## 8. Troubleshooting

| Symptom | Action |
|---|---|
| npm install fails | Check internet/DNS and npm registry access; capture the error. Do not bypass TLS verification. |
| Docker not running | Start Docker Desktop/Engine; run `docker info`. |
| PostgreSQL unhealthy | Check `docker compose logs postgres`; confirm ports and .env. Do not delete a valuable volume. |
| API refuses to start | Check .env, database role password and port. Run `npm run build` to capture type errors. |
| 403 Untrusted origin | Open the exact origin specified by APP_ORIGIN (for local development, http://127.0.0.1:5173 or http://localhost:5173). Restart the API after changing .env. |
| 403 CSRF | Reload the browser and sign in again. |
| Login or invitations fail | Inspect API output and http://localhost:8025. Use a new test email or wait for rate-limit window if necessary. |
| 409 or 412 editing settings | Reload current data before retrying. |
| Port already in use | Stop the conflicting process; don't change ports without also updating Vite, test configuration and origin. |
| Prisma validation fails | Save error output and review the draft mirror. Never run db push to “fix” it. |

Record OS, Node/npm versions, command, exact sanitized error, and failing test ID. Do not share passwords, session tokens, or connection secrets.


## 9. First project

1. Register/sign in as owner, then open Clients and add a client.
2. Open Projects → New project, choose the client, system type, application, and site. Leave the workflow blank for the standard 8-stage template.
3. Open the project and start it. Workflow → start the first stage → start, complete, submit and verify its task → complete stage.
4. For a custom workflow, open Workflows, create a template, add a draft version (one stage per line), and publish before selecting it for a new project. Published snapshots do not change with later templates.
5. Team assigns existing company members; the API enforces role and project membership. The default approval, commissioning and handover gates intentionally stay blocked until the relevant modules are implemented.

This release is not production-ready. See PHASE2_STATUS.md for implemented and deferred contracts.

## Visual Designer

Open a project and select **Visual Designer**. No extra drawing package is required: the editor uses native SVG and pointer events. See [DESIGNER_GUIDE.md](DESIGNER_GUIDE.md) for catalog setup, drawing, connecting strings and exporting. Update your reverse proxy request size limit to permit up to 2 MB JSON requests if needed. Test actual browser export and pointer behavior before production.


## 9. Inventory first-time setup (Phase 4)

1. Sign in as the test company owner. Open **Inventory → Catalog** and add materials. Use `pcs` for discrete equipment; meters (`m`) for cable. A material may be linked to an equipment catalog revision. Create the equipment model under Equipment first if needed.
2. Create a project in Projects. Under **Inventory → Locations**, add a company warehouse and a dedicated project store (select the project).
3. Add a supplier. Create a purchase order, approve it, mark it ordered, then post each partial or full delivery. A project-attributed PO may be received directly to that project's store. For existing shared opening stock, the owner can post an `adjust-in` transaction with a reference and documented reason; avoid duplicate opening entries.
4. In **Projects → Materials → BOQ**, add lines or load quantities from an approved design. Match equipment to catalog materials; add structure hardware/cable quantities manually. Review and approve the BOQ; older approved revisions are superseded, not overwritten.
5. In Reservations, reserve stock from the shared warehouse. In Movement, issue to the project's store (optionally consuming a reservation), install from the store, or return unused stock. Use unique transaction references. The Register displays the quantity lifecycle and shortages.
6. Review Inventory → Stock, History and (owner only) Reconcile. A shared transfer/adjustment can be fully reversed once when unreserved stock permits. Do not use unrelated adjustments to reverse PO or installation activity; those specialized corrections are deferred.

`npm run verify:inventory` runs all prior integration suites and the inventory suite after the build. Use only disposable local data and the opt-in documented above. If a non-owner sees 403 on a command, check the relevant role permissions and project assignment; never bypass RLS. If a stock command returns 409, review ownership, available quantity, reservation status and reference uniqueness before retrying.

## v0.4.1 upgrade and direct procurement

After following the backup and upgrade procedure above, confirm migrations 001–007 are present. If 008 is absent, run once:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/008_direct_procurement.sql
```

Existing companies retain Both mode; new companies default to Direct. Open Company Settings → Profile → Procurement method and select Direct to site (no warehouse). This is a UI preference, not a permission boundary; switching it does not delete stock or historical orders. Run `npm run verify:inventory` on a disposable local test database to execute both workflows. See DIRECT_PROCUREMENT_GUIDE.md.

## 10. v0.5.0 — Daily Activities and Project Library

### Upgrade from 0.4.1

Stop the API/web processes. Back up the database, `.env` and any private file directory before replacing application sources. Preserve the original Compose project name/volume. Confirm migrations 001–008 are present. Apply 009 exactly once, only if missing:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/009_reports_library.sql
```

Do not replay previous migrations or use Prisma db push. If migration 009 detects duplicate approved document versions, stop and resolve them with a reviewed migration; do not delete history. Fresh installations apply 009 automatically. Then run `npm install`, `npm test`, `npm run build`, and start both services as in earlier sections.

### Private storage (development only)

Default: `private-files/` under the application repository root (not the Vite public directory). The API creates it when uploading. Optional `.env` setting `PRIVATE_FILE_ROOT` must be an absolute path outside publicly served directories, for example `C:/SolarWise/private-files` on Windows or `/srv/solarwise/private-files` on Linux. Only the API service account and authorized backup administrators should access this location. On Linux use restricted ownership/permissions (directory 0700, files 0600); on Windows configure equivalent NTFS ACLs. Never configure Nginx or any static server to serve this directory. Keep it out of Git, release ZIPs and web builds. Ensure free disk space and writable permissions. Files use company/project/file UUID directories, not user filenames. Allowed uploads: PDF, JPEG, PNG, at most 8 MiB of decoded content per file. JSON requests are limited to 12 MiB to accommodate base64; reverse proxy must allow this size for development uploads. Use one file at a time. Photos captured on a phone may need to be converted from HEIC or reduced to fit the limit.

### Backup and recovery

Stop the API (prevent uploads/edits) before taking a database dump and a copy of the configured private file root. Keep both in the same backup set, with checksums, encryption, and restricted access. If `private-files/` is not yet present, record that fact. Restore both to an isolated test environment using the backup instructions above. Verify that old version PDFs and photo evidence open, hashes match, and cross-company access is denied. Never restore only the database and expect file contents to be recovered. Do not delete unknown files manually: a failed transaction can leave an unreferenced file, which is inaccessible from the API but should be reconciled under a reviewed maintenance procedure.

### Verification and troubleshooting

Run `npm run verify:library` with `SOLARWISE_TEST_DISPOSABLE=1` against a disposable local PostgreSQL database and disposable file directory. It builds both applications, validates the original Prisma design mirror and starts the local API, runs previous live test suites plus `test:library`, then stops the API. Use a temporary absolute `PRIVATE_FILE_ROOT` in `.env` for this test, not the original company files. If the API is running already, stop it before the verification runner. Use `npm run test:library` directly only while the API is running on the disposable environment. Browse the project library and test with actual PDFs and photos as well as the integration fixtures.

- 403 / 404: check company selection, project assignment, and role permissions (`report.*`, `photo.*`, `document.*`, `file.*`). No public download URLs.
- 400: ensure the file extension/MIME and signature match, and the size is within the limit; dates must be valid.
- 409: check report/document status and whether the chosen model or site belongs to this project.
- 412: reload the report after a concurrent update or photo upload.
- 503: check private file path, permissions, storage integrity and DB/file backup consistency.
- PDF not opening inline: use the browser's save/download capability; PDF viewer behavior is browser-dependent and has not been verified here.

This release uses a single-node local filesystem adapter, not the production S3-compatible adapter. Production deployment is blocked on a private object-storage integration, secure upload scanning/quarantine, quotas, orphan reconciliation, rate limiting, streaming uploads, tested backup/restore and full runtime/security validation. Do not expose this development release publicly.

## 11. v0.6.0 — Timeline views, commissioning and handover

Fresh installation automatically runs migration 010 after 009. For an existing installation, stop both application processes and back up PostgreSQL, the private file directory, and `.env`. Preserve the Compose project/volume. Check the migration history and run the following only if 001–009 exist and 010 is missing:

```powershell
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/010_commissioning.sql
```

Do not replay earlier migrations or run `prisma db push`. If any migration fails, stop and investigate. Install dependencies with `npm install`, run `npm test` and `npm run build`, then use `npm run dev:api` and `npm run dev:web` in separate terminals. The original Prisma design mirror remains non-authoritative for runtime migrations.

For live verification with a **disposable** local PostgreSQL database and file root only, set `SOLARWISE_TEST_DISPOSABLE=1` and run `npm run verify:commissioning`. This includes earlier suites and the new commissioning API fixture. A successful run still requires manual browser checks and end-to-end acceptance tests before commercial deployment. Do not use synthetic acceptance criteria for real installations.

See `TIMELINE_COMMISSIONING_GUIDE.md` for basic workflow and known limitations.

## Phase 7 — Dashboard upgrade (v0.7.0)

Fresh installations run `011_dashboard.sql` automatically after migration 010. For an existing installation stop the API/web, preserve the same Compose project/volume and `.env`, and back up the database and private file directory. Confirm the migration history contains 001–010 and not 011:

```sh
docker compose exec -T postgres psql -U postgres -d solarwise -c "SELECT version FROM solarwise.schema_migrations ORDER BY version;"
```

Replace source files with this full release (preserve local `.env`, data and file root), and apply the new migration exactly once if it is absent:

```sh
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/011_dashboard.sql
npm install
npm run build
```

If upgrading from an earlier release, execute each missing migration in numeric order using its documented upgrade instructions. Do not delete the Docker volume or use Prisma db push. Existing site areas are null; enter Area and optional coordinates in the project's Sites section. Existing tasks retain priority, and new requirements default to Normal. No stock or project records are reset. Restart the API/web using earlier startup commands, and sign in again to refresh navigation permissions. A user must have `dashboard.read` and `project.read` to access the dashboard; additional filters depend on role permissions. If the API readiness check fails, check migration 011 and permissions; do not disable tenant RLS.

### Verify before use

Use a **disposable local database and private file root**, not your company records. Set `SOLARWISE_TEST_DISPOSABLE=1` (PowerShell: `$env:SOLARWISE_TEST_DISPOSABLE='1'`; Linux/macOS: `export SOLARWISE_TEST_DISPOSABLE=1`) and run `npm run verify:dashboard`. This runs build, Prisma baseline validation, readiness and all earlier live suites plus dashboard tests. Stop any existing development API first; runner starts its own. Manual browser checks in VERIFICATION.md remain required. For an already-running disposable API, `npm run test:dashboard` runs only the new live suite. See DASHBOARD_GUIDE.md.


## Phase 8 — Workspace upgrade (v0.8.0)

Fresh installs automatically apply 012. Existing installs: stop the API/web, preserve `.env`, the original Compose project and volume, and back up the DB and private files. Verify migrations 001–011 are present; if `012_workspace` is absent, apply it once:

```bash
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/012_workspace.sql
```

Check migration history again, run `npm install` and `npm run build`, and restart. Existing business data is not rewritten. The additive table stores per-member reminder read acknowledgements. Existing permissions are reused. Full verification (disposable local database only):

```bash
SOLARWISE_TEST_DISPOSABLE=1 npm run verify:workspace
```

PowerShell: `$env:SOLARWISE_TEST_DISPOSABLE='1'; npm run verify:workspace; Remove-Item Env:SOLARWISE_TEST_DISPOSABLE`. Stop an existing API first. See VERIFICATION.md for manual tests. Do not run tests with real project data.

### Consistent backup set (local storage)

Stop the API and all other application/storage writers; keep the database running. Ensure `PRIVATE_FILE_ROOT` is correct and outside the web root; on a fresh installation create the empty storage directory first. Use the same Compose project as the application. Ensure `tar` is installed (Linux or Windows tar.exe), Docker Compose is accessible and the destination has free space. Run from the repository root:

```bash
SOLARWISE_BACKUP_WRITERS_STOPPED=1 npm run backup -- /secure/solarwise-backups
```

PowerShell:

```powershell
$env:SOLARWISE_BACKUP_WRITERS_STOPPED='1'
npm run backup -- D:/Secure/SolarWiseBackups
Remove-Item Env:SOLARWISE_BACKUP_WRITERS_STOPPED
```

The script writes a custom-format database dump, a tar.gz archive of private files, listing and SHA-256 manifest to a timestamped directory. Incomplete `.partial` sets are not valid backups. It checks the dump catalog and archive listing, not a full restore. Restrict the destination (Linux permissions / Windows ACL), encrypt at rest and transfer securely off-host. Store `.env` secrets and cluster role configuration separately in a secure vault. Never store secrets in the project ZIP. The script requires the operator to attest writers are stopped; it does not stop services automatically. Resume application services only after the command ends.

**Restore rehearsal:** in a separate isolated PostgreSQL 16 cluster, recreate `sw_runtime` (NOBYPASSRLS) and `sw_auth` (BYPASSRLS) with the original restrictive role attributes, passwords and search_path (`solarwise,public`), and `postgres` database owner. Create an empty target database, not an initialized SolarWise database. Verify manifest digests using `sha256sum` or `Get-FileHash`. Restore `database.dump` with `pg_restore --exit-on-error --single-transaction -U postgres -d <isolated_target> database.dump`; confirm restored role grants, migration history and RLS. Extract `private-files.tar.gz` to an empty private storage root using `tar -xzf private-files.tar.gz -C <isolated_private_root>`; apply 0700 directory/0600 file modes or equivalent Windows ACLs. Point a separate staging API `.env` at the restored database and file root. Validate document hashes, logins, tenant access, sample project histories and material balances. Rehearse before any actual recovery; never overwrite the source database. No automated restore or retention policy is implemented.

### Staging deployment example (Linux)

After all runtime tests pass, set up a dedicated unprivileged `solarwise` user, install Node 22, provision PostgreSQL 16 (private access only), and install Nginx with valid TLS certificates. Copy source to `/srv/solarwise` and build from that root. Store `.env` with restricted permissions; replace all local passwords and tokens (including DB role credentials), set `APP_ORIGIN=https://staging.example.com`, `COOKIE_SECURE=true`, `PORT=3000`, `TRUST_LOOPBACK_PROXY=true`, and the absolute `PRIVATE_FILE_ROOT=/srv/solarwise/private-files`. The trust setting is only for a correctly configured trusted loopback Nginx reverse proxy that overwrites forwarding headers. Keep the API listening on loopback, and do not expose PostgreSQL or Mailpit publicly. Set `SMTP_SECURITY=STARTTLS` and `SMTP_PORT=587` or `SMTP_SECURITY=TLS` and `SMTP_PORT=465`, plus the provider host, verified sender and credentials if required. Plain unauthenticated SMTP is restricted to loopback development. A remote invitation provider is not tested.

Use `deploy/solarwise-api.staging.service` and `deploy/nginx.staging.conf` as **examples**, replacing paths, user, domain and certificate paths. Ensure the service user can read `.env` and write private storage but cannot write code, and never serve `private-files` through Nginx. Install the service unit, run `systemctl daemon-reload` and `systemctl enable --now solarwise-api.staging`, validate Nginx with `nginx -t`, then reload. Verify HTTPS, login, invitation delivery, API readiness, upload/download, backup and isolation using staging data. Use IP access restrictions until a security review is complete. Neither example is a tested production deployment; external monitoring, S3/private object storage, malware scanning, durable email jobs, load testing, dependency lockfile and recovery verification remain prerequisites for commercial launch.

## Phase 9 — Release readiness (v0.9.0)

**Status:** development/staging candidate only. The new optional integrations have not been verified against live services. Do not expose this version on the public internet until the entire verification checklist is completed. The instructions in earlier phase sections are historical; this section supersedes their storage and backup limitations where applicable.

### Upgrade from v0.8.0

1. Stop the API, web writers, and any reminder worker/timer. Preserve `.env`, Compose project name and the existing PostgreSQL volume. Take and verify a backup using the **v0.8.0** backup script (013 is not yet installed), including `private-files` and any configured custom folder. Do not run `docker compose down -v` against real data.
2. Extract the new version into a separate directory, merge the new environment keys from `.env.example`, and keep prior secrets. For the first boot set `FILE_STORAGE_BACKEND=LOCAL`, `UPLOAD_SCAN_MODE=OFF` and `SCHEDULED_EMAIL_ENABLED=false` on loopback staging only. Use the same Compose project/volume, and install dependencies with Node 22 and `npm install`.
3. Verify `001_baseline` through `012_workspace` are present. The fresh initialization script applies 013 automatically; existing installations must apply it exactly once if absent:

```sh
docker compose exec -T postgres psql -U postgres -d solarwise -c 'SELECT version FROM solarwise.schema_migrations ORDER BY version;'
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U postgres -d solarwise -f /solarwise-db/migrations/013_release_readiness.sql
```

4. `npm run build`; start using the existing local development commands or staging service. Existing uploads have `LOCAL` storage metadata and continue using their original file root. Do not move or delete local files to switch storage. Run `npm test` and all integration checks against a separate disposable database (`npm run verify:release` with `SOLARWISE_TEST_DISPOSABLE=1`); never against real records. Create and retain an npm lockfile after successful dependency resolution and review current dependency advisories before deployment.

### Optional S3-compatible private storage

Use a dedicated private bucket. Block public access, enable encryption at rest and versioning, configure tight service identity access only to objects in this dedicated bucket, and require TLS. AWS credentials are supplied via IAM/runtime credential chain or secure environment configuration, not committed to source; the API must never receive bucket administration credentials. Example settings:

```dotenv
FILE_STORAGE_BACKEND=S3
S3_BUCKET=solarwise-private-staging
S3_REGION=us-east-1
# For a compatible non-AWS endpoint only:
# S3_ENDPOINT=https://storage.example.test
# S3_FORCE_PATH_STYLE=true
```

For development, a loopback HTTP S3 endpoint is allowed; production requires HTTPS. Keep the same bucket and local file root throughout the lifetime of references. Do not rotate the bucket name without a verified data migration. New uploads use S3 while older objects remain local. The API validates scope and stored SHA-256 before bytes are returned; it does not publish objects or pre-sign public links. Always test upload/download for PDF, PNG and JPEG, historic local file download, unauthorized cross-tenant file access and missing/corrupt storage before enabling S3. An interrupted DB transaction can leave an orphan object; there is no automatic deletion in this release. Reconcile manually under documented change control, never blindly delete objects.

### Malware scanning

Install a maintained ClamAV `clamd` service and update its signature database. Bind its TCP INSTREAM interface to loopback (or an isolated trusted network, never a public port), e.g. TCP 3310, with `StreamMaxLength` greater than 8 MiB. Configure `UPLOAD_SCAN_MODE=REQUIRED`, `CLAMD_HOST=127.0.0.1`, and `CLAMD_PORT=3310`. Production startup rejects `UPLOAD_SCAN_MODE=OFF` when `NODE_ENV=production`. Validate the scanner with a normal test document, an authorized scanner test fixture such as EICAR in a safe sandbox, and a stopped scanner. A positive detection rejects the upload; a timeout, disconnect or unexpected response fails closed with no upload. Existing files are not automatically rescanned. Do not enable external access before scanning and security tests pass. Scanner transport itself is not encrypted; it must be local or on a trusted isolated service network. The existing 8 MiB per-file and JSON request limits remain; production quotas, orphan reconciliation and deeper file-content parsing remain outstanding.

### Daily reminder email worker

Configure SMTP using the earlier secure TLS settings. On the server set `SCHEDULED_EMAIL_ENABLED=true` only after testing. `REMINDER_LOCAL_HOUR=8` controls the earliest hour in each company's timezone. Each employee must enable **Daily email digest** in their Reminders page. The worker evaluates the same scoped reminder queue and sends a single count-and-link message per company/member/local day. No project names, task details or attachments are sent in the email. Users see details after signing in. A claim is committed before SMTP, so duplicate sends are avoided; a failure/crash after claim can result in a missed digest that day and is not automatically retried. The next day can send again. SMTP acceptance does not guarantee delivery. Run once after building:

```sh
npm run reminders:once
```

For Linux staging, adjust paths, user and Node executable in `deploy/solarwise-reminders.service`, install that file and `deploy/solarwise-reminders.timer` into `/etc/systemd/system/`, then run:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now solarwise-reminders.timer
sudo systemctl list-timers solarwise-reminders.timer
sudo journalctl -u solarwise-reminders.service --no-pager
```

The timer checks every 15 minutes. A Windows Task Scheduler equivalent can run the npm command with working directory set to the project directory, every 15 minutes, without overlapping instances. With the worker disabled or no member opt-in, no emails are sent. Use local Mailpit first. Verify tenant timezones, opt-out, duplicate day prevention, role suspension and SMTP failure.

### Printable reports and handover archive

Project Overview → **Print project report / Save PDF** opens a permission-scoped HTML report. Use the browser Print dialog and Save as PDF. The report uses approved engineering and at most 25 approved reports/500 equipment rows. It is not a certified engineering report. Handover → open an approved version → **Download evidence ZIP** includes a printable HTML report, JSON manifest, commissioning attempt records, and exact versioned approved files plus linked test and final photo evidence, with SHA-256 validation. The package is bounded to 250 files and 64 MiB total; export evidence individually if this limit is reached. At most two archives are generated at a time per API instance. Reports are browser-printed, not server-generated PDFs. ZIP generation is in-memory and is not a background bulk export service.

### Backup and restore with mixed storage

The v0.9 backup script requires migration 013. Stop all API processes, scheduled workers and any other writers. For S3-backed files configure the same bucket/endpoint/region and the AWS CLI with least-privilege read access and any required path-style settings. Ensure the private local root exists even if empty. Run the `npm run backup` procedure from Phase 8, with `SOLARWISE_BACKUP_WRITERS_STOPPED=1`. The backup includes database dump, local file archive, and each READY S3 object downloaded by its recorded key into `s3-objects/`. Every S3 object must match its saved size and SHA-256; missing bytes prevent completion and the set remains `.partial`. The version 2 manifest lists every backup file. Keep the entire completed directory; do not copy only the database/archive. Configure encryption, restricted access and independent offsite retention.

Restore into a separate isolated environment as described in Phase 8. Verify all manifest hashes, restore PostgreSQL and the private local root, then upload the contents of `s3-objects/` preserving each key and content type into a **new private test bucket** (for example `aws s3 sync <backup>/s3-objects s3://<isolated-test-bucket>/` with the correct region and endpoint). Point the test API at that bucket; DB file metadata determines the intended MIME type. Test every storage backend and sample old versions before any live recovery. Do not sync with `--delete` or overwrite the live bucket. AWS CLI setup, backup and restore rehearsal have not been executed here.

### Release gate

Check `RELEASE_CHECKLIST.md`, run all automated tests and full builds, run live PostgreSQL and API suites, validate browser workflows on desktop/mobile, S3 and scanner behavior, actual email delivery, backups/restoration, access controls, and dependency vulnerabilities. Keep the status as a development preview until those checks pass. The Prisma schema remains the historical design mirror; the SQL migrations remain the runtime schema authority.


## Release candidate 1 upgrade (from v0.9.0)

No new SQL migration. Stop application writers, take and verify a backup using your existing release, preserve `.env`, the existing Compose project/volume association, and private file root. Replace source files with RC1 after rehearsing on an isolated copy. Re-run `npm install` (Playwright is a development dependency), then `npm run build`. Restart only after successful verification. Do not run the isolated verifier while the regular API or web server is running; it refuses occupied ports.

Production configuration validation is now enforced when `NODE_ENV=production`: exact non-loopback HTTPS `APP_ORIGIN` (no trailing slash), `COOKIE_SECURE=true`, non-default readiness token of at least 32 characters, separate database usernames and non-default DB passwords of at least 16 characters. Existing required malware scanning remains enforced. This is a startup guard, not a full security audit. Sample credentials remain for loopback development only. See `FINAL_VERIFICATION.md` for the new isolated command and `RELEASE_CHECKLIST.md` for remaining gates.


## RC2 designer layout hotfix (in-place)

Stop the web and API development processes with Ctrl+C. Keep Docker running. Extract the hotfix and apply the PowerShell script from its own directory, pointing `-ProjectPath` at the existing RC2 `solarwise` directory (which may still be named RC1 on disk). It checks source hashes and backs up replaced files under `backups/` before writing. It refuses unrecognized locally modified files. No new migrations or dependencies are needed; RC2 migration 014 remains required for the RC2 project creation feature. Preserve `.env`, existing Docker volumes and uploaded documents. Run `npm test`, then `npm run build`, then restart the web and API using the original `.env` and original trusted browser origin. Use an isolated environment for full verification. See `DESIGNER_GUIDE.md` for rotation, locking, gap and legacy repair behavior.

## RC2 designer zoom and polarity hotfix

This cumulative patch includes the preceding designer layout hotfix. Stop frontend/backend (Ctrl+C); save drafts before stopping. Extract the patch, run `Apply-Designer-Zoom-Polarity-Hotfix.ps1` from the extracted folder with the original project path, then run `npm test` and `npm run build` in the project before restarting both services. No new dependencies, migrations or database changes. Keep your existing .env and frontend address http://127.0.0.1:5173. The installer backs up changed sources and refuses unfamiliar local modifications.

## RC11 — Final verification candidate (not stable)

Upgrade from RC10 using the RC11 source patch. Stop the frontend and API first. Do not change `.env`, reset volumes, or overwrite private files. No new migrations. If RC10 migration 021 has not yet been applied, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-RC10-Database.ps1"` after `docker compose up -d --wait`. The revised updater accepts missing migration 020 when 001–019 are present, backs up the database, and applies 020 and 021 in sequence. It rejects unexpected ledger entries or 021 without 020. Stop on any error; do not manually edit the ledger.

Use Node.js 22 LTS. From the project root, run `npm install` if needed to create or refresh the lockfile, review and retain `package-lock.json`, then run `npm ci`. Run `npx playwright install chromium`. Keep the dev API and web servers stopped while running verification. Run `npm run build` and `npm run audit:database` against the upgraded local database, then `npm run verify:final` to verify in a randomly named, disposable Compose project. The latter requires free ports 3000, 5173, 55435, 11025, 18025 and does not reuse the workspace database or private files. It writes evidence under `test-results/final-*` and returns a failing exit code on a failed stage. An audit failure must be investigated, not automatically fixed with force upgrades. Review `evidence.json` and its logs. Never send `.env`, backups or secrets.

Manual gates remain: populated upgrade rehearsal, actual production TLS/private storage/SMTP/scanner configuration, full database and private-file recovery, desktop/mobile acceptance and representative large-drawing performance, independent security review and release sign-off. Keep the RC label until all gates are met. See RC11_STATUS.md.

## RC11 Designer Enhancements 1 — presentation and routing update (in-place)

Apply only to your verified RC11 working installation, after saving drafts and stopping the API and web servers. Extract the separate `SolarWise_RC11_Designer_Enhancements_1` ZIP. In its extracted folder run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-Designer-Enhancement.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`. The installer checks patch and original file hashes, safely refuses unknown local modifications, and creates a unique backup under `backups/`. The package does not modify npm package manifests or lockfile, local verification fixes, `.env`, database migrations, or uploaded files. **Do not replace your verified RC11 source with the older complete archive or reinstall dependencies for this patch.**

In the project root, use your currently verified Node.js 22 environment. Run `npm test` (221 expected on the original RC11 plus this patch), then `npm run build`. If both pass, start the API and web using the existing configuration. See `DESIGNER_PRESENTATION.md` for manual acceptance, print settings, route editing, limitations and source rollback. After manually checking the changes, stop app processes and rerun `npm run verify:final` to record evidence for the new source fingerprint; the previous evidence applies to the prior source only. This update retains the RC11 package version and does not grant final stable sign-off.

## RC11 — Designer Enhancements 2 (series routes and numbering)

Requires the installed Designer Enhancements 1 update on the locally verified RC11. Stop API and frontend, extract `SolarWise_RC11_Designer_Enhancements_2.zip`, and run from the extracted directory:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-Designer-Enhancement-2.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

The patch validates hashes, backs up source files and leaves the current dependency manifests, lockfile, `.env`, private files, previous compatibility fixes, and database unchanged. No npm installation or migration is required. In the project root run `npm test` (233 tests expected), then `npm run build`. Restart the usual API and frontend terminals. Use a new draft copy and review `DESIGNER_SERIES_GUIDE.md` for route controls, numbering, acceptance checks and rollback limitations. Stop the regular servers before `npm run verify:final`; never run destructive tests against the working database. New route metadata lives in the existing saved layout JSON; legacy drawings remain valid. Previous-version API strict validation cannot accept new custom series route metadata, so retain old published revisions and export enhanced drafts before rolling back.

## RC11 Designer cable routing hotfix (after Enhancements 2)

Install the separate `SolarWise_RC11_Cable_Routing_Hotfix` patch in place using `Apply-Cable-Routing-Hotfix.ps1 -ProjectPath <existing solarwise project directory>`; see `DESIGNER_CABLE_GUIDE.md`. Keep the verified local dependency lockfile and all prior API/browser fixes. Stop running application servers before applying. No migrations or dependency installs. Run `npm test`, `npm run build`, restart, and manually test **Drag cables → Add points** on an editable draft. Use `npm run verify:final` only after acceptance, with the development servers stopped; the verifier creates a disposable database.

## RC11 Designer Enhancements 3 — drawing documentation

After Enhancements 1, 2 and the Cable Routing Hotfix are installed and accepted, apply `SolarWise_RC11_Designer_Enhancements_3` using `Apply-Designer-Enhancement-3.ps1 -ProjectPath <existing solarwise directory>`. Stop the API and frontend before applying, preserve `.env` and the local updated dependency lockfile, and follow `DESIGNER_DOCUMENTATION_GUIDE.md`. No new migration or npm dependency is needed. Optional drawing annotations and branding are stored in the existing layout JSON. Run the unit tests and build, test an editable draft copy, then run isolated final verification with development servers stopped. Do not downgrade revisions carrying new documentation properties without first removing those properties in the current designer.

## RC11 Designer Close-Out — cumulative update

This is the final designer presentation/routing update before the website frontend redesign. See `DESIGNER_CLOSEOUT_GUIDE.md` for the six display modes, individual sheet selection and combined A3/A4 PDF export, automatic project/client/site/system details, optional villa/plot inputs, and acceptance checks. The cumulative installer `Apply-Designer-Closeout.ps1` is applied from the extracted update to the existing RC11 project; it accepts the known earlier designer patch states, preserves locally verified dependency manifests/lockfiles and other fixes, backs up touched files, rejects unknown modifications and rolls back on a patch failure. No migrations or dependencies are changed by this update. Run `npm test`, `npm run build`, manually test existing and draft designs, then run `npm run verify:final` with the development servers stopped. Final manual sign-off remains required.

### UI-01 application shell update (RC11 Designer Close-Out)

Install `SolarWise_RC11_UI01_Application_Shell.zip` with `Apply-UI01.ps1` on the existing verified RC11/Designer Close-Out project. The installer validates checksums, preserves the working lockfile and database, and backs up replaced frontend files. No dependency installation or new migration is required. See [UI01_SHELL_GUIDE.md](UI01_SHELL_GUIDE.md) for exact commands, acceptance checklist, rollback and verification limits. Run `npm test` and `npm run build` before starting development servers; perform `npm run verify:final` after accepting the layout, with both dev servers stopped. The locally corrected Designer props and previous security/integration corrections must remain in place.

### UI-02 dashboard update (after UI-01)

Apply `SolarWise_RC11_UI02_Dashboard_Update.zip` using `Apply-UI02.ps1` in the extracted folder, with `-ProjectPath` set to your existing RC11 project. UI-01 is required. This update changes the dashboard frontend, dashboard query filters and related tests/documentation only; it does not replace the Designer, local security fixes, environment, package manifests or lockfile. No migrations or npm installation are required. See [UI02_DASHBOARD_GUIDE.md](UI02_DASHBOARD_GUIDE.md) for the exact Windows command, acceptance steps, verification limitations and rollback. Run `npm test` (273 expected) and `npm run build`, then restart the existing API/web servers. Stop dev servers before `npm run verify:final`; preserve your live database and its volume.

### UI-03 — Project workspace update (RC11)

Install after UI-02 and the verified Designer Close-Out/prop-type fix. From the extracted UI-03 package, run in Windows PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI03.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

Stop the running API/web first. The script verifies its manifest before making changes and backs up replaced files under `backups`. No migration, dependency update, or `.env` change is necessary. From the original project run `npm test` and `npm run build`. Restart as documented above. Check project overview, equipment links and navigation, then rerun `npm run verify:final` (disposable database). See `UI03_PROJECT_WORKSPACE_GUIDE.md` for details and rollback.

### UI-04: Daily activities, planning and project library
Install UI-03 first. Stop the application servers, extract `SolarWise_RC11_UI04_Activities_Library_Update.zip`, and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI04.ps1" -ProjectPath "<absolute path to solarwise>"` from the extracted package directory. The installer verifies checksums and backs up changed source files. No npm installation, database migration or data reset is needed. At the existing project root run `npm test`, `npm run build`, then restart normally. See `UI04_ACTIVITIES_LIBRARY_GUIDE.md` for the manual acceptance checks. Run the isolated final verification after accepting changes. Preserve the existing package lock and all local security corrections.

## UI-05 — Forms and Data Entry (RC11)

Install after UI-04. Keep your locally verified dependency versions, package lock, Zod/Prisma fixes, Designer and database. Stop API/web terminals. Extract `SolarWise_RC11_UI05_Forms_Update.zip` into Downloads, open its extracted directory and run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI05.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
npm test
npm run build
```

The updater checks the known UI-04 file hashes, backs up changed files, and rolls back an interrupted copy. Do not bypass conflicts or reset the database. No database migration, `npm install`, or `.env` edits are needed. With Docker Desktop running, start `npm run dev:api` and `npm run dev:web` in separate terminals. Use `http://127.0.0.1:5173`. See `UI05_FORMS_GUIDE.md` for manual checks. Stop both dev servers before running `npm run verify:final` (isolated disposable DB), and retain the resulting evidence. Full application build/live testing must pass locally before release.

### UI-06 — Responsive layout and deferred loading update

Requires the working RC11 installation with UI-01 through UI-05. Stop the development API and web processes, extract the update, then in PowerShell 5.1 or later:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI06.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
npm test
npm run build
```

Use the existing Node.js 22 installation and lockfile. No database migration or dependency change. The installer rejects unknown source changes and backs up all replaced files. Restart the application using the existing dev commands and `.env`; test mobile navigation and Designer loading. Refer to `UI06_RESPONSIVENESS_PERFORMANCE_GUIDE.md` for acceptance and troubleshooting. After all changes are accepted, stop the application servers and run `npm run verify:final` with Docker Desktop running. Do not use `docker compose down -v` on the real database.

## UI-06.1 — Site locations and map

Install UI-06 first. Stop API/web and apply `Apply-UI061.ps1 -ProjectPath <existing solarwise directory>` from the extracted UI-06.1 package. From the original project, run `docker compose up -d --wait`, then `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI061-Database.ps1"`. **Migration 022 is required** and the updater backs up the initialized database before applying it. Fresh installations initialize all 22 migrations. Do not delete the volume, edit the ledger, reinstall dependencies or use the historical RC10 migration script on UI-06.1. Run `npm run schema:validate`, `npm test`, `npm run build`; restart the existing dev servers only if successful. See [UI061_SITE_MAP_GUIDE.md](UI061_SITE_MAP_GUIDE.md) for map privacy, Google link handling, provider requirements and manual acceptance. After acceptance, stop both dev servers and run `npm run verify:final` (isolated database). Preserve the local dependency lockfile and previous compatibility corrections.

### UI-06.2 — Safe site deletion and electrical warnings

Install UI-06.1 and complete migration 022 first. Stop both API and frontend dev servers with Ctrl+C, keep Docker Desktop running, and extract `SolarWise_RC11_UI062_Site_Management_Update.zip`. From the extracted package run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI062.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI062-Database.ps1"
npm run schema:validate
npm test
npm run build
npm run audit:database
```

Run each command separately and stop on any error. The installer checks source hashes, backs up changed files and refuses unexpected edits. The database updater requires migrations 001–022, creates and checks a custom-format dump, then applies migration 023 and verifies all 23 ledger entries. Fresh installations initialize 001–023. No dependency or lockfile changes are required. Do not reset the database or remove its volume. See [UI062_SITE_MANAGEMENT_GUIDE.md](UI062_SITE_MANAGEMENT_GUIDE.md). Restart the existing dev servers only after all migration and build commands pass; keep the configured trusted browser origin. Once manual acceptance passes, stop both servers and run `npm run verify:final` to verify the complete updated release in isolated Docker resources.

## Conflict-resolved UI-07 installer (2026-11-20)

This package incorporates the two reviewed local differences from the uploaded conflict report. The Designer retains the existing `clientName` and `systemType` optional string props so its declaration matches the project call site. Browser smoke coverage retains the exact project-name locator, requirement ranking and diagnostic assertions, with the UI-07 client selection, activity-view and sign-in controls. Only the exact reviewed local SHA-256 hashes are newly accepted; other unexpected changes still stop the installer. No database schema or migration changes were made by this correction.

Apply `Apply-UI07.ps1` from the conflict-resolved update folder, then follow the existing database upgrade and verification instructions. The updater backs up changed source files and preserves existing data. A full compilation, live database tests, browser test and Windows PowerShell 5.1 execution are still pending local verification.

## UI-08 — Dashboard and project control center

Install over RC11 UI-07.2.1 using `Apply-UI08.ps1`. See `UI08_CONTROL_CENTER_GUIDE.md` for the command, backup and conflict handling, verification checklist and dashboard usage. No new database migration or dependency is required. Run `npm test`, `npm run build`, and `npm run audit:database` before restarting the existing API and web frontend. Do not reset existing volumes.


## UI-09 — Project overview (after UI-08)

Stop running services and back up the installation and database. Extract the UI-09 update separately; run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI09.ps1" -ProjectPath "<original solarwise folder>"`. The installer recognizes the documented UI-08 JSX fix. No migration or dependency changes. Run `npm test`, `npm run build`, then `npm run audit:database` in the original project folder. Start `npm run dev:api` and `npm run dev:web` in separate terminals only after successful verification. See `UI09_PROJECT_OVERVIEW_GUIDE.md` for acceptance tests and `UI09_VERIFICATION.md` for remaining checks. Never reset the existing database or bypass conflict detection.

## UI-10 equipment and drawing update

Install UI-09 first, then stop API/web and back up existing data. Extract UI-10 and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI10.ps1" -ProjectPath "<original solarwise folder>"`. Run `npm test`, `npm run build`, `npm run audit:database`, then restart the API and web in separate terminals. No migration is added (025 remains required). See `UI10_EQUIPMENT_DRAWING_GUIDE.md` for acceptance steps. On source conflict, send the generated report rather than bypassing checks.

## UI-11 installation — Unified daily site activity (migration 026)

For an existing RC11 UI-10 installation, stop all API/frontend/worker processes and create a verified backup. Extract the UI-11 update ZIP, run `Apply-UI11.ps1 -ProjectPath <existing SolarWise folder>` from the extracted folder using Windows PowerShell. This checks source hashes and backs up changed files. Do not replace the complete project or recreate the database. In the existing project directory run:

```powershell
docker compose up -d --wait
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI11-Database.ps1"
npm run schema:validate
npm test
npm run build
npm run audit:database
```

Run each command separately and stop on any error. The database script checks the existing 25 migration entries, backs up and validates the dump, and applies 026 (nullable same-company/project/site activity link on material requests). For fresh installs the database init script includes it automatically. Keep both source and database backups. If checksum validation blocks the installer, provide its conflict ZIP rather than overwriting modified source. Then start `npm run dev:api` and `npm run dev:web` in separate terminals. See UI11_DAILY_ACTIVITY_GUIDE.md for usage and runtime acceptance checks. No new package dependencies. Existing data is preserved; no automatic approvals or postings are performed.

## UI-11 resolved installer (local weekly report compatibility)
Preserves the seven explicit `AS day` SQL aliases from the uploaded local `apps/api/src/site-operations.ts` and retains the unified `createSiteTask` helper. The installer accepts the exact reviewed local source checksum and its UTF-8 LF/CRLF variants; other unexpected source changes still stop installation. Apply the resolved update using the same UI-11 commands and migration 026. No additional migration is required.

## UI-12 — Smart materials planning

Install the resolved UI-11 update and complete migration 026 first. Stop API/web/worker processes, make a verified backup, and extract the UI-12 update into a new folder. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI12.ps1" -ProjectPath "<existing solarwise folder>"`. The UI-11 backup checksum typo (`SHA266`) is corrected to SHA256; if migration 026 was not applied, apply it using `scripts/Upgrade-UI11-Database.ps1` before launch. UI-12 itself requires no new migration. In the original project run `npm run schema:validate`, `npm test`, `npm run build`, and `npm run audit:database` separately, stopping on errors. Start `npm run dev:api` and `npm run dev:web` in separate terminals. Open Project → Materials → Planning or Inventory & procurement → Planning. See UI12_SMART_MATERIALS_GUIDE.md. Never bypass conflict checks or recreate the database.

## UI-13 — Project scheduling and Gantt chart

Apply the resolved UI-12 update first and verify migration 026 is already installed (the UI-11 upgrade script expects exactly 26 migration files, so complete that upgrade before installing UI-13). Stop the API/web/worker, make a verified backup of your data, and extract `SolarWise_RC11_UI13_Project_Scheduling_Update.zip` into a new folder. In that folder run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI13.ps1" -ProjectPath "<existing solarwise folder>"`. Never bypass a reported source conflict; provide the conflict report for comparison.

In the original project directory run `docker compose up -d --wait`, then `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI13-Database.ps1"`. This requires migrations 001–026 to be applied, validates and hashes a fresh database backup with SHA256, applies `027_task_scheduling.sql` transactionally and checks the ledger contains all 27 migrations. Do not reset or recreate your database. If it fails, stop and keep the backup. Verify migrations separately as administrator using `docker compose exec -T postgres psql -U postgres -d solarwise -At -c "SELECT version FROM solarwise.schema_migrations ORDER BY version;"`.

Run each command separately: `npm run schema:validate`, `npm test`, `npm run build`, `npm run audit:database`. Stop on any error. Then restart `npm run dev:api` and `npm run dev:web` in separate terminals. Open Project → Schedule. See `UI13_PROJECT_SCHEDULE_GUIDE.md` for usage and acceptance checks. Full runtime and installer acceptance are pending; no new dependencies were added.

## UI-13.1 — Gantt drag-and-drop

With UI-13 and migration 027 installed, stop API/web, extract the UI-13.1 update, and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI131.ps1" -ProjectPath "<existing solarwise folder>"`. Run `npm test` and `npm run build` in the original project before restarting. No migration or dependency changes. See UI131_GANTT_DRAG_GUIDE.md for use and acceptance. Never bypass source conflicts.

## UI-13.2 — Gantt direct save

Install over UI-13.1. Stop API/web; extract the update and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI132.ps1" -ProjectPath "<existing solarwise folder>"`. Run `npm test` and `npm run build` from the original project, then restart. No new migrations or dependencies. Migration 027 remains required. Dragging or resizing saves directly; Edit dates remains a manual alternative. See UI132_GANTT_AUTOSAVE_GUIDE.md.

## UI-14 — Automatic panel layout

Stop API and web, back up the project and database, extract the UI-14 update and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI14.ps1" -ProjectPath "<existing solarwise folder>"`. UI-13.2 and migration 027 must already be installed. No new migration or dependencies. Run `npm test`, `npm run build` and `npm run audit:database` separately before restarting. If the installer reports a source conflict, send the generated conflict archive; do not bypass checksum protections. See `UI14_AUTOMATIC_LAYOUT_GUIDE.md` for the actual-scale roof layout workflow, limitations and live acceptance steps.

## UI-15 — DC combiner boxes (core)

Install over UI-14 with migration 027 already applied. Stop API/web/workers and make a verified backup. Extract the UI-15 update to a new folder, run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI15.ps1" -ProjectPath "<existing solarwise folder>"`, then run `npm test`, `npm run build`, and `npm run audit:database` separately from the original project. Stop on errors. No new migration or dependencies. Restart API/web in separate terminals. See `UI15_DC_COMBINER_GUIDE.md` for use, model/material integration, electrical screening limitations and live acceptance. Keep the currently working release backup; older applications do not understand saved combiner layouts. Never bypass a source conflict.


## UI-16 — Single-line diagram designer

Install over UI-15; ensure migration 027 is applied first. Stop API/web/workers and make a verified backup. Extract the UI-16 update, then run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI16.ps1" -ProjectPath "<existing solarwise folder>"`. Source conflicts must be resolved rather than bypassed. In the original project run `docker compose up -d --wait` and `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI16-Database.ps1"`. The upgrade script validates the 27 prerequisite migrations, makes and validates a fresh database backup and hashes it with SHA256, applies migration 028 and verifies the exact ledger. Do not reset the database. Run `npm run schema:validate`, `npm test`, `npm run build`, and `npm run audit:database` separately; stop on errors. Restart the existing API and web workspaces. Open the Visual Designer, select a saved drawing, then Open single-line designer. See UI16_SINGLE_LINE_GUIDE.md. No new dependencies. Source-only rollback after applying the migration requires care: use the verified pre-upgrade backup if a complete rollback is required; never discard new SLD work without reviewing it.

## UI-15.1 — Separate string routing (after UI-16)

Stop API/web and back up your project and database. Extract the update and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI151.ps1" -ProjectPath "<original solarwise folder>"`. Migration 028 from UI-16 must already be applied. No additional migration or npm dependencies. From the original project run `npm test`, `npm run build`, `npm run audit:database`, then restart if successful. See UI151_ROUTED_COMBINER_GUIDE.md for workflow and acceptance.

## UI-17 — Project reporting center

Install over UI-15.1 (which includes UI-16). Stop API/web and workers, and keep a verified backup of the project and database. Extract the update and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI17.ps1" -ProjectPath "<original solarwise folder>"`. The installer verifies each source file, refuses unexpected conflicts and backs up changed files. No new migration or npm dependencies. Migration 028 remains mandatory. From the original folder run `npm run schema:validate`, `npm test`, `npm run build`, and `npm run audit:database` separately; stop on any error. Restart the original API and web workspaces. Open Reports from the left navigation or a project. See UI17_REPORTING_GUIDE.md. Exports contain accessible company data: review before sharing. Source rollback can use the generated source backup since UI-17 changes no database tables.

## UI-18 — Final integration and acceptance

Install over UI-17 using `Apply-UI18.ps1` with `-ProjectPath` pointing to the original folder. Stop API/web/workers, make a verified backup first, keep `.env`, `package-lock.json`, database volume and private files. No new migrations or dependency versions. Run `docker compose up -d --wait`, `npm run verify:migrations`, `npm run verify:source`, `npm run schema:validate`, `npm test`, `npm run build`, `npm run audit:database` separately. All 28 migrations must already be applied. `verify:migrations` is read-only. See [UI18_RELEASE_GUIDE.md](UI18_RELEASE_GUIDE.md) for testing, remaining feature gaps, backup/restore and isolated release evidence. Stop the live dev servers before `npm run verify:final`; never execute integration tests against the real database. Source backups are in `backups/ui18-source-*`. RC11 is not stable until the automated and manual acceptance gates pass.


### UI-18 resolved installer (local package.json conflict)
For the installation using Playwright 1.65.1, use the resolved UI-18 archive. Existing dependencies and local lockfile are preserved. Run `npm ls playwright --depth=0` to inspect the installed version and `npm run verify:source`, `npm run verify:migrations`, `npm run schema:validate`, `npm test`, `npm run build`, `npm run audit:database` before proceeding to `npm run verify:final`. No new migration is introduced.
