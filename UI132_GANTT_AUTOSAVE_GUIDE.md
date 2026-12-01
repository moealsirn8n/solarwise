# UI-13.2 — Gantt direct save

Install over UI-13.1 using Apply-UI132.ps1. No new database migration or package dependency; migration 027 remains required.

Drag an unscheduled task onto its own row; move a planned bar or resize its visible edges. Each valid drop submits the existing version-checked schedule PATCH request immediately. The existing schedule refreshes after success. No save confirmation or editor opens. Click Edit dates explicitly for notes, assignments, milestones or keyboard/touch editing. No actual dates, task status, approval or stock balances are changed by scheduling.

Acceptance checklist (use a test project):
1. Place an undated task; confirm that dates appear, no editor opens, and reload retains the dates.
2. Move and resize a bar; confirm each saves, the opposite edge is preserved on resize, and no editor appears.
3. Try a reversed date range, a cross-row drop, or an invalid workflow prerequisite; confirm no invalid save occurs. Read-only and finished tasks remain protected. A failed request displays an error; refresh before retrying to resolve version conflicts or an ambiguous network failure.
4. Click Edit dates; check manual save, cancel, assignment, milestone and notes. Check the original task workspace for the updated due date.
5. Run npm test and npm run build; restart API/web after passing. Verify Windows installer and live browser/database behavior.

Verification: 377/377 unit/static tests passed, including three new source regression checks. TSX syntax and duplicate JSX attributes inspected with the TypeScript parser. Full workspace compilation blocked by missing installed dependencies (NestJS, Express, Zod, Node types, etc.). Windows installer and live browser/database checks remain pending.
