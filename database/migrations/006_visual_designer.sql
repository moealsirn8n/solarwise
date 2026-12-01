BEGIN;
SET LOCAL search_path=solarwise,public;
-- One versioned graph per engineering revision; relational equipment/string rows are projections.
CREATE TABLE design_layouts (
 company_id uuid NOT NULL, project_id uuid NOT NULL, design_revision_id uuid NOT NULL,
 layout jsonb NOT NULL CHECK (jsonb_typeof(layout)='object'),
 validation jsonb NOT NULL CHECK (jsonb_typeof(validation)='object'),
 PRIMARY KEY(company_id,project_id,design_revision_id),
 FOREIGN KEY(company_id,project_id,design_revision_id) REFERENCES design_revisions(company_id,project_id,id)
);
ALTER TABLE design_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_layouts FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON design_layouts USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON design_layouts TO sw_runtime;
CREATE TRIGGER draft_layout_only BEFORE INSERT OR UPDATE OR DELETE ON design_layouts FOR EACH ROW EXECUTE FUNCTION solarwise.guard_design_children();
INSERT INTO schema_migrations(version) VALUES ('006_visual_designer');
COMMIT;
