# UI-15 — DC combiner boxes (core)

## Installation and compatibility
Install over UI-14 (with migration 027 already applied). No new database tables, migrations or dependencies: the optional combiner topology is stored in the existing visual layout JSON. Existing direct connections and published drawings are unchanged. The backup-first installer refuses unrecognized local source rather than overriding it. Never revert to an older application build to edit a saved combiner drawing: older schemas do not understand the new layout fields.

## Workflow
1. Open a project → Visual Designer. Open an editable draft or duplicate the current design. Create panel strings and add an inverter with documented physical PV inputs.
2. Open **DC combiner boxes → Open combiner controls → Add DC combiner box**. Choose a name, between 1 and 32 physical string inputs and the output destination (inverter / MPPT / physical PV input). Each box represents one independent combined output; add separate boxes for multiple outputs.
3. Select the desired string at each numbered input. Unconnected inputs may remain blank. If a string is already directly connected, explicitly selecting it moves that connection to the box. A direct string occupying the destination must be reassigned or moved into this box; a different combiner cannot use the same output port.
4. Optionally select an active **OTHER** equipment catalog model for material tracking. Add its verified maximum DC voltage, operating current and short-circuit current ratings, manufacturer authorization and individual physical inverter input ratings where external parallel combining is permitted, and DC protection/output cable notes. A catalog description is not a verified electrical rating.
5. Choose **Apply combiner to drawing**; this edits the draft, not the database. The wiring view shows numbered positive/negative input terminals and one pair of output conductors. Move the box in Select mode, edit via the combiner controls, and adjust individual string home-run routes using the existing cable tools. Save the draft using the standard Designer save action. Review before choosing Set as project design or submitting for engineering approval.
6. To remove a box use its Remove box action. The string series connections and panels are retained, the string home runs are disconnected and the destination becomes free. Detach a single string using the input editor. To reduce input count, explicitly disconnect any strings in slots above the new count first.

## Validation and data model
- Every combiner reserves exactly one physical PV input. Multiple strings can occupy distinct slots of a combiner only, never the same physical direct port by accident. Multiple boxes per inverter are supported if their output destinations differ.
- Parallel strings retain individual module quantities and voltages. Current sums include every string at both the combiner and MPPT. STC values, optional cold Voc, unequal strings and differing orientations are screened. Missing specifications, documented manufacturer authorization, physical input ratings or protection information produce warnings; approval remains subject to the existing warning and approval workflow.
- The normalized `pv_strings` register keeps each underlying string as a separate row. Combined strings use logical numbers above 100 to avoid conflicting with physical direct input numbers. The visual layout retains physical destinations and combiner input numbers; project overview and visual drawing schedule display the path. The legacy engineering register may show the logical number.
- A catalog-linked combiner is included in the project equipment and materials requirement view, including exact-revision material requests when a pieces material is configured. It is not an automatic purchase or BOQ update.
- Output cable paths are schematic automatic orthogonal connections. The individual string home runs retain existing route editing; independently editable output bends, output length and cable sizing schedules, separate combiner installation observations and automatic calculations of fuses, isolators and SPDs are not in this core release. Protection notes are descriptive only. Multi-output enclosure editing and reusable JSON templates with combiner ID remapping remain follow-up work. Use a saved drawing duplicate rather than a template for combiner drawings. Editable SLD is UI-16.
- Neither passing screening nor entering reference text proves the equipment is safe or compliant. Verify physical port and connector current, allowed parallel arrangements, max system voltage at site conditions, reverse current, fuse/isolator/SPD, cables and applicable standards against the actual equipment documentation.

## Live acceptance checklist
Use a disposable test project/draft, not a current production design for first testing.
- Save/reopen an old direct-to-inverter drawing unchanged.
- Add a 4-input box and connect two equal strings to slots 1 and 4. Verify separate string paths and shared MPPT current totals. Save/reload; verify the same topology and quantities and export a wiring sheet.
- Try connecting another direct string to the occupied destination; ensure it is refused. Add another box on a different PV port. Check the combined MPPT limit for both outputs.
- Lower the count below an occupied slot; ensure it is refused until explicitly disconnected. Remove a box and confirm panels and series strings remain.
- Enter deliberately low ratings to check warnings; compare project overview and engineering register. Review the model-linked material requirements without making purchases.
- Verify role isolation and read-only published drawings, then verify a corrected draft can be saved and existing design remains intact.

Verification in authoring environment: 394/394 unit and static tests; strict type check for pure rule/model modules; source parser check. Full workspace build was attempted but blocked by unavailable dependencies; live database/browser, Windows PowerShell execution, and export acceptance are pending.
