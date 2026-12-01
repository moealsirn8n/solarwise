# UI-02 — Dashboard and project filters

## Scope
This incremental update builds on the installed UI-01 shell. The dashboard is the central portfolio view, with a compact metric strip, a server-filtered project list and priority requirement shortcuts. It keeps the existing database schema, design revisions, business rules, tenant/project membership checks and user permissions. No new dependencies.

- Table or Cards view: switch directly above the project list. The display preference alone is saved in the browser; no tenant names, search terms, project data or filters are stored by this preference.
- Project filters: project/name/reference, client name (case-insensitive substring), status, application, system type, current stage (case-insensitive title substring or exact code), area (case-insensitive exact name), location (site/address substring). The equipment/capacity section contains inverter manufacturer, model, type and individual kW; panel manufacturer/model/wattage; minimum/maximum AC and DC capacity. Equipment/site filters remain subject to their existing read permissions. The API filters all accessible rows, not just the loaded page. Apply or clear filters; each applied chip can be removed separately.
- Current stage means the first incomplete workflow stage by configured sort order (not necessarily an active site installation). Completed/cancelled projects display no current stage. Customized stage names and codes are supported; no invented universal workflow stage.
- Capacity context: the project list displays the current project design, or the engineering-approved/latest active saved design if none is designated. Approved aggregate kWp/kW metrics remain based on approved designs only. These can differ; do not confuse verified workflow task percentage with installed module percentage. Missing values display a dash rather than an invented zero.
- Project rows show reference, name, client, status, current stage, site/address, inverter/module models and quantities, AC/DC capacities, verified workflow progress and target date. Site/equipment visibility follows existing capabilities. Open a project from either view. CSV export contains only loaded records; use Load 25 more to request additional pages.
- Requirements: urgency, overdue work, material requests, tasks, verification, approvals and issues. Clicking a count opens the matching open requirements. The backend keeps its priority ordering and existing permission checks. Location view retains the schematic coordinate plot and external map links for sites with coordinates.

## Install in place (Windows PowerShell)
1. Stop API and frontend (Ctrl+C in both terminals). Keep Docker Desktop running.
2. Extract `SolarWise_RC11_UI02_Dashboard_Update.zip`. Open PowerShell in the extracted `SolarWise_RC11_UI02_Dashboard_Update` folder.
3. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI02.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`.
4. The installer requires the UI-01 shell and RC11, checks original and payload hashes, backs up changed files and rolls back if copying fails. If a source conflict is reported, stop and send the message. Do not overwrite local modifications.
5. Return to the existing project directory and run `npm test` (273 tests) and `npm run build`. Stop if any command fails. No npm install, migration, database reset or .env changes are needed.
6. Run `docker compose up -d --wait`, start `npm run dev:api` and `npm run dev:web` in separate terminals. Open http://127.0.0.1:5173.

## Acceptance checklist
- Check aggregate counts, capacity units and selected revision information against known projects. Confirm projects without designs or coordinates display correctly.
- Filter by area, location, inverter type/size, panel model, capacity, client and custom workflow stage. Verify combined filters and removable chips; clear filters. Check an existing restricted-role account if available.
- Switch Table/Cards; load additional records; open a project. Verify CSV contains only loaded filtered records, including client/stage.
- Open urgent requirements, overdue tasks and pending materials from their counters. Verify priority and deep links remain correct. Check Locations and external map link behavior.
- Test narrow widths, wide tables (scroll inside the panel), and Designer navigation. Existing Designer files are not replaced.
- When accepted, stop development servers and run `npm run verify:final`. The isolated verifier uses a disposable database. Never run integration tests directly against the live database, and never delete its volume.

## Verification performed in implementation environment
- 273/273 Node unit tests passed (267 existing + six new).
- New presentation helpers passed standalone strict TypeScript checks. The changed dashboard TSX and backend TS were syntax-transpiled. These checks are not a full workspace typecheck.
- Chromium mock-data harness exercised table/cards, 25-row pagination, client/stage filters, filter chip removal, advanced filter expansion, requirements and locations, project-opening callback, and viewport widths 320–1440px. The harness uses the locally available React 16 plus a test-only hook/fragment adapter, not the app's React 18 runtime. It is not packaged. Screenshots show illustrative records, not real customer data.
- Additional assertions in the existing live dashboard integration suite are included for client/stage filters, nonmatching clients/stages and cross-company/project isolation. Live SQL/React testing and the full build still require the user's locally installed dependencies and Docker. No production certification claimed.

## Rollback
Stop application servers and restore the original files from the exact backup location printed by Apply-UI02.ps1. Remove `apps/web/src/dashboard-view.ts`, `tests/ui02-dashboard.test.mjs` and `UI02_DASHBOARD_GUIDE.md` if newly added. Rebuild; no database rollback or dependency changes are required. Preserve the original data volume.

Next: UI-03 project workspace (overview and technical information, grouped navigation, equipment previews). No planned new Designer functionality.
