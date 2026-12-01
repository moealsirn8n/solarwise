# UI-09 — Project overview redesign

Baseline: RC11 UI-08, including the Windows local duplicate `disabled` attribute correction. This is a source-only upgrade. No migration, record deletion, or new dependency is required.

## Applying the update

1. Stop the API and frontend, and verify a usable database and source backup.
2. Extract the update into its own folder. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI09.ps1" -ProjectPath "<original solarwise folder>"`.
3. From the original folder, run `npm test`, `npm run build`, and `npm run audit:database` individually. Stop on failure. If the installer detects an unrecognized source file, submit the generated conflict ZIP; do not bypass the integrity checks.
4. Run `npm run dev:api` and `npm run dev:web` in separate terminals. Refresh the browser.

## Using the project overview

- Open Projects and select a project (for example Falcon City). Quick actions navigate to the existing workflows, Designer, material and activity pages. They do not create records automatically. The project summary print/export remains the existing endpoint.
- Technical system overview appears before client/location details. The designated design is preferred, and provisional designs remain explicitly labeled. Structure count is shown when the saved visual layout contains structures. Capacity, strings, equipment quantities, and MPPT ratings use the saved design snapshot. The equipment card also shows its catalog revision, when recorded, with a direct catalog navigation action for authorized users. Private equipment photos and datasheets use the existing endpoints.
- Engineering findings show recorded errors and warnings next to the approval state; no findings does not mean engineering approval. String assignment table uses readable names and matching inverter/MPPT/input labels instead of internal IDs, with fallback for incomplete snapshots.
- Needs attention uses the existing project-scoped dashboard overview API, only for users with dashboard and project read permission. Open tasks include workflow tasks and site tasks the user can access. Overdue requirements aggregate accessible due-date items. Material-request, issue and approval counts only appear when permitted. Zero means zero in returned scoped data; unavailable data is not shown as zero. Completed/cancelled projects are excluded from open-requirement counts under existing dashboard rules. Click View to open the relevant section. Refresh to update counts.
- Existing recorded installation metrics and design-material integration remain distinct from workflow verification; existing observations and design history are unchanged. The existing workflow and project details editing controls remain available.

## Acceptance checklist (on the installed application)

- Open Falcon City and ZamZam individually: confirm correct designated drawing, panel counts and capacities. Expand assignments; check readable values, and view the current recorded equipment revision and MPPT specifications.
- Check Needs attention against the relevant project task, issue, approval and materials screens. Test with a restricted role, and a project with no design. Test a dashboard/API error and permission restriction. No unrelated project counts should appear.
- Check quick navigation, equipment images/datasheets, project report, project editing, installation progress and narrow-screen scrolling. Verify existing records unchanged.
- Run full API/web build and browser/database integration checks. No claim of stable release until these pass.

## Boundaries

No composite health score is calculated: electrical approval, installation progress and operational requirements are independent. True stock shortage metrics, comprehensive missing-document checks, unified site activity form, Gantt and new reporting formats remain in their respective planned stages. UI-10 handles equipment revision updates/comparison and drawing management.
