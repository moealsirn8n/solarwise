# UI-13 verification

- 368/368 unit and static tests passed (360 existing, eight new).
- 97 TypeScript/TSX files parsed with zero parser errors or duplicate JSX attributes.
- Standalone schedule rule and model type-check passed with strict TypeScript settings.
- Full `npm run build` attempted; workspace dependencies are missing, so full compilation is unverified. `npm run schema:validate` attempted; Prisma CLI unavailable.
- Docker, PostgreSQL and PowerShell unavailable; migration execution, live API integration, browser acceptance and Windows installer execution not run. Disposable integration scenarios added to `tests/rc8.integration.mjs`.
- Migration 027 is required; the backup-first upgrade requires migrations 001–026 and uses SHA256. No new dependencies or task tables.
- Installer manifest validates exact source and recognized BOM/line-ending variants, backs up changed originals and fails before copying on unexpected changes.
