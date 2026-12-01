BEGIN;
SET LOCAL search_path=solarwise,public;
-- Append-only diagrams, deliberately independent of the source layout's engineering approval.
CREATE TABLE single_line_diagrams (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 company_id uuid NOT NULL, project_id uuid NOT NULL, source_design_id uuid NOT NULL,
 source_row_version integer NOT NULL CHECK(source_row_version>0), revision_no integer NOT NULL CHECK(revision_no>0),
 graph jsonb NOT NULL CHECK(jsonb_typeof(graph)='object' AND octet_length(graph::text)<=1800000),
 created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,project_id,revision_no),
 FOREIGN KEY(company_id,project_id,source_design_id) REFERENCES design_revisions(company_id,project_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT,
 FOREIGN KEY(company_id,created_by) REFERENCES company_members(company_id,id) ON DELETE RESTRICT ON UPDATE RESTRICT
);
ALTER TABLE single_line_diagrams ENABLE ROW LEVEL SECURITY;
ALTER TABLE single_line_diagrams FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON single_line_diagrams USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT ON single_line_diagrams TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('028_single_line_diagrams');
COMMIT;
