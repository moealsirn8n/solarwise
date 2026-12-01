# SolarWise — Backend API Design

**Version:** 1.0 · proposed contract for approved product architecture  
**Baseline:** SolarWise v1.0 Architecture and Database (88 tables)  
**Status:** Pre-development contract; no backend or database deployment performed.

## 1. Scope and decisions

The API is a versioned REST interface (`/api/v1`) implemented in NestJS and TypeScript with PostgreSQL, Prisma and private S3-compatible object storage. The UI consumes the API; it never writes database tables or stock balances directly. The accompanying `ENDPOINT_CATALOG.csv` (269 proposed operations) is the operation-level index: route, scope, permission, request fields, success response, persistence and principal invariant. Required payload fields use `!`, optional fields use `?`; notation is a design shorthand, not an executable validation schema. `PERMISSIONS.csv` lists proposed role defaults; `PHASE_1_ACCEPTANCE.md` defines the implementation gate. The original five architecture files remain unchanged.

Implementation defaults chosen for this contract (not additional user-approved decisions): first-party secure cookie sessions, a company-specific active context, aggregate ETags, cursor pagination, narrowly scoped role grants, no self-approval for sensitive engineering/test/handover records by default (owner-approved policy exception must be auditable), and a configurable file-size limit. The baseline has no session persistence, invitation revocation field or outbox; see section 13. No external integration writes or offline sync endpoints are activated in MVP. English initially; company timezone/currency from settings.

## 2. Runtime architecture and responsibility

```mermaid
flowchart TD
  UI[Responsive React web] --> API[NestJS REST controllers]
  API --> AUTH[Session and active membership guards]
  AUTH --> PERM[Action and resource authorization]
  PERM --> SVC[Domain command/query services]
  SVC --> TX[Tenant transaction + audit/idempotency]
  TX --> PG[(PostgreSQL + RLS)]
  SVC --> FILE[Private object storage adapter]
  SVC --> JOB[Post-commit worker / future outbox]
  PG --> READ[Authorized read services]
  READ --> UI
```

Modules: auth, companies, members/roles, clients, projects, workflows, engineering, inspections, files, documents, approvals, inventory/procurement, reports/issues, testing, handover, audit/notifications, dashboard and integration adapters. Controllers authenticate/validate and map DTOs; guard/policy services resolve action/record scope; application services own transactions; domain services evaluate rules; repositories receive the transaction client; storage adapters issue signed operations; query services return explicit response projections. A module must not update another module's aggregate directly; use its service within the same transaction. No generic CRUD endpoint for arbitrary tables, raw SQL or generic status patches. Audit/inventory/history records are read-only via API.

## 3. HTTP and representation conventions

