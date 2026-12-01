# UI-01 — Application shell and shared design system

## Scope
This is an in-place frontend-only update for SolarWise RC11 with the Designer Close-Out installed and its local TypeScript compatibility fix applied. The installed working tree and dependency lockfile remain authoritative. This patch is not a full release or a reconstruction of your locally verified source.

- Grouped navigation: Workspace, Resources, Company settings. All current navigation destinations and existing dashboard/activity/search permission gates are retained. Other navigation visibility and backend authorization are unchanged. No new dashboard or task endpoints are added.
- Desktop sidebar: sticky, scrollable, with compact icon-only mode. Use the bottom collapse/expand button to reclaim canvas space. The preference is stored locally in the browser (no user or tenant data stored by this preference).
- Mobile: at 800px and below, the top-left menu button reveals the navigation. Choose a destination or press Escape to close it. Wide data tables still scroll inside their containers.
- Top bar: page title, breadcrumb, workspace search shortcut, existing reminders, active company selector, member name/initials and sign out.
- Shared style primitives: surface/spacing, panels, inputs, tables, button/focus styles. Designer-specific geometry, tools and export CSS are unchanged. No new library or network dependency.

## Install on Windows
1. Stop the API and frontend (Ctrl+C in each terminal); keep Docker Desktop running.
2. Extract `SolarWise_RC11_UI01_Application_Shell.zip` into Downloads. Open PowerShell in the extracted folder (the folder containing the installer).
3. Run `powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Apply-UI01.ps1" -ProjectPath "$HOME\Downloads\SolarWise_v1.0.0-rc.1_Final_Verification\solarwise"`.
4. If a checksum differs from the known original or installed update, the script stops before changing anything. Do not force-copy over your local files. Send the exact error for a merge. The update verifies source checksums, backs up every changed existing file, and rolls back copied files if a write fails.
5. From your existing project folder run `npm test` and then `npm run build`. Stop on failures. No database migration, `npm install`, dependency changes or environment changes are needed.
6. Run `docker compose up -d --wait`, then `npm run dev:api` and `npm run dev:web` in separate project terminals. Open http://127.0.0.1:5173.

## Acceptance
- Log in; verify the company switcher shows the correct company. Switch company only if you have multiple memberships; confirm the previous workspace's rows are cleared.
- Test every existing sidebar destination to which your role has access. Confirm existing authorization remains enforced; the patch does not modify permissions.
- Collapse the sidebar and expand it again. Refresh the browser to confirm the compact preference persists. Check Projects and Designer in both desktop widths.
- Open global search and reminders using the existing actions; open a project from the results.
- Open an editable design, make an unsaved edit, try navigating away and cancel the leave confirmation; verify the design stays open.
- At 390px width, ensure the menu opens, navigation closes it, Escape closes it, and sign out remains accessible. Wide tables may scroll within their panels.
- Verify designer editing and PDF export remain unchanged.
- Stop both dev servers and run `npm run verify:final` once UI-01 is approved. Do not run non-isolated integration tests against your working database or delete the working volume.

## Test evidence in the implementation environment
- `npm test`: 267 passed (261 previous plus 6 new UI-01 tests). The previous RC5 navigation-source test was adapted to the new navigation module while retaining its permission assertion.
- TypeScript transpilation (syntax only) of new shell and changed entry point succeeded.
- Chromium standalone component harness: real transpiled shell rendered using locally available React 16 UMD with mocked dashboard content and callback wiring; checked expanded/compact navigation, cancelled navigation, search, mobile menu, Escape, sign-out callback and horizontal width from 320 to 1440px. Screenshots are illustrative, not the new dashboard implementation.
- Full workspace TypeScript build, actual React 18 application runtime, Docker integration, and final verification remain to be run on the user's installed project. Do not treat prior RC11 verification as proof of this modified build.

## Rollback
The installer prints the exact backup directory. Stop both app terminals. Restore the backed-up files to the same project-relative paths, and remove newly added `apps/web/src/workspace-shell.tsx`, `apps/web/src/workspace-navigation.ts`, `apps/web/src/workspace-shell.css`, `tests/ui01-shell.test.mjs`, and `UI01_SHELL_GUIDE.md` if they did not previously exist. Rebuild. No database or dependency rollback is needed. Never delete the project database.

## Next stage
UI-02: dashboard and advanced project filters. Do not add dashboard data changes until UI-01 appearance is approved.
