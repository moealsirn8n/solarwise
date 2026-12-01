# Phase 3 — Solar Engineering & Inspections (v0.3.0)

**Development preview.** Phase 3 is a source implementation increment based on v0.2.0. No production readiness certification is implied. All 88 original business tables and migration files 001–004 are preserved. The runtime remains parameterized PostgreSQL with transaction-local company scope and permissions; the original Prisma schema remains a design mirror, not a deployment migration tool.

## Implemented source

- Company-scoped catalog: PV modules (STC W, Voc, Isc, Vmp, Imp), inverters (type, rated AC kW, max DC V, MPPT count), batteries (chemistry, rated kWh and voltage), mounting/other. Models are immutable catalog revisions; each design captures catalog snapshots.
- Design editor: grouped panel quantities, separate inverter identities, multiple MPPTs and strings, batteries, cable routes, mounting and grid notes, optimizer model and total count. Nameplate DC/AC capacity, battery capacity, panel count and string count are derived, not entered independently. Drafts can be replaced atomically with If-Match; approved design is prioritized on overview. Copy a design into a new revision when needed. Submission/rejection/approval are explicit and auditable. Approval supersedes an earlier approved baseline only if that baseline still matches.
- Survey forms: roof and electrical, linked to a project site, with draft/submit/return/verify transitions, version number and audit. A new verified inspection supersedes the previous verified site/type baseline. Required minimum inputs are checked before submission; this is record completeness only.
- Technical requirements are project tasks in existing workflow stages, with due dates and mandatory flag. The existing assignment/verification flow applies; no automatic verified status. Requirements cannot be created in finalized stages.
- Standard workflow: completion of INSPECT requires at least one verified survey, and DESIGN requires an approved design in addition to the already-required verified tasks. This is a provisional minimum, not authority approval; ground-mounted and other survey requirements can be specified through custom tasks/workflows. Prior completed stages are not reopened. Custom workflows keep existing gates; they do not inherit this extra predefined-code check.
- New frontend pages: Equipment catalog; project Engineering, Inspections; technical summary in Overview; requirement form in Workflow. Uses existing server-side session scope. Action buttons may be visible to read-only roles; backend rejects forbidden operations.

## Implemented endpoints (under /api/v1)

| Method | Route | Permission |
|---|---|---|
| GET | /equipment-catalog | engineering.catalog.read |
| POST | /equipment-catalog | engineering.catalog.write |
| GET | /projects/:p/designs | engineering.read |
| GET | /projects/:p/designs/current | engineering.read |
| GET | /projects/:p/designs/:d | engineering.read |
| POST | /projects/:p/designs | engineering.write + engineering.catalog.read |
| PATCH | /projects/:p/designs/:d | engineering.write + engineering.catalog.read |
| POST | /projects/:p/designs/:d/submit | engineering.write |
| POST | /projects/:p/designs/:d/approve or reject | engineering.approve |
| GET | /projects/:p/inspections | inspection.read |
| GET | /projects/:p/inspections/:i | inspection.read |
| POST | /projects/:p/inspections | inspection.write |
| PATCH | /projects/:p/inspections/:i | inspection.write |
| POST | /projects/:p/inspections/:i/submit | inspection.write |
| POST | /projects/:p/inspections/:i/verify or return | inspection.verify |
| POST | /projects/:p/requirements | task.assign |

POST/PATCH require existing CSRF and idempotency headers. Existing records updated or transitioned use If-Match. All project routes require project.read and assignment or project.read_all, with company RLS. Migration 005 restricts catalog writes to insertion and child edits to draft designs or draft/returned inspections. Audit records capture before/after. Approval is an internal review, not a certification. Draft replacement creates new child IDs before approval; downstream modules must refer to approved revisions only.

## Boundaries and decisions

- Optimizer summary is stored in the existing design grid_connection JSON metadata, not an optimizer catalog or individual optimizer-to-module model; separate modeling can be added later. Per-string voltage flags use catalog STC Voc only. Missing string assignments and STC voltage exceedance block approval. No temperature correction, current/MPPT window validation, shading, yield estimate, or automated compliance. No manual override mechanism is exposed in this increment. The recorded approved design is not a substitute for competent engineering review.
- Supports a maximum 250 equipment groups, 250 strings and 100 cable rows per draft request. Larger projects need batch editing and API payload size review. Design/inspection lists are project-scoped but not paginated; add paging before large-history production use. Site chooser currently loads first 100 sites. Catalog list supports cursor paging; frontend reads pages when entering catalog/edit mode.
- Document, image and datasheet upload/preview, inspection evidence links, versioned file storage and private downloads remain scheduled for Phase 5. Do not store public file URLs as a workaround. Inverter and panel technical ratings are already visible directly in the overview.
- Advanced custom workflow gates, task block/unblock, task dependency editing, inspection templates, full role-aware controls, engineer-specific requirements permissions, site-level electrical design segmentation, inventory integration, dashboard technical filters, Solar Designer imports and offline features are deferred. Current draft designs reference equipment by catalog ID and label. New revisions do not automatically update approved project BOQ (Phase 4).
- API paths extend rather than rewrite Phase 2. The approved broad endpoint catalog remains a target design; this is a subset with some revision-level command differences.

## Validation

See VERIFICATION.md. The static and pure-engineering unit tests can run without third-party packages via Node 22. The `test:phase3` integration suite creates disposable tenants, checks catalog isolation, cross-tenant references, MPPT validation, draft ETags, historical snapshots, approval supersession, inspection return/verification, and requirement creation. Full NestJS/React type check, npm install, live migration, integration tests, browser smoke testing and Prisma validation have not been run in this environment. Earlier phases remain runtime-unverified. Use `npm run verify:phase3` as documented.
