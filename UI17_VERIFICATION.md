# UI-17 verification

- Baseline: complete UI-15.1 archive (includes UI-16). All 411 pre-existing tests retained, with three navigation/release assertions updated for the new Reports destination and UI label. Eight UI-17 regression tests added.
- npm test: 419/419 passing (unit/static). Report model strict TypeScript check passed. TypeScript source parser and duplicate JSX inspection passed across 107 files.
- Full workspace build attempted; cannot complete because React/Vite/NestJS and other workspace dependencies are missing in this environment. Docker/PostgreSQL, browser acceptance and Windows PowerShell runtime are not available. Run all acceptance checks locally before deployment.
- No schema, migration, dependency or backend changes. Existing migration 028 required. Report data is read-only, reusing existing API authorization. Existing HTML/PDF/ZIP/Drawing exports remain available.
