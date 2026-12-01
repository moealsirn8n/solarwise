BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE companies ADD COLUMN project_reference_prefix text CHECK (project_reference_prefix ~ '^[A-Z0-9][A-Z0-9-]{0,23}$'),
 ADD COLUMN project_reference_width integer NOT NULL DEFAULT 4 CHECK (project_reference_width BETWEEN 3 AND 8);
GRANT UPDATE (project_reference_prefix,project_reference_width) ON companies TO sw_runtime;
-- Existing tenant-scoped contact table, existing forced RLS and composite FK remain active.
GRANT SELECT,INSERT ON client_contacts TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('014_creation_ux');
COMMIT;
