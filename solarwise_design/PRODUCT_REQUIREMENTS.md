# SolarWise — Product Requirements & Technical Blueprint

**Version:** 1.0 · Architecture approved  
**Date:** 17 November 2026  
**Status:** Pre-development; specification, not a deployed product  
**Supersedes:** SolarWise pre-development product blueprint supplied with the architecture decisions.

## 1. Product definition

SolarWise is a commercial, multi-tenant solar PV project management system for installation companies. It manages the technical and operational lifecycle, from registration and survey through installation, commissioning, handover and (later) maintenance. The first release may serve a single installation company, but must use the same tenant-safe architecture intended for subsequent customers.

Every project must have a clear technical record, a traceable execution history and defensible progress indicators. SolarWise is not a generic project tracker with solar labels. It is not, in its MVP, a full accounting ERP, a solar simulation engine or an authority-compliance certification service.

## 2. Approved decisions and implementation defaults

| Decision | Final direction |
|---|---|
| Data isolation | Strict company isolation; no cross-company project sharing |
| Workflow | Predefined solar templates plus company-built custom workflows |
| Inventory | Shared company warehouses and project-exclusive stock locations, usable together |
| Site teams | Responsive browser application initially; offline support later |
| Solar Designer | Planned integration using shared project identity and versioned technical data |
| Build strategy | Database and business services first; dashboard consumes real project data |
| Product strategy | Commercial SaaS architecture from the first release |
| Architecture | Modular monolith; versioned REST API |
| Stack | React/TypeScript, Tailwind CSS/component library, NestJS/TypeScript, PostgreSQL, Prisma, private S3-compatible object storage |
| Operations | Docker; Redis/BullMQ when background jobs warrant it; Jest/Vitest and integration tests |
| Locale | English initially; company timezone and currency settings; UTC storage |

**Design defaults introduced in this revision:** a shared PostgreSQL cluster and schema with logical isolation via row-level security (RLS), tenant-scoped foreign keys and application authorization; immutable published workflow versions; movement-based inventory with transactional balance projections; global authentication identities separated from tenant business records. These are engineering decisions, not a promise of physical database separation. If a customer contract requires dedicated databases, that is a separate deployment profile. No cross-company collaboration, automatic Solar Designer writes or offline data synchronization is included in MVP.

## 3. Users and access

| Role | Scope |
|---|---|
| Company Owner | Company administration, role assignment, company settings and overall project access |
| Administrator | Authorized company users, settings, projects and templates |
| Project Manager | Assigned project plans, members, milestones, work coordination and permitted approvals |
| Solar Engineer | Assigned project engineering, surveys, checklist verification and permitted test approvals |
| Site Supervisor | Assigned site work, reports, workforce, material requests and field updates |
| Technician | Assigned tasks and evidence; later role rollout |
| Storekeeper | Authorized warehouses, reservations, receipts, issues and returns; include the permissions when inventory launches |
| Client | Future read-only portal limited to explicitly approved project content |

Role permissions are explicit actions (e.g. `task.verify`, `inventory.post`, `workflow.publish`, `project.close`); project access is separately checked. A role title is not permission by itself. A user may have a separate membership in multiple companies in the future, but must operate in one authenticated company context at a time. No data is combined across contexts. Provision the owner, administrator, project manager, engineer and supervisor first. Restrict assignment, verification, inventory posting, document approval and closure to authorized users. Audit critical changes. Use membership deactivation rather than deleting an author from history.

## 4. Navigation and functional scope

Retain eight top-level modules: Dashboard, Projects, Inspections & Requirements, Materials Register, Daily Reports, Project Library, Testing & Handover, Settings. In the project workspace, expose Overview, Workflow/Tasks, Inspections, Engineering, Materials, Daily Reports, Library, and Testing & Handover. Company-wide stock, catalogs and procurement live within Materials; templates and roles within Settings. A project overview displays identity and technical summary only; operational history, evidence and checklists live in their dedicated sections.

### 4.1 Projects and engineering

