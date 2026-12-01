# UI-04 — Activities, planning and project library

This patch applies to the RC11 installation with UI-03 already installed. It does not touch API source, package manifests, your lockfile, .env, database, private files or existing design layouts.

## Project daily activities
- Open a project → Daily Activities. Log date, optional time, title, category, site and work description. After saving, add photos/documents to the selected record. Existing global and project-scoped activities are the same records; no data is duplicated.
- Timeline, Table, Photos, Weekly and Calendar views use the same loaded records. Date/site/archive filters are server-backed. Search, category and calendar counts are limited to loaded records; use Load more to expand results. Clicking a calendar date applies a date filter.
- Photo evidence loads on request or as photo cards approach the viewport. Each file is served through the existing permission-checked private file route. Up to ten files can be selected per activity batch (8 MiB per file); each is uploaded individually. If a batch fails partway, already uploaded files remain, and the message reports how many succeeded. Select only remaining files for retry.
- The existing daily reports and planning section is retained, including its five historic report views. Legacy report activity entries link back to this section; original report attachments stay in the report.
- Next steps shows open loaded site tasks, workflow tasks and material requests awaiting delivery. A material request is not an installation record; task and stock state remain independent. The lists are bounded, not complete totals. Open the source page for full records. Refresh reloads the planning previews.

## Project library
- Documents: date/category/equipment filters, optional date grouping, search loaded records, file links, version history, upload, and existing submit/approve/reject workflow.
- Photos: category/date filters and a date-grouped gallery, using the existing private file route.
- Activity evidence: reuses the real activity records, read-only, for reviewing attachments (including entries without evidence until their attachments load).
- Equipment files: images and datasheets associated with the recorded equipment revision, without duplicating them into the project library.
- Missing permissions suppress relevant tabs or write actions; existing API authorization and company isolation remain authoritative.

## Installation and verification
1. Stop API and frontend. Run Apply-UI04.ps1 from the extracted update folder, pointing at the original `solarwise` directory. It verifies SHA-256 checksums and backs up changed files before copying; it fails on incompatible local source and rolls back on copy errors. Keep the backup.
2. At the project root, run `npm test` (285 expected in this source baseline), then `npm run build`.
3. Start API and frontend normally, open an existing project or a disposable test project, and verify: create/edit/archive an activity; add photo evidence after save; change views; apply/clear filters and load another page; inspect next steps; view existing report history; open library versions; preview project photos and catalog attachments. Verify permission-limited users only see permitted files and actions.
4. Before production release, run `npm run verify:final` with both app servers stopped and Docker running. Do not reset the working database.

Verification in authoring environment: 285/285 unit tests passed; changed TypeScript sources passed transpilation, and the new pure model passed strict type checking. Full workspace compilation and live integration cannot be certified here because project npm dependencies are unavailable. No new migration.
