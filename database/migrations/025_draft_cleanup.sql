BEGIN;
SET LOCAL search_path=solarwise,public;
-- Only ordinary draft designs may be deleted. Child triggers and restrictive FKs remain in force.
CREATE FUNCTION solarwise.guard_draft_deletion() RETURNS trigger LANGUAGE plpgsql SET search_path=solarwise,pg_catalog AS $$
DECLARE project_status text;
BEGIN
 IF OLD.company_id IS DISTINCT FROM solarwise.current_company_id() OR OLD.status <> 'DRAFT' OR OLD.is_project_design THEN
  RAISE EXCEPTION 'Only unused draft designs can be removed' USING ERRCODE='23503';
 END IF;
 SELECT status INTO project_status FROM projects WHERE company_id=OLD.company_id AND id=OLD.project_id FOR UPDATE;
 IF project_status IS NULL OR project_status NOT IN ('DRAFT','ACTIVE','ON_HOLD') THEN
  RAISE EXCEPTION 'Project is read-only' USING ERRCODE='23503';
 END IF;
 RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION solarwise.guard_draft_deletion() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION solarwise.guard_draft_deletion() TO sw_runtime;
CREATE TRIGGER guard_draft_deletion BEFORE DELETE ON design_revisions FOR EACH ROW EXECUTE FUNCTION solarwise.guard_draft_deletion();
GRANT DELETE ON design_revisions,design_layouts TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('025_draft_cleanup');
COMMIT;