- Public routes: registration, login, invitation acceptance and liveness. Session routes: current identity, own memberships, context selection, logout; no tenant data until active context set. Tenant routes use the selected company from the verified session, never body/query companyId. Project routes nest under `/projects/{projectId}`. IDs are UUID; project references are display/search keys only. All project IDs, child IDs, evidence IDs and shared material IDs must resolve under their authorized scope.
- JSON camelCase; SQL snake_case mapping in explicit DTO mappers. UUID strings, ISO 8601 UTC timestamps, `YYYY-MM-DD` local work/planning dates, numeric quantities/costs as decimal strings (up to DB scale), monetary currency ISO 4217. Integer counts, booleans as JSON primitives. No float arithmetic for inventory. Missing fields in PATCH unchanged; explicit null only for nullable fields. Unknown fields, server-owned actor/company/status fields rejected. Max request body/paging caps and content-type checks. Response objects exclude password hashes, invitation tokens, storage keys and other internal credentials. No arbitrary JSON field projection.
- Resource GET returns `200 {"data": {...}}`; create `201` and Location header, update/command `200 {"data": {...}}`; successful logout `204`. Lists `200 {"data": [...], "page": {"limit":25,"nextCursor":null}}`; `limit` default 25, max 100. Opaque cursor encodes deterministic ordering (e.g. createdAt DESC, id DESC), tenant and filter fingerprint, signed or validated server-side; rejected on changed scope. Whitelist filters and sort per endpoint, no automatic full nested graphs. Text search bounded and parameterized. Use explicit detail endpoints for child collections. Stable pagination on immutable sort keys, document live-list consistency limitations.
- Error body `{ "error": {"code":"STOCK_INSUFFICIENT","message":"Available stock is insufficient.","details":[],"requestId":"..."} }`. No SQL messages or inaccessible IDs. `400` malformed input, `401` absent/expired session, `403` action denied for accessible context, `404` missing/inaccessible target (including foreign company/project), `409` business conflict/duplicate/invalid transition/idempotency payload mismatch, `412` stale ETag, `422` well-formed semantic validation error, `428` missing If-Match for protected writes, `429` rate limit, `503` temporary dependency unavailable. Return request ID every time. Codes include INVALID_DEPENDENCY, GATE_NOT_MET, IMMUTABLE_REVISION, APPROVAL_REQUIRED, OWNER_REQUIRED, STOCK_INSUFFICIENT, RESERVATION_CONFLICT, PO_LIMIT_EXCEEDED, REVERSAL_BLOCKED, FILE_NOT_READY, DESIGN_MISMATCH, PROJECT_CLOSED, STALE_VERSION, IDEMPOTENCY_CONFLICT.
- Mutable aggregates expose `rowVersion` and strong `ETag: "<version>"`; PATCH, PUT and state changes require `If-Match`. Child changes lock and increment parent version in the same transaction (e.g. report workforce, design strings, workflow draft graph). Template editing checks workflow-version rowVersion; project workflow graph also increments changeVersion. Missing version on a new immutable post is permitted only if the affected source aggregate versions are supplied where relevant. Read versions come from the database, not timestamps. Reject conflict; never silently merge.
- Mandatory `Idempotency-Key` on create and business command POST routes (except auth/control and signed-upload URL issuance as noted). Bind actor membership + operation + key; hash canonical request body, route params and precondition, never store secrets. Unique claim, execute domain mutation and completion reference atomically. Concurrent duplicate waits/retries or returns 409 KEY_IN_PROGRESS; same key/different payload 409. Reauthorize replay and return canonical resource reference/current result (do not promise byte-identical historical output; schema stores only response_ref). After a committed mutation a retry must not create duplicates even if ETag stale: resolve authorized matching key before ETag validation. Do not cache 4xx as successful command. Treat registration, login, invite accept separately with rate limits, unique constraints and atomic token consumption. Side effects after commit must be separately deduplicated.

### Example: create a project

```http
POST /api/v1/projects
Idempotency-Key: 93f1a14b-b8a3-4da7-9722-3c503a30a477
Content-Type: application/json
```
```json
{"clientId":"09e58475-5f6a-4f6c-b351-2405fdc73e78","reference":"SW-2026-001","name":"Commercial Rooftop PV","application":"COMMERCIAL","systemType":"ON_GRID","targetDate":"2027-03-31","workflowVersionId":"93f1a14b-b8a3-4da7-9722-3c503a30a478"}
```
```http
201 Created
Location: /api/v1/projects/4fa40213-a538-4719-8c02-107576c159ca
ETag: "1"
```
```json
{"data":{"id":"4fa40213-a538-4719-8c02-107576c159ca","reference":"SW-2026-001","name":"Commercial Rooftop PV","status":"DRAFT","rowVersion":1}}
```

## 4. Access model and authentication

Proposed first-party session flow: TLS; opaque random session token in Secure, HttpOnly, SameSite=Lax cookie with narrow domain/path; hash server-side token, rotate after login/context change, CSRF synchronizer token plus Origin validation for mutations; idle and absolute expiration, session revocation on logout/password reset/account suspension. CORS allowlist exact trusted API origins, no wildcard with credentials. Passwords Argon2id with tuned parameters; generic authentication failures, rate limiting per IP/account; invite tokens cryptographically random, one-time and hashed. Password reset and verification require controlled token storage and delivery; not implemented by design files. No membership enumeration via login/registration/invites. Use session store with durable revocation behavior or identity provider selected in Phase 1. No JWT in localStorage. Current-user endpoint can show only own memberships; active company selection must validate membership and company status. Tenant user records are company memberships, not global users. No global admin API in tenant application.

