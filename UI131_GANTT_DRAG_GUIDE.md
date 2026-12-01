# UI-13.1 — Gantt drag-and-drop

Open Projects → project → Management → Schedule.

- For an undated task, drag **Drag to schedule** from the left column onto the desired date on the same row. An undated task starts with one day. If only one date is missing, the known date is retained; a reversed range is rejected.
- Drag a planned bar left/right to shift both dates without changing duration. Use the dark resize handles on visible start/end edges to change one date. Milestones move as one date, never resize. Cross-row drops are not permitted.
- The hovered date is highlighted. From UI-13.2, dropping saves automatically via the existing schedule endpoint, without opening the editor. A failed save displays an error; refresh to verify stored dates before retrying. The existing permission, dependency and version checks still apply.
- If the task has a date outside the current timeline, navigate to that date with the existing timeline controls. Use Edit dates for touch/keyboard or fine adjustments, especially in Month view. Finish or cancel an open edit before another drag.

## Acceptance
1. With a project that has undated editable tasks, drag the first task to a visible day. Confirm start and due date match the drop date after automatic save; reload to verify persistence.
2. Drag the resulting bar to another day, confirm dates move together. Drag each visible edge, confirm the opposite edge remains unchanged. Invalid ranges must be rejected without changing saved dates.
3. Check a due-date-only task preserves the due date, and a milestone cannot resize. Verify a drop on another task's row does not modify either record.
4. Try a conflicting workflow date and verify server rejection. Verify read-only and finished tasks cannot be dragged. Verify reloading retains saved dates. Check Day/Week/Month and Edit dates fallback.

## Verification
374 unit/static tests passed (368 existing + six new). Strict TypeScript check of schedule-model.ts passed, and syntax / duplicate JSX attribute checks of both changed TS files passed. Full workspace build failed due to missing installed dependencies (NestJS, Express, Zod, etc.); live browser/DB and Windows installer verification were not performed. No changes to database, task status or permissions. Migration 027 from UI-13 remains required.
