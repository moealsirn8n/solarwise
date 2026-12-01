# UI-07 release guide — consolidated RC11

## Scope
RC11 base, Browser Hotfix, Designer Enhancements 1/2/3, Cable Routing Hotfix, Designer Closeout, UI-01 to UI-06, UI-06.1 site maps and UI-06.2 site management. No new product features or dependency changes. Latest source wins only where the official patch predecessor hashes match. All migrations 001–023 retained.

## Manual acceptance (use disposable or staging records)
- Login, company switching, role permissions and tenant isolation.
- Dashboard table/card/map modes; filter by area, model, system, capacity; inspect map pin location, update coordinates and link.
- Project overview, direct equipment specifications/images/documents, workflow, activities with photo evidence, materials, library and project planning.
- Site create/edit/delete unused location; attempt deleting linked or last active site; verify errors and audit log.
- Visual Designer layout, custom cables, polarity, MPPT warnings, historical drawings, export and reload.
- Desktop and mobile navigation, responsive forms, no lost drafts, lazy-loaded screens.
- Verify old projects, historical activities, financial/material and private files on a backup copy; test migration from populated RC11 data.
- Review dependency audit and security findings; rehearse private-file backup/restore and deployment TLS, scanner, SMTP and storage configuration.

## Verification status
Source consolidation and static tests are not evidence of a live deployment. See `UI07_VERIFICATION.md` for checks actually performed. For full automated checks run `npm run verify:final` on Node 22 with Docker, a retained lockfile, and Chromium installed. Keep evidence from `test-results/final-*`. Do not label stable until all gates pass. If the prior RC8 integration SQL failure reappears, retain the failing stage log and investigate with the disposable database; it has not been reproduced here.

## Rollback
Stop application processes. Use the source backup created by Apply-UI07 or restore an original source copy; keep all private data. Database migration rollback requires a rehearsed restoration from the database backup, not deleting migration ledger rows. If new data was added after migration, plan its recovery first. See INSTALLATION.md for recovery procedures.

## Conflict-resolved UI-07 installer (2026-11-20)

This package incorporates the two reviewed local differences from the uploaded conflict report. The Designer retains the existing `clientName` and `systemType` optional string props so its declaration matches the project call site. Browser smoke coverage retains the exact project-name locator, requirement ranking and diagnostic assertions, with the UI-07 client selection, activity-view and sign-in controls. Only the exact reviewed local SHA-256 hashes are newly accepted; other unexpected changes still stop the installer. No database schema or migration changes were made by this correction.

Apply `Apply-UI07.ps1` from the conflict-resolved update folder, then follow the existing database upgrade and verification instructions. The updater backs up changed source files and preserves existing data. A full compilation, live database tests, browser test and Windows PowerShell 5.1 execution are still pending local verification.
