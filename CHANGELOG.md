## 1.0.0-rc.12 — Engineering approval

- BUG-01. Both entry paths evaluate the same frozen string and equipment records before final approval, with separate Imp and Isc checks for each inverter tracker.
- BUG-02. Final approval records the reviewer’s temperature and equipment sources with calculated voltages, or the exact independently approved project calculation. Drafts and historical approvals are preserved.
- Database migrations remain 001–028. Dependencies and runtime requirements remain compatible with RC11.

| RC12 file changes | Files |
|---|---|
| Added | `apps/api/src/approval-checks.ts`, `tests/rc12-approval.test.mjs` |
| Modified API and web | `apps/api/src/engineering.ts`, `apps/api/src/designer-rules.ts`, `apps/web/src/designer-rules.ts`, `apps/web/src/engineering.tsx`, `apps/web/src/projects.tsx` |
| Modified regression fixtures | `tests/phase3.integration.mjs`, `tests/designer.integration.mjs`, `tests/dashboard.integration.mjs`, `tests/commissioning.integration.mjs`, `tests/ui152-designer-usability.test.mjs` |
| Modified release metadata | Root and both workspace `package.json` files, `package-lock.json` |
| Modified documentation and decisions | `README.md`, `INSTALLATION.md`, `CHANGELOG.md`, `SolarWise-Project-Audit-and-Roadmap.html` |
| Removed | None |

## RC11 UI-15.2.2 — Designer control rendering isolation

- Render the single-line, DC combiner and roof planner tools in three permanent, uniquely keyed host containers. Preserve the previous revision-scoped component keys; camera and toolbar state updates do not create additional controls.
- Add a real Visual Designer browser fixture and regression for repetitive canvas wheel zoom, middle-button panning, toolbar controls, installation mode and revision changes, using an in-memory read-only API. Include the regression in final browser acceptance.
- Source-only update; no changes to drawing data, schemas or dependencies. Stop and restart the web server and reload the browser instead of applying through hot-module replacement to an already duplicated DOM.

## RC11 UI-15.2.1 — Duplicate Designer controls hotfix

- Namespace React sibling keys for single-line, combiner and roof layout controls; avoid duplicate combiner sections during camera rerenders on saved drawings.
- Add regression coverage for unique stable keys and single component declarations. No migrations, dependencies or drawing-data changes.

## RC11 UI-14.1 / UI-15.2 — Designer usability (after UI-18)

- Basic combiner configuration defaults to connection-only editing; grouped missing-specification warnings retain approval gating and all known rating checks.
- Automatic rectangle scale, roof centering, uniform and mixed orientation proposals, live preview, obstacle move/resize, dimension labels and middle-button pan in both Designer canvases.
- Keep existing saved data and migrated schema; include corrected browser acceptance test, no dependency or migration changes. Re-acceptance required.

## RC11 UI-15.1 — Separate string routing (on UI-16)

- Adjustable input/output pairs with a separate inverter MPPT/PV destination per connected string; existing combined mode preserved.
- Duplicate port and input protection; individual circuit limits and aggregate MPPT validation; separate output wiring and SLD channel generation.
- No database migration or dependency changes.

## RC11 UI-16 — Editable single-line diagram (core)

- Server-generated string, combiner and inverter topology using saved equipment snapshots. Source DC connectivity remains authoritative.
- Editable placement, route bends, cable labels, manual protection/AC symbols, title block, SVG and browser PDF printing.
- Independent append-only SLD revisions, project-scoped permission checks, forced tenant RLS, source-version protection and historical export.
- Migration 028 adds the SLD journal. No dependency changes. Full build and live acceptance remain pending.

## RC11 UI-07.2.1 — Archived equipment cleanup

- Permit unused archived equipment revisions above the active revision number to be deleted individually or through bulk cleanup.
- Protect active revisions in a multi-revision model, the newest fallback when all are archived, and every referenced record. Preserve explicit single unused model removal.
- Align frontend and API eligibility; no new migration or dependencies. No automatic deletion.
- 325 unit/static tests passed. Full build, Windows installer and live database verification pending.

