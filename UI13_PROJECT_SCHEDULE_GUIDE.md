# UI-13 — Project planning and scheduling

## Open the schedule
Projects → select a project → Management → Schedule. The Next steps panel in Daily Activities also has an **Open project schedule** link. The schedule uses the same workflow tasks and site tasks as the existing workspaces. It does not generate a second copy of tasks. Archived site tasks are excluded. Users without site-read permission only see workflow tasks; task assignment permission is needed to edit dates.

## Working with the chart
- Use Day (14 days), Week (12 weeks) or Month (6 calendar months); choose the visible start or jump to today or the project start. The company timezone determines today and recorded work dates.
- Filter by task title, group, assignee, status and task type. Thirty rows render per page. Excel export includes all filtered rows, not only the visible page.
- Choose Edit dates to save a planned start, due date, assigned member, milestone flag and delay/schedule note. Changes also update the original task due date. Milestones use the same explicitly selected start and due date.
- Drag a fully dated editable planned bar along its own row to change its schedule, preserving the duration. From UI-13.2, dropping automatically saves dates; the editor opens only on Edit dates. Touch or keyboard users can use the date form. No automatic dependency cascade occurs.
- Workflow prerequisite titles and date conflicts are visible. Existing workflow task dependencies are checked when saving schedule dates or changing a due date in the workflow editor. Same-day handoff is allowed; if the predecessor due date is later than the dependent task start, saving is rejected. Resolve the linked dates first. Site tasks have no new editable dependency graph in this release.
- Actual start and finish are sourced from the existing recorded task history, not from planned dates. Dates that are not known remain blank. A legacy due-date-only task displays a single marker. Work completion is not the same as engineering verification, and neither scheduling nor Excel export verifies tasks or changes inventory balances. Closed projects, archived and finalized tasks cannot be rescheduled here.
- Target date is a reference line, not a new task. Late work is flagged using its recorded finish or the company date for still-open work. Delays can be explained in a schedule note. The schedule does not estimate a new finish date automatically.
- No changes are made to existing task statuses or due dates during installation. Migration adds nullable start dates plus milestone and note fields.

## Controlled follow-ups
Reusable scheduling templates with relative task dates, custom site-task dependencies, drag connectors, stage-level scheduling and automated dependency cascade remain follow-up items; existing workflow templates and workflow prerequisites are preserved. Schedule reporting is integrated into the planned UI-17 reporting center later.

## Acceptance checklist
1. Verify migrations 001–027 have been applied to the existing database.
2. Open Falcon City → Schedule. Verify workflow tasks and site tasks (including tasks from UI-11 daily activities) match existing lists.
3. Edit an unfinished task's dates and assignee; confirm the due date in its original workspace. Confirm the status did not change.
4. Drag the planned bar; verify dates save immediately and persist on reload without opening the editor. Try a conflicting workflow predecessor date and verify it is rejected.
5. Record site work through the existing task-status form; compare actual dates and completion status in Schedule.
6. Verify a user without `project.site.read` cannot see site tasks; verify a read-only user cannot edit and a different company cannot access the project schedule.
7. Test Day, Week and Month navigation and keyboard/touch form editing. Check filtered Excel data.
8. Use a disposable environment to run the UI-13 integration additions in `tests/rc8.integration.mjs`; never run this test on your live installation.

## UI-13.1 drag-and-drop extension

See UI131_GANTT_DRAG_GUIDE.md. The Drag to schedule button fills missing planned dates; bars can move and resize on their own row, with automatic saving from UI-13.2. Keyboard and touch users retain Edit dates.
