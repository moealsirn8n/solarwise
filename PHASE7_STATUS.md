# SolarWise v0.7.0 — Dashboard and prioritized requirements

Status: development source prepared, not certified as running end-to-end. Previous modules including direct procurement, optional warehouses, on-grid battery exclusion, the Visual Designer, five timeline views, commissioning and handover remain in the project.

## Implemented

- Three dashboard endpoints: GET `/api/v1/dashboard/overview`, `/dashboard/projects`, `/dashboard/requirements`. Every route requires `dashboard.read` and `project.read`, runs within the existing tenant transaction, and applies assigned-project scope unless `project.read_all` is granted. Technical/location filters additionally require engineering/site permissions, and material/approval/issue data additionally requires corresponding source permissions. No new permission codes or broad grants.
- Dashboard project counts and delayed projects, approved-design DC/AC capacity and completed-project nameplate DC, verified task progress per project, priority counts, overdue and due-next-7-days counts, pending material requests, approvals, issues, awaiting verification and blocked tasks. No synthetic data or duplicate business records. Counts derive from full matching project set; details are server-paginated. All locations/equipment filters are real DB queries. Site area metadata is additive, editable and nullable; old records unchanged. Locations provides a schematic coordinate plot and optional external map links (loaded results only).
- Requirements queue: workflow tasks/technical requirements, site material requests with posted receipts, project approvals and project issues. Excludes completed/cancelled projects and finalized work from open queue; all-history option. Priority order, due dates, assignee (including assigned-to-me filter), project navigation, priority and status filtering, search, 25-row pages. Data remain in original modules.
- Existing `tasks.priority` constraint and PATCH API already supported LOW/NORMAL/HIGH/URGENT. New requirement creation accepts validated priority, defaults NORMAL, and logs it. Workflow rows expose priority edits only to permitted users, with existing optimistic versioning; Daily Activities shows priority and sorts by it. No change to existing task history or verified progress.
- Dashboard appears as the default landing page for users with both permissions. Session identity now includes each of the user's own active membership role's permission codes for navigation, not a new public permission API. Active-company switches clear dashboard navigation targets and preserve the existing designer leave guard. Server authorization is always authoritative.

## Migration

`011_dashboard.sql` adds nullable `project_sites.area` and three indexes. No old migrations are rewritten, no table drops or RLS changes. PostgreSQL SQL migrations remain the runtime schema authority; original Prisma mirror is retained. No backfill guess is performed for site areas. Existing project site rows must be classified manually if area filters are needed.

## Verification performed

- `npm test` (70 local tests, including 6 new priority/dashboard checks); actual pure priority sorting tests and static source/migration assertions. No assertion that SQL executed or authorization was proven live.
- TypeScript transpile syntax checks for API and web source, and `node --check` for dashboard fixture/verification runner.
- Previous 10 migrations compared byte-for-byte with v0.6.0; ZIP integrity checked.

## Unverified / deferred

Node package dependencies, Docker and PostgreSQL runtime unavailable in authoring environment; no full type-check/build, browser interaction, migrations executed or live API tests claimed. Run `npm run verify:dashboard` with disposable local database and file root. Full CI test workflow updated but not executed. Security and acceptance gates for all phases remain open. Existing role defaults preserved; site supervisors and engineers without dashboard permission may still use project workflows and priorities; an authorized custom role can enable dashboard access.

Dashboard shows recorded requests, tasks, approvals and issues; does not consolidate independently calculated BOQ shortages, missing uncreated requirements, individual tests, or handover checklist items. These remain in respective modules. No separate time tracking or estimated completion, no charts from invented records, no external basemap, no geocoder, no analytics cache. Dashboard queries reuse the existing per-company lock; assess query plans and latency with production-sized test data. Offset pagination is deterministic per query, not consistent across concurrent changes. The project overview retains current detailed engineering, data sheets, visual diagrams, library and reporting. Browser accessibility/responsive checks remain to be completed.

Future production work includes S3/malware scanning, offline capabilities, integrations and production deployment hardening. See INSTALLATION.md and VERIFICATION.md.
