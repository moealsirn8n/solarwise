#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
export PGHOST=127.0.0.1 PGPORT=5432
POSTGRES_USER=postgres
POSTGRES_DB=solarwise
# Fresh empty database only. Prompt for administrator password once.
printf 'PostgreSQL administrator password: ' >&2
stty -echo; trap 'stty echo' EXIT HUP INT TERM
IFS= read -r PGPASSWORD; stty echo; printf '\n' >&2
export PGPASSWORD
printf 'Runtime role password (32+ hex characters): ' >&2
stty -echo; IFS= read -r RUNTIME_PASSWORD; stty echo; printf '\n' >&2
printf 'Auth role password (different 32+ hex characters): ' >&2
stty -echo; IFS= read -r AUTH_PASSWORD; stty echo; printf '\n' >&2
[ ${#RUNTIME_PASSWORD} -ge 32 ] && [ ${#AUTH_PASSWORD} -ge 32 ] && [ "$RUNTIME_PASSWORD" != "$AUTH_PASSWORD" ] || { echo 'Invalid role passwords' >&2; exit 1; }
case "$RUNTIME_PASSWORD$AUTH_PASSWORD" in *[!0-9a-fA-F]*) echo 'Use hex passwords' >&2; exit 1;; esac
[ "$(psql -X -At -U postgres -d solarwise -c "SELECT count(*) FROM pg_namespace WHERE nspname='solarwise'")" = 0 ] || { echo 'Database not empty; stop.' >&2; exit 1; }
[ "$(psql -X -At -U postgres -d solarwise -c "SELECT count(*) FROM pg_roles WHERE rolname IN ('sw_runtime','sw_auth')")" = 0 ] || { echo 'Roles already exist; stop.' >&2; exit 1; }
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/001_baseline.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/002_foundation.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/003_permissions.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -v runtime_password="$RUNTIME_PASSWORD" -v auth_password="$AUTH_PASSWORD" -f database/scripts/grants.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/004_projects.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/005_engineering.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/006_visual_designer.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/007_inventory.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/008_direct_procurement.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/009_reports_library.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/010_commissioning.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/011_dashboard.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/012_workspace.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/013_release_readiness.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/014_creation_ux.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/015_equipment_crud.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/016_project_design.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/017_global_activities_files.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/018_design_integration.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/019_site_operations.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/020_commissioning_assets.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/021_optional_asset_details.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/022_site_map_links.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/023_safe_site_deletion.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/024_equipment_management.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/025_draft_cleanup.sql
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/026_daily_activity_links.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/027_task_scheduling.sql

psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f database/migrations/028_single_line_diagrams.sql
