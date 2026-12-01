# SolarWise UI-07.2.1 — Archived equipment cleanup hotfix

## Install on existing UI-07.2
Stop API and frontend. Back up your database and private files (see INSTALLATION.md). Extract this package separately and execute:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI0721.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"
```

Open the original project directory, run `npm test` and `npm run build` separately, then restart both servers (`npm run dev:api` and `npm run dev:web`). Migration 025 from UI-07.2 remains required; this hotfix does not add a migration or change dependencies.

## Falcon City and ZamZam acceptance
1. Refresh Equipment and open SolPlanet ASW20K-LT-G2 Pro. Based on the reported records, revision 6 is active, revision 7 is archived and unreferenced, and revision 2 is referenced. Verify this remains true before deleting.
2. The cleanup count should become 1. Expand revision history: revision 7 should show Delete unused. Use this or Clean up unused archived revisions (1), confirm that revision 7 is the only selected record, then confirm.
3. Verify revision 6 remains active and Final - Falcon still uses it. Revision 2 remains protected by current/historical drawings including Final - ZamZam. No drawing or project data is automatically modified.
4. Refresh: revision 7 should no longer appear. If usage has changed, the server refuses deletion.

## Policy
Bulk cleanup requires archived, unreferenced revisions in the same model. All active revisions are excluded in multi-revision families. If all revisions are archived, retain the newest fallback in bulk cleanup; explicit removal of a sole unused catalog entry remains possible. The backend rechecks references inside the existing company transaction. All existing foreign keys and layout-reference triggers remain in force. Deleted revision numbers remain in audit history and are not reused. No manual SQL deletion is necessary.

## Verification
325 unit/static tests passed. The added live API integration scenario tests individual and bulk deletion of an archived revision above the active revision, atomic rejection and revision-number continuity. The live test is for a disposable database only; it was not run here. Full build was blocked by missing npm dependencies; database and Windows PowerShell execution are not verified in this environment.
