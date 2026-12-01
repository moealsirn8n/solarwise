BEGIN;
SET LOCAL search_path=solarwise,public;
GRANT SELECT,INSERT ON equipment_catalog,pv_module_specs,inverter_specs,battery_specs TO sw_runtime;
GRANT SELECT,INSERT,UPDATE ON design_revisions,inspections,roof_inspections,electrical_inspections TO sw_runtime;
GRANT SELECT,INSERT,DELETE ON project_equipment,mppt_inputs,pv_strings,cable_routes TO sw_runtime;
-- Child rows may only be changed while their parent design is a draft.
CREATE FUNCTION guard_design_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v record; state text;
BEGIN
 IF TG_OP='DELETE' THEN v:=OLD; ELSE v:=NEW; END IF;
 SELECT status INTO state FROM solarwise.design_revisions WHERE company_id=v.company_id AND project_id=v.project_id AND id=v.design_revision_id FOR UPDATE;
 IF state IS DISTINCT FROM 'DRAFT' THEN RAISE EXCEPTION 'Design is not editable' USING ERRCODE='23514'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['project_equipment','mppt_inputs','pv_strings','cable_routes'] LOOP
 EXECUTE format('CREATE TRIGGER draft_design_only BEFORE INSERT OR UPDATE OR DELETE ON solarwise.%I FOR EACH ROW EXECUTE FUNCTION solarwise.guard_design_children()',t);
 END LOOP;
END $$;
CREATE FUNCTION guard_inspection_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE state text;
BEGIN
 SELECT status INTO state FROM solarwise.inspections WHERE company_id=NEW.company_id AND project_id=NEW.project_id AND id=NEW.inspection_id FOR UPDATE;
 IF state NOT IN ('DRAFT','RETURNED') OR state IS NULL THEN RAISE EXCEPTION 'Inspection is not editable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER editable_roof_only BEFORE INSERT OR UPDATE ON roof_inspections FOR EACH ROW EXECUTE FUNCTION guard_inspection_children();
CREATE TRIGGER editable_electrical_only BEFORE INSERT OR UPDATE ON electrical_inspections FOR EACH ROW EXECUTE FUNCTION guard_inspection_children();
CREATE UNIQUE INDEX uq_verified_site_inspection ON inspections(company_id,project_id,site_id,inspection_type) WHERE status='VERIFIED';
CREATE INDEX ix_design_project_status ON design_revisions(company_id,project_id,status,version_no DESC);
INSERT INTO schema_migrations(version) VALUES ('005_engineering');
COMMIT;
