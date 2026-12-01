# v0.9.0 release verification

Run `npm test` and, only on a disposable isolated local database, `npm run verify:release` with `SOLARWISE_TEST_DISPOSABLE=1`. Follow `RELEASE_CHECKLIST.md` for new S3, clamd, SMTP, archive, browser printing and restore cases. Integration tests add per-member preference isolation, scoped report access and draft/cross-company ZIP rejection. Successful approved ZIP download, actual external service tests and recovery remain manual checks.

# Phase 3 acceptance addendum

Run `npm run verify:phase3` on disposable local data as explained in INSTALLATION.md. It runs Phase 1 and Phase 2 checks as well as Phase 3. Do not consider Phase 3 complete until the full checklist below and previous checklists pass.

- Fresh migration 001–005 and upgrade of a backed-up v0.2.0 database; verify retained clients/projects/workflow data.
- Owner, engineer, manager, assigned supervisor, unassigned member, and second company: verify catalog rights, project reads, writes and approvals independently.
- Create equipment revisions; confirm saved project snapshots remain unchanged when a new model revision is added.
- Build a multiple-inverter configuration, edit a draft, reject a stale edit, submit and approve; ensure editing submitted/approved rows is rejected and only one approved revision remains.
- Attempt negative and out-of-range quantities, duplicated strings, cross-project/tenant IDs, missing labels, out-of-range MPPT and incomplete allocations; verify warnings block approval.
- Confirm installed capacities are not implied by design/nameplate capacity; independently check temperature-adjusted voltage/current and all relevant design constraints.
- Create roof and electrical surveys; return, edit and verify; verify prior baseline is superseded, stale baseline verification fails, and site mismatch is rejected.
- Check standard inspection/design gate requirements and ensure custom workflows remain configurable. Confirm no inspections or design actions auto-verify tasks or complete stages.
- Create technical requirements; assign via existing task UI; verify explicit progress calculations.
- Desktop and mobile: test equipment entry, selecting catalog, adding/removing repeated rows, editing, navigation and permission errors; confirm no dummy records.
- Check rollback and audit trails; check database child edit guards directly using the runtime role against a disposable database.

# Current validation

For Phase 2, use `npm run verify:phase2` and the manual checklist in [PHASE2_STATUS.md](PHASE2_STATUS.md). The original Phase 1 acceptance gate below still applies.

# Phase 1 completion gate — v0.1.1

**Status: OPEN.** This release is an implementation/verification increment, not a fully accepted foundation. Phase 2 must wait until blocking Phase 1 checks pass.

## Verified in authoring environment

- `npm test`: 10/10 static checks passed.
- TypeScript parser: all seven API/web source/config files parsed without syntax errors. This is not full type checking.
- `node --check`: verification runner and integration test script parsed.
- Original 88-table baseline and previous design files unchanged.

## Automated verification prepared but not executed here

- `npm run verify:phase1`: static checks, full workspace build, Prisma mirror validation, API readiness, live integration test suite.
- GitHub Actions workflow `.github/workflows/phase1.yml`: clean npm installation, Docker Compose startup, runner and disposable cleanup. No workflow run is claimed.
- Existing live suite plus stale session rotation, invalid credentials/origin, expired and revoked invitations, concurrent accepts with exactly one accepted, suspended member session revocation, unauthorized company edit, and shared identity company selection.
- Invitation acceptance fixtures are inserted through tenant runtime SQL instead of relying on SMTP inbox parsing. Test actual invitation creation, email delivery and revocation via UI separately.

## Remaining blocking work

Use `solarwise_api/PHASE_1_ACCEPTANCE.md` as the full acceptance matrix. Check off each scenario only after execution and record the actual result.

| Area | Remaining validation or implementation |
|---|---|
| Installation | npm dependency resolution, lockfile, full typecheck/build, Docker bootstrap, Prisma mirror validation |
| Database | complete DB01–DB08, including composite FK fixtures, rollback of provisioning, backup/restore, permission and ledger grants |
| Authentication | complete AU01–AU08, including actual expiry, rate limits, inactive company/account, SMTP invitation lifecycle |
| Authorization | complete RB01–RB05. Project-level access policy/export remains to be implemented or tested on fixtures; owner transfer is intentionally disabled |
| API | complete API01–API07 including audit/error redaction and concurrent stale edit |
| UI | browser smoke on desktop/mobile, company picker, owner management, role edit via API, member deactivation via API, invitation flow |
| Production readiness | dependency/security audit, recovery/email verification and SMTP configuration, session lifecycle/races, transactional invite delivery/outbox, verified deployment and secret handling |

Do not mark Phase 1 complete simply because static checks pass. No production use. The authoring environment lacks Docker and PostgreSQL binaries and cannot resolve the npm registry, so execution is blocked here. The earlier SQL/Prisma ORM deviation remains: runtime uses parameterized pg and explicit tenant transactions; no migration to Prisma Client is claimed.

## Phase 3.1
Run `npm run verify:designer` using a disposable local database with all six migrations and the existing opt-in. Run the browser acceptance checklist in `DESIGNER_GUIDE.md`. The unit/static suite alone does not verify that the editor renders or saves successfully in a browser.

## Phase 4 acceptance (pending live execution)

