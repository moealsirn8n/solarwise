# SolarWise inventory — quick workflow

## 1. Create materials and locations
Inventory → Catalog: add e.g. PV-550 (550 W module, pcs), DC-6 (6 mm² DC cable, m), MID-CLAMP (pcs), END-CLAMP (pcs), RAIL-3M (pcs for 3 m rails). Catalog items and stock units are deliberately distinct from engineering models; link an engineering revision to the matching physical stock SKU. Inventory → Locations: create a shared warehouse, then a project-exclusive store with the associated project.

## 2. Plan
Projects → Materials → BOQ: choose the approved design quantities or enter a manual draft. Preview has no physical stock effect. Only uniquely mapped equipment is auto-populated; resolve missing or ambiguous matches yourself. Add manually measured material lengths and mounting hardware. Save and approve the revision; changes require a new revision. Review the register.

## 3. Receive and allocate
Inventory → Suppliers → add supplier. Orders → create PO → approve → order → receive line. Receive 100 units to the shared warehouse in one or more receipts. Assigning the order to a project records procurement attribution but does not reserve the stock. Under the project, reserve 30 and issue that 30 from the shared warehouse into the dedicated store using the reservation. Install 20 and return 5 unused.

| Step | Shared on hand | Shared reserved | Shared available | Project on hand | Installed |
|---|---:|---:|---:|---:|---:|
| Receive 100 | 100 | 0 | 100 | 0 | 0 |
| Reserve 30 | 100 | 30 | 70 | 0 | 0 |
| Issue 30 | 70 | 0 | 70 | 30 | 0 |
| Install 20 | 70 | 0 | 70 | 10 | 20 |
| Return 5 | 75 | 0 | 75 | 5 | 20 |

For an approved requirement of 30, 5 units are still outstanding (30 - 20 - 5). A receipt or installation does not automatically verify a project task.

## 4. Review
Company Inventory → Stock shows physical, reserved and available balances. Project Materials → History shows its posted movements; company History includes all allowed movements. Reconcile compares projections to ledger entries and reservation events. A discrepancy is a reason to investigate, not overwrite records. Shared adjustments require a reason; full reversals require a new reference and reason. Project and procurement reversals are not implemented in this preview.
