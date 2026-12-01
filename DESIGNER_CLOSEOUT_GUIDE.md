# SolarWise RC11 — Designer Close-Out (cumulative)

## Install on the working RC11 project

This update consolidates Designer Enhancements 1, 2, the Cable Routing Hotfix, Enhancements 3 and the final drawing clarity/export improvements. It supports the original RC11 source and the known intermediate designer patch states. It preserves your locally applied dependency/security, database, verification and browser-test corrections: it never writes dependency manifests or lockfiles, .env, DB migrations, database volumes, private files, or the separate browser integration test. Unknown modifications to a target file cause the installer to stop before writing anything. Previous target files are backed up; a failed application rolls back modified targets.

Stop both application terminals. Keep the project in its existing directory. Extract the update and run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Apply-Designer-Closeout.ps1 -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`. Return to the original project and run `npm test` then `npm run build`. Restart your API and web terminals normally. No dependency installation or DB migration is required for this patch.

## Six display/print layouts

Select a different view from the existing view dropdown. These views all use the same layout and canonical electrical chain; none creates alternate string topology or changes a saved assignment.

| Layout | Shown |
| --- | --- |
| Physical layout | Structures, modules, inverter positions and recorded physical dimensions; schematic (not a scale drawing). |
| MPPT color | Panels grouped by inverter and MPPT; M labels and I labels (for multiple inverters), unassigned panels marked —. Colors may repeat on large projects; use the labels to distinguish inputs. |
| String sequence | String colors, compact sequence numbers, series jumpers and START/END, without inverter homeruns. |
| Wiring / polarity | Actual series connections, small polarity markers, string sequence labels, positive/negative homeruns and labels at assigned inverter inputs. |
| Clean installation layout | Simplified structures and equipment; electrical markers and annotations omitted. |
| Panel numbering | Individual P numbers following saved panel numbering, without wiring. |

Wiring is drawn over the module faces rather than behind them. Terminal symbols are inset slightly so close terminals do not cover each other. Small graphic leads show the jumper to the exact original anchor; the saved routes, terminal locations, MPPTs and drag points are unchanged. The short display leads are not independent editable cables. The actual route remains draggable; use the Cable tool for direct editing and switch Add points on to add several points. Printed homerun labels are placed at the inverter terminals instead of repeating mid-cable labels. Drawing annotations, background and scaled footprints follow the chosen presentation rules. Published revisions remain read-only; select Edit as new draft to edit.

## Export one combined PDF

1. Open the project and Visual Designer. Select the drawing revision (unsaved changes are explicitly marked on exports).
2. Choose A3 or A4 landscape in the toolbar, and click **Export PDF**.
3. Check any subset of the six layouts, or Select all layouts / Current layout only. The optional string and equipment schedules may be checked separately; long schedules continue on additional pages. PNG exports one sheet selected in the PNG sheet menu.
4. The client name, relevant project site(s), recorded area/address, system type, module and inverter models from the drawing, DC/AC ratings, ratio, strings, optimizers if recorded, revision, date and page number are included on every page. Client phone and email are excluded. The project site name may already identify a villa. SolarWise does not yet store villa/plot numbers as separate fields; enter them in the optional PDF-only inputs if required. They are not saved to the database. Missing equipment ratings are marked unavailable, not assumed to be zero. Long title-block values can be shortened to fit; enable the equipment schedule to see model rows separately.
5. Click **Print / Save as PDF**. In the preview popup, wait for all sheets to load, then click the print button. In your browser's print dialog choose Save as PDF, the matching A3/A4 paper size, landscape, default/100% scaling, and turn off browser headers/footers. Save one PDF. If no sheet is selected you cannot export. The application uses the browser print/PDF workflow, not a server PDF generator.
6. The export uses complete predefined drawing views, not an accidental zoom, selection, partial hidden drawing or focused string. Existing per-revision branding, annotations, manual cable routes, and saved component data are retained. Existing PNG export now selects a predefined sheet rather than taking a canvas snapshot of installation progress. The installation progress editor remains unchanged.

## Final acceptance

- Confirm clicking Drag cables and adding several points on an editable draft works; save and reopen.
- Inspect tight panel spacing and start/end labels in both sequence and polarity views.
- Export just Wiring / polarity (one page) without schedules; then export all six and both schedules (eight sheets for a small design). Check actual client and villa details, equipment figures, page count and A3/A4 print fit.
- Check your existing Falcon City published drawing has not changed; create a new draft for manual edits.
- Stop running app terminals and rerun `npm run verify:final`. Verify automated gates and document manual acceptance before freezing designer features and redesigning the overall frontend.

## Verification limits

261 unit tests pass in the packaging environment, including eight additional regressions. Strict TypeScript checks of the pure export/sheet/series modules and transpilation checks of the modified TSX pass. A Chromium visual harness used the shared drawing layers with a standalone DOM renderer and sample data; it printed exactly eight sheets in both A3 and A4, checked the number of actual series and homerun paths, and inspected the generated sheets. This is not a full React/Vite app build or live interactive application test. The installed dependencies and live application must be tested locally. No production/stable sign-off is asserted by this update.
