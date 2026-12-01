# SolarWise — Database Architecture & Business Rules

**Version:** 1.0 · design draft accompanying the approved product blueprint  
**Target:** PostgreSQL 15+ with Prisma; example Prisma schema uses the Prisma 6-style configuration. Exact supported version to be pinned during setup.  
**Status:** Logical/physical design prepared; no deployed database or executed migration.

## 1. Deliverable map

- `PRODUCT_REQUIREMENTS.md`: updated functional, technical and architectural blueprint.
- `DATABASE_SCHEMA.md`: this specification, business invariants and migration plan.
- `DATA_DICTIONARY.md`: table inventory, fields/types and scope.
- `schema.postgresql.sql`: PostgreSQL draft DDL including composite FKs, CHECKs, indexes, row-level security and append-only triggers. Canonical baseline for database-specific features.
- `schema.prisma`: draft ORM mirror, not a substitute for raw SQL constraints. The two files describe the same baseline; do not independently apply both as migrations.

The design has 88 tables across nine domains, including detailed line items, dependencies, history and future integration seams. Implement in domain increments, not as 88 independently built UI pages. No database server or Prisma CLI was available for execution/validation here; the generated relationships were checked for column existence, type matching and referenced candidate keys. Treat all schema files as reviewable starting points, not production-ready migrations.

## 2. Entity model

### Tenant and project backbone

```mermaid
erDiagram
  COMPANIES ||--o{ COMPANY_MEMBERS : has
  USERS ||--o{ COMPANY_MEMBERS : authenticates
  COMPANIES ||--o{ ROLES : defines
  ROLES ||--o{ COMPANY_MEMBERS : grants
  ROLES ||--o{ ROLE_PERMISSIONS : contains
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines
  COMPANIES ||--o{ CLIENTS : owns
  CLIENTS ||--o{ PROJECTS : commissions
  COMPANIES ||--o{ PROJECTS : owns
  PROJECTS ||--o{ PROJECT_SITES : spans
  PROJECTS ||--o{ PROJECT_MEMBERS : assigns
  COMPANY_MEMBERS ||--o{ PROJECT_MEMBERS : joins
  PROJECTS ||--o{ DESIGN_REVISIONS : designs
  PROJECTS ||--o{ INSPECTIONS : surveys
  PROJECTS ||--o{ DAILY_REPORTS : records
  PROJECTS ||--o{ DOCUMENTS : stores
  PROJECTS ||--o{ TEST_PACKAGES : commissions
  PROJECTS ||--o{ HANDOVER_RECORDS : closes
```

### Workflow snapshot

```mermaid
erDiagram
  WORKFLOW_TEMPLATES ||--o{ WORKFLOW_VERSIONS : versions
  WORKFLOW_VERSIONS ||--o{ TEMPLATE_STAGES : defines
  TEMPLATE_STAGES ||--o{ TEMPLATE_TASKS : defines
  TEMPLATE_STAGES ||--o{ TEMPLATE_GATES : defines
  WORKFLOW_VERSIONS o|--o{ PROJECT_WORKFLOWS : source
  PROJECTS ||--o| PROJECT_WORKFLOWS : owns
  PROJECT_WORKFLOWS ||--o{ PROJECT_STAGES : instantiates
  PROJECT_STAGES ||--o{ TASKS : contains
  PROJECT_STAGES ||--o{ STAGE_GATES : requires
  PROJECT_STAGES ||--o{ STAGE_DEPENDENCIES : depends
  TASKS ||--o{ TASK_DEPENDENCIES : depends
  TASKS ||--o{ TASK_HISTORY : records
  STAGE_GATES ||--o{ GATE_EVALUATIONS : evaluates
```

### Engineering

```mermaid
erDiagram
  PROJECTS ||--o{ DESIGN_REVISIONS : versions
  DESIGN_REVISIONS ||--o{ PROJECT_EQUIPMENT : configures
  EQUIPMENT_CATALOG o|--o{ PROJECT_EQUIPMENT : snapshots
  EQUIPMENT_CATALOG ||--o| PV_MODULE_SPECS : describes
  EQUIPMENT_CATALOG ||--o| INVERTER_SPECS : describes
  EQUIPMENT_CATALOG ||--o| BATTERY_SPECS : describes
  PROJECT_EQUIPMENT ||--o{ MPPT_INPUTS : inverter
  MPPT_INPUTS ||--o{ PV_STRINGS : accepts
  PROJECT_EQUIPMENT ||--o{ PV_STRINGS : module_configuration
  DESIGN_REVISIONS ||--o{ CABLE_ROUTES : defines
  PROJECT_SITES ||--o{ INSPECTIONS : surveyed
  INSPECTIONS ||--o| ROOF_INSPECTIONS : roof
  INSPECTIONS ||--o| ELECTRICAL_INSPECTIONS : electrical
```

