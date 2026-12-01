# UI-11 verification
- Node 22 unit/static tests: 353 passed, 0 failed.
- Full `npm run build` attempted: blocked by unavailable workspace dependencies (NestJS, Zod, React, Vite and type declarations). No complete TypeScript type-check claim.
- TypeScript parser/JSX attribute checks: 92 TS/TSX source files parsed; no syntax errors or duplicate JSX attributes.
- New disposable integration scenarios in tests/rc8.integration.mjs: not executed (Docker/PostgreSQL unavailable here).
- Check Windows PowerShell installer, database migration and browser acceptance locally before using in production.

- Resolved package: the uploaded local weekly report SQL alias fix was merged with UI-11. Regression tests rerun: 353 passed, 0 failed. Installer hash preflight simulated against reviewed local source and UI-10/UI-11 versions; actual Windows execution and live SQL execution not tested.
