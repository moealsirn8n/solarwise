BEGIN;
SET LOCAL search_path=solarwise,public;
GRANT SELECT,INSERT ON file_objects,documents,document_versions,photos,report_history TO sw_runtime;
GRANT UPDATE(status,approved_by,approved_at,remarks) ON document_versions TO sw_runtime;
GRANT SELECT,INSERT,UPDATE ON daily_reports TO sw_runtime;
GRANT SELECT,INSERT,DELETE ON report_sites,report_workforce,report_activities TO sw_runtime;
GRANT SELECT,INSERT ON report_photos TO sw_runtime;
ALTER TABLE file_objects ADD COLUMN original_name text;
ALTER TABLE documents ADD COLUMN equipment_id uuid;
ALTER TABLE documents ADD CONSTRAINT document_equipment_fk FOREIGN KEY(company_id,equipment_id) REFERENCES equipment_catalog(company_id,id);
ALTER TABLE report_activities ADD COLUMN design_revision_id uuid, ADD COLUMN structure_id uuid, ADD COLUMN structure_name text;
ALTER TABLE report_activities ADD CONSTRAINT report_structure_revision_fk FOREIGN KEY(company_id,project_id,design_revision_id) REFERENCES design_revisions(company_id,project_id,id);
ALTER TABLE report_activities ADD CONSTRAINT structure_snapshot CHECK ((structure_id IS NULL AND design_revision_id IS NULL AND structure_name IS NULL) OR (structure_id IS NOT NULL AND design_revision_id IS NOT NULL AND structure_name IS NOT NULL));
CREATE FUNCTION guard_report_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v record; state text;
BEGIN
 IF TG_OP='DELETE' THEN v:=OLD; ELSE v:=NEW; END IF;
 SELECT status INTO state FROM solarwise.daily_reports WHERE company_id=v.company_id AND project_id=v.project_id AND id=v.report_id FOR UPDATE;
 IF state IS NULL OR state NOT IN ('DRAFT','RETURNED') THEN RAISE EXCEPTION 'Report is not editable' USING ERRCODE='23514'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['report_sites','report_workforce','report_activities','report_photos'] LOOP
 EXECUTE format('CREATE TRIGGER draft_report_only BEFORE INSERT OR UPDATE OR DELETE ON solarwise.%I FOR EACH ROW EXECUTE FUNCTION solarwise.guard_report_children()',t);
 END LOOP;
END $$;
CREATE INDEX ix_report_timeline ON daily_reports(company_id,project_id,report_date DESC,id DESC);
CREATE INDEX ix_photo_timeline ON photos(company_id,project_id,created_at DESC,id DESC);
CREATE UNIQUE INDEX uq_approved_document_version ON document_versions(company_id,project_id,document_id) WHERE status='APPROVED';
CREATE INDEX ix_equipment_docs ON documents(company_id,project_id,equipment_id) WHERE archived_at IS NULL;
INSERT INTO schema_migrations(version) VALUES ('009_reports_library');
COMMIT;
