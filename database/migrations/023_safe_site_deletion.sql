BEGIN;
SET LOCAL search_path=solarwise,public;
-- Restrictive foreign keys protect relational references. The visual layout stores site IDs in JSON.
CREATE FUNCTION solarwise.guard_site_deletion() RETURNS trigger
LANGUAGE plpgsql SET search_path=solarwise,pg_catalog AS $$
DECLARE project_status text;
BEGIN
  SELECT status INTO project_status FROM projects
    WHERE company_id=OLD.company_id AND id=OLD.project_id FOR UPDATE;
  IF project_status IS NULL OR project_status NOT IN ('DRAFT','ACTIVE','ON_HOLD') THEN
    RAISE EXCEPTION 'Project is read-only' USING ERRCODE='23503', CONSTRAINT='guard_site_project_mutable';
  END IF;
  IF project_status IN ('ACTIVE','ON_HOLD') AND NOT EXISTS (
    SELECT 1 FROM project_sites WHERE company_id=OLD.company_id AND project_id=OLD.project_id AND id<>OLD.id
  ) THEN
    RAISE EXCEPTION 'Active or on-hold project must have a site' USING ERRCODE='23503', CONSTRAINT='guard_site_last_location';
  END IF;
  IF EXISTS (SELECT 1 FROM design_layouts d CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(d.layout->'structures')='array' THEN d.layout->'structures' ELSE '[]'::jsonb END
  ) AS structure(value) WHERE d.company_id=OLD.company_id AND d.project_id=OLD.project_id
    AND lower(structure.value->>'siteId')=OLD.id::text) THEN
    RAISE EXCEPTION 'Site is used by a saved visual design' USING ERRCODE='23503', CONSTRAINT='guard_site_saved_design';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION solarwise.guard_site_deletion() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION solarwise.guard_site_deletion() TO sw_runtime;
CREATE TRIGGER guard_site_deletion BEFORE DELETE ON project_sites FOR EACH ROW EXECUTE FUNCTION solarwise.guard_site_deletion();
GRANT DELETE ON project_sites TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('023_safe_site_deletion');
COMMIT;
