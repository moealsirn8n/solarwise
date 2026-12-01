# RC5 implementation status

Base: official SolarWise v1.0.0-rc.4 complete archive. Existing migrations 001–016 unchanged. Additive SQL migration 017 creates activity entries and workspace attachment metadata, tenant RLS, indexes and scoped foreign keys. The original project approval/report/design history remains intact. Runtime SQL is authoritative; the old Prisma mirror is historical. No new dependencies.

## Implemented

- Global activity CRUD with nullable site; same linked record displayed on project page, general record global only. Legacy report rows projected read-only in global view. Existing author/reviewer and project scope checks; archive/restore instead of hard delete. Timeline/table/weekly/calendar/photo views, date/site filters, loaded-page search. Photos/PDFs attached after saving.
- Equipment attachment CRUD subset: upload, view, archive, replace primary image. Revision-aware and served from private local/S3 storage using existing scanner/signature/integrity checks. New revision attachments are separate. Backup enumerates new S3 objects. Photos are not auto-added to project library. No hard delete or archived attachment restore UI yet.
- Optional panel width/length/thickness in mm/cm/m. Inputs accept whole numbers, two decimal places, three or more (normalizing to 0.001 mm). Three decimals not required. Temperature coefficient optional.
- Actual row/column spacing and four individual end allowances (20 mm defaults) versus independent visual canvas gap. Computed footprint for regular complete rectangular same-model arrays. No scale interpretation of old drawings; explicit enable for old structures. Dimensions shown and clicked to open property editor. Not a certified rail layout or dimensioned roof plan.
- Orthogonal outgoing-cable routing with obstacle-aware candidate selection and manual drag/edit/reset of bends, labels and string highlighting. Routing not globally optimal, crossings and overlap still possible. Series paths are orthogonal but not obstacle-optimized. Review after moving objects and before construction.
- Drawing layers, right-click actions, optional movement snapping, opt-in server draft autosave after 5s. Recovery through saved draft revision list, not an offline crash recovery cache. Published design remains read-only. Existing RC4 designer tools and automatic project design load retained.
- Panel model replacement updates all instances of selected revision in draft, preserving IDs and string membership, subject to existing validation. Electrical warning review still needed. STC active string details and optional cold Voc estimate from entered temperature and coefficients; advanced engineering validation not complete.

## Deliberately postponed

Automatic mounting quantities/materials excluded at user request. RC6 planned: scaled roof image/PDF backgrounds and calibration, complete electrical validation (temperature and additional manufacturer limits), drawing title blocks/A3/A4 export, templates, mini-map and additional productivity (copy/paste, edge snapping, advanced numbering). No inferred cable lengths or material orders. This is the first approved increment, not the full RC6 roadmap.

## Verification

Local `npm test`: 147/147 (137 existing + 10 new unit/static tests). TypeScript transpile syntax: 51 files, no syntax diagnostics. Strict standalone TypeScript check of dimension and designer rule helpers passed. Full application build attempted: blocked by absent dependencies (NestJS, React, Zod etc.). No live PostgreSQL/Docker browser/API/PowerShell verification here. Additional disposable RC5 integration suite is wired into `verify:release:isolated` but has not been executed. Never run it against the real workspace. Treat as unverified release candidate, not production-certified.

## Local acceptance checklist

1. Apply migration 017 to a disposable backup or isolated database, verify migration ledger. Test app build.
2. Create two activities on the same date, one general and one site-linked. Confirm both in global, only linked on site. Edit/relink/archive/restore and verify all views. Check legacy report rows and source attachments remain available. Check role/project access and cross-company isolation.
3. Upload equipment card image and PDF, verify preview in Equipment and project summary/designer; archive one and verify access changes. Confirm source files remain private and back up correctly.
4. Open a current project design (must remain read-only) and create an editable draft. Edit the panel catalog dimensions, update the model on the drawing, enable physical dimensions for old structure. Enter 20 mm / 0.02 m / 2 cm and separate row/column clearances. Verify whole/decimal values and orientation-based footprint. Flip polarity and vary visual gap; dimensions must stay unchanged. Check mixed or irregular arrays display unknown rather than fabricated dimensions.
5. Connect/retain the project's two 18-panel strings. Inspect default cable paths, activate string, make bends editable, drag/reset, zoom/pan and move inverter. Verify endpoints and assignments stay attached. Check layers, selection and undo.
6. Enable draft autosave; save and reopen a draft; publish explicitly and verify it becomes the default project design. Verify autosave never publishes or edits an existing read-only revision.
7. Verify cold Voc calculation with real coefficient/temperature; use independent engineering review, especially after model changes. Check full isolated verification and backup/restore before production reliance.
