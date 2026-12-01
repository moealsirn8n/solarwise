# UI-12 — Smart materials management (RC11)

Requires the resolved UI-11 source update and migration 026. No new dependencies or migrations.

## Where to use it

Open Projects → select project → Materials → Planning (default for project inventory), or central Inventory & procurement → Planning → select a project. The planning endpoint requires accessible project membership and `inventory.project_read`. Design comparison additionally requires `engineering.read`; daily-activity provenance requires `report.read`.

- Requirement & supply tracker shows approved BOQ quantities, requested quantities, approved-but-not-ordered PO lines, ordered and awaiting receipt, received, direct deliveries, issues, returns, site stock, installed ledger quantity, reserved stock, and distinct planning gaps. Search/filter and export the displayed rows as XLSX.
- Physical site shortage = max(approved requirement - installed - site stock, 0). Uncovered shortage subtracts reserved project warehouse stock. Potential gap also subtracts unreceived order quantities. Open orders are not physical inventory or guaranteed allocations. If no approved target exists, show unknown, not zero. Counts on cards are material line counts, never quantities summed across units.
- Compare saved current design equipment counts against equipment-linked approved BOQ counts by category/manufacturer/model across revisions; show changed, removed and new equipment. Material matches are candidates for human review. Cable, accessory and mounting quantities require manual entry. Existing BOQ draft/approve workflow remains the source of authoritative quantities; no automatic mutations.
- Site delivery requirements show required-by dates, order/receipt progress, overdue unfulfilled requests, and activity provenance when allowed. Required-by dates are not supplier-confirmed ETAs. Create new requests under Requests; create purchase orders under Orders; post receipts under Orders as before. Activity-created requests appear in the same register.
- Movement (Installation / transfer for direct mode) supports transferring unreserved stock between two different stores within a single project, with a unique reference and required reason. `inventory.transfer` and `inventory.post` are required. Project identities and company scope are enforced; the transaction posts both sides atomically. Existing warehouse issues, returns, stock history, procurement and direct receipt workflows remain unchanged. Cross-project direct transfers and supplier-confirmed delivery schedules/quotation comparison are not implemented; warehouse-return/reissue can be used where authorized. No automatic purchasing, stock posting or approval.

## Acceptance checks

In a disposable test company, verify a blank project shows no BOQ target; approve a 36-piece BOQ, post partial orders/receipts with warehouse and direct delivery separately, reserve, issue, install and transfer stock. Check gaps, six-decimal quantities and no change to total project stock on an intra-project transfer. Verify the already-approved BOQ does not change when publishing a revised design. Verify restricted users cannot access another project's planning, design detail or activity provenance without permissions; repeat standard RLS tests. Review exports and mobile horizontal scroll. Run existing inventory integration test only on the isolated disposable database.
