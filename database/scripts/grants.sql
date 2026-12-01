\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE sw_runtime LOGIN PASSWORD :'runtime_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS NOINHERIT;
-- Auth pool is intentionally narrowly granted, but bypasses RLS to resolve authenticated memberships.
CREATE ROLE sw_auth LOGIN PASSWORD :'auth_password' NOSUPERUSER NOCREATEDB NOCREATEROLE BYPASSRLS NOINHERIT;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA solarwise FROM PUBLIC;
GRANT USAGE ON SCHEMA solarwise TO sw_runtime,sw_auth;
GRANT SELECT ON solarwise.companies,solarwise.roles,solarwise.role_permissions,solarwise.permissions,solarwise.company_members,solarwise.membership_invites,solarwise.audit_logs,solarwise.idempotency_requests TO sw_runtime;
GRANT UPDATE (name,timezone,currency,row_version,updated_at) ON solarwise.companies TO sw_runtime;
GRANT UPDATE (name,description,active,row_version,updated_at) ON solarwise.roles TO sw_runtime;
GRANT UPDATE (display_name,role_id,status,row_version,updated_at) ON solarwise.company_members TO sw_runtime;
GRANT UPDATE (revoked_at,row_version) ON solarwise.membership_invites TO sw_runtime;
GRANT UPDATE ON solarwise.idempotency_requests TO sw_runtime;
GRANT INSERT (company_id,name,description) ON solarwise.roles TO sw_runtime;
GRANT INSERT ON solarwise.role_permissions,solarwise.membership_invites,solarwise.audit_logs,solarwise.idempotency_requests TO sw_runtime;
GRANT DELETE ON solarwise.role_permissions TO sw_runtime;
GRANT SELECT ON solarwise.users,solarwise.companies,solarwise.company_members,solarwise.roles,solarwise.role_permissions,solarwise.permissions,solarwise.membership_invites,solarwise.auth_sessions,solarwise.auth_rate_limits TO sw_auth;
GRANT INSERT ON solarwise.users,solarwise.companies,solarwise.roles,solarwise.role_permissions,solarwise.company_members,solarwise.auth_sessions,solarwise.auth_rate_limits,solarwise.audit_logs TO sw_auth;
GRANT UPDATE ON solarwise.auth_sessions,solarwise.membership_invites,solarwise.auth_rate_limits TO sw_auth;
ALTER ROLE sw_runtime SET search_path=solarwise,public;
ALTER ROLE sw_auth SET search_path=solarwise,public;
COMMIT;
