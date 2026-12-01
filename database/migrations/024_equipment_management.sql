BEGIN;
SET LOCAL search_path=solarwise,public;
-- Foreign keys protect project equipment, materials, documents and attachments.
-- Also protect references stored only in layout JSON, including historical drawings.
CREATE FUNCTION solarwise.guard_equipment_deletion() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,solarwise AS $$
BEGIN
 IF OLD.company_id IS DISTINCT FROM solarwise.current_company_id() THEN
  RAISE EXCEPTION 'Equipment company scope required' USING ERRCODE='42501';
 END IF;
 IF EXISTS (SELECT 1 FROM solarwise.design_layouts l CROSS JOIN LATERAL jsonb_array_elements(
   coalesce(l.layout->'panels','[]'::jsonb)||coalesce(l.layout->'inverters','[]'::jsonb)) v
   WHERE l.company_id=OLD.company_id AND lower(v->>'equipmentId')=OLD.id::text) THEN
  RAISE EXCEPTION 'Equipment is used by a saved drawing' USING ERRCODE='23503';
 END IF;
 -- Only the owned specialist row is removed. All other references remain restrictive.
 DELETE FROM solarwise.pv_module_specs WHERE company_id=OLD.company_id AND equipment_id=OLD.id;
 DELETE FROM solarwise.inverter_specs WHERE company_id=OLD.company_id AND equipment_id=OLD.id;
 DELETE FROM solarwise.battery_specs WHERE company_id=OLD.company_id AND equipment_id=OLD.id;
 RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION solarwise.guard_equipment_deletion() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION solarwise.guard_equipment_deletion() TO sw_runtime;
CREATE TRIGGER guard_equipment_deletion BEFORE DELETE ON equipment_catalog FOR EACH ROW EXECUTE FUNCTION solarwise.guard_equipment_deletion();
GRANT DELETE ON equipment_catalog TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('024_equipment_management');
COMMIT;
