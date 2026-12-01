BEGIN;
SET LOCAL search_path=solarwise,public;
GRANT SELECT,INSERT,UPDATE ON test_packages,project_issues,handover_records,handover_items,project_approvals TO sw_runtime;
GRANT SELECT,INSERT ON test_requirements,test_records,test_evidence TO sw_runtime;
ALTER TABLE test_requirements ADD COLUMN mppt_id uuid;
ALTER TABLE test_requirements ADD CONSTRAINT test_mppt_fk FOREIGN KEY(company_id,project_id,design_revision_id,mppt_id) REFERENCES mppt_inputs(company_id,project_id,design_revision_id,id);
ALTER TABLE test_requirements ADD CONSTRAINT test_single_target CHECK (num_nonnulls(equipment_id,string_id,mppt_id)<=1 AND (mppt_id IS NULL OR design_revision_id IS NOT NULL));
ALTER TABLE handover_records ADD COLUMN approval_snapshot jsonb;
CREATE INDEX ix_test_package_revision ON test_packages(company_id,project_id,design_revision_id,created_at DESC);
CREATE INDEX ix_test_attempts ON test_records(company_id,project_id,requirement_id,attempt_no DESC);
CREATE FUNCTION guard_commissioning_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE state text;
BEGIN
 IF TG_TABLE_NAME='test_requirements' THEN
  SELECT status INTO state FROM solarwise.test_packages WHERE company_id=NEW.company_id AND project_id=NEW.project_id AND id=NEW.package_id FOR UPDATE;
 ELSIF TG_TABLE_NAME='test_records' THEN
  SELECT p.status INTO state FROM solarwise.test_packages p JOIN solarwise.test_requirements r ON r.company_id=p.company_id AND r.project_id=p.project_id AND r.package_id=p.id WHERE r.company_id=NEW.company_id AND r.project_id=NEW.project_id AND r.id=NEW.requirement_id FOR UPDATE OF p;
 ELSE
  SELECT p.status INTO state FROM solarwise.test_packages p JOIN solarwise.test_requirements r ON r.company_id=p.company_id AND r.project_id=p.project_id AND r.package_id=p.id JOIN solarwise.test_records t ON t.company_id=r.company_id AND t.project_id=r.project_id AND t.requirement_id=r.id WHERE t.company_id=NEW.company_id AND t.project_id=NEW.project_id AND t.id=NEW.test_record_id FOR UPDATE OF p;
 END IF;
 IF state IS NULL OR state NOT IN ('DRAFT','RETURNED') THEN RAISE EXCEPTION 'Test package is not editable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_test_records BEFORE UPDATE OR DELETE ON test_records FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER immutable_test_evidence BEFORE UPDATE OR DELETE ON test_evidence FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER editable_test_requirement BEFORE INSERT ON test_requirements FOR EACH ROW EXECUTE FUNCTION guard_commissioning_children();
CREATE TRIGGER editable_test_attempt BEFORE INSERT ON test_records FOR EACH ROW EXECUTE FUNCTION guard_commissioning_children();
CREATE TRIGGER editable_test_evidence BEFORE INSERT ON test_evidence FOR EACH ROW EXECUTE FUNCTION guard_commissioning_children();
CREATE FUNCTION guard_handover_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE state text;
BEGIN
 SELECT status INTO state FROM solarwise.handover_records WHERE company_id=NEW.company_id AND project_id=NEW.project_id AND id=NEW.handover_id FOR UPDATE;
 IF state IS NULL OR state NOT IN ('DRAFT','RETURNED') THEN RAISE EXCEPTION 'Handover is not editable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER editable_handover_items BEFORE INSERT OR UPDATE ON handover_items FOR EACH ROW EXECUTE FUNCTION guard_handover_children();
CREATE FUNCTION guard_final_handover() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status IN ('APPROVED','SUPERSEDED') THEN RAISE EXCEPTION 'Approved handover is immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_handover BEFORE UPDATE ON handover_records FOR EACH ROW EXECUTE FUNCTION guard_final_handover();
CREATE FUNCTION guard_approved_test_package() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status='APPROVED' THEN RAISE EXCEPTION 'Approved test package is immutable' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_test_package BEFORE UPDATE ON test_packages FOR EACH ROW EXECUTE FUNCTION guard_approved_test_package();
INSERT INTO schema_migrations(version) VALUES ('010_commissioning');
COMMIT;
