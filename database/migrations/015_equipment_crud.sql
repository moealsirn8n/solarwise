BEGIN;
SET LOCAL search_path=solarwise,public;
-- Specifications remain immutable. Only lifecycle state can be updated by runtime.
GRANT UPDATE (archived_at) ON equipment_catalog TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('015_equipment_crud');
COMMIT;
