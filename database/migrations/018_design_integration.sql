BEGIN;
SET LOCAL search_path=solarwise,public;
-- Design designations and site observations are independent of engineering approval.
CREATE TABLE design_designations (
 company_id uuid NOT NULL, project_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('ORIGINAL','AS_BUILT')),
 design_revision_id uuid NOT NULL, designated_by uuid NOT NULL, designated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(company_id,project_id,role),
 FOREIGN KEY(company_id,project_id,design_revision_id) REFERENCES design_revisions(company_id,project_id,id),
 FOREIGN KEY(company_id,designated_by) REFERENCES company_members(company_id,id)
);
CREATE TABLE installation_events (
 event_no bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 company_id uuid NOT NULL, project_id uuid NOT NULL, design_revision_id uuid NOT NULL,
 component_id uuid NOT NULL, component_kind text NOT NULL CHECK(component_kind IN ('PANEL','STRUCTURE','INVERTER','STRING')),
 status text NOT NULL CHECK(status IN ('NOT_STARTED','IN_PROGRESS','INSTALLED')),
 activity_id uuid, recorded_by uuid NOT NULL, observed_date date NOT NULL,
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=2000), created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(company_id,project_id,design_revision_id) REFERENCES design_revisions(company_id,project_id,id),
 FOREIGN KEY(company_id,recorded_by) REFERENCES company_members(company_id,id),
 FOREIGN KEY(company_id,activity_id) REFERENCES activity_entries(company_id,id)
);
CREATE INDEX ix_installation_latest ON installation_events(company_id,project_id,design_revision_id,component_id,event_no DESC);
CREATE INDEX ix_installation_activity ON installation_events(company_id,activity_id);
ALTER TABLE design_designations ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_designations FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON design_designations USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
ALTER TABLE installation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE installation_events FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON installation_events USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON design_designations TO sw_runtime;
GRANT SELECT,INSERT ON installation_events TO sw_runtime;
GRANT USAGE,SELECT ON SEQUENCE installation_events_event_no_seq TO sw_runtime;
-- Optional provenance on reviewed equipment requests; old/manual requests are unchanged.
ALTER TABLE material_requests ADD COLUMN design_revision_id uuid;
ALTER TABLE material_requests ADD CONSTRAINT fk_request_design FOREIGN KEY(company_id,project_id,design_revision_id) REFERENCES design_revisions(company_id,project_id,id);
INSERT INTO schema_migrations(version) VALUES ('018_design_integration');
COMMIT;
