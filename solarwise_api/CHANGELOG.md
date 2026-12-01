# SolarWise design changelog

## 1.0 API contract — 2026-11-17
- Added backend API design, route catalog, proposed permission seed matrix and Phase 1 work/acceptance plan.
- Kept approved architecture and all five database/blueprint baseline files unchanged.
- Chose proposed first-party session, project-scoped authorization, optimistic concurrency and retry-safe commands; noted missing auth persistence, approval linkage and other migration prerequisites.
- Static validation: 269 distinct method/path operations; all 85 directly referenced table names exist in the 88-table SQL baseline. Remaining three tables are cross-cutting idempotency and two future integration tables, described in API_DESIGN. 87 permission codes enumerated; role defaults require review before seeding.
- Not generated or validated as executable OpenAPI; no live SQL, Prisma CLI, backend service or application tests executed.
