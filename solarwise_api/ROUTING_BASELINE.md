# SolarWise Management routing baseline

The reference release is `v1.2.0` at `867631b`. The local development branch is `codex/routed-management`. This batch adds compatibility checks, browser measurements and a disposable 400-panel Designer fixture. It introduces no migration.

## HTTP compatibility

[The operation inventory](v1.2.0-operations.txt) contains 203 registered method/path pairs. The compatibility test reads the Nest module controller registry and handler decorators without starting the API. It allows additional operations and detects missing or duplicate registrations. Domain integration tests exercise payloads, permissions and transitions.

The historical ENDPOINT_CATALOG.csv contains 269 entries. Comparing method and path after normalizing parameter names gives 100 matches, 169 catalog-only entries and 103 controller-only entries. Dynamic action handlers can represent several catalog entries. These counts measure naming and registration differences, not missing product features. For example, workspace reminders are served through GET /api/v1/workspace/reminders and the catalog lists GET /api/v1/notifications. Use the controller inventory when establishing backward compatibility.

## Access matrix for route acceptance

| Fixture or state | Expected result | Existing evidence |
| --- | --- | --- |
| Signed-out user | The workspace landing opens sign-in. Session reads require authentication. | browser.integration.mjs and integration.mjs |
| Signed-out invite recipient | A legacy root URL with an invitation fragment opens the invitation form. Submission validates the token and user. | browser.integration.mjs and integration.mjs |
| Active member in another company | Project list excludes the fixture project. Detail returns 404. A company switch outside the user's membership returns 403. | phase2.integration.mjs |
| Same-company staff with project read | Assignment grants visibility. Removing the assignment removes access. A different unassigned project returns 404. | phase2.integration.mjs |
| User with access to a different project | A report or photo file requested through the wrong project returns 404. | library.integration.mjs |
| Authorized assignee | The assigned site task opens from project readiness and records status changes and history. | browser.integration.mjs |
| User viewing an existing saved design | The fixture opens the designated revision, switches between saved revisions, and exercises the CAD controls and exports. Real API save and version checks use a disposable database. | designer-controls.browser.mjs and designer.integration.mjs |
| User opening workspace search, reminders or exports | Visibility follows the authenticated company, project membership, read permissions and member-specific acknowledgement. | workspace.integration.mjs |

## Browser and bundle measurements

The disposable browser acceptance run logs one JSON record per measured screen. The production web bundle is served by Vite preview for the first three scenarios. The first navigation starts in a fresh browser context with a synthetic signed-in session. Project and task measurements start from their existing parent screens with the browser cache warm.

| Screen and entry point | Path at completion | Visible in first local sample | Completed API responses | Same-origin resource transfer |
| --- | --- | ---: | ---: | ---: |
| Dashboard, cold browser context | / | 225 ms | 6 | 153,798 B |
| Project overview, from the project list | / | 201 ms | 9 | 5,476 B |
| Assigned site task, from project readiness | / | 122 ms | 5 | 3,812 B |
| Saved 400-panel drawing, fresh fixture context | /tests/designer-controls-fixture.html | 408 ms | 0 | 4,738,173 B |

The fourth row is a Vite development fixture with an in-memory API and a synthetic catalog. Compare it only to a later run of the same fixture. Visible time ends when the expected page content appears. Transfer and API counts cover completed resources through network idle and exclude the navigation document. Local request timings can vary. Keep payload and request counts alongside elapsed time. The release build reports the initial index JS at 176.09 kB (56.67 kB gzip) and the lazy Designer chunk at 294.32 kB (93.90 kB gzip).

## Reproduction

Run in PowerShell on the development machine, with Node 22, the repository dependencies and a running Docker Linux engine.

```powershell
Set-Location -LiteralPath 'C:\Users\Siroo\Documents\GitHub\solarwise'
node --test tests/routing-baseline.test.mjs
node tests/designer-controls.browser.mjs
npm.cmd run verify:final
```

The final runner writes its verdict to test-results/final-*/evidence.json and the four browser samples to isolated-verification.log in the same directory. Its isolated harness owns the temporary PostgreSQL database and private file root.

For the manual comparison, open the root URL in a disposable workspace and follow Dashboard → Projects → an existing project → an assigned task. Compare the address bar, project name, task history and visible heading at each step. Open the Visual Designer, choose a specific saved revision, save a draft on the disposable project and refresh. Record which revision reopens. The desktop launcher's actual target, the installed phone and its Tailscale origin require device-side acceptance.

The next batch introduces the first protected project URL and tests it through the built Node server. Reverting this baseline batch removes only the characterization changes.
