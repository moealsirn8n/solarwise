# UI-15.1 — Separate string outputs (requires UI-16)

## Workflow
1. Open a new or editable draft in Visual Designer; published drawings remain read-only.
2. Create strings and add the inverter(s) with the documented physical PV inputs per MPPT.
3. Open DC combiner controls. Add a box, or edit an existing box. Choose **Separate routed outputs (one per string)**. New boxes default to separate mode; older boxes without a mode remain combined.
4. Set 1–32 inputs. Select a string for each connected input and choose its individual output destination (inverter, MPPT, PV input). For an existing direct string, its current port is suggested. Select an empty input to detach its string while retaining series wiring.
5. Record verified common per-circuit voltage/current/short-circuit and physical PV input ratings applicable to every circuit, manufacturer references, and protection requirements. Different output ratings are not individually configurable in this release: use separate boxes or verified conservative ratings if needed. Never model a physically paralleled box as independently isolated.
6. Apply combiner to drawing, review findings, and save the draft. A port cannot be reserved twice, even across multiple boxes or direct strings. Existing MPPT sum checks still apply. The output terminal pair is shown independently for each channel. Output routing is schematic, not independently editable.
7. To preserve earlier drawings, save a new revision as appropriate. Open the single-line designer and generate from the saved source. Each routed channel of the same enclosure has its own isolated symbol, with matching IN/OUT and MPPT/PV labels; combined mode retains the one-output symbol. Previously saved SLDs stay unchanged.

## Example
Input 1 → Inverter 1 MPPT 1/PV 1; input 2 → MPPT 1/PV 2; input 3 → MPPT 2/PV 1; input 4 → MPPT 2/PV 2. With two 15.16 A strings per MPPT, the STC operating-current sum is 30.32 A per MPPT, not the entire enclosure's current. Actual equipment ratings, protection, cold voltage and manufacturer requirements still require verification.

## Installation and acceptance
After UI-16 and migration 028, stop API/web, apply Apply-UI151.ps1, then run npm test, npm run build, npm run audit:database from the original project. Restart only if checks pass. No migration or new dependencies. The installer backs up changed sources and rejects unexpected local changes. Test both modes, four distinct PV inputs, duplicate destination rejection, save/reopen, and regenerate the SLD. Check an older combined drawing remains unchanged. Do not use a published engineering drawing as an editable draft without duplicating it.