Authorization = active account AND active company AND active membership AND explicit permission AND resource scope. `project.read_all` bypasses assignment only within active tenant; other project actions still need their named permission. All assigned users need active project membership; tasks assigned to them require ownership or coordinator permission for field changes. Roles cannot grant rights the grantor does not have, alter protected owner semantics, or remove the last active owner. Company managers may not infer projects outside their scope via lists, exports, notifications, shared purchase order rows, cache or error messages. Shared inventory/procurement is a company-wide privileged scope; a project-only user sees project BOQ/own reservations and movements only, not other project's PO links, supplier costs or ledger details. `inventory.cost_read` gates unit prices, costs and price-derived fields. Roles are seed defaults (matrix), not hardcoded string checks. Storekeeper permissions launch at inventory phase; technician and client roles later.

Tenant transaction pseudocode:

```ts
const context = await auth.resolveActiveMembership(session);
return prisma.$transaction(async tx => {
  await tx.$queryRaw`SELECT set_config('app.company_id', ${context.companyId}, true)`;
  const actor = await members.requireActive(tx, context.memberId, context.userId);
  await policy.check(tx, actor, operation, projectId, targetId);
  // idempotency -> lock aggregate -> validate -> write -> audit -> finish
  return handler(tx, actor);
});
```

All tenant DB access through this transaction client, including reads/jobs and signed download authorization. Recheck critical roles inside transaction and synchronize deactivation with writes via membership locking. RLS uses a non-owner, non-bypass runtime account; distinct migration and restricted auth/provisioning roles; no direct browser database access. No raw SQL interpolated strings. Bootstrap atomic company + owner membership + role grants + predefined templates (published only after validation) through restricted provisioning service. Use same project/key relationship checks for attachments and search. Cache includes company, principal/scope, filters and permissions generation; invalidate on access changes; no private data in shared browser caches. Logs redact secrets and signed URLs; audit actor is scoped member ID and correlation ID.

## 5. Project and workflow contract

See catalog for paths. Create client/contacts, project identity and sites, membership assignments, listing and project overview. Project creation can initialize a published workflow snapshot atomically (otherwise DRAFT with explicit initialization before start). No unrelated operational data in overview. `project.start` requires team/site and valid instantiated workflow; hold/resume/cancel/reopen reason recorded. Closing requires current mandatory stages/gates, accepted approvals/documents, approved commissioning/handover and resolved/accepted required issues. All closure and prerequisite changes share project/workflow lock; completed projects read-only except explicit reopen. Restrict cancellation/archiving to audited authorized commands; lifecycle status separate from archive timestamp. No automatic checklist completion from report or material movement.

Workflow draft replacement request is an atomic structure, with stable client-side codes for graph references, not cross-company IDs:

```json
{"stages":[{"code":"INSTALL","title":"Installation","sortOrder":1,"weight":"1","mandatory":true}],"stageDependencies":[],"tasks":[{"code":"MOUNT","stageCode":"INSTALL","title":"Mount structure","category":"INSTALLATION","weight":"1","mandatory":true,"requiresVerification":true,"sortOrder":1}],"taskDependencies":[],"gates":[{"stageCode":"INSTALL","gateType":"MANDATORY_TASKS_VERIFIED","title":"Verify installation","mandatory":true,"configuration":{}}]}
```

Publish validates unique codes, graph DAG, references, nonempty mandatory scope and positive weights. Optional parallel stages; order not dependency. Template gates use symbolic task/requirement codes or typed selectors; resolve actual IDs on project instantiation or explicit project gate configuration, block unresolved mandatory gates. `REQUIRED_APPROVALS` and `REQUIRED_DOCUMENTS` require explicit same-project approved IDs or validated required-domain selectors; `COMMISSIONING_APPROVED` and `HANDOVER_APPROVED` refer to current accepted scope; `MANUAL_SIGNOFF` requires named authorized member action and reason, never replaces a mandatory domain requirement. Project graph change is an explicit patch operations array (add/update stages/tasks, dependencies and gates; never erase verified history); require graph version, audit diff, reject deletion of referenced/history records, allow N/A through named authorization. Keep source version immutable; clone draft successor. For custom project without template, create empty draft workflow and add validated graph before start.

