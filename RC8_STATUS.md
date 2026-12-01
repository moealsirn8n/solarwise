# RC8 — Site Operations

Development release candidate built from the complete official RC7 archive. **Automatic mounting estimation, rail/clamp quantities and automatic procurement remain excluded.** No new dependency versions. Additive migration `019_site_operations` is required.

## Implemented

- Project → Site Operations: filter the workspace by site; see operational task counts, existing inspection status, outstanding snags and unfulfilled material requests. Field task list is paginated in 25-row batches and ordered by priority and due date; supports status, my tasks and archive filters.
- Site to-do CRUD: create, read, edit, archive and restore. Tasks have a required site, notes, four priorities, optional due date and active project-member assignment. Site is fixed after creation. Complete tasks are reopened before edits. Work status changes require an ACTIVE project; planning is available in DRAFT, ACTIVE and ON_HOLD. Existing stage-gated workflow tasks are separate; field task completion does not bypass formal verification. Archive/restore and blocking/reopening require a reason. History is append-only with optimistic version and idempotency checks. Archived work is not included in the live queue.
- Existing global requirements dashboard includes field tasks and uses site-operations deep links. Existing issues gain optional site, due date and responsible member, status/site filtering and editing while open. Critical issue acceptance remains disallowed; existing inspection, issue and procurement review workflows are retained.
- Link a field task status event to an existing same-site global activity; its task history appears inside the activity, including when opened globally. Cross-site activity moves are blocked once referenced. Attach photos through the existing private activity attachment workflow, not a separate photo record.
- Plan upcoming materials using the existing material catalog and material request API. Outstanding is computed from posted receipts linked to the request; warehouse receipts do not imply installation. Manual quantities remain manual. No automatic purchase order, stock movement or mounting calculation is created.
- Seven-day site/project reports: dated activities, legacy daily reports, field task event history, created snags, created inspections, requests created, and installation observations. The site-filtered installation section only includes observations linked to an activity at the selected site. Project-wide reporting includes unlinked observations. Counts of installation observations are not unique installed equipment totals. Created snag/inspection records show current status, not a historical as-of status. Legacy reports can cover multiple sites; a report is included if the selected site occurs in its site links. Each section displays a maximum of 100 rows/groups, with the full number of matching records/groups and an explicit truncation notice. CSV export exports displayed rows only; regular source pages remain authoritative. No scheduled report delivery or standalone formal approval is introduced.
- Responsive card layout and touch-friendly controls for onsite web entry; no offline mode. Existing activity, inspection, library, design progress and inventory pages remain available by quick links. Inspections still use the existing roof/electrical form; this release does not add a new inspection approval workflow.

## Verification performed in the authoring environment

- `npm test`: **186 passed, 0 failed** (176 inherited + 10 RC8 unit/static tests).
- All 61 TypeScript/TSX source files syntax-transpiled with zero syntax diagnostics. Strict standalone `site-operations-rules.ts` type check passed.
- `node --check tests/rc8.integration.mjs` passed. The disposable integration suite covers project access, task assignment, state, stale versions, cross-site activities, issue handling, weekly reporting and archival. It is registered with the existing isolated verifier; has not been executed against a live server here.
- Full build attempted; required Node dependencies (NestJS, React, Zod, type packages, etc.) are not installed in this environment. Type checking across the full application and browser tests remain unverified. Docker/PostgreSQL and PowerShell execution are unavailable here. SQL migrations, permissions, installer and responsive UI behavior require live verification. Do not deploy as production-ready.

## Acceptance checklist on a disposable environment

1. Run `npm test`, `npm run build`, `npm run verify:release:isolated` with normal API/web servers stopped (uses its own Compose project, database and ports). The full verifier includes `test:rc8` and the preexisting regression suites. Never point disposable tests at real company data.
2. Open an ACTIVE test project with two sites and an assigned team member. Verify site selector, create/assign/edit field tasks, priorities, date ordering, status changes, status notes, stale-write rejection and pagination. Archive and restore a completed task. Verify open task changes don't alter workflow verification percentage.
3. Confirm cross-company and non-project members cannot access project-scoped records. Confirm task.work assignees can change their tasks and cannot edit assignments without task.assign. Verify read-only role and closed project behavior. Reassign open work before deactivating the member.
4. Create an activity for each of two sites. Link a task event to the correct site's activity, reject wrong site, verify linked task history from the global activity and inability to move linked activity across sites.
5. Create a snag, edit site/severity/due date/assignee, start and resolve; critical acceptance must still fail. Review existing roof/electrical inspections and approval flow.
6. Request a material from the existing catalog, check pending receipt quantity, and verify no automatic PO, inventory movement or mounting entry. Post a controlled test receipt through the existing procurement workflow and refresh.
7. Generate a weekly report for a site and all sites; compare each section to source records and verify CSV output, empty states and truncated results. Check company-date boundaries and activity links. Test layout on a phone-width browser. No offline or field device testing performed here.

## Upgrade

Use the RC6→RC7 upgrade first if still on RC6; RC8 expects official RC7. See `INSTALLATION.md` for migration 019, backup, startup, troubleshooting and recovery. Original migrations 001–018 are unchanged. Never delete live database volumes or overwrite existing `.env` or private storage.
