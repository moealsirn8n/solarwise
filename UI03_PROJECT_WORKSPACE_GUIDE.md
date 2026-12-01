# UI-03 — Project workspace

## Prerequisites and safe update
Use your working RC11 with the final Designer Close-Out, the Designer prop-type correction, UI-01 and UI-02 installed. Stop the API and web processes before applying the patch. The installer checks the original file hashes and patch checksums before replacing anything; local differences stop installation rather than being overwritten. Modified source files are backed up. No database migrations, dependency changes, environment changes or storage changes are included.

## Navigation
All 16 original project destinations remain available under six compact groups: Project (Overview); Engineering (Engineering, Visual Designer); Site work (Site Operations, Daily Activities, Inspections, Issues); Resources (Materials, Project Library); Completion (Approvals, Testing, Handover); Management (Workflow, Sites, Team, History). Site Operations retains its existing permission gate. Selecting a destination uses the existing deep-link name and unsaved designer exit check. No project functionality or existing task links are removed.

## Overview
- Client name, email and phone if accessible and recorded; up to five project locations with existing area and address. Open Sites to view or manage the rest. Site and client lookups are independent and permission-aware.
- Separate weighted lifecycle and verified-task progress. Physical installation progress remains in Design & installation integration, with the same scope and semantics; inventory receipts do not count as installation.
- Technical system overview uses the actual current design endpoint. Distinguishes current designated design from provisional revisions, and total visual strings from terminated strings. Empty, loading, and failed design results are displayed distinctly. DC/AC, modules, strings, storage when applicable and optimizer count are drawn from saved records, not estimates.
- Equipment cards use the exact saved equipment revision snapshots. Essential PV voltage/current/power and inverter ratings/MPPT specifications are shown. Existing catalog card images and datasheets are displayed with the original protected attachment component; project library files are available from Images & datasheets without leaving the project. No external images or fabricated specifications. Attachment access requires the original file and catalog/document permissions. String/MPPT details can be expanded. All existing engineering, design integration, procurement, and approval actions remain available.
- Project metadata edit form is collapsed by default and available only to members with project.manage permission on mutable projects. Project lifecycle actions retain their existing API checks and confirmations.

## Verify after installation
Run `npm test` (279 expected for the reference worktree), then `npm run build`. Start PostgreSQL/Mailpit and application as described in INSTALLATION.md. Inspect a project with a real saved drawing as well as a new project with no design. Check navigation, site and client metadata, equipment files, string assignments, switching from an unsaved Designer draft and mobile width. Run `npm run verify:final` again after acceptance; the previous successful RC11 verification does not certify this new update. Use only isolated verification against disposable data.

## Rollback
Restore the original files from the installer backup, removing new files only if rolling back the entire UI-03 patch (see manifest). Do not touch PostgreSQL data or private files. Rebuild the application. A backup is separate from the database backup.

## Verification evidence and limitations
All 279 dependency-free unit tests passed in the reference worktree, including six new regression tests. Changed TS/TSX syntax transpilation and strict type checking of the pure model passed. Chromium with mock responses exercised the extracted UI, navigation states, attachment links, expanded assignment table, permission filtering and widths 320–1440 px. The harness uses an older React build with a test-only hooks shim; it does not exercise the live NestJS server or actual React/Vite production bundle. End-to-end tests and full build must be run locally with the user's verified dependency versions. Windows PowerShell installer was inspected and checksummed but cannot be executed in this environment.
