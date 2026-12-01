# RC2 — project creation and registration

## User workflow
- Open Projects → New project. If no clients exist and you have client-write permission, Create new client is preselected. Otherwise select an existing client or switch to New client.
- Client name is required for a new client; email, phone and contact person are optional. Contact is stored in client_contacts and displayed in the client list. Full client contact editing remains outside this change.
- References default to automatic. Settings → Profile controls prefix (blank = uppercase company slug, up to 24 characters) and minimum numeric width (3–8, default 4). Allocation uses highest matching numeric reference plus one inside the company advisory lock; includes archived and matching manual codes. Switching prefixes creates a separate numbering series and never renames projects. Manual codes remain case-sensitive, consistent with original database uniqueness. No future code is promised before saving.
- Application and project name remain required. On-grid and standard workflow default. Blank site name becomes project name; address, area, dates and description optional. A site is created when site information is sent (normal UI for authorized users). Existing API callers can still omit site.
- Registration and new invitation passwords accept 6–128 characters, login continues accepting existing valid passwords. Short passwords materially weaken security: prefer long unique passwords (at least 15 characters for password-only accounts); this remains a local release candidate. Argon2id, CSRF, origin checks and rate limits are unchanged.
- Field errors from validation are returned separately from generic API error; displayed next to authentication inputs or as a list for project creation.

## Database
Migration 014 adds two company preferences and narrowly grants SELECT/INSERT for existing client_contacts. Existing tenant RLS/foreign keys stay intact; client creation requires client.write and the existing project permissions. Client and contact inserts roll back on any failure in project creation. No previously applied migration changed. The approved historical Prisma mirror intentionally remains unchanged; SQL is the runtime authority.

## Tests and limitations
102 static/unit tests pass under Node 22. TypeScript transpilation syntax check reports no diagnostics; this is not semantic compilation. Previous two-file RC1 build fix included. Added disposable live tests for short password acceptance/rejection, client rollback, tenant numbering and simultaneous creates; updated browser fixture to test inline client and password toggle. Live PostgreSQL and browser tests are not run here. Full build cannot be certified without installed dependencies. Run the isolated verification after applying the upgrade and successful compilation. No production security certification or direct change to your local computer has been made.