## RC11 UI-07.2 — Equipment and saved drawing cleanup

- Current project and active draft equipment usage overview; collapsed historical revisions.
- Transactional cleanup of older unused revisions, excluding latest and active specifications.
- Archived drawings hidden by default and after removal; guarded permanent draft deletion with migration 025 and audit history.
- No automatic data removal, no dependency changes.
- 322 unit/static tests passed; live acceptance pending.

## 1.0.0-rc.10 — Production Readiness

## RC11 / UI-07.1 — Equipment management
- Group catalog rows by exact category, manufacturer and model; show latest active revision, history and project usage.
- Do not save duplicate identical specifications; restrict edits to the latest active revision. Explicitly revalidate drafts or copy immutable drawings into corrected drafts.
- Guard unused equipment deletion using tenant scope, foreign keys, saved layouts and audit history. Migration 024 includes no automatic deletion or replacement.
- Added unit/static and disposable live regression tests. No new dependencies. Live verification remains required.

## RC11 / UI-07 — Consolidated release candidate
- Consolidated all official RC11 Browser, Designer and UI-01 through UI-06.2 updates; retained dependency versions.
- Aligned browser smoke selectors to current project and activities UI; added disposable site CRUD / map / deletion regression test.
- Added backup-first upgrade covering migrations 022–023 and updated installation guidance.
- Stable release remains pending full automated and manual verification.


- Optional serial and warranty register fields, including nullable serial numbers with preserved uniqueness when supplied. Additive migration 021.
- Read-only database role/RLS and schema audit; extended readiness checks and isolated-runner integration.
- Standalone backup manifest integrity verification, optional archive catalog checks and updated release checklist.
- Added optional-field live checks and backup integrity tests. No new dependencies or automatic mounting estimation.

## 1.0.0-rc.9 — Commissioning & Handover

- Explicit string operating current and optional Isc tests for new commissioning packages; result counters, filters and CSV.
- Approved-revision equipment serial/warranty CRUD with reversible archival, quantity and duplicate guards, scoped access and audit.
- Approved handover snapshots retain serial/warranty records and as-built reference; richer test report. Migration 020; no new dependencies or mounting estimation.

## 1.0.0-rc.8 — Site Operations

- Site-filtered operations workspace, independent field tasks with versioned CRUD and append-only events, dashboard links, same-site activity evidence, issue site/due-date/assignee, outstanding materials and weekly CSV reporting.
- Migration 019, readiness checks, backup-first upgrade and disposable RC8 tests. Existing designer, procurement and inspection lifecycle retained. No new dependencies or automatic mounting estimation.

## 1.0.0-rc.7

- Current visual project design drives technical summary, grouped equipment requirements and panel/structure/inverter/string installation observations.
- Visual installation view, same-site daily activity linkage, paginated event history and original/as-built designation/comparison.
- Explicit reviewed material requests with saved revision provenance; posted project and direct-site receipt totals remain separate. No automatic mounting calculation or automated purchasing.
- Migration 018, upgrade backup script and 11 local tests; additional disposable integration suite.

## 1.0.0-rc.6

- Private roof drawing image, two-point calibration, true-size footprint and panel-outline overlay, ruler, map navigation.
- Optional saved design cell temperatures, Voc/Vmp correction and approval-visible warnings.
- Versioned JSON templates, structure clipboard, optional edge alignment and configurable movement snap.
- A3/A4 landscape browser print title block.
- Corrected RC5 retained; no material estimation, new database migration or dependency.

## RC5 corrective hotfix — string clarity and global activities navigation

- Correct missing permission-aware global activity menu entry.
- Add numbered negative-to-positive string paths, arrows, order list and draggable string cards with protected PV targets.
- Show unavailable physical dimension reasons, explicit legacy initialization and context-specific right-click actions.
- No new migration, no RC6 scope.

