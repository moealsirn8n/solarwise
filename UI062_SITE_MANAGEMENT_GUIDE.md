# UI-06.2 — Site management and electrical notices

## Site management

Open Projects → select project → Sites. Each location now has a compact card. Map links and directions are shown when available; Add site and Edit site open a side drawer. The location fields, pin picker and Google Maps URL remain available. Load more sites displays additional pages.

Delete site is shown only to a member with site read/write permissions in a mutable project. Confirm the permanent deletion of an unused location. The API requires site-write permission, project access, CSRF and idempotency headers, plus the latest row version. PostgreSQL checks restrictive foreign keys and a BEFORE DELETE guard. The guard checks all saved visual layout JSON (even historical or archived drawings), and protects the last site of an active/on-hold project. Associated activities, reports, photos, inspections, cable routes, stock locations, material requests, site tasks, task history and issues cannot be removed by deletion of a site. The audit log records the deleted location. A draft with no references may have zero sites; a site is required before starting the project. The runtime role receives only DELETE on project_sites in addition to existing rights. Forced tenant RLS remains in effect. There is no cascade or automatic deletion of related records.

## Electrical notices

On the Overview page, missing MPPT current specifications appear as an amber warning, grouped by inverter and sorted MPPT number. A confirmed limit exceedance is displayed in red; the original stored findings and engineering approval rules are unchanged. Inverter names replace internal IDs in findings displayed in the project overview and engineering summary. The View inverter specifications button opens the exact equipment revision if catalog-read permission is present. If that revision was archived, open its active successor or restore/use the existing equipment workflow as appropriate. Enter verified manufacturer specifications (maximum operating current and maximum short-circuit current for each MPPT), save a new equipment revision and apply the updated model to a new Designer draft. Published designs and historical snapshots never change automatically. Missing data is not a determination of electrical safety.

## Local acceptance

1. Create an unused test location; cancel deletion and check that nothing changed. Confirm deletion and verify it disappears from the project and dashboard map. Keep all real locations until you are sure they are unused.
2. Attempt deletion of a site referenced by a saved drawing, including an archived drawing; expect a conflict and no deletion. Repeat for a location with a linked activity or material request. Verify that an active/on-hold project cannot lose its last site.
3. Open site create/edit drawers, save a pin, refresh and confirm location details and Google link remain intact.
4. Check the MPPT warning for your existing Falcon City design. Verify the display has a readable inverter name and MPPT numbers rather than internal identifiers. Open the equipment revision and verify the read-only/historical behavior.
5. Run `npm test`, `npm run build`, `npm run audit:database`, and after stopping dev servers, `npm run verify:final`. The extended dashboard and designer integration suites exercise deletion, stale row versions, cross-company access and archived layouts on a disposable database.

Validation at delivery: 311 Node unit/static regression tests passed; changed TypeScript files transpiled and the pure warning helper passed strict type-checking. Live PostgreSQL migration, full dependency-aware TypeScript build, live browser behavior and integration tests require the local installed environment. No live database was changed here.