Run `npm run verify:inventory` on a disposable local database initialized through 007, with `SOLARWISE_TEST_DISPOSABLE=1`. The script runs all earlier suites and `tests/inventory.integration.mjs`. The new tests assert tenant isolation, whole units, partial/over-receipt, reservation balance, issue idempotency, stock consumption and returns, reversal and reconciliation. Manually test concurrent reservation/issue requests and duplicate references, rollback on invalid destination, cross-project dedicated storage, cancelled and suspended users, role combinations, exact fractional cable stock, direct-to-project receipts, UI on narrow screens, equipment BOQ preview, and that approving a new BOQ retains the old revision. Review logs and confirm no project status changes from stock movements. Test upgrade from existing v0.3.1 data and fresh installation. Record actual outcomes; do not mark complete from static checks alone.

## v0.4.1

Run `npm test` (49 available checks) and `npm run verify:inventory` in a disposable local installation with migration 008. Verify that a direct request can be purchased, partially delivered without selecting a warehouse, and installed; wrong-site receipts and over-orders must fail. Verify on-grid engineering forms exclude battery models and backend rejects them, hybrid and off-grid still allow them. Check company preference switching retains existing history. Live tests remain pending.

## Phase 5 acceptance additions
- Run `npm run verify:library` with disposable PostgreSQL and a disposable private file root. It includes the prior suites, plus report and library integration tests. Do not run against production.
- In the browser: create a draft report with two sites, separate activities, workforce, related task and a structure from the approved drawing; upload valid real images. Edit/report submission and review/return/approve must work. Verify stale edit fails, approved report cannot change, timeline dates/preview and pagination work, no stage/task/stock changes occur.
- Confirm unassigned staff and users from another company cannot open report detail, doc metadata or guessed file URLs. Verify no static path serves the uploaded files. Check role-specific upload and read permissions.
- Upload actual model datasheet and image, open from project overview, add a second version, approve, verify first remains accessible with superseded status. Reject MIME-mismatch, oversize and malformed base64. Verify backup/restore of both metadata and bytes, integrity checks, and missing-file errors. Test Windows and Linux file ACLs and browser PDF display.
- Do not declare production acceptance until the file storage/security limitations in PHASE5_STATUS.md are resolved. Current automated live tests are included but not executed.

## Phase 6 acceptance additions

Run `npm run verify:commissioning` only on disposable data. Manually check five timeline views and calendar boundaries/month filtering, report navigation, pagination, same-report evidence, responsive table/calendar, and dates. Verify multiple strings on the same MPPT and across structures generate separate string tests; failed attempts remain in history; stale If-Match and cross-tenant requests fail; a false polarity observation cannot pass; records and approved packages are immutable. Verify authority approvals or documented applicability, rejection, evidence replacement, critical snag rejection, verified handover checklist, snapshot and manifest. Supersede the design or evidence or open a snag and confirm closure is blocked; complete all gates on a valid project and verify closure prevents edits. Check final browser behavior and data restoration on an isolated system. Record actual verification results before production.

# Phase 7 acceptance gate — OPEN

Run `npm run verify:dashboard` with the disposable database/file-root opt-in, and complete earlier phases' checks. New live fixture covers two-company isolation, unassigned versus assigned custom-role user, role-based source/technical filter permissions, priority creation/default/invalid input/stale patch, pagination, area edit and filter, approved revision equipment filters, verified progress, partial direct receipt, pending approvals and issue severity. It has not run in the authoring environment.

Manual checks:

- Start from a new DB and upgrade a backed-up v0.6.0 DB with 011. Confirm prior migrations, records, task priorities, photos and designs are retained.
- Open Dashboard from authorized owner and restricted users; verify empty states and actual project data. Verify no cross-company access or hidden source leakage when changing companies, roles and assignments.
- Apply all project filters individually and in combination (different equipment models within one project, multi-site project, no design, draft only, approved with newer draft, cancelled project); verify counts cover every matching project rather than first 25.
- Check normal and high/urgent/low priority creation/editing, stale writes, finalized tasks, read-only projects and denied permissions. Confirm work/verification progress unchanged.
- Test every requirements quick card and search/filter, assigned-to-me, upcoming/overdue across company timezone midnight, all-history option. Ensure direct purchase partial receipt outstanding quantity is correct, and warehouse functions remain accessible through Materials.
- Load 25 more and open exact task with highlight, open project/material/approval/issue modules; return to dashboard. Test company switch from open designer with unsaved changes.
- Edit old site area and coordinates; test null/zero/negative coordinates and malformed input. Verify schematic location plot and external map link only for sites with both coordinates. Verify desktop/mobile responsiveness and keyboard navigation.
- Test dashboard load time with realistic company data and inspect SQL query plans/authorization; no performance target declared until measured.

## Phase 8 acceptance gate (not yet executed)

Run `npm run verify:workspace` on a disposable local database. Inspect new `workspace.integration.mjs` assertions and verify that read state is member-specific, old reminders renew on local day or state change, resolved tasks disappear, cross-company search does not leak, and restricted project permissions are honored. Try mixed case search, apostrophes, report title/summary, document title, model name, site address, paging. Verify reminder badge stops polling in hidden/inactive tabs, session expiry remains effective, and company switch clears all prior results. Confirm CSV matches loaded filters and avoids formula execution; export 25 rows and then 50 after Load more. Test local backup with a file and a database record, verify hashes, restore to a fresh isolated cluster and verify all permissions and documents. Test Nginx/systemd on staging, ensure direct file access is denied, HTTPS and secure cookies are effective, remote SMTP TLS certificate checks succeed, and loopback-only plaintext remains limited to dev. Run security review and dependency audit on installed dependencies. These are outstanding acceptance gates, not completed tests.

The disposable runner expires auth-rate-limit windows between suites because each suite creates fresh test accounts from the same loopback address. Production authentication rules are unchanged. Never set the disposable flag against business data.
