# RC1 observed validation results

| Check | Result |
|---|---|
| Original v0.9.0 unit/static suite | 88/88 passed before changes |
| RC1 unit/static suite | 96/96 passed (Node 22.16.0) |
| TS/TSX syntax/transpile check (global TypeScript) | 43 files, zero syntax diagnostics; not full type checking |
| JavaScript test/script syntax | Passed `node --check` |
| Migration preservation | 13/13 byte-for-byte equal to v0.9.0 |
| npm registry | `npm ping --fetch-retries=0` failed: EAI_AGAIN |
| Full build | Attempted, failed with missing packages (e.g. @nestjs/common, express, pg, argon2); further errors may surface after dependencies are installed |
| Live PostgreSQL and API suite | Not run: Docker/PostgreSQL unavailable |
| Browser test | Added, not run: npm dependencies/runtime unavailable |
| S3, SMTP, malware scanning, recovery, security review | Pending |

No production approval. No claim of an end-to-end pass. The original v0.9.0 source remains unmodified. The new candidate supplies an isolated test command for a machine with dependencies and Docker.
