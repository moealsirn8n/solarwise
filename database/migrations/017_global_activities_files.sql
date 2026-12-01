BEGIN;
SET LOCAL search_path=solarwise,public;
CREATE TABLE activity_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL REFERENCES companies(id),
 project_id uuid, site_id uuid, author_id uuid NOT NULL, activity_date date NOT NULL, activity_time time,
 title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120), category text NOT NULL,
 description text NOT NULL DEFAULT '', archived_at timestamptz, row_version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,id), CHECK ((project_id IS NULL)=(site_id IS NULL)),
 FOREIGN KEY(company_id,project_id,site_id) REFERENCES project_sites(company_id,project_id,id),
 FOREIGN KEY(company_id,author_id) REFERENCES company_members(company_id,id)
);
CREATE INDEX ix_activity_day ON activity_entries(company_id,activity_date DESC,id);
CREATE INDEX ix_activity_site ON activity_entries(company_id,project_id,site_id,activity_date DESC);
CREATE TABLE workspace_attachments (
 id uuid PRIMARY KEY, company_id uuid NOT NULL REFERENCES companies(id), activity_id uuid, equipment_id uuid,
 storage_key text NOT NULL UNIQUE, storage_backend text NOT NULL, content_type text NOT NULL, byte_size bigint NOT NULL CHECK(byte_size>0), sha256 text NOT NULL,
 original_name text NOT NULL, kind text NOT NULL CHECK(kind IN ('PHOTO','DOCUMENT','CARD_IMAGE','DATASHEET','ROOF_PLAN')),
 archived_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((activity_id IS NOT NULL)::int+(equipment_id IS NOT NULL)::int=1),
 FOREIGN KEY(company_id,activity_id) REFERENCES activity_entries(company_id,id),
 FOREIGN KEY(company_id,equipment_id) REFERENCES equipment_catalog(company_id,id)
);
CREATE UNIQUE INDEX uq_card_image ON workspace_attachments(company_id,equipment_id) WHERE kind='CARD_IMAGE' AND archived_at IS NULL;
ALTER TABLE activity_entries ENABLE ROW LEVEL SECURITY; ALTER TABLE activity_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON activity_entries USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
ALTER TABLE workspace_attachments ENABLE ROW LEVEL SECURITY; ALTER TABLE workspace_attachments FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON workspace_attachments USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON activity_entries TO sw_runtime;
GRANT SELECT,INSERT,UPDATE(archived_at) ON workspace_attachments TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('017_global_activities_files');
COMMIT;
