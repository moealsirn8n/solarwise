BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE design_revisions ADD COLUMN title text CHECK (title IS NULL OR char_length(title) BETWEEN 1 AND 120),
 ADD COLUMN archived_at timestamptz, ADD COLUMN is_project_design boolean NOT NULL DEFAULT false;
ALTER TABLE design_revisions DROP CONSTRAINT ck_design_revisions_5;
ALTER TABLE design_revisions ADD CONSTRAINT ck_design_revisions_5 CHECK (status IN ('DRAFT','SUBMITTED','APPROVED','REJECTED','SUPERSEDED','PUBLISHED')),
 ADD CONSTRAINT ck_design_current CHECK (NOT is_project_design OR (archived_at IS NULL AND status IN ('PUBLISHED','APPROVED')));
CREATE UNIQUE INDEX uq_design_current_selection ON design_revisions(company_id,project_id) WHERE is_project_design;
INSERT INTO schema_migrations(version) VALUES ('016_project_design');
COMMIT;