| Aggregate | Commands and target states |
|---|---|
| Project | start DRAFT→ACTIVE; hold ACTIVE→ON_HOLD; resume ON_HOLD→ACTIVE; cancel DRAFT/ACTIVE/ON_HOLD→CANCELLED; close ACTIVE→COMPLETED; reopen COMPLETED→ACTIVE |
| Stage | start NOT_STARTED→IN_PROGRESS; block NOT_STARTED/IN_PROGRESS→BLOCKED; unblock BLOCKED→IN_PROGRESS (if prerequisites satisfied, otherwise NOT_STARTED); complete IN_PROGRESS→COMPLETED; exclude NOT_STARTED/IN_PROGRESS/BLOCKED→NOT_APPLICABLE; reopen COMPLETED/NOT_APPLICABLE→IN_PROGRESS or NOT_STARTED after checking prerequisites |
| Task | start NOT_STARTED→IN_PROGRESS; complete IN_PROGRESS→COMPLETE; submit COMPLETE→AWAITING_VERIFICATION; verify AWAITING_VERIFICATION→VERIFIED; return COMPLETE/AWAITING_VERIFICATION→IN_PROGRESS; block actionable state→BLOCKED; unblock→NOT_STARTED/IN_PROGRESS according to dependencies; exclude authorized actionable→NOT_APPLICABLE; reopen VERIFIED/NOT_APPLICABLE→IN_PROGRESS or NOT_STARTED |

Verification is separate from completion; even a task with requiresVerification=false needs authorized acceptance to count as verified. Verification checks current prerequisites, evidence when required, reviewer eligibility and reason for overrides. Blocked items remain visible. Reopening a verification/approval invalidates dependent gate readiness, reopens affected completed stages (recursively where dependency requires) with history; refuse mutation of closed project until reopened. Do not store stale pass as authority. Every change writes status history/audit. Stage, task, approval and closure commands lock project first to serialize conflicting gate mutations.

Progress endpoint returns three independent metrics with exact weight totals and decimal percent or null for zero denominator, status breakdown, blocking reasons, asOf timestamp. Lifecycle uses completed applicable stages/total applicable stage weights; installation verified applicable INSTALLATION tasks/total; documentation approved applicable required document requirements/total. Only authorized N/A excluded. No report or material consumption input to verified progress. Dashboard uses same service. Example 55/100 = 55% verified, regardless of report count.

## 6. Engineering, inspection and document contracts

Equipment catalog company-owned, revisioned and typed PV_MODULE/INVERTER/BATTERY/MOUNTING/OTHER. Use catalog ID + immutable snapshot in project design. New revisions are drafts; corrections clone prior revision content with fresh child IDs and lineage. Draft design edit graph validates quantity, units, inverter instance quantity=1, MPPT bounds/uniqueness, string module equipment type and revision, per-string module count and engineering override reason. Grid and equipment JSON schemas must be typed and versioned. Compute derived DC/AC totals using decimals and expose validation issues; never approve automatically. Submit DRAFT→SUBMITTED; approve SUBMITTED→APPROVED under project lock, supersede prior approved atomically; reject SUBMITTED→REJECTED. Check dependent BOQ/tests and gate readiness with current approved design. Approved content immutable; no patch status. Source MANUAL initially; integration import reserved later.

Inspections typed ROOF/ELECTRICAL; create with site, type, inspectedAt and corresponding subtype payload; verify complete subtype and evidence before submit. DRAFT→SUBMITTED→VERIFIED or RETURNED; revise RETURNED in place draft with history or create new revision from verified, supersede predecessor only on new verification. Capture reviewer, actual date and evidence. No fixed engineering acceptance limits inserted without project/authority standard. Evidence must belong to same project and READY objects.

Files: POST project `/files/upload-intents` body `{contentType,byteSize,sha256}` authorizes, allocates opaque server key and PENDING metadata, returns short-lived signed PUT/POST and fileId (never accept client storage key). Client uploads direct to private bucket. POST `/files/{fileId}/finalize` verifies object size, checksum, media type and scan state; READY only after approved scanning policy, errors recorded as QUARANTINED or REMOVED according to lifecycle policy; retry/reconcile orphan objects, stale intents expire. Multipart uploads later if needed. Content max configurable initially e.g. 25 MiB ordinary photo/document; enforce server-side not just UI. GET download URL authorizes project and file READY, issues short-expiry signed URL; `Cache-Control: no-store`, no permanent public link. Revocation cannot invalidate already-issued presigned URL immediately; keep expiry short and use proxy download for stricter revocation. Photos and document versions link exact file IDs; immutable bytes, no replacing versions. Photo metadata and categories separate from documents, no EXIF location extraction by default.

