# UI-18 — final integration and acceptance

Baseline: RC11 / UI-17 (including UI-15.1). Release candidate only, not production sign-off. No migration 029, no dependency changes, no data reset. The root package remains 1.0.0-rc.11 pending acceptance.

## What's in this increment
- Readiness now requires the SLD table and columns from migration 028.
- Drafts referenced by saved SLDs are labeled and excluded from destructive bulk cleanup. Single-delete API and bulk API check the dependency before mutation; the existing restrictive database foreign key remains authoritative. Archive instead. Saving an SLD updates the local source protection flag. Other linked records may still prevent deletion.
- Report HTML memoized so changing unrelated UI state does not regenerate potentially large reports.
- `npm run verify:source` checks parser errors and duplicate JSX attributes. `npm run verify:migrations` checks the exact ordered ledger on the original Compose DB, without writing. `npm run verify:final` includes a syntax gate, Prisma validation, full compilation, dependency audit and isolated verification. Isolated database restore now compares eight representative table counts including SLDs, materials and activities. Counts are not proof of full restoration.
- Added disposable live SLD tests for persistence, cross-company access, stale version, invalid topology, protected source and unchanged solar layout. Existing integration suites cover activity transaction/replay, materials, scheduling, designer and equipment. New live checks remain unexecuted in the packaging environment.

## Existing installation (Windows PowerShell 5.1)
Stop API, web and workers. Keep the original Compose data and private files. Create and verify a full backup using the original project and its existing configuration before applying changes (see INSTALLATION.md backup section). From the extracted update: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI18.ps1" -ProjectPath "<original solarwise folder>"`. Do not install a new database or overwrite the original folder with the complete-project archive. The installer refuses unknown file contents and backs up replaced source, with rollback on copy failure. It changes package scripts only, not dependency versions or the lockfile. Do not force conflicts; send the conflict ZIP after reviewing it for private information.

From the original project run separately and stop on failure:

```powershell
docker compose up -d --wait
npm run verify:migrations
npm run verify:source
npm run schema:validate
npm test
npm run build
npm run audit:database
```

The migration check must report all 28. If migration 028 alone is missing, check that 001–027 are applied and use the existing `scripts/Upgrade-UI16-Database.ps1` (backup-first). If earlier migrations are missing, stop and consult their corresponding upgrade instructions. Do not edit the migration ledger manually. Start API and web using `npm run dev:api` and `npm run dev:web` in separate terminals once the checks pass.

## Acceptance checklist
Use a disposable test company and project or a restored disposable copy. Do not delete or change production project records merely to test the application. Record date, tester, observed results and evidence for each item. Mark pass only for observed behavior.

| Gate | Acceptance test | Required result |
|---|---|---|
| Dashboard | Combined filters, saved presets, project map, comparison, Excel export | Matching scoped records; no cross-company information |
| Overview | Current design, equipment revision, progress, quick actions | Display matches current recorded design and actual observations; names not UUIDs where mapped |
| Equipment and drawings | Revision correction, repeated request, archive, bulk cleanup | No duplicate correction draft; references protected; current design unchanged until selected |
| Daily reporting | Single activity with progress, photo, next task and material request; retry | Same activity links to timeline/library/materials/tasks; no duplicate records; approvals separated |
| Materials | Partial delivery, no BOQ, design change, stock transfer | Accurate planned vs approved vs delivered amounts; no automatic approval or buying |
| Gantt | Place, move, resize bars, refresh, reject invalid dependency and stale edit | Autosaved valid dates; no confirmation panel; invalid updates preserve existing dates/status |
| Roof layout | Calibrated irregular roof, obstacles, setbacks, portrait/landscape | Proposed layout is editable, valid under entered geometric constraints; existing wired drawing is not overwritten |
| String/combiner | Direct, combined and routed connections, save/reopen, occupied PV input | Separate routes stay separate; current sums validated by MPPT; invalid port reuse rejected |
| SLD | Save two revisions; change source; attempt to delete referenced draft | History unchanged, stale source flagged, referenced draft protected from delete |
| Reports | Preview daily photos and export Excel/HTML/PDF, SLD SVG, approved handover ZIP | Values match underlying records; restrictions and omissions disclosed |
| Security | Two companies, restricted project access, direct API requests, stale tab | No unauthorized access or mutation; tenant-specific preferences |
| Performance | Test representative large drawings, dashboard filters, photo report and mobile view | Capture actual timings, browser errors and usability issues; agree target before signing off |
| Backup/restore | Restore private files and DB to disposable environment | Validate hashes, ledger, counts and representative record/file contents; inspect project workflows |
| Production deployment | Staging TLS, scoped storage, scanners, SMTP, credentials, isolated workers | Independent deployment/security review and approval |

## Isolated automated acceptance
Stop development servers on ports 3000 and 5173. Leave Docker Desktop running; keep the real data volume. On the original checkout, retain the reviewed `package-lock.json` and installed dependencies. If missing on a fresh checkout, run npm install once, review the lockfile, then npm ci. Install Playwright Chromium (`npx playwright install chromium`). Run `npm run verify:final`. This runner records unit, syntax, schema, build, audit and isolated database/browser logs to `test-results/final-*/evidence.json`. It creates a randomly named disposable Docker project, uses separate test credentials and ports, and removes only that project's volumes. Do not run the individual write-heavy integration suites against the original database. Stop on any failure; review logs before retrying. Running this gate needs network access for audit/dependency retrieval and Docker images.

The runner does not mark stable release: `AUTOMATED_GATES_PASSED_MANUAL_SIGNOFF_PENDING` is the highest automated state. Record manual acceptance and independent security review separately. If a disposable port is occupied, stop only the conflicting dev listener or identify the process; never reset the original data volume.

## Known follow-ups (not silently marked complete)
- Excel equipment import, verified AI-assisted datasheet extraction, dedicated drawing thumbnails.
- Supplier quotation comparison, supplier-confirmed delivery schedules, direct cross-project transfers.
- Reusable task schedule templates, custom site-task dependency graph, dependency cascade.
- Independent editable routed output cable lengths/routing, reusable combiner templates, combiner observation quantities.
- Automated protection sizing, standards-certified symbol library, manual edit reconciliation between SLD source versions and multi-sheet PDF.
- Saved reporting templates, server-rendered paginated PDF, combined engineering drawing packages.
- Individual panel-to-panel cable break workflow requested earlier remains a separate enhancement; existing whole-string dissolve and detach behavior is unchanged.
- The mounting calculator and other previously deferred modules are excluded.

Always independently verify electrical ratings, manufacturer requirements and applicable engineering standards. Software validation is not a certification.


## Resolved installer for existing installation
This tailored package preserves the Playwright 1.65.1 pin verified in the supplied local package.json and adds only the UI-18 verification scripts. The existing local package-lock.json is not shipped or changed. Confirm it matches the dependency manifest before acceptance testing. The pinned version and browser binaries have not been verified in a live environment here. Do not use this package to downgrade or replace a different dependency configuration.
