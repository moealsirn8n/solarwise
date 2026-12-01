# UI-10 verification
- `npm test`: 346 passing unit/static tests, 0 failures (340 prior + 6 UI-10).
- Six changed TypeScript/TSX source files parsed with TypeScript compiler; duplicate JSX attributes checked separately.
- Integration coverage added to tests/designer.integration.mjs for repeat correction reuse, duplicate identity, cross-company bulk access, stale/protected selection and bulk draft removal. Node syntax check passed. Not executed against a database.
- Full `npm run build` attempted: blocked by missing workspace dependency packages/types (including NestJS, Zod, React and Vite); full type-check/build is not confirmed. Windows installer and live browser/database acceptance remain pending.
- No database migrations or package dependency changes. Existing schema migration 025 remains required.