# RC5 — Global activities and engineering dimensions

- Add globally accessible individual activities with optional site linkage and reversible archive. Existing reports remain intact and are projected into the global activity list.
- Add company-private activity and equipment attachments, primary card images and PDF datasheets.
- Add optional decimal physical panel dimensions, structure-specific physical spacing and allowances, separate visual gaps, dimension annotations and panel model replacement.
- Add orthogonal routing, labels, draggable manual bends, layer visibility, context menu, optional snap and opt-in draft autosave.
- Add STC and optional cold Voc estimates for active string.
- Add migration 017, safe upgrade script, 10 unit/static tests and disposable integration suite. No mounting estimation. Roof-plan calibration and larger CAD productivity tools remain planned for RC6.

# RC4 — Equipment and project design management

- Equipment View/Edit/Archive/Restore, search and category filters. Editing creates a corrected revision and archives the prior record; existing references are retained.
- Visual designer automatically opens the designated current design or a previous saved visual revision and fits its contents.
- Publish a working project design separately from engineering approval; rename, duplicate, archive and restore revisions.
- Collapsible, independently scrolling designer sidebars and compact revision/save header.
- Correct inverter equipment in a draft without rebuilding strings; reject invalid PV input changes.
- Additive migrations 015–016, backup-assisted database updater. 137 unit/static tests passed; live checks pending.

# RC3 — Enhanced Visual Designer

- Quick drag-to-connect preview, easy multi-selection and keyboard shortcuts.
- Zigzag and equal-string splitting, safe automatic PV input assignment, live MPPT and string highlighting.
- Structure duplication, alignment/distribution, edge row/column expansion or removal, fullscreen and canvas selection toolbar.
- Previous drawing format, geometry checks and all 14 migrations preserved. 131 tests passed; full build and runtime testing pending.

# RC2 designer layout hotfix

- Rotate selected structures with all attached panels; rotate a multi-panel selection as one group.
- Separate panel orientation / reflow tool, configurable panel gap, collision detection on editing and API save, rotated grid placement and safe duplicates.
- Persist the optional structure lock and minimum panel gap in existing layout JSON. No SQL migration, dependency or configuration change.
- Fit existing structure boundaries to existing panels or rearrange older layouts; manual cable waypoints remain fixed and should be reviewed after movement.
- 112 local static/unit tests pass; full workspace build and live browser/API verification remain pending.

# RC2 — project creation and registration usability

- Included both RC1 compilation fixes.
- Password creation policy 6–128 characters for registration and new invitees; Argon2id and origin/rate-limit checks unchanged. Existing passwords are untouched.
- Show/hide password, browser validation and structured backend field errors.
- Create a client and optional contact inside the project form, atomically within the existing tenant transaction. Existing-client flow remains available.
- Company-scoped automatic references from configured prefix and minimum digit width; manual overrides remain available. Existing reference codes unchanged.
- Default on-grid; default site name to project name; optional address, area and dates. Blank address stored as empty text to retain the original non-null schema.
- Additive migration 014; migrations 001–013 unchanged; updated isolated acceptance suite.

# Release candidate changes — 1.0.0-rc.1

- Preserve every v0.9.0 business module and all 13 migrations.
- JSON web requests assert the original company and member, rejecting stale tabs before business operations or replay. Legacy clients and file links still use server-side session/RLS scope.
- Handle network errors and non-JSON proxy failures; protect unsaved designer work on sign-out; improve narrow layouts and keyboard focus.
- Reject unsafe production bootstrap settings.
- Isolate release verification in random Compose project and temporary file root; add Chromium smoke and CI workflow.
- Updated installation and final verification instructions. Runtime validation remains pending.

## v0.9.0 — Release readiness

