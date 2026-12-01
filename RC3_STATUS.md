# SolarWise RC3 — Enhanced Visual Designer

Release candidate for local/staging testing. This increment implements the approved P1 scope on top of RC2 and the cumulative zoom/polarity hotfix. No new migration or dependency. Existing design JSON and backend validation are unchanged by RC3. Migration 014 from RC2 is still required. Preserve existing configuration, database, project files and drawings.

## New controls

- Quick connect: click Quick connect, drag across unassigned panels, release to preview numbered path, Confirm string or Enter. Drag detection checks segments against actual rotated panel outlines so fast movement between pointer samples still finds intervening panels. Backtrack one panel to remove the last step. Existing wired panels are skipped. Cancel or Esc discards the preview. Quick Connect does not flip panels automatically; its preview matches the resulting series links.
- Selection: default Select/move can start a selection rectangle in empty space or an unselected structure interior. First click on a structure selects it; then drag it to move. Box select works from any start location. Shift adds, Ctrl/Command toggles, Ctrl/Command+A selects all panels, Esc clears; double-click a wired panel selects its string. Keyboard shortcuts require focused canvas. Canvas toolbar provides row, column, flip, create string, and clear selection. Position locking does not disable selection. To move an individual locked panel, unlock its structure first.
- Zigzag rows or columns; select multiple panels, choose an order and optional terminal auto-flip. Select Split into equal strings with the desired count per string. Selection must divide evenly; no implicit leftover string. One panel model per string. Existing strings are not overwritten; across structures the order follows structure list and local axes. This is a simple serpentine sequence, not a cable-route optimization algorithm.
- Auto-assign active string or all free strings: tries actual available PV input pairs, uses selected inverter (or all with no inverter selected), runs the existing electrical validator and rejects warnings related to candidate MPPT, inverter or strings. All-or-nothing greedy assignment, not a global placement optimization. Manual assignment still supports the prior reviewed-warning workflow; moving a previously assigned string requires confirmation. Nominal STC checks are not engineering approval.
- Duplicate structure: places a copy to the right of the drawing; fresh IDs, same gap, angle, panel models and lock, no copied strings. Fit camera includes the new copy. Existing drawn cable waypoints are not moved by copying.
- Align X/Y and space X/Y along a single structure's local axes. Alignment uses a shared center coordinate; distribution uses equal projected edge spacing. Select 2+ panels to align, 3+ to distribute. Invalid moves and insufficient gap are rejected by geometry checks. Use one row/column for predictable results.
- + Row/+ Column clones the final local row/column and expands the structure; − Last row/column only removes unconnected panels after confirmation. Existing coordinates/IDs/string assignments are retained. Irregular arrays use center-coordinate grouping tolerance (up to 5 canvas units). No insertion at arbitrary internal indices.
- Fullscreen / exit: native fullscreen when available, expanded workspace fallback. Zoom/pan/fit remain. Live MPPT panel: click an occupied input to highlight string panels/cables, click Select MPPT to highlight its connected strings, click a free input to select the destination. Unassigned strings are listed. Status includes selected/unassigned panel counts and capacity.
- Existing 180-degree flips, locks, gap rules, geometry checks, save/open and undo/redo retained. Save persists the drawing using the same backend revision rules. Always review manually routed cable waypoints after moving or flipping panels. Approved drawings must be copied to a new draft before editing.

## Checks actually performed

- `npm test`: 131/131 passed on Node 22.16.0 (119 baseline + 12 new tests).
- Strict `tsc --noEmit` for designer-edit.ts, layout-geometry.ts, designer-camera.ts: passed.
- Syntax transpilation of 47 API/web TS/TSX files: zero error diagnostics.
- Full workspace build attempted; failed because npm packages and type declarations are not installed in this environment. No claim of complete compilation or browser validation. PowerShell installer not executed here. Live DB/API and browser interaction not tested.
- All 14 SQL migrations unchanged; dependency versions unchanged. No database reset required.

## Manual browser acceptance checklist (disposable project)

1. Create a structure and generate a 4-by-6 panel grid. Box-select one row, Shift-add another row, Ctrl-toggle one panel. Confirm selected count; Ctrl+A then Esc.
2. With structure locked, flip selected row 180 degrees. Confirm only terminals switch sides, positions and gaps unchanged. Undo and redo.
3. Quick Connect: drag along one row rapidly, then backtrack one panel and continue; confirm numbered preview. Cancel a second preview and confirm no string was added. Confirm one string and test double-click, input assignment, and selection highlighting.
4. Select remaining unassigned panels, create a zigzag split of equal strings. Check incompatible inputs fail without changing any assignment. Assign suitable strings to two inputs on one MPPT and inspect current/voltage warnings.
5. Duplicate structure, add/remove edge rows/columns, align/distribute and test overlap rejection. Attempt to remove an edge with a connected panel; must fail without edits.
6. Open fullscreen, zoom and pan; save draft, reopen and verify topology, structure lock, geometry and panel count. Export PNG. Test keyboard focus and mobile/touch; report any failures before production.

Deferred P2/P3: advanced automatic orthogonal cable routing and draggable bend points; layers/minimap; autosave/recovery; calibrated dimensions, roof-plan background and material estimates; graphical DC components and optimizers. No change to the independent project management modules.
