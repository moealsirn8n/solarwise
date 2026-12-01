## RC4 project design selection

Project rows and filters prefer the explicitly designated current project design. Approved-capacity totals continue to use engineering-approved revisions only.

# SolarWise v0.7.0 — Dashboard and requirements guide

## Open the dashboard

Sign in and choose a company. The Dashboard appears for users whose current company role has `dashboard.read` and `project.read`. Owners, Administrators and Project Managers have the baseline dashboard permission. An owner can grant a custom role the same permission via the existing role API; users without company-wide project access see only their assigned active project memberships. An active membership in one company never grants access to another company's projects.

The Overview shows project counts, active/completed/delayed projects, nameplate capacity from approved designs, and quick requirements counts. Delayed means an active/on-hold project with target date before the company's local date. Completed-project DC capacity is an approved nameplate figure for completed projects, **not measured output or an independent installed-capacity measurement**.

## Filter projects

The dashboard filters by name/reference, project status, residential/commercial/industrial application, on-grid/hybrid/off-grid system, area, site name/address, inverter manufacturer/model/type/rated kW, panel manufacturer/model/rated W, and total DC/AC capacity ranges. Text on area and equipment uses case-insensitive exact matching; site name/address and project search use contains matching. Combinations of inverter filters must match one inverter; combinations of module filters must match one module; area and location must match the same site. Inverter kW means the rating of an individual inverter, not the sum of the site's inverter capacity. The project list prefers its approved design revision; where none exists, the latest draft/submitted revision is labelled as such. Capacity totals exclude draft/submitted and cancelled designs. Missing capacity is displayed as unavailable rather than guessed. Filters apply to all dashboard tabs and summary counts. Click a project to open its overview.

## Set a site area or coordinates

When creating a project, enter Area beside site name and address. Existing site records retain their original fields; edit Projects → Sites → expand a location → set Area and optionally latitude/longitude in decimal degrees → Save site. Existing locations with no area remain unclassified until updated. You may open the schematic Locations view or an external OpenStreetMap link for a site after storing coordinates. No address geocoding, map tiles, or background sharing of location data is provided. External links transmit the selected coordinates only when opened by the user. The location view covers the loaded project page(s), not every project at once; load more if needed.

## Prioritize a to-do

Open Projects → Workflow → Add to-do / technical requirement. Enter a title, optional description and due date, stage, priority and mandatory indicator. The saved item uses the existing workflow tasks and audit log. Priorities are Urgent, High, Normal and Low; default Normal. Edit an open task's priority from its workflow row if you have `task.assign`. Finalized tasks and closed projects cannot be modified through this operation. A stale edit triggers a conflict instead of silently overwriting another user's changes. Daily Activities → Next steps lists open tasks with priority labels, highest priority first and then due date. Mandatory verification rules are unchanged; urgency does not automatically complete work.

## Use the requirements queue

Dashboard → Requirements (or click All open requirements). The quick cards filter the same server-backed queue:

- Urgent / High: open tasks at those priorities, plus issues mapped from severity (Critical → Urgent, Medium → Normal).
- Overdue: incomplete records whose due date is before today in the company timezone.
- Due next 7 days: today through today + 7 calendar days, inclusive.
- To-do / tasks: the existing workflow and technical requirements.
- Awaiting verification and Blocked: corresponding task states.
- Material requests: outstanding requested quantities based on posted receipt lines; partial delivery is shown explicitly. Direct-to-site purchasing works without a warehouse; the warehouse workflow remains available in Materials.
- Approvals and Open issues: current approval and snag records, when the current role has the respective read permission.

Each row shows its own status, project, priority, due date (if provided), assignee (if applicable), outstanding quantity for material requests and a navigation button. Unset is used when the underlying source does not have priority; no synthetic task priority is written. Click Open to navigate to the appropriate project module; task links scroll to and highlight the exact task. Other links open their module, not a specific record editor. Click Back to Dashboard to return to the corresponding dashboard view. Project filters are cleared when navigating away. The queue is read-only and does not create duplicate tasks or purchases. Source records remain authoritative. Only users with the corresponding source-module permissions see non-task rows.

Default queue excludes finalized records and completed/cancelled projects; choose All including completed for history. Filter by kind, priority, status, overdue, upcoming, assigned to me, or search. Choose project filters above to narrow by area or equipment. Page size 25; Load 25 more retrieves another page. Summary counts cover the full matching accessible project set, not only loaded pages. The queue represents existing recorded requirements, not inferred missing documents, uncreated commissioning/handover work or BOQ material shortages; those remain available in their own project modules. Refresh after changes. Pagination uses deterministic offset ordering, but concurrent edits may move rows; it is not a frozen historical snapshot.

## RC8 — Operational tasks

Site field tasks appear in the global requirements queue for members with site read access. They use the same priority order, due-date filtering and assignee filters; completed and archived field tasks are excluded from open requirements. Archived tasks are available in Site Operations only. Opening a field task in the dashboard opens Site Operations and highlights the selected task. Formal workflow tasks retain their original destination and verification requirements.
