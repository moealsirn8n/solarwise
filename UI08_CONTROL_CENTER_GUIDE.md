# SolarWise UI-08 — Project control center

Source baseline: SolarWise RC11 UI-07.2.1. This is the first increment of Phase 1 (UI-08, UI-09, UI-10). It is a source-only update; existing data, equipment revision history, dependencies and database migration 025 are unchanged.

## Install on an existing RC11 UI-07.2.1 project (Windows PowerShell 5.1)

1. Stop the API, web frontend and background workers. Back up the project/database using your existing verified backup process. Keep the original `.env` and Docker volumes.
2. Extract `SolarWise_RC11_UI08_Control_Center_Update.zip` to a new directory and open PowerShell there.
3. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI08.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`. Adjust the path only if yours is different. The update verifies checksums before copying, backs up changed source files, refuses unexpected source differences and rolls back attempted copies on error. If a conflict ZIP is generated, inspect/merge it before retrying; do not bypass the checksum check.
4. `cd "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`
5. Run `npm test`, `npm run build`, and (with existing database services running) `npm run audit:database` separately; stop on errors. No migration or new dependency is introduced by this increment. Dependencies from RC11 must already be installed.
6. Restart with `npm run dev:api` and `npm run dev:web` in separate terminals. Refresh the browser.

## User guide

- **Customize dashboard**: choose portfolio metrics, action center, upcoming deadlines project list and an optional overview map (off by default). Selections are stored in the current browser for the current company membership (not synchronized across devices). Map/table/card views remain available via the dashboard controls.
- **Project filters**: apply the existing location, equipment, capacity and stage filters plus minimum/maximum verified workflow progress. Progress is weighted task verification, not installed panel count. Projects with no measurable progress are excluded when a progress bound is supplied.
- **Saved filters**: enter a name and save the currently applied filters. Choose a saved filter and click Apply saved filter. Save an existing name to replace it or Remove saved filter to remove that preset. Up to 20 per company/member in the local browser. Permission-restricted criteria are dropped at application time and server checks remain authoritative.
- **Metrics**: selected design DC/AC totals (current project design preferred, otherwise the chosen saved active revision) are separate from approved totals. Cancelled projects are excluded from selected design totals. Missing values are not shown as zero.
- **Action center**: counts and drilldowns continue to use the existing requirement queue. Outstanding material requests are not a complete materials shortage analysis; that is part of UI-12.
- **Upcoming deadlines**: shows up to five open accessible requirements due in the next seven days, prioritized by urgency using the existing queue; click View all upcoming to see the full queue.
- **Compare projects**: select up to four loaded projects using checkboxes in the table or cards. Compare status, system, stage, capacity, equipment, sites, verified workflow and target date as permissions allow. Load additional project pages to compare records beyond the initial 25. Selection resets on filter/view changes.
- **Locations**: all existing dashboard filters apply to site markers. Color markers by project status, workflow stage, system type, or selected DC capacity; the capacity bands are fixed at <20, 20 to <100, and >=100 kWp, plus unknown. Street tiles remain opt-in. Existing map clustering and site pagination remain unchanged.
- **Export all filtered (Excel)**: downloads a real `.xlsx` for the filtered Overview or Requirements view, fetching successive server pages. Numeric capacities and progress are numeric cells; text is literal, not formula cells. Existing loaded-row CSV remains available. The export stops rather than silently truncates after 100,000 rows, on duplicate IDs or cancellation by changing the view/filters. Data are read from live pages rather than a transactional snapshot; avoid editing the portfolio during export. Locations are included in project rows when permitted, not as a separate site workbook.

## Local acceptance checklist

- Apply progress bounds, filter by site/area, inverter or capacity; verify all three dashboard views agree. Clear filters.
- Save/apply/delete presets; reload and check preferences survive; switch company/member and confirm separation.
- Compare Falcon City and ZamZam in table and card views; verify capacities and equipment; select beyond the first project page if available.
- Switch map marker color modes; confirm no new external map requests until street maps are enabled.
- Check action-center count drilldowns and upcoming deadlines against the existing queue.
- Export a filtered portfolio with >25 projects to Excel and verify all matching rows (or check against the filtered total). Check requirements export too.
- Check non-engineering and non-site roles; direct API requests with restricted filters must still be rejected.
- Verify equipment cleanup and current project designs remain unchanged.

## Verification scope

334 unit/static tests passed (9 new UI-08 tests); changed TypeScript files passed syntax transpilation; pure helpers passed strict TypeScript checking; generated XLSX opened successfully through openpyxl with numeric cells and literal formula-like text. Full application build was attempted but could not complete because installed workspace dependencies are missing in the build environment. Docker/live SQL, browser and actual Windows PowerShell execution have not been verified here. No deployment or live database changes were performed.

Next separate increment: UI-09 project overview, followed by UI-10 equipment and saved drawing management. Mounting calculator remains deferred; UI-15 DC combiner boxes will precede UI-16 SLD.
