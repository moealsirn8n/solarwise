BEGIN;
SET LOCAL search_path=solarwise,public;
ALTER TABLE roles ADD COLUMN is_owner boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX one_owner_role_per_company ON roles(company_id) WHERE is_owner;
ALTER TABLE roles ADD CONSTRAINT owner_role_active CHECK (NOT is_owner OR active);
ALTER TABLE membership_invites ADD COLUMN revoked_at timestamptz;
ALTER TABLE membership_invites ADD COLUMN row_version integer NOT NULL DEFAULT 1 CHECK(row_version>0);
CREATE UNIQUE INDEX invite_token_global_unique ON membership_invites(token_hash);
CREATE TABLE auth_sessions (
 token_hash text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id),
 company_id uuid, csrf_token text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, revoked_at timestamptz,
 FOREIGN KEY (company_id,user_id) REFERENCES company_members(company_id,user_id)
);
CREATE FUNCTION solarwise.membership_security() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,solarwise AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM solarwise.roles WHERE id=OLD.role_id AND company_id=OLD.company_id AND is_owner) AND (NEW.status <> 'ACTIVE' OR NEW.role_id <> OLD.role_id) THEN
   RAISE EXCEPTION 'Protected owner membership';
 END IF;
 IF NEW.status <> 'ACTIVE' AND OLD.status='ACTIVE' THEN
   UPDATE solarwise.auth_sessions SET revoked_at=now() WHERE user_id=OLD.user_id AND company_id=OLD.company_id AND revoked_at IS NULL;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION solarwise.membership_security() FROM PUBLIC;
CREATE TRIGGER membership_security BEFORE UPDATE ON company_members FOR EACH ROW EXECUTE FUNCTION solarwise.membership_security();
CREATE INDEX auth_sessions_user_idx ON auth_sessions(user_id);
CREATE TABLE auth_rate_limits (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL);
ALTER TABLE idempotency_requests ADD COLUMN response_json jsonb;
CREATE TABLE schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
INSERT INTO schema_migrations(version) VALUES ('001_baseline'),('002_foundation');
COMMIT;