Document versions DRAFT→SUBMITTED→APPROVED/REJECTED; approval supersedes prior approved in transaction (schema needs one-current-approved invariant checked in service; add unique index if missing). `document_requirements` approval links exact approved version or approval ID, N/A with reason. Authority approvals PENDING→SUBMITTED→APPROVED/REJECTED, reject/resubmit, N/A only authorized. Revocation is explicit reset to PENDING and history/audit, invalidates gates; no claim of external authority verification unless recorded with evidence. Document archive blocked for required live evidence. No unrestricted file delete; garbage collect only unreferenced failed/expired intents.

## 7. Inventory & procurement — transactional API

The stock ledger and `stock_positions` are backend-maintained projections, never editable quantities. `COMPANY` stock location has no project; `PROJECT` location requires owning project and optional same-project site. Exclusive stock cannot serve another project. Project-to-project transfers in MVP must go through authorized return to shared stock then issue to other project. Unit fixed on material referenced by ledger; create new SKU for incompatible changes. BOQ stable lines preserve material identity, revisions DRAFT→APPROVED/REJECTED, prior approved→SUPERSEDED. Approved quantity/cost history immutable, costs limited by permission. PO purchase lines may link a project and BOQ line; mixed company-wide orders accessible only to company-wide procurement users. DRAFT→APPROVED→ORDERED→PART_RECEIVED/RECEIVED; cancel unreceived draft/approved/ordered order only if no posted receipts or valid commitments; partially received cancellation/amendment needs dedicated migration/line accounting, not arbitrary overwrite. Receipt DRAFT→POSTED or CANCELLED; issues DRAFT→POSTED or CANCELLED. Posted receipt/issue document stays posted historically after movement reversal; net effective quantity derived from ledger. No silent status reversal or duplicate posting. A full movement reversal may update PO derived status back to ORDERED/PART_RECEIVED; no partial reversal in MVP.

Common movement commands use positive decimal quantity in material base unit, source/destination, optional project BOQ line, and reason as needed. Receipt and issue posting use locked draft lines; client never submits a second independent stock movement for them. Reservation creation adds reserve event; release appends RELEASE; issue atomically CONSUMEs associated reservation (optional reservation must match project/material/location); if mixed reserved/unreserved, validate quantities and free availability. Install consumes owning project stock only. Return to shared requires authorization. Stock adjustment requires reason and privileged permission. Movement reversal locks original and checks full exact inverse, downstream availability, no second reversal, restores reservation if valid and re-evaluates procurement/BOQ projections. Do not re-use receipt/issue source IDs on inverse rows. No direct POST of ledger table. Quantities are never negative on-hand nor reserved > on-hand.

```http
POST /api/v1/projects/{projectId}/reservations
Idempotency-Key: 44825588-087b-4f95-918f-b25474cfddd3
```
```json
{"locationId":"<uuid>","materialId":"<uuid>","boqLineId":"<uuid>","quantity":"30"}
```
Response: reservation ID and status, reserved quantity, authorized available quantity, rowVersion. A reservation is not a stock movement.

Posting `POST /projects/{projectId}/material-issues/{issueId}/post` requires If-Match and idempotency. Within transaction: authorize project and stock operation; claim key; lock project, issue and reservation/PO source rows in documented order; upsert position rows and lock sorted by location/material; validate status, source/target scope, quantities, original units and BOQ links; compute all resulting balances; append one movement header and one positive line per transfer, append reservation events, update projections/status, write audit; commit once. All stock operations use the same global lock order and bounded deadlock/serialization retries. Reconciliation compares positions against movement sums and outstanding reservation events; report discrepancy, never overwrite via UI. Integration tests must include overlapping issues from two projects and duplicate requests.

Read APIs: material register exposes required/approved/ordered/received/allocated(outstanding reservations)/issued/installed/returned/remaining-to-install + over-install variance, using stable line attribution, net reversals and explicit unattributed quantity. Shared warehouse receipts do not inflate project received quantity. Position list exposes onHand, reserved, available with location scope. Reports can reference an existing movement line for observed use; posting report never installs material. `inventory.cost_read` permits costs independently.

