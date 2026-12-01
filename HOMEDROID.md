# SolarWise RC12 — HomeDroid deployment candidate

This source-only package uses the original November 29 RC12 archive, before the dedicated SolarEdge optimizer planner updates. No subsequent SolarEdge patches are included. Original optimizer metadata fields are retained. It excludes local environment files, private uploads, database dumps, backups and generated output. Existing live data is not included. The original Windows installation guide remains available in INSTALLATION.md.

## 1. Fresh database

Termux PostgreSQL must be running on 127.0.0.1:5432. In your existing `postgres=#` session execute `CREATE DATABASE solarwise;` then `\q`. Do not create solarwise_app; the original access-control design uses sw_runtime and sw_auth. In HomeDroid Alpine clone the private repository and enter its root. Generate three independent secrets with `openssl rand -hex 32` (twice for DB roles and once for readiness). Run `sh scripts/init-homedroid-db.sh` and enter the administrator password and the two role passwords. The script applies all 28 original migrations and the original role grants in the original order. It refuses existing roles or an initialized SolarWise schema. If it fails midway, stop and inspect; never rerun blindly or reset an existing database. Test each role using `psql -h 127.0.0.1 -U sw_runtime -d solarwise -W` and repeat for sw_auth.

## 2. Deploy

Use a private GitHub repository, branch main. Push the contents of this directory (not the zip itself). HomeDroid must authenticate to GitHub using read-only repository credentials. If its form cannot authenticate privately, clone over SSH or use its archive option; never embed a token into a committed URL.

Name solarwise-management; port 3005; runtime Node.js; build `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci && npm run build`; start `npm run start:homedroid`. No automatic database migration pipeline. Keep auto-redeploy off until persistence is verified. The start script serves the built UI and API together via the original loopback-bound Nest server. If HomeDroid cannot proxy loopback or installs the runtime in a different environment, diagnose before changing bindings. If npm reports native argon2 build failure, install Alpine build-base python3 and retry (not verified here). The Node 24 runtime and npm dependency availability must be tested on the phone.

Use the values in .env.homedroid.example as separate deployment environment variables; substitute the generated passwords/token. Do not commit an actual .env. Ensure PRIVATE_FILE_ROOT is outside the deployment checkout and persistent across reboots and updates. The default example is a proposed directory, not a verified HomeDroid persistence location. The private test origin is http://127.0.0.1:3005; use SSH local forwarding on your PC (`ssh -p 8022 -L 3005:127.0.0.1:3005 USER@PHONE_IP` with your actual SSH user/host), then browse that exact origin. Test login, registration, upload, database readiness and restart. Do not enable public routing in this mode.

## 3. Public access: only after private verification

Original production safeguards are preserved. Configure a working private ClamAV clamd TCP endpoint (CLAMD_HOST/CLAMD_PORT), set UPLOAD_SCAN_MODE=REQUIRED, NODE_ENV=production, COOKIE_SECURE=true and APP_ORIGIN to the exact HTTPS Tailscale Funnel hostname. The public URL needs no purchased domain. Confirm the actual HomeDroid Funnel configuration for port 3005, and test HTTPS login and file scanning before importing business data. Public registration exists in the original application; review whether it should be restricted before exposure. Keep PostgreSQL, SSH and HomeDroid dashboard private. Never expose the development mode. Do not enable TRUST_LOOPBACK_PROXY unless the sole ingress is a trusted loopback reverse proxy that sanitizes forwarded headers.

## 4. Data and reliability

Back up Termux PostgreSQL and the private file directory separately off-phone. Existing Windows database migration requires a deliberate restore rehearsal, role/grant preservation and matching private file storage. Do not initialize over an existing database or import dumps into the freshly initialized schema blindly. Verify Termux and HomeDroid background execution, reboot recovery and file persistence. No automatic database or app startup after Android reboot is implemented by this package.

## Verification limits

Shell/JavaScript syntax checked. This is a deployment candidate, not a certified production build. Actual dependency install, TypeScript compilation, database migrations, Android runtime, scanner and public ingress require verification. No live user data has been migrated.
