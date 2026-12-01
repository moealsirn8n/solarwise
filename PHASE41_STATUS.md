# Phase 4.1 — Direct procurement and on-grid system types

Source development preview. 49 static and unit tests passed; TypeScript/TSX transpilation syntax check passed. Full compilation, actual migration execution, live API/browser validation and new integration tests remain pending. This release uses the existing SQL migration authority; Prisma remains a baseline design mirror.

- Existing 001–007 migrations preserved byte-for-byte. Added 008_direct_procurement.
- New companies default to DIRECT, migrated companies default to BOTH. Company profile switches the UI preference without deleting historical data.
- Requests are tenant- and project-scoped, linked to site and material. Orders can split a request, and supplier receipts post directly to the requested site.
- Installation is recorded against site/material balances; no warehouse or issue needed for direct procurement.
- Standard ON_GRID projects cannot add BATTERY equipment; optional storage remains for HYBRID and OFF_GRID designs. No existing design is modified.
- Limitations and user workflow: DIRECT_PROCUREMENT_GUIDE.md.
