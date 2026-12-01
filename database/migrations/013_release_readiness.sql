BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE file_objects ADD COLUMN storage_backend text NOT NULL DEFAULT 'LOCAL' CHECK(storage_backend IN ('LOCAL','S3'));
CREATE TABLE email_reminder_preferences (
 company_id uuid NOT NULL, recipient_id uuid NOT NULL, enabled boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(company_id,recipient_id), FOREIGN KEY(company_id,recipient_id) REFERENCES company_members(company_id,id) ON DELETE RESTRICT
);
CREATE TABLE email_reminder_deliveries (
 company_id uuid NOT NULL, recipient_id uuid NOT NULL, local_day date NOT NULL, status text NOT NULL CHECK(status IN ('CLAIMED','SENT','FAILED')),
 claimed_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
 PRIMARY KEY(company_id,recipient_id,local_day), FOREIGN KEY(company_id,recipient_id) REFERENCES company_members(company_id,id) ON DELETE RESTRICT
);
ALTER TABLE email_reminder_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_reminder_preferences FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON email_reminder_preferences USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
ALTER TABLE email_reminder_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_reminder_deliveries FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON email_reminder_deliveries USING(company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT,UPDATE ON email_reminder_preferences,email_reminder_deliveries TO sw_runtime;
INSERT INTO schema_migrations(version) VALUES ('013_release_readiness');
COMMIT;
