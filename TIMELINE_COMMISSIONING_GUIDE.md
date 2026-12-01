## RC10 — optional equipment register

Registration, serial numbers, installation dates, warranty dates, warranty references, notes and warranty files are optional. Missing serials are stored as NULL; duplicate supplied serials remain blocked within the active design revision. Equipment quantity limits and existing approval gates are unchanged. Edit records to add information later; approved historical exports remain immutable.

# RC9 additions

Open Project → Testing. Generate a package from the approved engineering revision. New packages include distinct operating current and an optional Isc test per string, along with existing tests. Record project-specific criteria, instrument, result and evidence; never interpret a saved result as automatic certification. Filter results and export latest measurements to CSV.

Under Equipment serials & warranties, register each unit against its approved equipment line; optional installation date, warranty dates and certificate reference. Edit, archive and restore with a reason as needed. Old revision records are read-only. Upload related warranty files via the project library.

The approved handover evidence ZIP includes snapshot serial/warranty records, as-built reference if set, test attempts and approved project evidence. A changed register or designation can require a new handover approval before closure. No new mandatory serial gate, automatic estimate or per-panel serial mapping. See RC9_STATUS.md.

# Timeline, commissioning and handover — user guide

## Timeline
Open project → Daily Activities. Choose Chronological (full report cards), Weekly (groups starting Monday), Calendar (monthly grid), Photo cards (one preview per report), or Table (compact register). All display the same saved daily reports. Set From/To filters, sort newest/oldest, and use Load more to retrieve additional pages. Calendar only displays loaded records; filter to the full month and load all pages to see every report. Clicking a report opens its evidence, history and editing/review controls. Photos are loaded lazily; no duplicated records or changes to verified progress.

## Commissioning
Start the project and approve the engineering design first. Open Testing and create a package with a unique reference. It generates the standard project tests, per-string Voc/current/polarity, per-MPPT operating current and per-inverter configuration/communication checks. Optional earthing resistance/phase sequence tests may be marked N/A with a reason. Add project-specific tests if needed. Enter actual readings, instrument, test time, acceptance criteria and the applicable standard/manufacturer reference; choose PASS or FAIL based on an engineer's evaluation. For the standard boolean polarity/final function tests, PASS requires a positive observed result. Attach an existing project document version or photo if needed. Every new attempt is saved separately. Submit only after recording required tests; an authorized reviewer can return it or approve only when all required latest attempts pass and no optional latest attempt fails. A newer design needs a new package. Do not rely on this software for automatic compliance or test safety.

## Authority approvals and snag list
Use Approvals to register the site's actual approval requirements. Upload the corresponding permit/approval document in Project Library, submit and approve the document, then record the approval against the approved version. Where an approval genuinely does not apply, record authorized non-applicability and a reason. At least one required applicability/approval record must exist. Use Issues to record snags, resolve them or formally accept non-critical issues with a reason. Critical issues must be resolved.

## Handover
Open Handover, enter a reference, client and date, then verify the nine checklist items. Required evidence includes current approved drawings, SLD, datasheet(s), signed handover document, and final photo. Authority evidence is required unless all required authority approvals are documented as not applicable. Use remarks for installation/testing/issues. Submit and approve the checklist. The approval preserves a snapshot of the design/package IDs, approved document versions and hashes, and issue/approval record revisions. The download is a JSON manifest, not a PDF or bundled file archive. If the design, commissioning package, approvals, issues or approved document set changes, create and approve a fresh handover version. In Overview, use Close project after all mandatory tasks and stages are complete and current approval gates pass. This is not an automatic closure from daily reports.

## Limits
Test/approval criteria are entered by authorized users, not automated calculations or external authority verification. Test templates are not editable reusable company templates yet; the generated checklist is a conservative starting point. Required document gates for the standard workflow use drawing, SLD and datasheet categories, not a full configurable authority checklist. Manual-signoff custom gates still fail closed. Evidence dropdowns are bounded to the first 100/200 records; full library remains available separately. The handover manifest contains references and metadata, not the actual signed files. Full compilation, live migration/API tests and browser tests remain pending. Do not deploy commercially until verified.
