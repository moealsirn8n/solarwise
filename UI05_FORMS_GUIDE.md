# UI-05 — Forms and data entry

Requires the existing SolarWise RC11 installation with the cumulative Designer close-out and UI-01 through UI-04. UI-05 does not install dependencies, change API source or apply a database migration.

## Editors

- Projects: New project opens a right-side editor. Project identity, client, system type and installation site are grouped. Optional dates, description and workflow are in a collapsible section. The automatic reference and on-grid default are retained. Existing-client and new-client paths are unchanged.
- Project overview: Edit project details opens the same type of editor; saves still use the project row version.
- Clients: create and edit in a drawer; edit supports name, email, phone and address through the existing client PATCH endpoint and row-version checks. Contact-person management beyond the existing create-project workflow is unchanged.
- Equipment: create and edit in a drawer. Saving an edited specification still creates a new revision, retaining existing drawings. Existing category-specific validation and dimension-unit behavior are unchanged.
- Daily activities: log or edit in a drawer. Save the record before attaching photographs or documents, as before.
- Site tasks: create or edit in a drawer; choose the site and assignee, and retain existing task status and assignment rules.
- Workflow template creation shares the create drawer. Other advanced forms (workflow versions, inspection and commissioning records, procurement operations and Designer controls) retain their existing editors.

## Searchable selectors

A local search box is shown above long option lists (more than six loaded options). Type words from the label, then choose the actual record in the native select. Searching does not change the selected record or submit the form. The current selection stays available when it does not match the query. This searches the options already loaded by the original screen, not the entire database; existing option-loading limits are unchanged.

## Editor behavior

Native modal dialogs keep keyboard focus within the editor and return focus on close where possible. Required-field validation remains native; rejected API submissions retain entered values and display the error within the editor. Escape or Close editor asks for confirmation after field changes, and closing is blocked during a save. Successful saves close the editor and refresh the relevant record or list. The drawer scrolls independently and becomes full width at narrow mobile widths.

## Verification

On your Windows project, stop the dev servers, apply the patch, run `npm test` then `npm run build`. Restart normally and test using a disposable or draft project: create with an existing and a new client, optional details, manual reference, edit client, create/edit equipment, activity and task. Confirm rejected saves remain open and cancel does not write. Verify on mobile width and re-run `npm run verify:final` with dev servers stopped before release. Do not run non-isolated verification against the real database.

Authoring checks: 291 unit tests passed (6 added), TypeScript transpilation diagnostics clear for the six affected modules. A Chromium mock-data harness (legacy React with simulated hooks) checked the project drawer, selection retention, API payload, rejected save, Escape/discard and widths 320–1440. Full dependency-backed compilation, actual React 18 integration and live API/database tests remain local gates.