### Inventory

```mermaid
erDiagram
  COMPANIES ||--o{ MATERIALS : catalog
  COMPANIES ||--o{ STOCK_LOCATIONS : owns
  PROJECTS o|--o{ STOCK_LOCATIONS : exclusive_scope
  PROJECTS ||--o{ BOQ_REVISIONS : versions
  PROJECTS ||--o{ BOQ_LINES : stable_items
  BOQ_REVISIONS ||--o{ BOQ_ITEMS : quantities
  BOQ_LINES ||--o{ BOQ_ITEMS : identity
  MATERIALS ||--o{ BOQ_LINES : specifies
  STOCK_LOCATIONS ||--o{ STOCK_POSITIONS : balances
  MATERIALS ||--o{ STOCK_POSITIONS : balances
  PROJECTS ||--o{ STOCK_RESERVATIONS : allocates
  STOCK_RESERVATIONS ||--o{ RESERVATION_EVENTS : logs
  PURCHASE_ORDERS ||--o{ PURCHASE_ORDER_ITEMS : includes
  GOODS_RECEIPTS ||--o{ GOODS_RECEIPT_ITEMS : receives
  MATERIAL_ISSUES ||--o{ MATERIAL_ISSUE_ITEMS : issues
  STOCK_MOVEMENTS ||--o{ STOCK_MOVEMENT_LINES : posts
  STOCK_LOCATIONS o|--o{ STOCK_MOVEMENT_LINES : source
  STOCK_LOCATIONS o|--o{ STOCK_MOVEMENT_LINES : destination
```

### Evidence, tests and closure

```mermaid
erDiagram
  PROJECTS ||--o{ FILE_OBJECTS : stores
  PROJECTS ||--o{ DOCUMENTS : groups
  DOCUMENTS ||--o{ DOCUMENT_VERSIONS : versions
  FILE_OBJECTS ||--o{ DOCUMENT_VERSIONS : bytes
  FILE_OBJECTS ||--o{ PHOTOS : bytes
  DAILY_REPORTS ||--o{ REPORT_ACTIVITIES : work
  DAILY_REPORTS ||--o{ REPORT_WORKFORCE : people
  DAILY_REPORTS ||--o{ REPORT_PHOTOS : evidence
  PHOTOS ||--o{ REPORT_PHOTOS : links
  TEST_PACKAGES ||--o{ TEST_REQUIREMENTS : expected
  TEST_REQUIREMENTS ||--o{ TEST_RECORDS : attempts
  TEST_RECORDS ||--o{ TEST_EVIDENCE : links
  HANDOVER_RECORDS ||--o{ HANDOVER_ITEMS : confirms
```

## 3. Data conventions and invariants

Use UUID primary keys (database-generated by default; accepts client-generated IDs later). All business records except general authentication identities, system permission codes and tenant roots are tenant-owned with mandatory `company_id`. A project-scoped record additionally carries `project_id`. The SQL defines composite candidate keys `(company_id,id)` and `(company_id,project_id,id)` and foreign keys to those keys. E.g. a task cannot reference a stage of another company or another project even if the stage UUID is known. Design-level references use `(company_id,project_id,design_revision_id,id)`. Do not replace these FKs with unscoped UUID-only FKs. Optional composite FKs use PostgreSQL's default MATCH SIMPLE; add explicit presence CHECKs when an optional referenced ID requires an optional scope key. Service checks enforce the remaining subtype, ancestry and lifecycle conditions.

Use `timestamptz(6)` for events, `date` for company-local work dates and planning dates, numeric(18,6) for measurements and quantities, numeric(18,4) for optional costs. Record measurement units and currency. Avoid floating point for stock and costs; use decimal arithmetic in API/service. JSONB stores variable specifications, criteria and snapshots, not foreign key relationships. User-selected company timezone and currency are required settings; default timezone UTC, no currency guessed. Project-local dates are interpreted consistently with site/company timezone rules.

