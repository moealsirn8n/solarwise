# Workspace, reminders and export — v0.8.0

## Reminders

The header displays an unread count for members with `notification.read` and `project.read`. It refreshes every 90 seconds while the tab is visible and the user interacted in the last five minutes. Open it to see urgent, blocked, overdue, due in three days (including overdue material deliveries) and awaiting-verification records. Refresh to recompute; choose Unread only or show all current reminders. Opening a record navigates to its project section. Mark read hides the reminder for the member only; it does not complete the task or verify a requirement. The reminder returns the next company-local day, or when status, priority, due date or reason changes. Resolved/closed work disappears. For each qualifying item only one reason is shown (overdue first, then urgent, blocked, due soon, verification). The existing requirement queue includes tasks, direct material requests, authority approvals and issues. A project-wide reader can view all accessible reminders; other members see assigned-to-self or unassigned reminders in accessible projects and all reminders for projects they manage. No push, email or scheduled job runs when the application is closed. Reminder read history has no automatic cleanup yet.

## Search

Open Search in the sidebar. Search at least two characters across accessible project reference/name, requirements and source text, site name/address/area, current design equipment manufacturer/model, report reference/summary and document titles/categories. No document file-content OCR or full-text indexing. Filters are literal case-insensitive substring matches. Search is backend-paginated; select Open to navigate to the associated project section. Tasks deep-link to the exact task. Documents, equipment and reports open their section (not exact item). No data from unassigned projects or prohibited modules is returned.

## Export

Dashboard → select Overview, Requirements or Locations → apply filters → **Export loaded rows (CSV)**. Export contains the currently loaded rows only, including pages retrieved with Load 25 more. It is not an all-company full dump or a transactional snapshot. The export is UTF-8 with formula-injection protection for string cells. CSV can be opened in Excel; no Excel file generation or PDF report bundling is added here. Locations exports the loaded project rows and their site names/addresses.

## Deployment and file handling

See INSTALLATION.md for the new migration, backup script, isolated restore rehearsal and staging configuration. Remote invitation SMTP now supports certificate-validated TLS/STARTTLS. In-app reminders are not email reminders. Private local files remain supported; S3 storage, object malware scanning, a durable outbox and background email delivery remain open.
