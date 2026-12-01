BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE activity_entries ADD CONSTRAINT uq_activity_site_link UNIQUE(company_id,project_id,site_id,id);
ALTER TABLE material_requests ADD COLUMN activity_id uuid;
ALTER TABLE material_requests ADD CONSTRAINT fk_material_activity_site FOREIGN KEY(company_id,project_id,site_id,activity_id) REFERENCES activity_entries(company_id,project_id,site_id,id);
CREATE INDEX ix_material_activity ON material_requests(company_id,activity_id) WHERE activity_id IS NOT NULL;
INSERT INTO schema_migrations(version) VALUES ('026_daily_activity_links');
COMMIT;
