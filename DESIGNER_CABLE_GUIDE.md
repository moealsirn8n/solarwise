# RC11 designer — direct cable and multi-point routing hotfix

Requires the already-installed Designer Enhancements 1 and 2 (RC11). This is an in-place frontend-only update, not a replacement project. The existing application, security-upgraded dependencies, database, API, saved drawings and previous test fixes are preserved.

## Edit a cable

1. Open the project and Visual Designer. If it is a published/approved revision, use **Edit as new draft**. Existing published drawings remain read-only.
2. Click **Drag cables** in the main designer toolbar. If it is disabled, unlock string wiring. This tool shows wiring layers and takes priority over component hit targets where a cable crosses a panel or inverter. Select/move still moves components.
3. Click and drag the visible red positive, black negative, or colored panel-to-panel series cable directly, perpendicular to its segment. No separate string or polarity selection is needed. The cable's string/polarity or adjacent panel pair is selected automatically. Release to keep the route. Round handles move segments as well. Zoom in for short lines; at overlapping cables, use Focus string and the cable selector to isolate the intended string.
4. To create additional control points, click **Add points**, then click several separate locations along the selected or another visible cable. Points are inserted in cable order; the current route is unchanged by insertion. Square handles mark saved waypoints. Add points stays active until you toggle it off. A cable can store up to 50 points, including automatically materialized elbows.
5. Drag a square in any direction to move that waypoint. Orthogonal connecting legs are rebuilt around it. Endpoints stay fixed to the physical panel/inverter terminals. A single-point move does not change other stored waypoints. Disable Snap movement for fine movement; use the snap step for grid-constrained movement.
6. Right-click a square to remove it, or click it and use **Remove selected point** / Delete. Toggle Add points off before dragging whole segments again. Undo/Redo applies to these edits. Escape cancels a drag in progress. Existing reset controls reset the selected route only.
7. Save draft. Open the saved revision and verify the route persists. PNG and PDF omit the editing hit targets and handles but include the resulting routing.

A direct whole-segment drag can materialize elbows as saved points; it moves the affected segment(s), not the electrical topology. Very dense or overlapping routes may need zoom / focus before clicking. Routing is schematic, not a cable length calculation.

## Acceptance checks (recommended on a draft copy)

- Drag a straight positive wire up/down, then move a vertical leg left/right. Repeat for a negative wire and for a panel-to-panel series link.
- Add at least 3 distinct square controls on one cable, drag each independently, remove the middle point, and undo/redo.
- Confirm no panel or inverter moves and both endpoint terminals remain connected. Also confirm the MPPT/PV allocation and module order are unchanged.
- Save, reopen and compare before/after PDF/PNG. Published revision should remain unchanged.
- Enable string wiring lock; edits must be disabled. Switch to Select / move to edit a component normally.

## Install and verify

Stop the API and web servers. Extract this patch and run `Apply-Cable-Routing-Hotfix.ps1` with your original SolarWise project directory as `-ProjectPath`. The installer checks SHA-256, preserves local modifications by refusing mismatches, backs up touched files and rolls back if application fails. It changes only the designer frontend, tests and documentation. No database migration or npm install is needed. Run `npm test` and `npm run build` before restarting the development servers. Use a draft copy to complete the above acceptance checks. Run the existing `npm run verify:final` after accepting the update (using the disposable isolated test database). Do not reset the real database. 244 unit tests and strict routing-helper type checking passed in the development environment; full application build and real-browser interaction still require validation on the installed app.
