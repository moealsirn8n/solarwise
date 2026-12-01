# SolarWise 1.0.0-rc.1 — Final verification

**Release candidate only. Not a validated commercial release.** The source baseline is v0.9.0. All 13 migrations are unchanged. No new application modules or database changes.

## Recommended: run on your Windows PC or a staging machine

Prerequisites: Node.js 22 LTS, Docker Desktop (Linux containers) or Docker Engine + Compose v2, internet access, and working npm/Docker registries. Stop any existing SolarWise API and web frontend (ports 3000 and 5173); you do not need to remove your existing database volume. Verify ports 55435, 11025 and 18025 are free. Open a terminal in the extracted `solarwise` folder.

```powershell
npm install
npx playwright install chromium
npm run verify:release:isolated
```

On Linux, use `npx playwright install --with-deps chromium` if browser system dependencies are missing. The isolated command generates its own database credentials, creates a randomly named temporary Compose project with an independent volume on port 55435, starts Mailpit on 11025/18025, builds the app, validates the historical Prisma schema, runs all nine API suites plus browser smoke, and tears down only the temporary project. API uploads are confined to a temporary directory that is removed by the verification harness. The isolated command is not a production stress test. The regular development database and its volume are not intentionally touched.

`npm install` must succeed before running the verifier. Keep the generated package lockfile after validation; do not blindly upgrade dependencies. Inspect and resolve all security advisories with an informed dependency review. The included GitHub Actions workflow runs the same isolated command and uploads a browser screenshot if available on failure. No CI run has been performed here.

## What the automated checks cover

- Unit/static checks, full build, baseline Prisma validation and API readiness with actual PostgreSQL.
- Authentication/role checks, tenant boundaries and RLS, stale workspace headers, permissions and session rotation.
- Existing module integration suites for projects, engineering, visual designer, inventory, library, commissioning, dashboard and workspace.
- Chromium browser smoke: registration, client and project creation, urgent to-do creation, five timeline mode selections, requirements navigation, narrow viewport overflow check and sign-out. It is not exhaustive E2E coverage.

If a step fails, keep the terminal output. `test-results/browser-failure.png` is created if the browser test starts and fails. Never post `.env`, production logs, credentials or private business data. No need to delete your regular database. If isolation cleanup fails, inspect the randomly named verification project printed by the script.

## Remaining acceptance gates

Use `RELEASE_CHECKLIST.md`. Passing the isolated verifier is necessary but not sufficient for production. A separate populated v0.9 upgrade rehearsal, real S3/ClamAV/SMTP tests, restore rehearsal, comprehensive security/performance review, dependency audit, and user acceptance on desktop/tablet/site phones remain required. The browser test uses synthetic fixture records only. Offline mode and external Solar Designer integration remain deferred.

Do not remove test safeguards or disable RLS to bypass failed checks. If the release candidate fails, preserve your current installation and report the exact failure. Once all gates are evidenced, tag a production version separately.
