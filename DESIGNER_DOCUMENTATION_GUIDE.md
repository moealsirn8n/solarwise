# SolarWise RC11 Designer Enhancements 3 — professional drawing presentation

Apply after Designer Enhancements 1, 2 and the separate Cable Routing Hotfix. First accept and test cable dragging on a draft. This update preserves all prior manual cable editing and numbering controls, existing dependency fixes and the database.

## Create a drawing sheet

Open **Drawing documentation · annotations, schedules & branding** above the canvas. Choose one of the presets:

- **Layout only**: panel arrangement, components and dimensions; hides wiring.
- **Wiring only**: wiring and sequence labels with the electrical legend; dimensions hidden by default.
- **Complete engineering drawing**: wiring, dimensions and legend; includes separate string and equipment schedule sheets.
- **Current canvas (custom)**: use current layer settings. Presets affect view options, not saved electrical topology. You can customize the resulting view.

Choose A3 or A4 and Print / PDF. Review the numbered sheets, then Save as PDF, set landscape and disable browser headers and footers. Use the PNG sheet selector to choose the drawing or an individual schedule sheet before exporting PNG. Schedules cover the entire drawing even if a string is focused. The drawing remains a schematic, not a certified scaled construction drawing. The schedules list electrical values derived from recorded module specifications and the documented design temperature; missing data is marked with a dash. String colors refer to sequence colors. Equipment counts come from the drawing, not from a procurement BOM. Large schedules paginate in groups of at most 18 rows; long cell text is wrapped and may be abbreviated visually.

## Annotations and branding

For a published drawing click **Edit as new draft** first. Open Drawing documentation. Select + text, + note or + arrow and click its location on the canvas. Enter the text. For an arrow, click a second location to set its arrow tip. Select an annotation, edit text/size, move its anchor or tip, or delete it using the documentation controls. Escape cancels placement. Editing operations support undo/redo. Up to 100 annotations per drawing; max 160 characters each. Hide annotations in the export if desired. Save the draft to retain changes.

Enter company name, drawing number and prepared-by fields in the Title block branding section. Upload a PNG or JPEG company logo (the editor resizes it to a small embedded raster). Branding is saved on the current design revision, not a company-wide setting. Older drawings remain valid without new properties. Templates carry annotations but intentionally omit branding. Do not downgrade a design that uses annotations/branding to an old designer schema that cannot read these fields.

## Installation and verification

Stop web and API, run `Apply-Designer-Enhancement-3.ps1 -ProjectPath <original solarwise directory>` from the extracted archive. It validates hashes and backs up only affected files before applying. No dependency install or DB migration required; fields are optional in existing layout JSON. Run `npm test` and `npm run build`, restart the app, and check annotations, branding and multipage PDF on a draft; then stop development servers and run `npm run verify:final` after acceptance. Full build and real live API/browser interaction are pending local verification. 253 unit tests, strict type checking of pure helpers and sample Chromium A3/A4 multi-page PDF renders passed in the development environment. The packaged API integration test includes a round-trip and rejection cases for invalid annotation/branding payloads.