Business identities and numbers must be unique per relevant scope: company slug, normalized account email (auth-only), company project reference, SKU, PO/receipt reference, project task/stage codes, revision within its parent, etc. Use restrictive foreign keys and archive/deactivate instead of hard delete for important records. Distinguish `created_at` from domain-specific event time. `row_version` is an optimistic concurrency token; increment on successful mutations and update `updated_at` explicitly in service. No general database trigger does this in the draft. Enforce allowed transitions separately from list-of-status CHECKs.

## 4. Security and tenant execution design

### 4.1 Boundaries

- Business tenant = company. The design interprets strict isolation as shared infrastructure with strong logical isolation; it is not separate physical PostgreSQL instances. Consider dedicated DBs if contractually required.
- `users` is an authentication-only global identity table. Normal tenant queries operate on `company_members` (display name, scoped role and status). Never list all accounts or disclose membership in other companies. Platform permissions are system-managed read-only codes.
- `companies` is filtered on its own `id`; all other tenant tables use `company_id`. RLS policies include both `USING` and `WITH CHECK` and are forced. With no tenant context, tenant reads return no rows and inserts fail.
- RLS protects the tenant boundary, not project-specific/action permissions. The application must validate the actor, active membership, permissions and project membership on every applicable query/command. The tenant DB role is trusted application infrastructure, not a session issued to browsers. Tenant context is not itself a credential; compromised service credentials remain a risk.

### 4.2 Request execution contract

Authenticate user; resolve selected active company via a restricted membership/auth path; reject unauthorized tenant selection; begin a Prisma transaction; set verified company context using parameterized SQL `SELECT set_config('app.company_id', $1, true)`; check membership and permissions again in the transaction when appropriate; run every tenant query through that transaction client; commit or roll back. The transaction-local setting is not reused by pooled connections. Check project access on target records, lists, aggregates, downloads, exports and background work. Never use a naked global Prisma client for tenant queries. Do not derive authority from `company_id` in request bodies, query parameters or external payloads. Fail closed if context setup fails.

### 4.3 DB roles and grants (deployment step)

Create a separate migration owner and non-owner tenant runtime role (`NOSUPERUSER`, `NOBYPASSRLS`); dedicated restricted auth/provisioning role or functions for user lookup, membership bootstrap and company creation. FORCE RLS means even the table owner is subject unless explicitly bypassing; provision tenant roots in a reviewed controlled transaction with appropriate context/privileges. Limit schema usage and table grants; exclude global users from tenant read/write access; permissions read-only; ledger/history/audit append-only (SELECT/INSERT, no UPDATE/DELETE); runtime cannot TRUNCATE/CREATE/ALTER, own tables, assume privileged roles, or bypass policies. Default deny public access and revoke unnecessary grants. Assign service-wide rights deliberately; separate migration/admin credentials from API. Exact GRANT statements depend on deployment role names and auth arrangement and are not supplied as live commands.

For files: object key `companies/<company_uuid>/projects/<project_uuid>/<file_uuid>`, private bucket, DB file metadata tied to a project, signed URLs only after project/tenant authorization and READY status. Validate uploaded size, content type and checksum; define scanning policy. Cache keys include company, actor/permission scope and filters; never globalize tenant aggregates. Background jobs carry validated tenant context. Store tenant-scoped audit changes without passwords, auth tokens and signed URLs. Test tenant A cannot guess B's IDs, URLs, export or search results.

## 5. Workflow engine rules

### 5.1 Template model

Seed the eight-stage solar workflow as provisioning data, not editable cross-tenant shared tables. Instantiate a company's predefined copy or create a new empty custom template. Draft version can edit stages, tasks, stage/task dependency DAGs, positive weights, ordering, mandatory/verification flags, gates (typed and validated JSON configuration). Publish only after validating graph acyclicity, stage reachability, references, nonempty mandatory scope and gate prerequisites. Permit parallel paths; a sort order is presentation only. Never mutate published content or delete versions already referenced; retire for future selection, clone a draft successor. Seed details and engineering checklists are to be reviewed with domain experts before release, especially authority-specific checks.

Create project workflow + stages + tasks + links + gates in one transaction. Remap template UUIDs to project UUIDs; retain references and immutable source version. Only a published source version may be copied. Project workflow can be customized by authorized commands; store revision counter and audit diffs, retain verified history; graph validated again. Template source refs and version consistency beyond FK scope must be checked in snapshot service. There is one active project workflow per project; project_stages are milestones, tasks are requirements/checklist items. This replaces duplicated project checklists/milestones as independent progress sources; checklist UI can group tasks by stage/category.

