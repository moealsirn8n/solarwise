# RC4 implementation and verification

Baseline: official 1.0.0-rc.3 Enhanced Designer. Release candidate only; no production certification.

## Implemented

Equipment create/read/revision-based edit/archive/restore, search and category filter for all supported equipment types. Prior catalog versions and snapshots are preserved; a new inverter revision may explicitly replace the existing inverter in an editable visual design. Incompatible assignments are rejected; no strings or panel geometry are overwritten.

Project design lifecycle: draft, published working project design, existing submitted/approved/rejected/superseded engineering statuses; archive state independent. A company/project-scoped unique index permits one designated current revision. Existing company row lock serializes selection; RLS remains enabled. Existing approved designs remain approved until the normal approval workflow supersedes them. The project overview/dashboard use current design while approved capacity totals and commissioning retain engineering approval requirements. Project reports can reference structures in the published working drawing. Archived versions remain available for reference. Design CRUD uses existing engineering permissions and optimistic row versions. The designation is project-wide (not a separate per-site drawing).

The designer loads the current saved visual drawing, else an approved or saved draft visual revision, fits its contents, and keeps existing editing and routing tools. The layout includes independent scrolling panes, collapsible controls, revision state and explicit save/publish buttons. Editing a published design creates a new draft; save and publish are two requests, so if designation fails, the saved draft remains recoverable.

## Verification evidence

- `npm test`: 137/137 unit and static tests passed (131 baseline + 6 RC4 tests, with dashboard query expectation updated).
- TypeScript transpilation/syntax check: 48 files; no syntax diagnostics. Not a full type check.
- `npm run build`: attempted; blocked by absent npm dependencies (NestJS, Zod, pg, React, etc.). No live browser, PostgreSQL migration, PowerShell execution or full integration verification performed in this environment. New lifecycle cases are added to `tests/designer.integration.mjs` to run on a disposable database.
- Migrations 001–014 unchanged. New SQL scripts 015 and 016 are applied in order. No additional npm dependencies.

## Local validation checklist

After backup and migration, run npm test/build. Open Equipment and update a missing-PV-input inverter; confirm the previous revision is archived and saved records still load. Open an existing visual draft and replace the model without changing string counts. Connect its strings, save draft, reopen, publish and reopen. Verify published is read-only, duplicate draft, publish another revision, archive/restore the previous one, and check project overview capacity. Test restricted member roles and a second company on isolated data; check archived models remain resolvable in old drawings. Run the existing `npm run verify:release:isolated` after installing Playwright Chromium. Never use real project records for integration verification.

## Deliberate scope and limits

Deletion of equipment or design history is reversible archive rather than hard delete. Attachments remain attached to original catalog IDs; no automatic copying or relinking. No new blanket destructive CRUD in inventory, financial, approval or audit modules. Existing component and string editing/delete controls retained. The published drawing is a working project record; STC checks alone are not engineering certification. Inverter replacement preserves routes but cable routing should be reviewed. Previous approvals, commissioning and handover checks remain separate.