- Added migration 013, mixed local/S3 storage, ClamAV scan adapter, member opt-in email digests and scheduled worker.
- Added permission-scoped printable summaries and approved handover archives with historical evidence and commission tests.
- Backup format 2 includes integrity-checked S3 objects. Updated install and release guides, CI and tests.
- No runtime certification: dependency installation and live integrations still pending.

# v0.8.0 — Workspace and readiness

- Add project-scoped search, live in-app reminders with per-member read state, loaded-row CSV export.
- Add migration 012, local backup utility, SMTP TLS options, staging deployment examples, and verification coverage.
- Preserve earlier migrations and business modules; no production certification.

# v0.6.0 — Timeline & commissioning

- Add chronological, weekly, calendar, photo-card and table timeline views.
- Implement commissioning packages, per-string/MPPT/inverter tests, attempt history and review.
- Add authority approval register, snag list, handover checklist and immutable approval manifest.
- Implement fail-closed stage gates and project closure.
- Add migration 010; preserve migrations 001–009. Update installation and verification guides.
- 64 static/unit tests pass; full runtime verification pending.

# v0.4.1 — Direct procurement and system types

- Site material requests linked to purchase order lines with partial deliveries and over-order safeguards.
- Optional warehouse workflow; direct delivery creates an internal per-site quantity ledger automatically.
- Standard on-grid designs exclude battery equipment; hybrid/off-grid retain optional storage.
- Migration 008, updated install guide, added tests.

# v0.3.0 — Phase 3: Solar Engineering & Inspections

- Add catalog creation and listing for panels, inverters, batteries, mounting and other items; immutable catalog revisions.
- Add whole-design draft editing, review transitions, equipment snapshots, per-inverter MPPT/string records, cable routes, optimizer summaries and derived nameplate capacities.
- Add roof/electrical inspection drafts, submission, return, verification and supersession.
- Add technical requirement tasks to non-finalized workflow stages and standard inspection/design completion gates.
- Add project engineering/inspection tabs, technical overview and equipment catalog page.
- Add forward migration 005, standalone rule tests, live API test script, CI and updated installation guide. Preserve migrations 001–004.
- No file uploads, electrical compliance calculation, dashboard, or Solar Designer integration in this increment.
- Runtime compilation and database testing remain pending.

# Changelog

## 0.1.1 — Phase 1 validation increment
- Preserve database migrations and original designs.
- Fix web FormData typing, readiness and local database startup checks, idempotency scope and invitation account switch UI.
- Expand live authentication, invite and suspension tests; explicit disposable opt-in.
- Add repeatable verification runner, CI workflow, installation and acceptance documentation.
- Ten static checks and syntax parsing passed; dependency install, build, Prisma validation and live tests remain unexecuted. No Phase 2 work.

## 0.1.0 — Phase 1 development preview
- Added monorepo with NestJS API and responsive React company settings shell.
- Preserved original 88-table SQL baseline and design packages, added security migrations and permission seeds.
- Added session authentication, company isolation adapter, protected owner, company profile, members, roles, invitations and audit endpoints.
- Added local PostgreSQL/Mailpit Docker Compose and security smoke test scripts.
- Verified six static checks; runtime tests and full build pending. No dashboard or project-operation features.

## v0.2.0 — Phase 2 project/workflow development preview
- Added client/project/site/team APIs and project list, detail, overview, workflow, sites, team and history screens.
- Added standard and custom workflow versions, DAG validation, transactional snapshot copying and explicit task/stage transitions with fail-closed future gates.
- Added forward migration 004_projects and preserved 001–003 without changes.
- Added Phase 2 static/integration tests, verification runner opt-in and updated INSTALLATION.md. Live tests still pending; see PHASE2_STATUS.md.

## 0.3.1 — Visual Designer
- Added the native SVG drawing workspace: structures, panel grids, drag/drop, movement, rotation, selection, duplication, pan/zoom, wiring, four view modes, print/PDF and PNG exports.
- Added multiple physical PV inputs per MPPT, per-MPPT current checks, ordered polarity-aware chains and project revision persistence.
- Added migration 006, designer tests, integration test and dedicated designer guide. Existing migrations unchanged.
- Live application validation remains pending. See PHASE31_STATUS.md.

