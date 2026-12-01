# RC5 corrective hotfix — verification

Base: official RC5 archive. Frontend only; version remains 1.0.0-rc.5. Does not start RC6. No backend/database changes. Migration 017 from RC5 remains required.

## Fixes
- Global daily activities menu was missing despite the page being implemented. Navigation is gated by existing report.read; backend scope is unchanged.
- Numbered colored centerline sequence, explicit negative start / positive end, arrows and exact list in inspector. Centerline is a schematic ordering aid; use Wiring / polarity for terminal-level routes.
- Drag string cards onto actual PV pairs in inspector or SVG. Reject occupied and invalid ports; preserve order and unrelated strings. Confirm reassignments and related STC warnings; manual route points of the moved string reset intentionally.
- Missing physical labels now explain why. Legacy dimensions can be enabled explicitly with 20 mm defaults only on regular measured-model arrays; no assumptions about old canvas units.
- Context-specific menu and dismiss behavior; no new dependencies.

## Tests
154/154 tests passed (147 existing, 7 new). Standalone strict helper TypeScript check and changed source syntax checks passed. Full build attempted and blocked by missing npm dependencies (React, NestJS, Zod, etc.). Browser DnD, local PowerShell and real workspace checks not executed here.

## Local acceptance
1. Verify global daily activities appears for a user with report.read and create a site-less activity; linked activity remains visible in the site log.
2. Reopen project design; inspect negative start, positive end and numbered path for both 18-panel strings. Select each string; verify the ordered panel list and actual endpoints. Toggle Wiring / polarity and String sequence separately.
3. In editable draft, drag free string to free PV input in sidebar, then test on canvas. Try occupied input, verify rejection. Move assigned string only after confirmation; input occupancy should update immediately. Save and reopen.
4. Toggle dimensions. Click labels; update measured gaps. For old structures with correct module width/length, explicitly enable defaults and verify. Missing data/irregular arrays must not produce fabricated actual values.
5. Right-click panel, structure, inverter, blank canvas and verify appropriate actions; outside click and Escape dismiss.
