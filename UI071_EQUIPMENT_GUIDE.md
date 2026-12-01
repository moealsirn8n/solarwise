# UI-07.1 — Equipment management

## Existing installation
Apply the guarded source updater to the resolved UI-07 project, then run the backup-first migration 024 script. See INSTALLATION.md. Neither the source installer nor the migration modifies existing equipment history or drawings automatically.

## Falcon City workflow
1. Open Equipment catalog. Identical category/manufacturer/model values are grouped as one model; exact spelling differences are separate models, not automatically merged.
2. Click View / usage / history. Check latest active revision and confirm the manufacturer's values. For your reported inverter: 32, 32 A maximum operating current and 48, 48 A maximum short-circuit current, subject to datasheet verification. Do not use these values for other models.
3. If needed choose Edit latest specifications and save. Identical values return the existing revision without creating another. Refresh and inspect the newest revision directly.
4. Expand the older revision in history. Find Falcon City and the correct drawing (Current project design is labeled). If it is an active draft, Apply latest to draft revalidates the existing draft; otherwise Create corrected draft makes a new draft, retaining the original published/approved drawing and its records. Select the corrected draft from the project's Designer drawings list (or Engineering for non-visual designs). Review the electrical findings, geometry, paths, equipment and linked installation/commissioning records before publishing/approving the corrected design. Switching the working project design does not migrate previous drawing-specific installation records.
5. Refresh Project overview after design publication/approval. Missing-current warnings should clear when both current limits are present for the occupied MPPTs; actual exceedances, voltage or temperature warnings may remain. This is not an electrical compliance certificate.
6. Delete unused revisions only where the usage section marks them eligible, after confirming the revision. Linked project equipment, all saved/historical drawings, inventory, documents and attachments prevent deletion. Archive rather than delete linked history; no bulk cleanup or physical device removal is performed. Files remain on the original revision; use View specifications / files to access them.

## Test and verification
Run npm test, npm run build and npm run audit:database. Run npm run verify:final against an isolated disposable environment for live/browser integration. The equipment checks appended to tests/designer.integration.mjs are destructive fixture operations and must never run against working company data. No Docker/PowerShell/project dependencies were available for a full live verification in the authoring environment.
