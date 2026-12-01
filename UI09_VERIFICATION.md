# UI-09 verification

- Node 22.16.0: `npm test` — 340 passed, 0 failed (334 prior + 6 new).
- TypeScript AST checks: 89 source files parsed, no syntax diagnostics or duplicate JSX attributes. The known UI-08 TS17001 error is corrected.
- Full API and web builds attempted separately; unavailable installed workspace dependencies (NestJS, React, Zod and related types) prevent successful compilation in this environment. AST checks are not full type checking.
- Docker/PostgreSQL and Windows PowerShell 5.1 unavailable; actual database, installer execution and browser tests are pending. No database migration or source changes to the API in UI-09.
- Update manifest is generated from the exact UI-08 archive plus the documented local dashboard correction; original, LF/CRLF and UTF-8 BOM variants accepted. Unknown source files are rejected, not overwritten.