Create clients and contacts; projects with company-unique references, site(s), application (residential/commercial/industrial), system type (on-grid/off-grid/hybrid), assigned manager/team, schedule and project status. Track DC kWp and AC kW, module/inverter/battery manufacturer/model/quantity, mounting and grid connection. Support multiple inverters, each with MPPTs and multiple strings with independent module counts. Store catalog specifications separately from immutable project design revisions; allow engineering overrides with reasons and history. Support cable routes and electrical details. Project status is distinct from workflow stage status.

### 4.2 Workflow templates and project execution

Ship a predefined eight-stage solar template: Project Registration → Site Inspection → Engineering & Design → Approvals & Documentation → Material Preparation → Installation Execution → Testing & Commissioning → Handover & Closure. Allow companies to duplicate and adapt templates for different projects or build their own using draft stages, tasks, dependencies, weights, mandatory flags and completion gates. Support parallel branches; the arrows are the default sequence, not a fixed system constraint.

A template is a company-owned object with numbered versions. Only published versions may initialize projects. Copy stages, tasks, dependencies and gates into project-specific records so later template edits cannot affect active projects. Retain source version references. A project manager may explicitly customize a project's workflow with authorization, a change reason and audit history; preserve completed records and re-validate dependencies/gates. No retroactive editing of published versions. Detect dependency cycles and disallow deletion of referenced tasks. A stage can progress only when prerequisites and configured gates are satisfied, with an authorized completion action; no arbitrary status updates.

Task statuses: Not Started, In Progress, Complete (work performed, not verified), Awaiting Verification, Verified, Blocked, and Not Applicable (authorized reason). The original four requirement states are retained; Not Started and In Progress are explicit planning states and Not Applicable is a governed exclusion. A returned verification goes back to an actionable state with a reason. Record responsible person, due date, priority, evidence, comments, dependencies, verifier and history. Blocked mandatory work remains in progress denominators and prevents the relevant gate from passing. A report or stock movement may supply evidence but never completes a task automatically.

### 4.3 Inspections & requirements

Capture structured, versioned roof and electrical inspections per site. Roof: dimensions/usable area, type/condition, access/safety, shading, orientation/tilt, suitability, obstacles and photos. Electrical: MDB/meter DB, breaker ratings/poles, spare capacity, earthing, infrastructure, cable routes, solar DB and inverter locations. Keep drafts, submission, review, verification and amendment history. Support multiple surveys and documented evidence; do not infer structural or electrical compliance from a recorded survey alone.

### 4.4 Materials Register

Catalog materials by code, category, manufacturer, model, unit and configurable specifications; support PV modules, inverters, batteries, structures, clamps, DC/AC protection, cables, accessories and earthing. Mid and end clamps are separate SKUs; 3 m C-channel stock can be a piece with a length attribute; cable is measured in metres. Define a canonical stock unit per SKU; explicit conversion is required if alternate units are later added.

Maintain project BOQ independently of inventory. Lifecycle: required → ordered → received → allocated → issued → installed; returns and adjustments are separately traceable. Purchase order and receipt line items, quantities, suppliers and optional costs must remain traceable. Reservations do not alter physical on-hand stock; issuing transfers from a source warehouse into a project-owned location; installing consumes stock from that project location; returning transfers unused material back into an eligible warehouse. Receipt directly into a project location is supported. Company-wide stock and project-exclusive stock can coexist. Another project cannot reserve or consume a project's exclusive stock; an explicitly authorized transfer/release out of that location is required. All posted movements are immutable; correct with compensating transactions. Prevent negative on-hand and over-reservation, including under concurrency. Show required/approved, ordered, received, reserved, issued, installed, returned and remaining quantities, derived using the documented definitions. Do not equate purchased material with installed work.

### 4.5 Daily reports

Report reference, project, local work date, one or more sites/visits, activities, workforce/roles/hours, optional usage references, issues and photos, author and reviewer. Allow multiple reports per project/day. Lifecycle: Draft → Submitted → Reviewed → Approved or Returned, with traceable resubmission. Approved reports are preserved; corrections use a new revision or explicit amendment. A usage observation is not a stock posting unless a separately authorized inventory action posts it. Reports are evidence only, not automated progress.

### 4.6 Project Library

