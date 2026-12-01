# SolarWise — Phase 1 implementation gate

**Status:** planned, not executed. Phase 1 creates the secure application foundation, not a mock dashboard. The API catalog's Phase 1 entries are the initial scope; project authorization tests can use a minimal fixture before Phase 2 implements project routes.

## Work packages and completion criteria

| Package | Implement | Exit criterion |
|---|---|---|
| F1 Repository | Monorepo, apps/api NestJS, apps/web React/TypeScript, shared contracts, lint/test, Docker Compose, version-pinned dependencies, ignored secrets | Clean checkout builds and local PostgreSQL starts with documented commands |
| F2 Database | Inspect canonical SQL, validate Prisma mirror, apply reviewed migration to disposable PostgreSQL, create runtime and auth/provisioning role grants, seed explicit permission codes | Fresh migration and repeatable CI setup pass; no table owner/bypass privileges on runtime; no duplicate baseline migrations |
| F3 Auth | Secure session store, registration, login, logout, CSRF, identity, active company selection, rate limits, invite acceptance and protected owner governance | Valid sessions rotate, expire and revoke; unauthorized company selection denied; no plaintext secrets in response/logs |
| F4 Tenant boundary | Transaction-local context adapter, fail-closed guard, membership and project policy, RLS and tenant foreign key tests | Two-company test matrix passes under actual restricted runtime role with connection pooling |
| F5 Company management | Company profile, role CRUD/archive, member list/invite/role assignment/suspension/reactivation/deactivation; controlled invite delivery | Owner can onboard staff without granting unauthorized rights; last owner preserved; audit trail reflects changes |
| F6 Audit and operational shell | Redacted audit events, request IDs, health probes, common error/pagination conventions, minimal login/company/settings UI using live API | Tenant-scoped lists work; no mock project counts or production dashboard |
| F7 Verification | Database integration, API e2e, security regression, migration review, backup/restore smoke test, docs and changelog | All blocking cases below pass; reviewed reproducible migration and rollback/restore strategy |

## Phase 1 test cases

Use two seeded companies A/B, unrelated owners, overlapping display names/references, a shared auth identity with separate memberships (test future-ready boundary), a suspended member, a project-assigned and unassigned actor. Run HTTP tests against a real disposable database using the actual runtime role, not a superuser test connection.

| ID | Scenario | Expected result |
|---|---|---|
| DB01 | Tenant read with no app.company_id | No rows from tenant-owned table; writes denied |
| DB02 | Raw runtime SQL in A context queries B row ID | No row; cross-company insert/update rejected by RLS |
| DB03 | Create child with A tenant but B parent UUID | Composite FK rejects |
| DB04 | Same company, different project child/parent | Project composite FK rejects |
| DB05 | Reuse connection A then B then no context | No tenant leakage; transaction-local context cleared |
| DB06 | Attempt runtime access to global users/privileged DDL, ledger UPDATE/DELETE/TRUNCATE | Denied by grants/triggers |
| DB07 | Failure partway through provisioning | No partial tenant, roles or membership |
| DB08 | Migration fresh install and backup/restore smoke test | Constraints, indexes and RLS retained |
| AU01 | Registration with valid company settings | Owner, role grants and context atomically created |
| AU02 | Invalid login/nonexistent account | Generic failure, rate limit, no existence leak |
| AU03 | Login then rotate/logout/session expiry | Old session rejected |
| AU04 | Forged company choice or body companyId | 403 for selection; reject disallowed body field; no data leak |
| AU05 | A/B shared identity switches context | Only selected company data, no combined project list |
| AU06 | Suspended account/member/company | Mutations and reads denied; existing sessions cannot bypass |
| AU07 | Missing/invalid CSRF or untrusted Origin | Mutation refused |
| AU08 | Accept expired/revoked/consumed invite and race two accepts | Rejected or exactly one acceptance; no duplicate member |
| RB01 | Member assigns protected role or grants permission absent grantor | Denied |
| RB02 | Concurrent attempts to suspend/deactivate/demote final two owners | At least one active owner remains |
| RB03 | Assigned versus unassigned user with project.read | Only assigned project; read_all explicit and tenant-limited |
| RB04 | Role change during active session | Current permissions enforced; stale cache cannot grant access |
| RB05 | Company and project audit export requests | Scope and redaction applied to every row |
| API01 | Duplicate same idempotency key and same payload | One successful mutation; reauthorized replay |
| API02 | Same key changed payload | 409, original unchanged |
| API03 | Stale If-Match concurrent edit | 412; no lost update; no history for failed mutation |
| API04 | Malformed DTO or server-owned fields | 400/422, no database mutation |
| API05 | Wrong-tenant resource ID | 404 without confirming existence |
| API06 | Cursor from another tenant/filter | Rejected; no cross-scope list |
| API07 | Error and audit response inspection | No credentials, signed links, SQL error or foreign IDs |

## Later blocking business tests

- Workflow template clone/version immutability; cyclic dependencies rejected; cannot advance on report submission; verified progress 55% test; blocked task denominator inclusion; N/A with justification; dependent readiness invalidated on reopen.
- Engineering two inverter instances / multiple MPPT / strings; revise approved design without overwriting history; wrong revision evidence rejected.
- Inventory receive 100 → reserve 30 (onHand unchanged) → issue 30 → install 20 → return 5; final shared=75, project=5, installed=20. Concurrent over-issue must reject; direct-to-project receipt; another project's exclusive stock forbidden; receipt duplicate posting blocked; reversal dependency and reservation restoration; reconciliation equality.
- File access across tenants denied, pending/quarantined file not served; signed URL expiration; wrong project attachment blocked.
- Reports retain workforce and evidence across amendments, no automatic stock/task changes; old approved revision not double-counted.
- Required failed test or newer unreviewed attempt blocks package approval; no false compliance; missing handover evidence blocks closure; authorized reopen preserves history.

## Definition of done

Code committed and documented; migrations run on disposable PostgreSQL; actual API tests pass; role/permission seed consistent with contract; known remaining issues recorded; minimal real-data UI shell works; no unresolved isolation blockers. Implementation starts only after concrete schema/auth decisions in API_DESIGN section 13 are resolved for Phase 1. Exact implementation dependencies and versions are not pinned by this design package.