### 5.2 State and command rules

| Aggregate | Initial state | Authorized actions / transition rules |
|---|---|---|
| Project | DRAFT | Start → ACTIVE; hold/resume; cancel with reason; close only with approved mandatory gates/handover; reopen from COMPLETED with audit and authorization. |
| Stage | NOT_STARTED | Start when mandatory predecessors completed or authorized N/A; block/unblock with reason; complete only after mandatory gates and prerequisites evaluated; N/A requires authorized exclusion and downstream reevaluation. |
| Task | NOT_STARTED | Start → IN_PROGRESS; mark COMPLETE when performed; submit → AWAITING_VERIFICATION; verify → VERIFIED; return to actionable state with reason; block/unblock at actionable stages; N/A only with reason/authorized approval. Reopening verified tasks requires explicit authorized command and dependent gate revalidation. |
| Report | DRAFT | Submit → SUBMITTED → REVIEWED → APPROVED / RETURNED; returned report can be revised/resubmitted; approved content cannot be silently overwritten. |
| Design | DRAFT | Submit → SUBMITTED → APPROVED / REJECTED; create new revision for correction; prior approved becomes SUPERSEDED atomically. |
| BOQ | DRAFT | Approved plan becomes current; prior approved becomes SUPERSEDED atomically without rewriting orders/receipts/installations. |
| Test package | DRAFT | Submit, approve or return; confirm required current attempts reviewed and pass or authorized N/A; failed required results prevent approval. |
| Handover | DRAFT | Submit, approve or return; approved items and evidence checked; amendments create new revisions. |

Use named command endpoints (e.g. `/tasks/:id/verify`, `/stages/:id/complete`, `/projects/:id/close`) rather than unrestricted status writes. All commands require authorization, current version/lock, validation, mutation + history/audit in one transaction. Do not allow unverified tasks to satisfy an explicitly verified-work gate; a non-verification task still needs an authorized acceptance if counted in verified installation progress. If inputs reopen or evidence approval is revoked, invalidate dependent passes and require review of completed downstream stages; block closure until consistent. Do not silently overwrite prior closure; use reopening/correction policy. Critical dependencies and closure use a consistent transaction with project/workflow locking to avoid time-of-check/time-of-use races.

### 5.3 Gate and progress definitions

Gate types: all mandatory stage tasks verified/authorized N/A, selected required approvals approved, selected required documents approved, commissioning approved, handover approved, manual authorized signoff. Store evaluated evidence and outcome in append-only history. Reevaluate current prerequisites at stage completion; a previous cached pass is not sufficient. Define gate configuration schemas and typed references in API, verify same project identity for every reference. Manual signoff cannot silently bypass a mandatory domain prerequisite.

Progress indicators are separate, not averaged into a single opaque number. All weights positive. Exclude only authorized N/A records; include blocked, unfinished and awaiting verification work. By default include all configured applicable weighted stages for lifecycle, all applicable installation-category tasks for installation, required applicable document requirements for documentation. Numerator is respectively completed stages, verified installation tasks, approved requirements. Return `null` (not configured) if denominator is zero. Keep exact decimal until display rounding. Mark progress as calculated as of a timestamp/version. Example: verified 20+20+15 of total 100 = 55% regardless of number of daily reports. Completion remains gate-dependent even at 100%.

## 6. Engineering, tests and documents

Catalog details separated from project equipment snapshots. Validate equipment category/subtype consistency, MPPT belongs to inverter, string uses module-type equipment, module counts and MPPT indexes are valid for approved design specifications or explicitly reviewed overrides. Inverter instances must be individual rows to avoid ambiguous MPPT association. No frontend engineering calculation becomes an approved design without engineer authorization. Validate DC/AC capacities and derived totals against configuration; preserve override reasons. Prevent editing accepted revision content; use a new draft on changes. Use project-level locks/partial unique indexes to allow one approved design and BOQ revision per project. Approve by superseding old before promoting new in a single transaction. Reject supersedes links with wrong site/type or lineage and validate exact revision targets.

