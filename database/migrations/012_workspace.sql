BEGIN;
SET LOCAL search_path=solarwise,public;
-- Reminder acknowledgements are private to the member and do not change task status.
CREATE TABLE reminder_reads (
 company_id uuid NOT NULL, recipient_id uuid NOT NULL, reminder_key text NOT NULL CHECK(length(reminder_key)=64),
 read_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(company_id,recipient_id,reminder_key),
 FOREIGN KEY(company_id,recipient_id) REFERENCES company_members(company_id,id) ON DELETE RESTRICT
);
ALTER TABLE reminder_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminder_reads FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON reminder_reads USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT ON reminder_reads TO sw_runtime;
CREATE INDEX ix_reminder_reads_age ON reminder_reads(company_id,read_at);
INSERT INTO schema_migrations(version) VALUES ('012_workspace');
COMMIT;
