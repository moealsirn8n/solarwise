# SolarWise 1.0.0 RC11 — Final verification candidate

Not a stable or production-certified release. No features or database schema changes were introduced beyond RC10; all 21 migrations are retained. Serial numbers and warranties remain optional; automatic mounting estimation remains excluded.

- Adds `npm run verify:final`, an evidence-producing, fail-closed runner for unit tests, full compilation, dependency audit and isolated integration/browser verification.
- Adds checks for exact migration ledger, disposable database restore and representative table counts. This is not a full behavioral or private-file restore verification.
- RC10 migration updater now supports applying missing 020 followed by 021 after a backup, if migrations 001–019 already exist and the ledger has no unknown versions. Rejects 021 without 020.
- All 209 unit/static tests pass in the preparation environment. The local evidence runner stops on missing lockfile; dependency retrieval/build, live Docker migration/restore, browser tests and PowerShell execution have not been verified here. Install dependencies and retain a reviewed lockfile on the target machine.
- A successful automated report is not a stable-release sign-off. See INSTALLATION.md for verification and the remaining manual gates.
