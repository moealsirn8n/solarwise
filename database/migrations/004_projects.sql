BEGIN;
SET LOCAL search_path=solarwise,public;
-- No new business tables: grant only the Phase 2 relations, under existing FORCE RLS.
GRANT SELECT,INSERT,UPDATE ON clients,projects,project_sites,project_members,workflow_templates,workflow_versions,project_stages,tasks TO sw_runtime;
GRANT SELECT,INSERT ON project_status_history,template_stages,template_stage_dependencies,template_tasks,template_task_dependencies,template_gates,project_workflows,stage_dependencies,task_dependencies,stage_gates,stage_history,task_history,gate_evaluations TO sw_runtime;
-- Prevent edits to published/retired graph rows, including accidental inserts.
CREATE FUNCTION guard_template_graph() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_status text;
BEGIN
 SELECT status INTO v_status FROM solarwise.workflow_versions WHERE id=NEW.workflow_version_id AND company_id=NEW.company_id FOR UPDATE;
 IF v_status IS DISTINCT FROM 'DRAFT' THEN RAISE EXCEPTION 'Only draft graphs may receive new rows' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['template_stages','template_stage_dependencies','template_tasks','template_task_dependencies','template_gates'] LOOP
 EXECUTE format('CREATE TRIGGER draft_graph_only BEFORE INSERT ON solarwise.%I FOR EACH ROW EXECUTE FUNCTION solarwise.guard_template_graph()',t);
 END LOOP;
END $$;
CREATE UNIQUE INDEX uq_workflow_seed_per_company ON workflow_templates(company_id,seed_code) WHERE seed_code IS NOT NULL;
CREATE INDEX ix_phase2_project_search ON projects(company_id,status,application,system_type,id);
INSERT INTO schema_migrations(version) VALUES ('004_projects');
COMMIT;