## 8. Daily reports, workforce and issues

Create report with local work date, reference, summary. Draft details endpoint replaces only draft child arrays (visited sites, workforce, activities, material observations, photo IDs), validates same-project references and hours nonnegative; optional workforce membership active, preserve historical names. Draft updates have version checks; new draft creation has an idempotency key. Submit DRAFT→SUBMITTED; review SUBMITTED→REVIEWED; approve REVIEWED→APPROVED; return SUBMITTED/REVIEWED→RETURNED with reason; reopen RETURNED→DRAFT for correction, retain history; approved record immutable, create amendment with fresh revision and supersedes link. Baseline lacks SUPERSEDED for reports: current effective report means highest approved revision of reference, old approved revisions preserved; do not sum amendments together. Review and approve distinct permission commands (may be same authorized reviewer if company policy allows). Reports do not automatically progress tasks, post stock, or close issues. Issue creation may reference same-project task/report, severity/assignee; OPEN→IN_PROGRESS→RESOLVED or ACCEPTED with resolution, acceptedBy; reopen resolved/accepted by authorized command, invalidate closure readiness. Closure checks unresolved required/critical issues per approved policy (baseline no required field on issues; default all unresolved issues block closure unless formally accepted).

## 9. Testing, commissioning and handover

Test template draft contains typed requirement items, required flag, unit, criteria and governing standard reference; publish/retire immutable; create successor version. Package snapshots template requirements and optional exact approved design targets; add custom requirements only in draft. Record attempt number transactionally, numeric/text/boolean value exactly matching kind (N/A can omit value with reason), date, instrument, evidence, actual result and criteria snapshot. Authorized review checks instrument/criteria/unit/target design, result and override/N/A justification. Failed attempts never disappear; latest reviewed attempt counts only if no newer unreviewed attempt, required results PASS or authorized N/A. Package DRAFT→SUBMITTED→APPROVED/RETURNED; returned package may resume DRAFT and append attempts. Approved package immutable; create new package with same design basis for retest and explicitly designate relevant package in gates/handover. Baseline has no package supersedes/current marker, so current package selection must be explicit; add linkage migration if needed. Reject obsolete design evidence unless approved exception policy implemented. No invented compliance thresholds. Evidence files authorized.

Handover record DRAFT→SUBMITTED→APPROVED/RETURNED; returning requires reason, resume draft; approved revisions immutable, amendments supersede old only on approval. Items PENDING→VERIFIED/NOT_APPLICABLE with authorized member and evidence/reason. Required deliverables include approved installation work, required approvals/documents, commissioning, accepted/resolved issues, final drawings and photos, signed client evidence. `readiness` returns each check and blocking reasons; approval rechecks within project lock and writes audit. Package manifest returns exact accepted file versions and project snapshot; binary export generated on demand after authorization or future durable job. No e-sign integration, use signed document upload. Handover approval does not itself close project; `project.close` performs atomic final readiness check. To preserve an immutable handover manifest beyond current schema, store approved manifest in immutable document version or add dedicated snapshot table (see gap list).

## 10. Dashboard, audit and read performance

Read-only dashboard summary defined after domain services work. Company-level metrics include total/active/completed projects, pending approvals, overdue active project stages/tasks and blocked work, upcoming deadlines and recent activity. Project-only role uses authorized project subset. Filters `from`, `to`, `managerId`, `status`, `application`, `systemType`, `siteId`; date range must identify metric time basis (project createdAt for total, current state counts as-of now, due date for deadline lists). Separate endpoints for summary/deadlines/attention/activity; cursor pagination for lists, query indexed columns; no full table loads. Define delayed as active project with targetDate < company local today or overdue mandatory incomplete stage/task. Do not mark pending approval as completed. Cache optional only after measuring; tenant and project scope in key, TTL and invalidation; expose asOf. Audit list filters action, entityType, projectId, actor, date; project history filtered by scope and field redaction, no global identity details. Notifications own recipient only, read command idempotent; future reminders/queues outside MVP. Detailed cost fields withheld without permission.

## 11. Future integration and offline readiness