Surveys: typed roof/electrical subtype exactly matching parent inspection, one corresponding details row before submission, retain prior version on amendment; support evidence document/photo links. Approval requires actual reviewer and date. File objects are project-specific; links point at the correct document version/photo. Final handover snapshots approved test packages, required documents, signed evidence and outstanding issues. Readiness checks must refer to the current accepted design (or explicitly approved exception) and correctly scoped evidence. Test criteria snapshots record the actual unit, acceptance condition, authority/standard revision or engineering basis. Use numeric or qualitative values depending on requirement; retain attempts, instruments, reviewer and result. Do not compute compliance based solely on generic measurements. For test targets validate equipment/string design equals package's design revision. Signed handover document may be a document version; compile package of exact versions plus final project details. E-sign infrastructure not included; upload signed evidence initially.

## 7. Inventory accounting (core business rules)

### 7.1 Two inventory modes, one ledger

`stock_locations.scope = COMPANY` has no project; shared across authorized projects. `PROJECT` has exactly one owning project (optionally a site in that project). Multiple locations in either scope are supported. Direct-to-project receipts are valid. Never model project stock as an extra shadow count of shared stock. All physical stock comes from stock movements, and both scopes use the same location/material position projection. A project can use shared and exclusive sources but cannot take another project's exclusive stock. Authorized transfers from project stock to a shared location require a return/release and documented authorization; a project-to-project transfer must pass through the shared location or a dedicated controlled flow not in MVP.

### 7.2 Movement semantics

| Kind | Source | Destination | Effect on total company physical stock |
|---|---|---|---|
| RECEIPT | External/null | Shared or owning project location | +qty |
| TRANSFER | Location A | Location B in allowed scope | 0 |
| ISSUE | Shared warehouse | Receiving project's exclusive stock location | 0; consumes associated reservation if applicable |
| INSTALL | Owning project's stock | Null (installed/consumed) | −qty |
| RETURN | Owning project's stock | Authorized shared location | 0 |
| ADJUST_IN | Null | Authorized location | +qty; mandatory reason |
| ADJUST_OUT | Authorized location | Null | −qty; mandatory reason |
| REVERSAL | Inverse direction of original lines | Inverse direction | Opposite of original; exact full reversal once |

A location-to-location movement has a single positive-quantity line, never two independently posted movements. Reserve/release events do not touch on-hand. Reservation CREATION inserts `stock_reservations` + RESERVE event; CONSUME during issue releases that reserved amount while the physical stock transfers. Restoration on an issue reversal requires reinstating reservation and valid availability; reject reversals when downstream use/installation makes them impossible without appropriate earlier reversals. For direct project receipt or project-initiated installation, allow unreserved consumption only within policy and available stock, without consuming another active reservation. A dedicated installation reversal returns stock to the original location subject to authorizations and as-built correction. Reject invalid direction and location scope. Reversal rows must not claim original receipt/issue line IDs (unique posting); use original header link and exact inverse lines. Lock original header and all affected stock positions in stable order.

### 7.3 Transactionally maintained quantities

- Physical on-hand at a position = sum(posted incoming line qty) − sum(posted outgoing line qty). Include reversals using their signed direction.
- Outstanding reservation = sum RESERVE/RESTORE − sum RELEASE/CONSUME; never negative or greater than valid reserved amount. Status derives from remaining amount; original qty immutable. Sum outstanding reservations gives position reserved qty.
- Available = on-hand − outstanding reserved; always nonnegative. Position rows uniquely keyed by company/location/material. No manual edits; reconcile from ledger and reservation events, alert on discrepancies.
- BOQ required and approved = current accepted BOQ revision values. BOQ identity `boq_lines` persists across revisions; do not change its SKU if referenced. Use new line if SKU changes. Ordered = valid committed PO line quantities minus cancellations/amendments, linked by stable BOQ line; received = posted receipts attributable to that line, net reversals. Shared replenishment receipts without project reference stay unallocated until reservation/issue, not automatically credited to every BOQ. Issued and returned = net ISSUE and RETURN movement amounts attributable to line (exclude reversal rows from gross; apply net inverse to original kind). Installed = net INSTALL. Reserved = outstanding events for line. Remaining to install = max(approved_qty − net installed, 0); show over-install variance separately. Remaining to order and procurement shortfalls are distinct; don't infer from inventory alone. If multiple BOQ lines reference the same SKU, allocate via stable line identity explicitly; unassigned activity is shown separately rather than prorated silently. Sum movement effects by company and project, without double-counting issue/receipt and transfer quantities.

### 7.4 Inventory command transaction

