# UI-11 — Unified daily activities and site reporting

**Baseline:** RC11 UI-10. This update adds one permission-aware daily site activity drawer to Global Daily Activities and project site activity views. Existing activities and legacy daily reports remain available.

## Use

1. Open Daily activities (or a project's Activities). Choose **+ Daily site activity**. Select the project/site and date, and enter the title and completed work.
2. If the project has a current eligible saved design and you can record engineering observations, filter the components by type/name. Select their actual observed status; use Mark displayed installed only after reviewing the displayed selection. Existing recorded status is shown. Only components uniquely belonging to this site are eligible; there is no estimation from arbitrary counts. Up to 1,500 distinct components per activity.
3. Enter tomorrow's tasks, one per line (up to 20, 120 characters each). They become normal-priority unassigned field tasks, due the next calendar day after the activity. Assign/verify work using existing task screens.
4. Search the existing active material catalog, add up to 20 distinct material requests and enter quantity, needed-by date and notes. Each material's normal quantity validation applies. Requests appear in Materials; they do not create a PO, approve a request, reserve or move stock, or record a delivery.
5. Choose up to ten JPEG/PNG files, up to 8 MiB each. Click Save daily activity. The activity, observations, tasks and requests commit together in one database transaction. Then photos are uploaded individually using private attachment endpoints. If photos fail, retry remaining photos without creating another activity. If the initial save is uncertain, retry the exact same submission; do not create a second activity until the outcome is known. Closing the upload drawer with failed photos keeps the saved activity and requires checking evidence before re-uploading.
6. Open the saved activity to view the linked observation history, task history, materials and photo evidence. Existing project timeline and activity/library views read the same records. Tasks and material quantities remain operational records, not new approval records. Do not edit history to reverse an installation; record a new observation. Changing the site of an activity with dependent observations/tasks/material requests is prohibited. Editing the date/title does not change already-created tasks or their due dates.

## Permissions and limitations

The base activity requires report.read, report.write and project.read/scope for the selected site. Observations additionally require engineering.read and the current saved design; tasks require task.assign and project.site.read; material requests require material.read, inventory.issue and inventory.project_read. Uploads use file.read and file.upload plus existing activity ownership checks. No approval, inspection verification, stock posting or purchasing happens automatically. Legacy standalone activity creation remains available for general entries.

## Installation

Stop API/frontend/workers and back up the existing deployment. Extract the update and run Apply-UI11.ps1 with the original project path. Then run `docker compose up -d --wait` inside the existing project and `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\scripts\Upgrade-UI11-Database.ps1"`. This validates the first 25 migration entries and saves a database dump before applying migration 026. No baseline data deletion or replacement. Run `npm run schema:validate`, `npm test`, `npm run build`, `npm run audit:database` individually; stop on failure. Restart API and web only after successful checks. See INSTALLATION.md for full existing setup, deployment, troubleshooting and backup instructions.

## Acceptance testing

Use a disposable fixture project for write tests. Check same-site component selection and cross-company denial; add a task and a material request, then confirm the related pages show them. Force an invalid material quantity and confirm all main records roll back. Retry the same submission after a simulated interruption. Confirm photo retries do not recreate the daily report. Check narrow-screen layout and permission restrictions. The extended RC8 integration suite (`npm run test:rc8` on an isolated disposable runtime) exercises atomic save, linked requests, retry and tenant rejection. The existing isolated verification runner includes it. Full dependency build, PostgreSQL and browser acceptance are still required.

## UI-11 resolved installer (local weekly report compatibility)
Preserves the seven explicit `AS day` SQL aliases from the uploaded local `apps/api/src/site-operations.ts` and retains the unified `createSiteTask` helper. The installer accepts the exact reviewed local source checksum and its UTF-8 LF/CRLF variants; other unexpected source changes still stop installation. Apply the resolved update using the same UI-11 commands and migration 026. No additional migration is required.
