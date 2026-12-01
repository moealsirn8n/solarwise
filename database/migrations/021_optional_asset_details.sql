BEGIN;
SET LOCAL search_path=solarwise,public;
-- A missing manufacturer serial is represented by NULL, never a fabricated identifier.
ALTER TABLE commissioning_assets ALTER COLUMN serial_number DROP NOT NULL;
DROP INDEX uq_commissioning_asset_serial;
CREATE UNIQUE INDEX uq_commissioning_asset_serial ON commissioning_assets(company_id,project_id,design_revision_id,lower(btrim(serial_number))) WHERE archived_at IS NULL AND serial_number IS NOT NULL;
INSERT INTO schema_migrations(version) VALUES ('021_optional_asset_details');
COMMIT;
