BEGIN;
SET LOCAL search_path=solarwise,public;
-- Field tasks are separate from mandatory, stage-gated workflow tasks.
CREATE TABLE site_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL, project_id uuid NOT NULL, site_id uuid NOT NULL,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 200), description text NOT NULL DEFAULT '' CHECK(char_length(description)<=4000),
 priority text NOT NULL DEFAULT 'NORMAL' CHECK(priority IN ('URGENT','HIGH','NORMAL','LOW')),
 status text NOT NULL DEFAULT 'NOT_STARTED' CHECK(status IN ('NOT_STARTED','IN_PROGRESS','BLOCKED','COMPLETE')),
 due_date date, assigned_to uuid, created_by uuid NOT NULL, archived_at timestamptz,
 row_version integer NOT NULL DEFAULT 1 CHECK(row_version>0), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,project_id,id),
 FOREIGN KEY(company_id,project_id,site_id) REFERENCES project_sites(company_id,project_id,id),
 FOREIGN KEY(company_id,project_id,assigned_to) REFERENCES project_members(company_id,project_id,member_id),
 FOREIGN KEY(company_id,created_by) REFERENCES company_members(company_id,id)
);
CREATE TABLE site_task_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL, project_id uuid NOT NULL, task_id uuid NOT NULL, site_id uuid NOT NULL,
 actor_id uuid NOT NULL, activity_id uuid, action text NOT NULL CHECK(action IN ('CREATE','EDIT','STATUS','ARCHIVE','RESTORE')),
 old_status text, new_status text NOT NULL, title text NOT NULL, notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=2000),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(company_id,project_id,task_id) REFERENCES site_tasks(company_id,project_id,id),
 FOREIGN KEY(company_id,project_id,site_id) REFERENCES project_sites(company_id,project_id,id),
 FOREIGN KEY(company_id,actor_id) REFERENCES company_members(company_id,id),
 FOREIGN KEY(company_id,activity_id) REFERENCES activity_entries(company_id,id)
);
CREATE INDEX ix_site_tasks_queue ON site_tasks(company_id,project_id,site_id,status,due_date) WHERE archived_at IS NULL;
CREATE INDEX ix_site_task_events_week ON site_task_events(company_id,project_id,created_at,site_id);
CREATE INDEX ix_site_task_events_task ON site_task_events(company_id,project_id,task_id,created_at);
CREATE INDEX ix_site_task_events_activity ON site_task_events(company_id,activity_id);
ALTER TABLE site_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_tasks FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON site_tasks USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
ALTER TABLE site_task_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_task_events FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON site_task_events USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON site_tasks TO sw_runtime;
GRANT SELECT,INSERT ON site_task_events TO sw_runtime;
CREATE TRIGGER site_task_events_append_only BEFORE UPDATE OR DELETE ON site_task_events FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
-- Existing snag records are enriched, not duplicated; legacy issues may remain project-wide.
ALTER TABLE project_issues ADD COLUMN site_id uuid, ADD COLUMN due_date date;
ALTER TABLE project_issues ADD CONSTRAINT fk_issue_site FOREIGN KEY(company_id,project_id,site_id) REFERENCES project_sites(company_id,project_id,id);
CREATE INDEX ix_issue_site_due ON project_issues(company_id,project_id,site_id,due_date);
INSERT INTO schema_migrations(version) VALUES ('019_site_operations');
COMMIT;
