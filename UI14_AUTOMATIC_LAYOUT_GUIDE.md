# UI-14 — Automatic solar panel layout

## Use
1. Open a project → Engineering → Visual Designer. Click **New drawing** to start an empty editable drawing (save prior work first).
2. Optional: under Components → Roof plan & calibration, load a PNG or JPEG roof drawing and calibrate using two known reference points. If using a calibrated roof image, the planner uses its scale. Otherwise open **Automatic panel layout → Open layout planner** and enter a known physical scale, e.g. 10 mm per canvas unit.
3. Select a site and an active PV module with actual width, length and rated power in the Equipment catalog. For a rectangular roof, enter width and length in metres and select Create exact rectangular roof. Alternatively select Draw roof boundary, click corners in the planner canvas, then Finish polygon. Zoom/pan/Fit roof controls are provided. Add obstacles/access areas in the same way; each obstacle is a closed polygon. Undo point or Cancel polygon is available while drawing.
4. Set roof-edge setback, obstacle clearance, panel gap, row spacing (all in mm), portrait/landscape and grid rotation (degrees). Click Generate panel layout. Review module count, DC capacity, row groups and plan area. Change inputs and regenerate if needed.
5. Click Apply layout to drawing. This inserts ordinary editable panels grouped into contiguous rows as structures and stores the planning polygons/settings in the drawing JSON. It does not save or publish automatically unless the existing draft autosave is enabled. Review and save the draft, then add inverters, strings and cable routes with existing tools. The layout application is undoable with the existing Undo control. The plan outline appears with the existing background layer, including in relevant exports.

## Limits / review
- One planar roof boundary per drawing; up to 60 vertices per polygon, 20 exclusions, 100 row groups and 1,000 panels. No existing components are overwritten: the generator requires a blank drawing even if a published design has been copied. Manual adjustment is supported after applying; roof clearance constraints are **not** automatically enforced on later edits. No image or module dimensions are guessed.
- A deterministic grid placement, not a maximum-packing, shading, tilt projection or structural calculation. Keep the plan calibrated and review actual setbacks/obstacles, orientation and clearance requirements. A row group is a drawing structure, not a bill of mounting hardware. Roof/obstacle geometry is planning metadata, not an engineering approval or inspection.
- The existing Designer requires a minimum 1 canvas unit gap and a minimum shape dimension of 5 canvas units. If physical spacing is too small for the calibration, use a larger canvas scale (resize roof image and recalibrate, or choose a smaller mm/unit value without a roof image). Do not change the actual required physical clearances simply to bypass a drawing limit.
- No automatic electrical string design, combiner box, or SLD yet. No new database migration or dependency. Migration 027 from UI-13 is still required.

## Acceptance checks
- Empty draft: draw a known 10m × 8m rectangle, enter module dimensions and actual clearances, preview and apply. Check the count, compare dimensions in Designer, verify no overlap, and save/reopen the draft to verify plan metadata.
- Load/calibrate a roof image; draw a concave outline and an exclusion; measure actual setback and exclusion clearance. Verify orientation/rotation and preview invalidation after changing settings. Try zero-fit or invalid polygons; no drawing should change.
- Apply to an empty draft, Undo, Redo, and save/reopen. Verify existing string creation and project material requirements still recognize inserted panels. Verify an existing wired/published design cannot be overwritten, and read-only permissions cannot apply the layout.
- Verify preview and drawing on desktop and mobile. Verify export with background visibility on/off. Review the result manually before setting a current design. No mounting-system calculation is provided.

## Verification
385 unit/static tests passed, including eight new UI-14 tests. The geometry module passes strict TypeScript checking. All 99 TypeScript/TSX source files passed parser and duplicate JSX attribute checks. Full workspace build was attempted and blocked by missing installed dependencies (NestJS, Express, Zod, etc.); live database, browser and Windows PowerShell execution were not verified in this environment. Installer uses the UI-13.2 backup-first and conflict detection checks.