1. Check company/project/warehouse authorization and idempotency key; duplicate key and same payload returns prior result, different payload rejected. Create/lock required position rows in deterministic location/material order (`INSERT ... ON CONFLICT DO NOTHING` then `SELECT ... FOR UPDATE`).
2. Validate unit, decimal precision, project location ownership, BOQ/material match, source document and status, ordered/received limits, reservation validity, direction and quantity. Lock associated PO/receipt/issue/reservation and any posted movement referenced for reversal.
3. Compute resulting on-hand and reserved amounts; reject if any position would violate nonnegative or reserved ≤ on-hand. For issue, unreserved portion cannot use other projects' allocations. No separate frontend balance manipulation.
4. Insert immutable stock header and lines; append reservation events; update position projections and associated document statuses together; record audit with same request ID. Commit once. If any failure, roll back all writes. Retry safe conflicts/deadlocks with the same idempotency key. Use serializable or explicit locks with proven consistency and retry strategy.
5. Reconcile the projections against ledger/events and source links periodically; no manual overwrite. Authorized corrections are compensating movements.

**Example:** company warehouse receives 100 panels. Reserve 30 for Project A: on-hand 100, reserved 30, available 70. Issue all 30: company warehouse 70, reserved 0; Project A warehouse 30. Install 20: Project A warehouse 10; company physical total 80. Return 5: company warehouse 75; Project A warehouse 5; physical total still 80, installed quantity 20. Project B cannot reserve Project A's remaining five without an authorized release/transfer. The application should never count reservation or issue as physical consumption.

The DDL enforces direction presence, different source/destination, positive quantities, balance inequalities, foreign keys, unique posting sources and append-only ledger records. It does NOT automatically post balances, enforce all movement-kind/direction or source-document rules, prevent dependency cycles, or perform exact reversals. Those require tested domain transaction services. The initial design expects one posted movement line per receipt/issue line, so split receipts/issue across source document lines before posting; support partial PO receipts through multiple receipt lines. Commercial inventory costing/accounting methods (FIFO/weighted average, landed costs) are not specified; optional line cost is informational for MVP.

## 8. Dashboard read models and performance

Query underlying scoped domains with explicit fields, bounded page size and indexed filters. Use `(company_id, project_id, ...)` and `(company_id,status,date)` keys where relevant; automatically index leading FK columns where not covered. Use measured query plans to refine; schema includes many indexes because the relational design has many FKs. Add full text search/GIN or materialized views only when query patterns justify it. Cursor pagination for larger histories; order deterministically by event time + UUID. No cross-company cache. Dashboard may cache scoped summaries with explicit refresh/invalidation version; never use cached approval state to authorize writes. Delay definitions: target date passed and project active/not completed or planned mandatory stage overdue; pending approvals filtered by status; show blocked tasks plus unresolved issues and late deadlines. Reported totals must respect project membership and user filter.

## 9. Future extension seam: Solar Designer and offline use

SolarWise project IDs are canonical. `integration_project_links` maps provider project IDs by company, `integration_imports` deduplicates external revisions/checksums and captures review/import status. A connector uses scoped service authentication; a proposed data contract contains project/site UUID, design revision ID, external revision ID, capacities, equipment/MPPT/strings, routes and optional BOQ proposals. External IDs are mapped, not trusted tenant authority; check ownership, payload schema, units and compatibility; record review. Imported records create draft design/BOQ revisions. Avoid automatic overwrite of active inventory or approved engineering data. Integration API/version, error protocol, auth mechanism and write ownership details depend on Solar Designer's actual interface; not established here.

UUIDs, row versions and idempotency requests prepare for offline drafts. Future sync needs tenant-scoped local storage, incremental change feed, tombstones or deletion markers, encrypted storage where feasible, explicit server conflict rules and session expiry. Offline fields and sync payloads not part of initial API. Posting stock, verification, approval and closure always require authoritative online commit.

## 10. Migration strategy and implementation slices

Prefer a reviewed canonical SQL migration tracked in Prisma Migrate. If instead starting with `prisma migrate dev --create-only`, add RLS, append-only triggers, raw CHECK constraints, partial indexes and grants from SQL before applying; confirm actual generated SQL matches constraints; do not apply both baselines. Prisma mirror uses `solarwise` schema and Prisma 6-style client/data source; adjust config for whichever pinned version is installed. Use a dedicated shadow/development DB for validation; `prisma validate`, `prisma format`, generated client and integration tests. Introspect from the applied schema as appropriate; raw SQL features may not round-trip through Prisma. Never use `db push` as a production migration strategy.

