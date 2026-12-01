# SolarWise v0.8.0 — Workspace and commercial-readiness increment

Status: development preview. Preserves v0.7.0 business modules and migrations 001–011; 012 adds recipient-scoped reminder acknowledgements. Not production-ready.

Implemented source:
- Workspace search across project-scoped requirements, site metadata, current design equipment, document metadata and daily reports. Module permissions and project membership enforced via shared dashboard query. Pagination, no file contents searched.
- Current in-app reminders for urgent, overdue, due in three days, blocked and awaiting verification; delivery reminders based on outstanding direct request quantities. SQL computes live results, company-local dates and stable daily keys. Per-member read acknowledgements, renewed after day/state changes. Header count polls while visible/recently active; no background client when closed; inbox refresh/manual pagination.
- Dashboard loaded-rows CSV export with safe quoting and formula injection protection. No full export or PDF packaging.
- Backup command for stopped-writer local storage and DB; checksum manifest and catalog/listing validation. Isolated recovery procedure documented, not executed.
- SMTP TLS/STARTTLS configuration for invitation delivery and optional trusted loopback reverse-proxy setting. Staging Nginx/systemd examples, not tested.

Tests: 78 static/unit checks passed and 35 TypeScript/TSX files transpiled without syntax diagnostics. All 11 previous SQL migrations matched byte-for-byte. The disposable integration runner expires rate-limit windows between suites so fresh local fixtures are not blocked by earlier suite registration counts; runtime auth limits remain unchanged. Run `npm test` for static and unit tests; `npm run verify:workspace` for full local acceptance suite. PostgreSQL, Docker and installed dependencies absent in authoring environment; npm registry DNS failed. Live API/browser tests and compilation not performed. New integration cases cover search scope, cross-company reminder read denial, read-state renewal and per-member acknowledgment independence. Test runner includes all earlier phases. Earlier live acceptance gates remain open.

Deferred: background workers and scheduled email delivery; push/WhatsApp notifications; S3-compatible object storage and malware scanning; automatic backup scheduling/retention; report PDF packages and full filtered exports; client portal/offline sync/maintenance; full-text search and load testing. The external Solar Designer connector is not implemented; the built-in SVG designer is preserved. Prior deferred requirements remain open. Release is a step toward commercial readiness, not certification.
