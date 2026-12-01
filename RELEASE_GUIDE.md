# SolarWise v0.9.0 — Release readiness user guide

## Email reminders
Open Reminders from the header. Enable Daily email digest to receive a count of active reminders and a sign-in link, once per company-local day, when the operator has enabled the worker. Disable it anytime. Read status in the in-app list is separate from email opt-in. No task titles are emailed; read details after sign-in.

## Reports
Open a project's Overview and select Print project report / Save PDF. The report contains project identity, task status totals, permission-scoped approved equipment and recent approved daily activities. Open the browser print dialog and select Save as PDF, or print. It is a summary, not a complete engineering compliance certificate.

## Handover ZIP
Open a project's Handover tab, open an approved record and select Download evidence ZIP. The archive includes a printable report, JSON manifest, historical approved documents, commissioning attempt history and linked test/photos evidence. Open the HTML locally for printing. A draft handover is not exportable. If evidence is missing or corrupt, or the export exceeds the stated limit, the server rejects the package; ask the administrator to check the storage or obtain authorized individual files. The JSON manifest export remains available from the existing UI.

## Files
The administrator chooses local or S3 storage. No change to site-team upload workflow; switching new uploads to S3 does not relocate old records. Scanner rejection: ask the administrator to inspect the file safely; never disable production scanning to work around it.