Separate document repository and photo gallery. Documents include drawings/SLDs, datasheets, structural drawings, permits, DEWA or other authority correspondence, inspection reports, test certificates and handover files. Categories, descriptions, uploader, time, versions and approval statuses. Photo categories cover initial condition, roof, structure, panels, routes, MDB/solar DB, inverter, testing and final images. Files are private object storage; DB stores object metadata and references. Evidence links point to exact document versions/photos. Provide permission-checked short-lived URLs; do not expose raw object keys as access credentials. Preserve approved versions.

### 4.7 Testing & commissioning

Provide configurable, versioned testing templates; record string Voc/current, polarity, insulation resistance, earth continuity/resistance, AC voltage/frequency, phase sequence, protection settings, inverter configuration, communications, functional and final inspection results. Each record includes test time, equipment/instrument, tester, value/unit or qualitative result, acceptance criteria snapshot, Pass/Fail/Not Applicable, evidence and remarks. Criteria must be supplied from applicable authority/standard revision, project design and engineering review. Never invent limits or automatically certify compliance. Failed required tests block commissioning until resolved and retested; verified applicable results and review are required. Retain previous failed measurements.

### 4.8 Handover & closure

Create a handover checklist/package containing completed installation, approved commissioning, resolved or formally accepted outstanding issues, authority approvals, final drawings/docs, system details, client-signed documents and final photos. Preserve final approved data and exact evidence versions. Closure is a privileged, audited operation, transactionally checking mandatory gates and deliverables. Reopening requires authorization and a reason; do not erase the prior closure. Maintenance/after-sales records are future scope.

### 4.9 Dashboard (built on business data)

Company-scoped total projects, active projects, pending approvals, delayed projects, completed projects, upcoming deadlines, recent activity and attention required. Filters: date range, project manager, project status, project type and location. A dashboard query respects project access where a user lacks company-wide visibility. Build once underlying services deliver verified values, not placeholder counters. Display three independent progress indicators:

- Lifecycle: completed applicable stage weights / all applicable stage weights.
- Installation: verified applicable installation requirement weights / all applicable installation requirement weights (including blocked/not-started).
- Documentation: approved applicable required deliverable weights / all applicable deliverable weights.

A denominator of zero means not configured, not 100%. Not Applicable requires authorized exclusion and reason. No score is derived from number of reports, purchases, photos or created tasks. Configure weights; use exact values in calculation and round only for display. An optional completion gate remains independent of percentages.

## 5. System architecture

```
Browser (responsive React web app)
        | HTTPS / REST /api/v1
NestJS modular monolith
        | auth → company context → permission → project access → domain service
        |--------- PostgreSQL + Prisma (tenant-scoped transactions / RLS)
        |--------- Private S3-compatible object storage
        |--------- Queue / outbox worker (when needed)
        |--------- Email & in-app notifications
```

Domain modules: auth, companies, access, clients, projects, engineering, inspections, workflows, tasks, materials/procurement/inventory, reports, library, testing, handover, dashboard read models, notifications, audit, integration. Keep modular service interfaces inside one backend; no direct database access from the browser; do not duplicate business rules across pages. PostgreSQL is authoritative. The dashboard is a read model; cache only tenant- and permission-scoped aggregates, with invalidation on domain changes. Use parameterized queries, data validation, secure passwords/sessions, bounded pagination and transactional writes. Use authenticated private files, checksums and controlled upload completion; consider malware scanning before availability.

## 6. Tenant boundaries and commercial operations

Every tenant-owned row, including children, carries a non-null company ID. Tenant-aware foreign keys stop references across companies and, where both objects are project-bound, across projects. PostgreSQL RLS denies rows outside the authenticated company; application permission and project membership checks limit authorized access within the company. Set tenant context inside each database transaction; runtime roles must not own tenant tables or bypass RLS. Never accept a company ID from the body as an authorization decision. Background tasks, object keys, logs, caches, exports, search and file access use the same scope. No shared tenant data; company-independent seed templates are copied on provisioning, not shared editable records.