| Migration slice | Tables / changes | Exit criteria |
|---|---|---|
| 001 Core tenancy | companies, users, permissions, roles, members/invites; restrictions, RLS policies, grant provisioning | Two tenants, member onboarding and direct SQL isolation tests. |
| 002 Project identity | clients/contacts, projects/sites, project members/status history, audit/idempotency | Cross-company and cross-project FKs, scoped authorization and locking tests. |
| 003 Private evidence foundations | file_objects, documents/versions, photos, approvals/requirements | Private uploads/downloads, exact version references, access tests. |
| 004 Workflow engine | templates/versions, stage/task graphs, gates, snapshots, histories | Seed/default + custom publish; cycle rejection; immutable version; snapshot + verification progress. |
| 005 Engineering & surveys | design/equipment/MPPT/string/cable, inspection subtype/evidence | Typed configuration, approved revision, no mutation and evidence validation. |
| 006 Material management | suppliers/materials, BOQ revisions, stock locations/positions, PO/receipt, reservation/issue/ledger | Transaction + concurrency + reconciliation suite; shared and exclusive stocks both work. |
| 007 Operational reports | reports, visits, workforce, activities, usages/photos/history, issues | Independent report state machine; no task or stock mutation by approval. |
| 008 Testing & handover | templates/packages/requirements/results, evidence, handover | Failed test and unresolved required items prevent closure; history remains. |
| 009 Supporting seams | notifications, future mappings/imports; index/read model improvements | Idempotency, scoped queries, no active integration or offline sync yet. |

The provided single DDL is a consolidated reference baseline. Split and order it by dependencies (all foreign keys are emitted after tables in the consolidated file), and include RLS and grants before exposing each table to runtime. Add only backward-compatible migrations once data exists, backfill in controlled batches, test backups/restoration and migration rollback/forward-fix strategy. Use development seed data only in test/dev; production seeds are permission definitions plus tenant-owned workflow defaults, not fake projects. Store schema revisions in version control. On deployed release, update `CHANGELOG.md`.

## 11. Acceptance and verification matrix

| Test | Required outcome |
|---|---|
| Tenant A tries B's project ID in API, files, export and dashboard | Denied/no rows; no tenant B metadata disclosed. |
| Direct runtime SELECT with no tenant context / tenant A context | No tenant rows / only tenant A rows, including under pooled requests. |
| Insert project task with wrong company or another project stage | Composite FK / RLS rejects. |
| User lacks project membership or `task.verify` permission | Service denies even with same company ID. |
| Publish cycle in stage or task graph | Rejected; no partial update. |
| Existing project based on published template v1; edit v2 | Existing project snapshot unchanged. |
| Submit/approve report describing installation | No task verification or stock posting. |
| Stage with blocked mandatory task, incomplete required approval | Cannot complete; task still in denominator. |
| Concurrent reservations of 60 and 60 from 100 available | At most one succeeds; reserved ≤ on-hand. |
| Issue reserved stock and lose network after commit | Retry same idempotency key returns existing result; not duplicate. |
| Issue, install, return and reverse | Quantities reconcile, no negative stock, immutable original movement. |
| Project B uses Project A's stock | Rejected unless authorized release flow completed. |
| PO approved/received partly | Received net per line does not exceed authorized ordered qty except explicit authorized correction policy. |
| Change approved design/catalog, test criteria or BOQ | New revisions; historical design/criteria/BOQ remain intact. |
| Failed required commissioning test / unapproved handover | Closure denied; retest history preserved. |
| Future repeat external revision from Solar Designer | Deduplicated; cannot alter approved design without review. |
| Unauthorized file key reuse across projects | Composite FK or authorized file service rejects. |
| Backup restoration and migration replay | Data and raw SQL invariants/RLS survive restore. |

## 12. Open implementation items (not additional product decision requests)

Define exact permission matrix/actions, transitions and gate JSON schema, transaction methods and tests; select pinned framework versions and hosting, establish object storage/auth strategy, plan inventory accounting future needs, confirm authority-specific survey and commissioning templates, finalize Solar Designer API contract when interface is known. Database design does not provide automatic lifecycle, material, engineering/compliance or permission service logic; the above constraints and services are explicit requirements. Finalize API contract after reviewing the database draft, before dashboard design and coding.
