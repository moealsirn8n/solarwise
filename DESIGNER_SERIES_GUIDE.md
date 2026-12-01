# SolarWise RC11 — Designer Enhancements 2

Requires Designer Enhancements 1 on the working, locally verified RC11 installation. This is a source-only patch. The installer checks every original and incoming file hash before editing, backs up modified files, and rolls back the source changes if copying fails. No dependency, environment, authentication, previously fixed SQL, browser verification, or database migration changes. Stop the API and web before applying. Keep your existing database and private files.

## Individual panel-to-panel cables

1. Open a saved drawing. For a published or approved revision choose **Edit as new draft** first. Select **String sequence / colors** or **Wiring / polarity**.
2. Select an **Active string**. The new **Panel-to-panel cable** menu lists each adjacent pair in its electrical order, for example `P5 + → P6 −`. You can also click a visible series cable in Select / move mode.
3. Click **Edit series cable**. Round handles appear at the midpoint of each orthogonal leg. Drag a horizontal leg vertically, or a vertical leg horizontally. This inserts/adjusts elbows without disconnecting either panel. The same route is used in the string and wiring views and the shared print/PNG export. Sequence arrows now follow the actual terminal-to-terminal cable, not a second geometric centerline.
4. **Reset series cable** restores automatic routing for only the selected pair. The positive and negative inverter home runs and other series links are unchanged. Use Undo / Redo before saving if necessary. The string wiring lock blocks route edits. Save the draft and reopen it to verify persistence.
5. Manual bends are absolute schematic canvas coordinates. Moving or rotating a panel recalculates its terminal endpoint, but does not translate the stored bends; adjust/reset the route if needed. The route is not a physical cable-length estimate or proof of adequate clearance.

## Panel numbering

Expand **Panel numbering** in the new toolbar. Number labels use the existing panel array order, not new component IDs or the electrical string sequence.

- **Renumber selection:** select panels (or whole structures), choose rows or columns, and renumber. Only the selected panels exchange their existing number slots; all unselected P numbers stay unchanged.
- **Renumber all:** visit structures in their existing list order. Within each structure, use left-to-right rows or top-to-bottom columns in its local axes, including rotated structures.
- **Swap P number:** select one panel, type another existing P number, click Swap. Both panels exchange numbers without duplicate labels. Arbitrary alphanumeric and non-contiguous custom identifiers are not part of this release. As in existing SolarWise, deletion can close gaps in the numbering sequence. P numbers are drawing labels, not equipment serial numbers or permanent asset identifiers.

Numbering is saved with the draft. Geometry, component UUIDs, string membership, string sequence (e.g. 1.4), MPPT input assignment, equipment model and capacity do not change. The structures/panels lock blocks numbering changes. Undo / Redo restores previous order. Copies of structures retain geometry but exclude wiring; full layout templates preserve custom paths and remap pair IDs on import.

## Manual verification (use a new draft)

- Open your existing working design and compare capacity, panel count, string count, terminals and inverter assignment against the published revision before making edits.
- Choose an inter-structure series link and drag its longest segment; test a short adjacent-panel link as well. Confirm only the selected cable changes, and that both terminals remain connected. Verify click-without-drag does not introduce a bend. Check both view modes, focus, line weight and labels. Undo / redo, reset, save and reopen.
- Renumber a selected structure and check all other labels. Swap two labels, undo, redo and save. Confirm the electrical string order, capacity, installation identities and MPPT assignments remain unchanged.
- Export A4/A3 and PNG; confirm custom cables and P labels are visible and editor handles aren't exported. Verify template export/import in a disposable draft. Keep the published revision intact until you approve the edited copy.
- Run `npm test`, `npm run build`, and after manual acceptance `npm run verify:final` with regular web/API stopped. The disposable Designer integration suite now also checks custom route storage, panel-order updates, rejection of cross-string/non-adjacent route metadata and tenant access restrictions.

## Storage and rollback

Optional per-string `seriesPaths` stores only manually routed adjacent panel pairs with bounded bends in the existing layout JSON. Old drawings without this property remain valid; no SQL migration is needed. The existing API rejects duplicate, reversed, non-adjacent or invalid coordinates in route records. The old renderer predates this optional field and does not display it; the old strict API rejects it on save. If you must roll back, keep the original published revision or export a backup of enhanced drafts and reset ALL manual series cables on copies while this version is still running. Restore the files listed in the installer backup and remove only the newly introduced files; never delete database volumes or private files. Do not overwrite or discard enhanced revisions simply to roll back source files.

## Verification scope

233 unit tests passed (221 previous plus 12 new). New pure TypeScript helpers and shared rules were strict-type-checked; modified TSX and schema were syntax-transpiled; the extended integration test passed JavaScript syntax checking. The full application build in this environment is blocked by missing installed npm dependencies. No Docker or PowerShell executable is available here. Actual browser interactions, API persistence, Windows patch application and final integration tests require local verification on your existing upgraded dependency tree. This is an RC11 enhancement, not a new stable release certification.