## 0.4.0 — Inventory & Materials
- Added company inventory/procurement and project materials pages and API.
- Added versioned BOQ, approved equipment quantity preview, suppliers, PO lifecycle/partial receipts, shared and dedicated location stock, reservations, issue/install/return, shared transfers/adjustments with restricted reversals, and reconciliation.
- Added migration 007 (prior SQL untouched), unit/static suite and pending live suite; updated CI, installation, verification and user guide.
- Source preview: 44 tests pass; syntax only verified; runtime tests remain pending. See PHASE4_STATUS.md for deviations from the design and deferred work.

## 0.5.0 — Daily Activities & Project Library
- Added daily report workflow, activity/site/structure/task references, workforce, evidence photos, timeline and planning summaries using real task/material requests.
- Added project library with categories, document versions and status, gallery, private authenticated files and on-demand equipment files directly from overview.
- Added migration 009; retained 001–008 unchanged. Updated installation guide, local private file backup, verification runner and CI.
- Fixed v0.4.1 regression in inspection submission; design-level on-grid battery restriction and direct procurement unchanged.
- 57 local unit/static checks passed; 22 TS/TSX modules syntax checked. No live validation. Local private file storage is development-only; S3, scanning and other safeguards still pending.

## 0.7.0 — Dashboard and prioritized project requirements

- Add dashboard overview, filtered project list and consolidated requirements API and UI; no mock data.
- Add priority selection and editing for to-dos / technical requirements and priority ordering in Daily Activities.
- Add dashboard cards and drill-down queue for urgent/high/overdue/upcoming work, material requests, approvals, snags and verification/blocked tasks, with module navigation and task highlighting.
- Add area/site filtering, equipment and DC/AC filters, optional site coordinates, schematic location view and external map links.
- Add migration 011 for area and indexes; preserve migrations 001–010 and prior business records; no permission grant widening.
- Add static/unit and disposable live verification; update CI, installation, dashboard and verification guides.
- Live DB, full build and browser validation remain open; no production certification.

## RC2 designer zoom and polarity hotfix

Added cursor-anchored mouse wheel zoom, keyboard zoom, reset, fit, pan correction, row/column and box selection, and per-panel 180-degree in-place rotation. 119 local tests passed; pure helper strict type checking and TSX syntax checks passed. Full build, browser and database testing pending. No migration.

## 1.0.0-rc.11 — Final verification candidate
- Evidence-producing release verification and isolated database restore rehearsal.
- Backup-first RC10 migration catch-up for missing 020 before 021.
- No feature or schema changes; stable sign-off remains pending.

### RC11 UI-06.1 — Site locations and map
- Optional Google Maps links per project site, coordinate extraction/paste and map picker.
- Filtered, permission-scoped dashboard map with independent cursor pagination, grouped markers, site selection and Google Maps directions.
- Migration 022 adds a nullable site link; existing coordinates and all saved records are unchanged. Backup-first updater included.
- No new dependencies. Environment verification: 305 tests; mock browser with intercepted tiles. Live verification and production sign-off pending.

## RC11 UI-06.2 — Site management and electrical notices
- Compact paginated site cards and responsive site editor drawer.
- Transactional, version-checked deletion for unused sites; restrictive database references and migration 023 protect existing drawings, linked records and the final site of active/on-hold projects.
- Human-readable, grouped MPPT current-limit warnings, severity styling and exact equipment-revision navigation from project overview.
- Added six unit/static regression checks and extended existing disposable dashboard and Designer integration suites.
- No dependency, Designer geometry or layout schema changes.

## Conflict-resolved UI-07 installer (2026-11-20)

