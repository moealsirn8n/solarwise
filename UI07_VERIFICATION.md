# Consolidation verification — UI-07

- RC11 base and browser hotfix recovered from the official previous archives; all 13 subsequent patch manifests applied in recorded order. Every payload SHA-256 and predecessor hash matched; no conflicts or skipped files.
- Node.js 22.16.0: `npm test` passed 313/313 tests (including two new UI07 static verification tests).
- `node --check` passed for updated browser smoke test, added site integration test and verifier.
- Migration files numbered 001–023 are present; Docker initialization and guarded upgrade paths are included. Existing database contents not accessed.
- Dependency installation attempted but failed (`EAI_AGAIN`, registry.npmjs.org). Build attempted and failed on missing dependencies; full build has NOT been verified. No lockfile was provided in the original archives, and a new one was not generated.
- Docker and PowerShell not available in this environment. Actual migration, installer execution, browser, integration, security/audit and backup/restore remain unverified. Prior reported RC8 SQL error not reproduced or resolved in this environment. No stable release sign-off.

Run the complete verification locally using INSTALLATION.md and UI07_RELEASE_GUIDE.md. Retain the local `test-results/final-*` evidence.

## Conflict-resolved UI-07 installer (2026-11-20)

This package incorporates the two reviewed local differences from the uploaded conflict report. The Designer retains the existing `clientName` and `systemType` optional string props so its declaration matches the project call site. Browser smoke coverage retains the exact project-name locator, requirement ranking and diagnostic assertions, with the UI-07 client selection, activity-view and sign-in controls. Only the exact reviewed local SHA-256 hashes are newly accepted; other unexpected changes still stop the installer. No database schema or migration changes were made by this correction.

Apply `Apply-UI07.ps1` from the conflict-resolved update folder, then follow the existing database upgrade and verification instructions. The updater backs up changed source files and preserves existing data. A full compilation, live database tests, browser test and Windows PowerShell 5.1 execution are still pending local verification.

Conflict resolution retest: 314/314 unit/static tests passed under Node.js 22.16.0. Syntax checks passed for browser smoke, site integration, and phase verifier. No claim of complete TypeScript build or live test execution.
