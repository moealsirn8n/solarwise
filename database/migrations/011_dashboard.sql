BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE project_sites ADD COLUMN area text CHECK(area IS NULL OR (length(btrim(area)) BETWEEN 1 AND 160));
CREATE INDEX ix_dashboard_sites_area ON project_sites(company_id,lower(area),project_id);
CREATE INDEX ix_dashboard_tasks_open ON tasks(company_id,project_id,priority,due_date,id) WHERE status NOT IN ('VERIFIED','NOT_APPLICABLE');
CREATE INDEX ix_dashboard_designs_current ON design_revisions(company_id,project_id,status,version_no DESC);
INSERT INTO schema_migrations(version) VALUES ('011_dashboard');
COMMIT;