This package incorporates the two reviewed local differences from the uploaded conflict report. The Designer retains the existing `clientName` and `systemType` optional string props so its declaration matches the project call site. Browser smoke coverage retains the exact project-name locator, requirement ranking and diagnostic assertions, with the UI-07 client selection, activity-view and sign-in controls. Only the exact reviewed local SHA-256 hashes are newly accepted; other unexpected changes still stop the installer. No database schema or migration changes were made by this correction.

Apply `Apply-UI07.ps1` from the conflict-resolved update folder, then follow the existing database upgrade and verification instructions. The updater backs up changed source files and preserves existing data. A full compilation, live database tests, browser test and Windows PowerShell 5.1 execution are still pending local verification.

## RC11 / UI-08 — Dashboard and project control center

- Configurable dashboard widgets and member/company-local saved filter presets.
- Server-scoped weighted workflow progress range; selected design capacity separated from approved capacity.
- Upcoming deadline preview and existing action center drilldowns.
- Up to four-project comparison, optional overview map and map coloring by status/stage/system/capacity, all-filtered XLSX export with bounded pagination and cancellation safeguards.
- No schema changes, new dependencies or automatic data updates. UI-09 and UI-10 remain separate increments. See UI08_CONTROL_CENTER_GUIDE.md for runtime verification limitations.


## RC11 UI-09 — Project overview
- Reorganized project overview, technical metrics, permission-aware quick actions and project-level operational attention counts.
- Readable string assignments, MPPT current limits and catalog revision links from saved snapshots.
- Preserved equipment attachments, design integration, project editing and installation observations.
- Fixed UI-08 duplicate JSX disabled attribute. Added regression coverage; no migration or dependencies.

## UI-10 — Equipment & drawing management

- On-demand equipment usage matrix and Excel export; revision specification comparison; access to files from other revisions.
- Selected current-project corrections and duplicate untouched-draft reuse; normalized new-model duplicate detection.
- Searchable bulk drawing manager with archived filter and transactional archive/delete protection. No migration.
- Excel import, assisted datasheet extraction and dedicated drawing thumbnails deferred.

## RC11 UI-11 — Unified daily site activities
- Added single site activity form for installation observations, photos, tomorrow's tasks and material requests; existing standalone/legacy activities retained.
- Reused existing domain validation and scoped transaction. Added migration 026, linked material history and source/database backup-first updates.
- Added explicit idempotency keys for identical activity/photo retries. Photo uploads occur after the main transaction; partial upload is reported and can be retried.
- Added six unit/static checks and extended disposable integration checks; full runtime acceptance remains pending.

## UI-11 resolved installer (local weekly report compatibility)
Preserves the seven explicit `AS day` SQL aliases from the uploaded local `apps/api/src/site-operations.ts` and retains the unified `createSiteTask` helper. The installer accepts the exact reviewed local source checksum and its UTF-8 LF/CRLF variants; other unexpected source changes still stop installation. Apply the resolved update using the same UI-11 commands and migration 026. No additional migration is required.

## RC11 UI-12 — Smart materials planning

- Added a read-only material planning view for project and central inventory; approved requirements, procurement and ledger totals, site/allocated/potential gaps, request deadlines, and XLSX exports.
- Added design/approved BOQ comparison by linked equipment model and same-project stock transfers with existing stock and permission safeguards.
- Fixed UI-11 database backup hash algorithm typo. No new migrations or dependencies; migration 026 stays required.
- Existing procurement and approval behavior preserved. Supplier-confirmed scheduling/quotation comparison and direct cross-project transfers remain follow-ups.

## RC11 UI-13 — Project planning and scheduling

- Integrated project Gantt view for existing workflow and field tasks; no second task database.
- Added calendar scales, date filtering/navigation, assignment, milestones, schedule notes, planned and recorded actual dates, filtered Excel export and confirmation-based drag rescheduling.
- Enforced existing workflow dependency date checks on schedule saves and workflow due-date edits. Preserved tenant scope, task permissions, optimistic concurrency and audit history.
- Migration 027 extends `tasks` and `site_tasks` with nullable planned start, milestone and schedule note fields. Existing dates and statuses are not modified.
- Scheduling templates, custom site-task dependencies and automatic rescheduling cascades are deferred; mounting calculator remains postponed. Full runtime acceptance pending.

