# UI-06 — Responsiveness and performance

## Scope
UI-06 follows UI-05 and preserves RC11, the Designer close-out, the locally corrected API, migrations, npm manifests/lockfile, and private storage. No new migration, dependency, map provider, API endpoint or service. The website is still online-only.

## Changes
- React lazy imports defer the dashboard, project workspace, inventory, equipment catalog and daily-activity entry points until navigation needs them. The visual designer has its own lazy boundary; project navigation remains available while its chunk loads. Shared imports may still be included in other chunks. No prefetch of Designer code.
- Scope-keyed Suspense loading and error states retain the application shell. If a chunk fails to load, navigate away/back or explicitly reload after saving any work. No automatic reload.
- Dashboard overview and initial results fetch concurrently; both results are applied only to the active request generation. Load more retains the existing filters and pagination. No client-side cache of tenant records has been introduced.
- The existing daily reports section initializes on first expansion (including the Open daily reports shortcut) and remains mounted while collapsed during that visit, preserving form state.
- At widths up to 800 px the mobile project section selector replaces the grouped button navigation. It uses the same permission-filtered sections and guarded navigation callback. Desktop keeps grouped buttons. Forms, calendar, table scroll containers and management action targets have additional responsive rules. Drawing canvas and print styles are excluded.
- Existing private images use lazy loading plus asynchronous decoding; no URLs, storage access rules or permissions changed.

## Apply
Stop dev API/web. Extract UI-06 and run Apply-UI06.ps1 with -ProjectPath pointing to the existing solarwise directory. The manifest checks exact file hashes, refuses unknown edits before changing anything, backs up replaced files and rolls back on copy failure. UI-05 is required. If a local file differs, stop and review it rather than bypassing validation.

Run `npm test` and `npm run build`. No npm install or database migration. Restart dev API and web using the existing installation configuration. On final acceptance run `npm run verify:final`, with application servers stopped and Docker Desktop running. Never run a non-isolated verifier against the real database.

## Acceptance checks
1. First open dashboard; confirm overview, filtering, switching views and pagination still work. Use browser Network tab to confirm initial summary and initial list requests overlap.
2. Open a project on desktop and at 320, 390, 768, 1024 and 1440 px; verify navigation, touch targets, forms and horizontally scrolling tables. On phone use Project section to switch to Daily Activities, Sites and Visual Designer.
3. With unsaved draft changes, attempt mobile project navigation and company navigation; cancel and confirm the draft stays open. Save before leaving.
4. Inspect browser Network with cache disabled: initial load should not request the standalone Designer chunk; open Visual Designer and confirm it loads. Shared dependencies may be present earlier. Compare built JS output and actual timings before making numerical performance claims.
5. Open daily activities and verify old reports are requested only after opening the collapsed section. Close, reopen and check entered data remains until leaving the project/section. Confirm evidence and private attachments work.
6. Exercise the workflow with two test companies to verify no cross-company state or data leaks. Verify print output remains unchanged.

## Evidence and limits
297/297 Node source/model regression tests passed (six new UI-06 structural regressions). All 43 frontend TS/TSX files transpiled successfully. Chromium mock API/hook-shim harness passed dashboard filtering/pagination/views and project navigation/permission/attachment/320–1440px layout checks including the mobile selector. Mock data is illustrative; this harness is not a real React 18 production build and does not validate dynamic chunk loading. Full build was attempted but blocked by missing npm dependencies in authoring runtime. No live integration, bundle-size/timing or mobile-device benchmark is claimed. Complete compilation and isolated final verification on the installed project before release.

Next: UI-06.1 site location map, then UI-07 consolidated release. Existing site coordinates are already supported; inspect schema before deciding whether a migration is needed for Google Maps links.