Solar Designer mapping uses `integration_project_links` (company, project, provider, external project ID) and `integration_imports` (external revision, checksum, status, resulting design revision). Integration principal explicitly bound to tenant/project, no trusting payload companyId. Future import: authenticate, resolve mapping, validate contract and engineering data, dedupe external revision + checksum, stage DRAFT design and proposed BOQ, engineer review/approval, report outcome. Same revision/different checksum conflict, never overwrite approved design or post purchases/stock. No provider URLs, credentials or external API protocol assumed until Solar Designer contract obtained. Offline future: client-generated UUIDs, idempotency and rowVersion ready; local encrypted drafts, conflict-aware sync, stale permissions, device revocation, photo retries and tombstones need separate design. No offline endpoints or automatic conflict merge included now.

## 12. Phase sequencing and acceptance

1. Foundation: database validate/migrate, restricted auth/provisioning, sessions, company selection, membership/RBAC, tenant context/RLS, audit and tests. No dashboard.
2. Projects & workflows: clients, project/site/member access, snapshot graph, dependency permissions, progress. Minimal working views.
3. Engineering/inspections: immutable revisions and evidence; minimal file infrastructure earlier as needed.
4. Inventory: shared/exclusive stock ledger, procurement, reservation and concurrent posting integration tests.
5. Reports/library: report child edits, approval, full file management and document requirements.
6. Testing/handover: gated closure, then dashboard backed by actual services.
7. Future: maintenance, client portal, offline, integration and billing.

At each gate generate concrete OpenAPI from validated NestJS DTOs, run contract and database integration tests against disposable PostgreSQL, compare migrations to baseline, and update changelog. Endpoint catalog is a reviewed-design input, not a runnable server or generated Swagger file.

## 13. Schema and implementation gaps (must resolve before affected routes)

| Area | Required resolution |
|---|---|
| Sessions / account recovery | Baseline users table has no session, verification or password-reset records. Choose secure session store/identity provider and token migration; implement revoke, expiry and rotation. |
| Invites | No explicit revokedAt; use controlled expiry for revocation or add column, one-time consume under lock. Define email delivery; never return raw token to unprivileged clients. |
| Owner protection | Roles are configurable; add protected owner marker or invariant in provisioning/member policy, serialize owner changes. |
| Authorization bootstrap | Review restricted auth/provisioning query rights; forced RLS doesn't grant membership lookup by magic; exact role GRANTs and database tests required. |
| RowVersion | Mutable children that lack versions use parent aggregate ETag; ensure parent increments on child writes. No direct ORM writes bypassing service. |
| Persistent idempotency | Baseline reference-only response; define retention and immutable response if exact replay required. Audit/ledger unique source constraints stay permanent. |
| Document revocation | Need reviewed reset/revision policy and single-current-approved constraint; audit old approvals and invalidate dependent gates. |
| Report / inspection revision selection | Verify uniqueness and supersedes chain, choose current reviewed revision; approved report historical versions remain approved. |
| Tests and handover | Test package current-selection linkage/immutable handover manifest need explicit reference or schema additions; no ambiguous latest-by-date approval. |
| Inventory | Partial receipts/cancel amendments, returns with source attribution and reversal reservation restoration require explicit service tests. No blanket cancellation of partially received PO. |
| Notifications/job delivery | No transactional outbox in baseline; add before reliable asynchronous delivery/exports. Initially synchronous safe reads and post-commit best-effort signals only, no exactly-once claim. |
| Object upload | Validate actual storage state enum, scanner adapter, bucket policy, checksum and lifecycle; add metadata if quarantine/expiry details needed. |
| Permission/standard definitions | Seed role matrix and validate engineering/test criteria/gate configuration schemas with domain reviewers. |
| SQL/Prisma validation | Prior DDL and ORM are draft, not executed or Prisma CLI validated. Apply one canonical migration path, confirm RLS, composite FKs, index/trigger behavior and ORM mapping. |

Static catalog checks confirmed unique method/path patterns and that all 85 directly named database tables exist in the SQL baseline. The remaining three tables support cross-cutting idempotency and future integration. This does not validate endpoint behavior, DTO fields or SQL execution. No baseline schema changes are included in this package. These are implementation prerequisites, not claims that migrations or services are already complete.
