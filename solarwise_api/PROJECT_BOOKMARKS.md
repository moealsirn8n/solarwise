# Test project bookmarks locally

Open [the local project list](http://localhost:5173/projects) and sign in to the local SolarWise database. The project table and project cards have **Open** links. Open a project and select **Copy project link** in its breadcrumb. You can also copy the address bar or right-click an Open link and choose **Open link in new tab**.

| Address | Result |
| --- | --- |
| `/projects` | Authorized projects in the selected company |
| `/projects/<project UUID>` | Opens the project's canonical overview |
| `/projects/<project UUID>/overview` | Project overview |
| `/projects/<project UUID>/schedule` | Schedule for the same project |
| `/projects/<project UUID>/designer` | Existing project Designer and its default saved-revision selection |

The existing project sections each have a URL. Signed-out users return to their bookmarked page after login. A person with several memberships must select the company that owns the project. Direct links use the same API permissions as the original workspace. Exact saved-revision URLs are planned for the Designer batch.

## Manual acceptance

1. Open a project, select Schedule, bookmark the address and refresh. Confirm the same project and schedule are visible.
2. Use Back and Forward between the overview and schedule. Open a second project in a separate tab and compare the names.
3. Paste the original bookmark into a private window. Sign in to the local account and confirm the project and section.
4. Open the same link as a member without access. The workspace should show an access or missing-resource message.

## Start the built app after a restart

From PowerShell on this computer, with local PostgreSQL running and the existing local environment configured for `http://localhost:5173`:

```powershell
Set-Location -LiteralPath 'C:\Users\Siroo\Documents\GitHub\solarwise'
npm.cmd ci
npm.cmd run build
$env:SERVE_WEB='true'
$env:PORT='5173'
node apps/api/dist/main.js
```

The process listens on loopback and serves both the built UI and API. Stop it with Ctrl+C. The local URL and hosted Tailscale shortcut use separate origins and sessions.

To verify the branch with a disposable database while the local app runs, use a second PowerShell window from the repository root:

```powershell
$env:SOLARWISE_TEST_WEB_PORT='5176'
npm.cmd run verify:final
```
