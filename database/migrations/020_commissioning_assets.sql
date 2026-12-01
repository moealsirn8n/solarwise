BEGIN;
SET LOCAL search_path=solarwise,public;
CREATE TABLE commissioning_assets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL, project_id uuid NOT NULL,
 design_revision_id uuid NOT NULL, equipment_id uuid NOT NULL, serial_number text NOT NULL CHECK(char_length(btrim(serial_number)) BETWEEN 1 AND 160),
 installed_date date, warranty_start date, warranty_end date, warranty_reference text CHECK(char_length(warranty_reference)<=200),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=2000), archived_at timestamptz,
 row_version integer NOT NULL DEFAULT 1 CHECK(row_version>0), created_by uuid NOT NULL, updated_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(warranty_start IS NULL OR warranty_end IS NULL OR warranty_end>=warranty_start),
 FOREIGN KEY(company_id,project_id,design_revision_id,equipment_id) REFERENCES project_equipment(company_id,project_id,design_revision_id,id),
 FOREIGN KEY(company_id,created_by) REFERENCES company_members(company_id,id),
 FOREIGN KEY(company_id,updated_by) REFERENCES company_members(company_id,id)
);
CREATE UNIQUE INDEX uq_commissioning_asset_serial ON commissioning_assets(company_id,project_id,design_revision_id,lower(btrim(serial_number))) WHERE archived_at IS NULL;
CREATE INDEX ix_commissioning_asset_equipment ON commissioning_assets(company_id,project_id,design_revision_id,equipment_id) WHERE archived_at IS NULL;
ALTER TABLE commissioning_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE commissioning_assets FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON commissioning_assets USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON commissioning_assets TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('020_commissioning_assets');
COMMIT;