Prepare secure onboarding, membership invites, audit logs, backups and tested restoration, error monitoring, rate limits, indexed queries and migration rollback/forward recovery. Subscription billing and plans are future product work; do not make them prerequisites to running the initial projects. Service administration is a separate restricted control plane, not an implicit cross-company user role. No customer data is available to another company's administrator.

## 7. Future Solar Designer and field offline features

SolarWise owns canonical company, client, project/site identities and execution state. Solar Designer will use a permission-scoped service API, an external ID mapping and revisioned design exchange; it may propose DC/AC ratings, equipment configuration, MPPT/string layout, cable data and BOQ outputs. Imported changes create a reviewable new engineering/BOQ revision, never silently replace accepted designs, orders, stock or installed quantities. No direct cross-application table writes. Exact integration protocol and external payload are to be agreed once Solar Designer's interface is known.

Initial field application: responsive forms, camera uploads, searchable inputs, fast reports, online draft saving and clear status. Later offline support: local encrypted/scoped draft storage where feasible, client-generated UUIDs, mutation idempotency keys, row versions and server-authoritative sync/conflict resolution; wipe local tenant data on logout/switch. Server-side verification, approvals, stock posting and closure remain online-authoritative. No offline sync engine or native mobile application in MVP.

## 8. Database-first delivery plan

| Phase | Work and exit criteria |
|---|---|
| 0 — Design and validation | Agree logical schema, ERDs, constraints, state transitions, permission matrix, inventory accounting, migration and test strategy. Review actual Prisma and PostgreSQL migrations on a disposable DB before production. |
| 1 — Foundation | Monorepo, Docker, PostgreSQL + Prisma, secure authentication, company provisioning, membership, permissions, project authorization, RLS, audit; two-company isolation integration tests pass. |
| 2 — Client/project and workflow | Project/site/technical records; published templates and custom workflow instantiation; dependencies, gates and progress service. Minimal operational project screens use actual API data. |
| 3 — Engineering and inspections | Catalog and revisioned designs, roof/electrical inspections, tasks and evidence, verification. |
| 4 — Inventory and procurement | Material catalog, BOQ, shared/exclusive locations, PO/receipt, reserve/issue/install/return, transactional balances and reconciliation tests. |
| 5 — Reports and library | Report approval and return, workforce, activities, issues, secure files, photos, versions and evidence. File infrastructure may be introduced earlier for inspections. |
| 6 — Testing, handover and dashboard | Configurable test criteria, records and approvals, closure gates; build full company dashboard on real progress, inventory, approval and deadline data. Move dashboard components earlier only when their backing service is ready. |
| 7 — Expansion | Notifications/reminders, analytics, client portal, offline synchronization, Solar Designer, maintenance and commercial billing refinements. |

MVP acceptance: a company can register, manage members, create a client/site/project and its workflow, record technical design and surveys, assign/verify tasks, handle BOQ and both inventory modes, submit/approve reports/photos, manage documents, record tests, complete a gated handover and review project history. A second isolated company must pass the same workflow. Realistic sample project data is required before dashboard acceptance. Use mock data for tests/prototypes only, never as production values.

## 9. Repository and development rules

```
solarwise/
  apps/web/               # React pages, modules, components, API clients
  apps/api/src/           # NestJS domain modules, auth, common guards
  packages/shared-types/  # common API contracts and enums
  packages/validation/    # reusable structural schemas
  packages/config/
  prisma/schema.prisma
  prisma/migrations/
  prisma/seed/
  docs/PRODUCT_REQUIREMENTS.md
  docs/DATABASE_SCHEMA.md
  docs/API_DESIGN.md      # next design step
  docs/CHANGELOG.md
  docker-compose.yml
  README.md
```

Database changes use reviewed migrations, not direct production schema pushes. Keep backend authoritative. Test critical transitions, isolation and concurrent stock posting before UI progression. Version contracts and published templates, preserve history, keep each development milestone working and update the Markdown changelog for each increment.

## 10. Next deliverable and boundaries

The companion database design and draft schema capture this approved architecture. The next implementation design gate is the API contract (endpoints, request/response types, validation, authorization and state-transition commands), followed by UI/UX and actual development. No application code, live deployment or production migration has been executed as part of this architecture update.