## RC11 UI-13.1 — Gantt drag-and-drop

- Drag tasks missing planned dates onto their own timeline row; a fully undated task proposes a one-day schedule.
- Move existing planned bars and resize their start/end edges. Review and explicitly save proposed dates; existing dependency and optimistic concurrency safeguards remain.
- 374 unit/static tests passed; browser and full build verification pending. No migration or dependencies.

## UI-13.2 — Gantt direct save

- Save valid drag/drop placement, movement and resizing automatically using the existing version-checked schedule PATCH route. No confirmation form appears after dropping.
- Manual Edit dates remains available for assignment, notes, milestones and keyboard/touch input. Existing permission and dependency checks remain unchanged.
- No new migrations or dependencies.

## RC11 UI-14 — Automatic solar panel layout

- Roof planner with calibrated image or explicit scale, rectangular/polygon boundaries, polygon obstacles and access exclusions, setbacks, panel/row spacing, portrait/landscape and grid rotation.
- Preview true-size panel placement, roof plan area, DC capacity and row groups; apply creates editable panels and structures on empty drafts only; planning metadata persists in existing layout JSON.
- Existing design save/publish, approval, undo, electrical validation and site/equipment permissions are retained. No automatic string layout or engineering approval. Manual edits require independent roof clearance review.
- 385 unit/static tests passed; full build and live verification pending. No migration or dependencies.

## RC11 UI-15 — DC combiner boxes (core)

- Configurable 1–32 string input boxes, each with a single independently assigned combined output; multiple boxes and direct inverter connections coexist.
- Optional existing catalog OTHER model linkage, project equipment/material requirement integration, draft save/reload topology, visual input/output wiring and combined current/voltage checks.
- Protect reserved inverter ports and occupied combiner slots; retain underlying strings on detachment. Preserve legacy drawings and publishing controls. No migration or dependency changes.
- 394 unit/static tests passed; strict core model type checking passed. Full build and live acceptance pending. Independent output cable editing/length scheduling, multi-output enclosure editing, reusable combiner templates, and SLD generation remain follow-up.

## UI-17 — Project reporting center (core)

- Added company-wide and project-level Reports pages, on-demand scoped reads, report type and project/date/status selectors, and sandboxed printable previews.
- Added daily activities and formal daily report summaries with optional linked photo evidence; weekly reports, technical/equipment snapshots, verified progress, materials, procurement, schedule and commissioning summaries.
- Reuse saved SLD SVG and existing approved handover ZIP endpoint. Link to existing visual drawing exports in Designer. Added Excel tables and printable HTML with optional local logo and footer. No new dependencies or migrations.
- Known limitations: browser Print / Save PDF rather than a server-rendered PDF; report previews are current snapshots, not historical as-of snapshots; weekly results retain existing bounded sections; company-wide saved branding/templates and combined multi-sheet drawing packages remain follow-ups.

## UI-18 — Final integration and acceptance candidate

- Added SLD readiness probe, SLD source dependency flags in Designer and bulk cleanup, and server preflight before draft removal.
- Reduced unrelated report preview regeneration by memoizing report HTML.
- Added read-only exact migration ledger verification, reusable source syntax/duplicate JSX validation, schema verification in the final runner, additional disposable restore comparison counts and SLD integration coverage.
- Consolidated verification instructions and outstanding scope in UI18_RELEASE_GUIDE.md. No new migrations or dependency versions. RC11 remains a candidate.


## UI-18 resolved installer
- Preserve the confirmed local Playwright 1.65.1 dependency pin and add UI-18 verification scripts. Keep the existing lockfile and source backup/checksum safeguards. No migration or application feature changes.
