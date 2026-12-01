-- SolarWise v1.0 reviewed design draft. PostgreSQL 15+ target.
-- Fresh database only. Run under migration owner (not web runtime).
-- Choose this baseline OR a Prisma-generated baseline, never both.
-- Not executed on PostgreSQL in this environment; validate before deployment.
BEGIN;
CREATE SCHEMA IF NOT EXISTS solarwise;
SET LOCAL search_path = solarwise, public;
CREATE OR REPLACE FUNCTION solarwise.current_company_id() RETURNS uuid
LANGUAGE sql STABLE AS $$ SELECT NULLIF(current_setting('app.company_id', true), '')::uuid $$;

-- 01 · Company and access: Tenant root; RLS on id. Provision via dedicated service.
CREATE TABLE companies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL,
  timezone text NOT NULL DEFAULT 'UTC',
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE',
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_companies_slug UNIQUE (slug),
  CONSTRAINT ck_companies_1 CHECK (status IN ('ACTIVE', 'SUSPENDED', 'ARCHIVED')),
  CONSTRAINT ck_companies_2 CHECK (currency ~ '^[A-Z]{3}$'),
  CONSTRAINT ck_companies_3 CHECK (row_version > 0)
);

-- 01 · Company and access: Authentication-only data, never exposed by tenant queries. External auth may replace password_hash.
CREATE TABLE users (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_normalized text NOT NULL,
  password_hash text,
  active boolean NOT NULL DEFAULT true,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email_normalized UNIQUE (email_normalized),
  CONSTRAINT ck_users_1 CHECK (row_version > 0)
);

-- 01 · Company and access: System-managed permission codes, read-only to runtime.
CREATE TABLE permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code text NOT NULL,
  description text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_permissions_code UNIQUE (code)
);

-- 01 · Company and access
CREATE TABLE roles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  active boolean NOT NULL DEFAULT true,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_roles_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_roles_company_id_name UNIQUE (company_id, name),
  CONSTRAINT ck_roles_1 CHECK (row_version > 0)
);

-- 01 · Company and access
CREATE TABLE role_permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  role_id uuid NOT NULL,
  permission_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_role_permissions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_role_permissions_company_id_role_id_permission_id UNIQUE (company_id, role_id, permission_id)
);

-- 01 · Company and access: Use this ID for all tenant actors, not a raw global user ID.
CREATE TABLE company_members (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'INVITED',
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_company_members_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_company_members_company_id_user_id UNIQUE (company_id, user_id),
  CONSTRAINT ck_company_members_1 CHECK (status IN ('INVITED', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
  CONSTRAINT ck_company_members_2 CHECK (row_version > 0)
);

-- 01 · Company and access: Hash invite tokens; expire/revoke in service.
CREATE TABLE membership_invites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  role_id uuid NOT NULL,
  email_normalized text NOT NULL,
  token_hash text NOT NULL,
  expires_at timestamptz(6) NOT NULL,
  accepted_at timestamptz(6),
  invited_by uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_membership_invites_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_membership_invites_company_id_token_hash UNIQUE (company_id, token_hash)
);

-- 02 · Clients and projects
CREATE TABLE clients (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  email text,
  phone text,
  address text,
  archived_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_clients_company_id_id UNIQUE (company_id, id),
  CONSTRAINT ck_clients_1 CHECK (row_version > 0)
);

-- 02 · Clients and projects
CREATE TABLE client_contacts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  client_id uuid NOT NULL,
  name text NOT NULL,
  email text,
  phone text,
  position text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_client_contacts_company_id_id UNIQUE (company_id, id),
  CONSTRAINT ck_client_contacts_1 CHECK (row_version > 0)
);

-- 02 · Clients and projects
CREATE TABLE projects (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  client_id uuid NOT NULL,
  reference text NOT NULL,
  name text NOT NULL,
  description text,
  application text NOT NULL,
  system_type text NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  manager_member_id uuid,
  start_date date,
  target_date date,
  closed_at timestamptz(6),
  archived_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_projects_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_projects_company_id_reference UNIQUE (company_id, reference),
  CONSTRAINT ck_projects_1 CHECK (application IN ('RESIDENTIAL', 'COMMERCIAL', 'INDUSTRIAL')),
  CONSTRAINT ck_projects_2 CHECK (system_type IN ('ON_GRID', 'OFF_GRID', 'HYBRID')),
  CONSTRAINT ck_projects_3 CHECK (status IN ('DRAFT', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT ck_projects_4 CHECK (target_date >= start_date),
  CONSTRAINT ck_projects_5 CHECK (row_version > 0)
);

-- 02 · Clients and projects
CREATE TABLE project_sites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL,
  address text NOT NULL,
  latitude numeric(18,6),
  longitude numeric(18,6),
  timezone text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_sites_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_sites_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_project_sites_company_id_project_id_name UNIQUE (company_id, project_id, name),
  CONSTRAINT ck_project_sites_1 CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT ck_project_sites_2 CHECK (longitude BETWEEN -180 AND 180),
  CONSTRAINT ck_project_sites_3 CHECK (row_version > 0)
);

-- 02 · Clients and projects: Project scope is separate from company action permissions.
CREATE TABLE project_members (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  member_id uuid NOT NULL,
  project_role text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_members_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_members_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_project_members_company_id_project_id_member_id UNIQUE (company_id, project_id, member_id),
  CONSTRAINT ck_project_members_1 CHECK (row_version > 0)
);

-- 02 · Clients and projects: Append-only closure, reopening and status changes.
CREATE TABLE project_status_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  old_status text,
  new_status text NOT NULL,
  actor_id uuid NOT NULL,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_status_history_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_status_history_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 03 · Private files and documentation: Object metadata; key must use company/project prefix. Pending object is not downloadable.
CREATE TABLE file_objects (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  storage_key text NOT NULL,
  content_type text NOT NULL,
  byte_size bigint NOT NULL,
  sha256 text,
  state text NOT NULL DEFAULT 'PENDING',
  uploaded_by uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_file_objects_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_file_objects_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_file_objects_storage_key UNIQUE (storage_key),
  CONSTRAINT ck_file_objects_1 CHECK (state IN ('PENDING', 'READY', 'QUARANTINED', 'REMOVED')),
  CONSTRAINT ck_file_objects_2 CHECK (byte_size >= 0)
);

-- 03 · Private files and documentation
CREATE TABLE documents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  title text NOT NULL,
  category text NOT NULL,
  description text,
  created_by uuid NOT NULL,
  archived_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_documents_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_documents_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_documents_1 CHECK (row_version > 0)
);

-- 03 · Private files and documentation: File content/version immutable; authorization and status transitions audited.
CREATE TABLE document_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  document_id uuid NOT NULL,
  file_id uuid NOT NULL,
  version_no integer NOT NULL,
  uploaded_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  approved_by uuid,
  approved_at timestamptz(6),
  remarks text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_document_versions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_document_versions_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_document_versions_company_id_project_id_docum_c43233b6f4 UNIQUE (company_id, project_id, document_id, version_no),
  CONSTRAINT ck_document_versions_1 CHECK (version_no > 0),
  CONSTRAINT ck_document_versions_2 CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'SUPERSEDED')),
  CONSTRAINT ck_document_versions_3 CHECK (status <> 'APPROVED' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);

-- 03 · Private files and documentation
CREATE TABLE photos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  file_id uuid NOT NULL,
  site_id uuid,
  category text NOT NULL,
  description text,
  captured_at timestamptz(6),
  uploaded_by uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_photos_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_photos_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 03 · Private files and documentation
CREATE TABLE project_approvals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  title text NOT NULL,
  authority text,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING',
  required boolean NOT NULL DEFAULT true,
  document_version_id uuid,
  submitted_at timestamptz(6),
  decision_at timestamptz(6),
  reviewed_by uuid,
  remarks text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_approvals_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_approvals_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_project_approvals_1 CHECK (status IN ('PENDING', 'SUBMITTED', 'APPROVED', 'REJECTED', 'NOT_APPLICABLE')),
  CONSTRAINT ck_project_approvals_2 CHECK (status NOT IN ('APPROVED','NOT_APPLICABLE') OR reviewed_by IS NOT NULL),
  CONSTRAINT ck_project_approvals_3 CHECK (row_version > 0)
);

-- 03 · Private files and documentation
CREATE TABLE document_requirements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  title text NOT NULL,
  weight numeric(18,6) NOT NULL DEFAULT 1,
  required boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'PENDING',
  document_version_id uuid,
  approval_id uuid,
  accepted_by uuid,
  exclusion_reason text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_document_requirements_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_document_requirements_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_document_requirements_1 CHECK (weight > 0),
  CONSTRAINT ck_document_requirements_2 CHECK (status IN ('PENDING', 'APPROVED', 'NOT_APPLICABLE')),
  CONSTRAINT ck_document_requirements_3 CHECK (status <> 'APPROVED' OR (accepted_by IS NOT NULL AND (document_version_id IS NOT NULL OR approval_id IS NOT NULL))),
  CONSTRAINT ck_document_requirements_4 CHECK (status <> 'NOT_APPLICABLE' OR (accepted_by IS NOT NULL AND exclusion_reason IS NOT NULL)),
  CONSTRAINT ck_document_requirements_5 CHECK (row_version > 0)
);

-- 04 · Workflow templates and execution
CREATE TABLE workflow_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  origin text NOT NULL DEFAULT 'CUSTOM',
  seed_code text,
  archived_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_workflow_templates_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_workflow_templates_company_id_name UNIQUE (company_id, name),
  CONSTRAINT ck_workflow_templates_1 CHECK (origin IN ('PREDEFINED', 'CUSTOM')),
  CONSTRAINT ck_workflow_templates_2 CHECK (row_version > 0)
);

-- 04 · Workflow templates and execution: Published content immutable; retired versions still valid for history.
CREATE TABLE workflow_versions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  template_id uuid NOT NULL,
  version_no integer NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  created_by uuid NOT NULL,
  published_by uuid,
  published_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_workflow_versions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_workflow_versions_company_id_template_id_version_no UNIQUE (company_id, template_id, version_no),
  CONSTRAINT ck_workflow_versions_1 CHECK (version_no > 0),
  CONSTRAINT ck_workflow_versions_2 CHECK (status IN ('DRAFT', 'PUBLISHED', 'RETIRED')),
  CONSTRAINT ck_workflow_versions_3 CHECK (status <> 'PUBLISHED' OR (published_at IS NOT NULL AND published_by IS NOT NULL))
);

-- 04 · Workflow templates and execution
CREATE TABLE template_stages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  workflow_version_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  sort_order integer NOT NULL,
  weight numeric(18,6) NOT NULL DEFAULT 1,
  mandatory boolean NOT NULL DEFAULT true,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_template_stages_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_template_stages_company_id_workflow_version_id_code UNIQUE (company_id, workflow_version_id, code),
  CONSTRAINT uq_template_stages_company_id_workflow_version_id_id UNIQUE (company_id, workflow_version_id, id),
  CONSTRAINT ck_template_stages_1 CHECK (weight > 0),
  CONSTRAINT ck_template_stages_2 CHECK (sort_order >= 0)
);

-- 04 · Workflow templates and execution
CREATE TABLE template_stage_dependencies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  workflow_version_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  prerequisite_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_template_stage_dependencies_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_template_stage_dependencies_company_id_workfl_03f006c708 UNIQUE (company_id, workflow_version_id, stage_id, prerequisite_id),
  CONSTRAINT ck_template_stage_dependencies_1 CHECK (stage_id <> prerequisite_id)
);

-- 04 · Workflow templates and execution
CREATE TABLE template_tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  workflow_version_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  weight numeric(18,6) NOT NULL DEFAULT 1,
  mandatory boolean NOT NULL DEFAULT true,
  requires_verification boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_template_tasks_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_template_tasks_company_id_workflow_version_id_code UNIQUE (company_id, workflow_version_id, code),
  CONSTRAINT uq_template_tasks_company_id_workflow_version_id_id UNIQUE (company_id, workflow_version_id, id),
  CONSTRAINT ck_template_tasks_1 CHECK (weight > 0)
);

-- 04 · Workflow templates and execution
CREATE TABLE template_task_dependencies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  workflow_version_id uuid NOT NULL,
  task_id uuid NOT NULL,
  prerequisite_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_template_task_dependencies_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_template_task_dependencies_company_id_workflo_32786273a7 UNIQUE (company_id, workflow_version_id, task_id, prerequisite_id),
  CONSTRAINT ck_template_task_dependencies_1 CHECK (task_id <> prerequisite_id)
);

-- 04 · Workflow templates and execution
CREATE TABLE template_gates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  workflow_version_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  gate_type text NOT NULL,
  title text NOT NULL,
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  mandatory boolean NOT NULL DEFAULT true,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_template_gates_company_id_id UNIQUE (company_id, id),
  CONSTRAINT ck_template_gates_1 CHECK (gate_type IN ('MANDATORY_TASKS_VERIFIED', 'REQUIRED_APPROVALS', 'REQUIRED_DOCUMENTS', 'COMMISSIONING_APPROVED', 'HANDOVER_APPROVED', 'MANUAL_SIGNOFF'))
);

-- 04 · Workflow templates and execution: One project workflow; changes explicitly audited, not replaced by template edits.
CREATE TABLE project_workflows (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  source_version_id uuid,
  name text NOT NULL,
  instantiated_by uuid NOT NULL,
  change_version integer NOT NULL DEFAULT 1,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_workflows_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_workflows_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_project_workflows_company_id_project_id UNIQUE (company_id, project_id),
  CONSTRAINT ck_project_workflows_1 CHECK (change_version > 0),
  CONSTRAINT ck_project_workflows_2 CHECK (row_version > 0)
);

-- 04 · Workflow templates and execution: Stages are lifecycle milestones; no separate duplicated milestones table.
CREATE TABLE project_stages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  workflow_id uuid NOT NULL,
  source_stage_id uuid,
  code text NOT NULL,
  title text NOT NULL,
  sort_order integer NOT NULL,
  weight numeric(18,6) NOT NULL DEFAULT 1,
  mandatory boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'NOT_STARTED',
  planned_date date,
  completed_at timestamptz(6),
  completed_by uuid,
  exclusion_reason text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_stages_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_stages_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_project_stages_company_id_project_id_code UNIQUE (company_id, project_id, code),
  CONSTRAINT ck_project_stages_1 CHECK (weight > 0),
  CONSTRAINT ck_project_stages_2 CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'NOT_APPLICABLE')),
  CONSTRAINT ck_project_stages_3 CHECK (status <> 'COMPLETED' OR (completed_at IS NOT NULL AND completed_by IS NOT NULL)),
  CONSTRAINT ck_project_stages_4 CHECK (status <> 'NOT_APPLICABLE' OR (completed_by IS NOT NULL AND exclusion_reason IS NOT NULL)),
  CONSTRAINT ck_project_stages_5 CHECK (row_version > 0)
);

-- 04 · Workflow templates and execution
CREATE TABLE stage_dependencies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  prerequisite_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stage_dependencies_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stage_dependencies_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_stage_dependencies_company_id_project_id_stag_294fd20ee5 UNIQUE (company_id, project_id, stage_id, prerequisite_id),
  CONSTRAINT ck_stage_dependencies_1 CHECK (stage_id <> prerequisite_id)
);

-- 04 · Workflow templates and execution: Project-specific checklist requirement/task; category INSTALLATION contributes to installation progress.
CREATE TABLE tasks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  source_task_id uuid,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL,
  assigned_to uuid,
  status text NOT NULL DEFAULT 'NOT_STARTED',
  priority text NOT NULL DEFAULT 'NORMAL',
  due_date date,
  weight numeric(18,6) NOT NULL DEFAULT 1,
  mandatory boolean NOT NULL DEFAULT true,
  requires_verification boolean NOT NULL DEFAULT true,
  verified_by uuid,
  verified_at timestamptz(6),
  exclusion_reason text,
  blocked_reason text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_tasks_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_tasks_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_tasks_company_id_project_id_code UNIQUE (company_id, project_id, code),
  CONSTRAINT ck_tasks_1 CHECK (weight > 0),
  CONSTRAINT ck_tasks_2 CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETE', 'AWAITING_VERIFICATION', 'VERIFIED', 'BLOCKED', 'NOT_APPLICABLE')),
  CONSTRAINT ck_tasks_3 CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  CONSTRAINT ck_tasks_4 CHECK (status <> 'VERIFIED' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)),
  CONSTRAINT ck_tasks_5 CHECK (status <> 'BLOCKED' OR blocked_reason IS NOT NULL),
  CONSTRAINT ck_tasks_6 CHECK (status <> 'NOT_APPLICABLE' OR (exclusion_reason IS NOT NULL AND verified_by IS NOT NULL)),
  CONSTRAINT ck_tasks_7 CHECK (row_version > 0)
);

-- 04 · Workflow templates and execution
CREATE TABLE task_dependencies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  prerequisite_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_task_dependencies_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_task_dependencies_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_task_dependencies_company_id_project_id_task__e7a7f1aef8 UNIQUE (company_id, project_id, task_id, prerequisite_id),
  CONSTRAINT ck_task_dependencies_1 CHECK (task_id <> prerequisite_id)
);

-- 04 · Workflow templates and execution
CREATE TABLE task_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  old_status text,
  new_status text NOT NULL,
  actor_id uuid NOT NULL,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_task_history_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_task_history_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 04 · Workflow templates and execution
CREATE TABLE stage_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  old_status text,
  new_status text NOT NULL,
  actor_id uuid NOT NULL,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stage_history_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stage_history_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 04 · Workflow templates and execution
CREATE TABLE task_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  author_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_task_comments_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_task_comments_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 04 · Workflow templates and execution
CREATE TABLE task_evidence (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  task_id uuid NOT NULL,
  document_version_id uuid,
  photo_id uuid,
  added_by uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_task_evidence_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_task_evidence_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_task_evidence_1 CHECK (num_nonnulls(document_version_id, photo_id) = 1)
);

-- 04 · Workflow templates and execution: Evaluate current domain state at completion; cached pass does not authorize transition.
CREATE TABLE stage_gates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stage_id uuid NOT NULL,
  source_gate_id uuid,
  gate_type text NOT NULL,
  title text NOT NULL,
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  mandatory boolean NOT NULL DEFAULT true,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stage_gates_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stage_gates_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_stage_gates_1 CHECK (gate_type IN ('MANDATORY_TASKS_VERIFIED', 'REQUIRED_APPROVALS', 'REQUIRED_DOCUMENTS', 'COMMISSIONING_APPROVED', 'HANDOVER_APPROVED', 'MANUAL_SIGNOFF'))
);

-- 04 · Workflow templates and execution: Append-only evaluation/sign-off history.
CREATE TABLE gate_evaluations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  gate_id uuid NOT NULL,
  outcome text NOT NULL,
  evaluated_by uuid,
  evaluated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  evidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_gate_evaluations_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_gate_evaluations_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_gate_evaluations_1 CHECK (outcome IN ('PASS', 'FAIL', 'NOT_APPLICABLE')),
  CONSTRAINT ck_gate_evaluations_2 CHECK (outcome <> 'NOT_APPLICABLE' OR (evaluated_by IS NOT NULL AND reason IS NOT NULL))
);

-- 05 · Solar engineering and site inspections: Versioned typed equipment library; project snapshot is authoritative.
CREATE TABLE equipment_catalog (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  category text NOT NULL,
  manufacturer text NOT NULL,
  model text NOT NULL,
  revision_no integer NOT NULL DEFAULT 1,
  specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  archived_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_equipment_catalog_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_equipment_catalog_company_id_category_manufac_bac3460944 UNIQUE (company_id, category, manufacturer, model, revision_no),
  CONSTRAINT ck_equipment_catalog_1 CHECK (category IN ('PV_MODULE', 'INVERTER', 'BATTERY', 'MOUNTING', 'OTHER')),
  CONSTRAINT ck_equipment_catalog_2 CHECK (revision_no > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE pv_module_specs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  equipment_id uuid NOT NULL,
  rated_power_w numeric(18,6) NOT NULL,
  voc_v numeric(18,6) NOT NULL,
  isc_a numeric(18,6) NOT NULL,
  vmp_v numeric(18,6) NOT NULL,
  imp_a numeric(18,6) NOT NULL,
  temperature_coefficients jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_pv_module_specs_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_pv_module_specs_company_id_equipment_id UNIQUE (company_id, equipment_id),
  CONSTRAINT ck_pv_module_specs_1 CHECK (rated_power_w > 0),
  CONSTRAINT ck_pv_module_specs_2 CHECK (voc_v > 0),
  CONSTRAINT ck_pv_module_specs_3 CHECK (isc_a > 0),
  CONSTRAINT ck_pv_module_specs_4 CHECK (vmp_v > 0),
  CONSTRAINT ck_pv_module_specs_5 CHECK (imp_a > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE inverter_specs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  equipment_id uuid NOT NULL,
  rated_power_kw numeric(18,6) NOT NULL,
  max_dc_voltage_v numeric(18,6) NOT NULL,
  mppt_count integer NOT NULL,
  electrical_limits jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_inverter_specs_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_inverter_specs_company_id_equipment_id UNIQUE (company_id, equipment_id),
  CONSTRAINT ck_inverter_specs_1 CHECK (rated_power_kw > 0),
  CONSTRAINT ck_inverter_specs_2 CHECK (max_dc_voltage_v > 0),
  CONSTRAINT ck_inverter_specs_3 CHECK (mppt_count > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE battery_specs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  equipment_id uuid NOT NULL,
  chemistry text NOT NULL,
  nominal_voltage_v numeric(18,6) NOT NULL,
  capacity_kwh numeric(18,6) NOT NULL,
  specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_battery_specs_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_battery_specs_company_id_equipment_id UNIQUE (company_id, equipment_id),
  CONSTRAINT ck_battery_specs_1 CHECK (nominal_voltage_v > 0),
  CONSTRAINT ck_battery_specs_2 CHECK (capacity_kwh > 0)
);

-- 05 · Solar engineering and site inspections: One current approved revision per project enforced by partial index; approval supersedes previous.
CREATE TABLE design_revisions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  version_no integer NOT NULL,
  source text NOT NULL DEFAULT 'MANUAL',
  status text NOT NULL DEFAULT 'DRAFT',
  dc_capacity_kwp numeric(18,6),
  ac_capacity_kw numeric(18,6),
  mounting_type text,
  grid_connection jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  created_by uuid NOT NULL,
  approved_by uuid,
  approved_at timestamptz(6),
  supersedes_id uuid,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_design_revisions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_design_revisions_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_design_revisions_company_id_project_id_version_no UNIQUE (company_id, project_id, version_no),
  CONSTRAINT ck_design_revisions_1 CHECK (version_no > 0),
  CONSTRAINT ck_design_revisions_2 CHECK (dc_capacity_kwp >= 0),
  CONSTRAINT ck_design_revisions_3 CHECK (ac_capacity_kw >= 0),
  CONSTRAINT ck_design_revisions_4 CHECK (source IN ('MANUAL', 'SOLAR_DESIGNER')),
  CONSTRAINT ck_design_revisions_5 CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'SUPERSEDED')),
  CONSTRAINT ck_design_revisions_6 CHECK (status <> 'APPROVED' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT ck_design_revisions_7 CHECK (row_version > 0)
);

-- 05 · Solar engineering and site inspections: One row per physical configured inverter; other equipment can be grouped.
CREATE TABLE project_equipment (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  design_revision_id uuid NOT NULL,
  equipment_id uuid,
  equipment_type text NOT NULL,
  label text NOT NULL,
  quantity numeric(18,6) NOT NULL DEFAULT 1,
  spec_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  override_reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_equipment_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_equipment_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_project_equipment_company_id_project_id_desig_9c0d665cbb UNIQUE (company_id, project_id, design_revision_id, label),
  CONSTRAINT uq_project_equipment_company_id_project_id_desig_a4fcff535f UNIQUE (company_id, project_id, design_revision_id, id),
  CONSTRAINT ck_project_equipment_1 CHECK (quantity > 0),
  CONSTRAINT ck_project_equipment_2 CHECK (equipment_type IN ('PV_MODULE', 'INVERTER', 'BATTERY', 'MOUNTING', 'OTHER')),
  CONSTRAINT ck_project_equipment_3 CHECK (equipment_type <> 'INVERTER' OR quantity = 1)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE mppt_inputs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  design_revision_id uuid NOT NULL,
  inverter_equipment_id uuid NOT NULL,
  mppt_no integer NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_mppt_inputs_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_mppt_inputs_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_mppt_inputs_company_id_project_id_design_revi_a3a3b8f45f UNIQUE (company_id, project_id, design_revision_id, inverter_equipment_id, mppt_no),
  CONSTRAINT uq_mppt_inputs_company_id_project_id_design_revision_id_id UNIQUE (company_id, project_id, design_revision_id, id),
  CONSTRAINT ck_mppt_inputs_1 CHECK (mppt_no > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE pv_strings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  design_revision_id uuid NOT NULL,
  mppt_id uuid NOT NULL,
  module_equipment_id uuid NOT NULL,
  string_no integer NOT NULL,
  module_count integer NOT NULL,
  notes text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_pv_strings_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_pv_strings_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_pv_strings_company_id_project_id_design_revis_5a4df18773 UNIQUE (company_id, project_id, design_revision_id, mppt_id, string_no),
  CONSTRAINT uq_pv_strings_company_id_project_id_design_revision_id_id UNIQUE (company_id, project_id, design_revision_id, id),
  CONSTRAINT ck_pv_strings_1 CHECK (string_no > 0),
  CONSTRAINT ck_pv_strings_2 CHECK (module_count > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE cable_routes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  design_revision_id uuid NOT NULL,
  site_id uuid,
  source text NOT NULL,
  destination text NOT NULL,
  cable_type text NOT NULL,
  cross_section_mm2 numeric(18,6) NOT NULL,
  length_m numeric(18,6) NOT NULL,
  notes text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_cable_routes_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_cable_routes_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_cable_routes_1 CHECK (cross_section_mm2 > 0),
  CONSTRAINT ck_cable_routes_2 CHECK (length_m > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE inspections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  site_id uuid NOT NULL,
  inspection_type text NOT NULL,
  version_no integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'DRAFT',
  inspected_by uuid NOT NULL,
  inspected_at timestamptz(6),
  reviewed_by uuid,
  reviewed_at timestamptz(6),
  notes text,
  supersedes_id uuid,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_inspections_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_inspections_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_inspections_company_id_project_id_site_id_ins_86673e3e61 UNIQUE (company_id, project_id, site_id, inspection_type, version_no),
  CONSTRAINT ck_inspections_1 CHECK (inspection_type IN ('ROOF', 'ELECTRICAL')),
  CONSTRAINT ck_inspections_2 CHECK (status IN ('DRAFT', 'SUBMITTED', 'VERIFIED', 'RETURNED', 'SUPERSEDED')),
  CONSTRAINT ck_inspections_3 CHECK (version_no > 0),
  CONSTRAINT ck_inspections_4 CHECK (status <> 'VERIFIED' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_inspections_5 CHECK (row_version > 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE roof_inspections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  inspection_id uuid NOT NULL,
  roof_type text,
  condition text,
  length_m numeric(18,6),
  width_m numeric(18,6),
  usable_area_m2 numeric(18,6),
  tilt_deg numeric(18,6),
  orientation_deg numeric(18,6),
  shading text,
  access_safety text,
  structural_suitability text,
  obstacles jsonb NOT NULL DEFAULT '{}'::jsonb,
  extra jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_roof_inspections_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_roof_inspections_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_roof_inspections_company_id_project_id_inspection_id UNIQUE (company_id, project_id, inspection_id),
  CONSTRAINT ck_roof_inspections_1 CHECK (length_m > 0),
  CONSTRAINT ck_roof_inspections_2 CHECK (width_m > 0),
  CONSTRAINT ck_roof_inspections_3 CHECK (usable_area_m2 >= 0),
  CONSTRAINT ck_roof_inspections_4 CHECK (tilt_deg BETWEEN 0 AND 90),
  CONSTRAINT ck_roof_inspections_5 CHECK (orientation_deg >= 0 AND orientation_deg < 360)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE electrical_inspections (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  inspection_id uuid NOT NULL,
  mdb_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  meter_db_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  breaker_rating_a numeric(18,6),
  breaker_poles integer,
  spare_capacity_a numeric(18,6),
  earthing text,
  solar_db_location text,
  inverter_location text,
  infrastructure jsonb NOT NULL DEFAULT '{}'::jsonb,
  cable_route_notes text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_electrical_inspections_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_electrical_inspections_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_electrical_inspections_company_id_project_id__a990ca5e7a UNIQUE (company_id, project_id, inspection_id),
  CONSTRAINT ck_electrical_inspections_1 CHECK (breaker_rating_a > 0),
  CONSTRAINT ck_electrical_inspections_2 CHECK (breaker_poles > 0),
  CONSTRAINT ck_electrical_inspections_3 CHECK (spare_capacity_a >= 0)
);

-- 05 · Solar engineering and site inspections
CREATE TABLE inspection_evidence (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  inspection_id uuid NOT NULL,
  document_version_id uuid,
  photo_id uuid,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_inspection_evidence_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_inspection_evidence_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_inspection_evidence_1 CHECK (num_nonnulls(document_version_id, photo_id) = 1)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE materials (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  manufacturer text,
  model text,
  unit text NOT NULL,
  specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  active boolean NOT NULL DEFAULT true,
  equipment_id uuid,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_materials_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_materials_company_id_code UNIQUE (company_id, code),
  CONSTRAINT ck_materials_1 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE suppliers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  email text,
  phone text,
  address text,
  active boolean NOT NULL DEFAULT true,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_suppliers_company_id_id UNIQUE (company_id, id),
  CONSTRAINT ck_suppliers_1 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory: Approved revision immutable; preserve stable BOQ lines as identity across revisions.
CREATE TABLE boq_revisions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  version_no integer NOT NULL,
  design_revision_id uuid,
  status text NOT NULL DEFAULT 'DRAFT',
  created_by uuid NOT NULL,
  approved_by uuid,
  approved_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_boq_revisions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_boq_revisions_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_boq_revisions_company_id_project_id_version_no UNIQUE (company_id, project_id, version_no),
  CONSTRAINT ck_boq_revisions_1 CHECK (version_no > 0),
  CONSTRAINT ck_boq_revisions_2 CHECK (status IN ('DRAFT', 'APPROVED', 'SUPERSEDED', 'REJECTED')),
  CONSTRAINT ck_boq_revisions_3 CHECK (status <> 'APPROVED' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT ck_boq_revisions_4 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory: Stable BOQ identity; does not change material once referenced.
CREATE TABLE boq_lines (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  code text NOT NULL,
  material_id uuid NOT NULL,
  description text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_boq_lines_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_boq_lines_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_boq_lines_company_id_project_id_code UNIQUE (company_id, project_id, code)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE boq_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  boq_revision_id uuid NOT NULL,
  boq_line_id uuid NOT NULL,
  required_qty numeric(18,6) NOT NULL,
  approved_qty numeric(18,6),
  unit_cost numeric(18,4),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_boq_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_boq_items_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_boq_items_company_id_project_id_boq_revision__01d564bb25 UNIQUE (company_id, project_id, boq_revision_id, boq_line_id),
  CONSTRAINT ck_boq_items_1 CHECK (required_qty >= 0),
  CONSTRAINT ck_boq_items_2 CHECK (approved_qty >= 0),
  CONSTRAINT ck_boq_items_3 CHECK (unit_cost >= 0)
);

-- 06 · Materials, procurement and inventory: Warehouse/site stock. Exclusive location may only serve its owning project until explicitly transferred.
CREATE TABLE stock_locations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  scope text NOT NULL,
  project_id uuid,
  site_id uuid,
  address text,
  active boolean NOT NULL DEFAULT true,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stock_locations_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stock_locations_company_id_name UNIQUE (company_id, name),
  CONSTRAINT ck_stock_locations_1 CHECK (scope IN ('COMPANY', 'PROJECT')),
  CONSTRAINT ck_stock_locations_2 CHECK ((scope = 'COMPANY' AND project_id IS NULL AND site_id IS NULL) OR (scope = 'PROJECT' AND project_id IS NOT NULL)),
  CONSTRAINT ck_stock_locations_3 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory: Transactional projection; not a manual stock-edit API.
CREATE TABLE stock_positions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  location_id uuid NOT NULL,
  material_id uuid NOT NULL,
  on_hand_qty numeric(18,6) NOT NULL DEFAULT 0,
  reserved_qty numeric(18,6) NOT NULL DEFAULT 0,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stock_positions_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stock_positions_company_id_location_id_material_id UNIQUE (company_id, location_id, material_id),
  CONSTRAINT ck_stock_positions_1 CHECK (on_hand_qty >= 0),
  CONSTRAINT ck_stock_positions_2 CHECK (reserved_qty >= 0),
  CONSTRAINT ck_stock_positions_3 CHECK (reserved_qty <= on_hand_qty),
  CONSTRAINT ck_stock_positions_4 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE purchase_orders (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  supplier_id uuid NOT NULL,
  reference text NOT NULL,
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  ordered_at timestamptz(6),
  created_by uuid NOT NULL,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_purchase_orders_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_purchase_orders_company_id_reference UNIQUE (company_id, reference),
  CONSTRAINT ck_purchase_orders_1 CHECK (status IN ('DRAFT', 'APPROVED', 'ORDERED', 'PART_RECEIVED', 'RECEIVED', 'CANCELLED')),
  CONSTRAINT ck_purchase_orders_2 CHECK (currency ~ '^[A-Z]{3}$'),
  CONSTRAINT ck_purchase_orders_3 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE purchase_order_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  purchase_order_id uuid NOT NULL,
  material_id uuid NOT NULL,
  project_id uuid,
  boq_line_id uuid,
  ordered_qty numeric(18,6) NOT NULL,
  unit_cost numeric(18,4),
  line_no integer NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_purchase_order_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_purchase_order_items_company_id_purchase_order_id_line_no UNIQUE (company_id, purchase_order_id, line_no),
  CONSTRAINT ck_purchase_order_items_1 CHECK (ordered_qty > 0),
  CONSTRAINT ck_purchase_order_items_2 CHECK (line_no > 0),
  CONSTRAINT ck_purchase_order_items_3 CHECK (unit_cost >= 0),
  CONSTRAINT ck_purchase_order_items_4 CHECK (boq_line_id IS NULL OR project_id IS NOT NULL)
);

-- 06 · Materials, procurement and inventory: Support opening stock/other receipt only through authorized inventory commands with provenance.
CREATE TABLE goods_receipts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  purchase_order_id uuid,
  reference text NOT NULL,
  supplier_delivery_reference text,
  received_at timestamptz(6),
  status text NOT NULL DEFAULT 'DRAFT',
  created_by uuid NOT NULL,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_goods_receipts_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_goods_receipts_company_id_reference UNIQUE (company_id, reference),
  CONSTRAINT ck_goods_receipts_1 CHECK (status IN ('DRAFT', 'POSTED', 'CANCELLED')),
  CONSTRAINT ck_goods_receipts_2 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE goods_receipt_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  receipt_id uuid NOT NULL,
  purchase_order_item_id uuid,
  material_id uuid NOT NULL,
  location_id uuid NOT NULL,
  quantity numeric(18,6) NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_goods_receipt_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT ck_goods_receipt_items_1 CHECK (quantity > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE stock_reservations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  location_id uuid NOT NULL,
  material_id uuid NOT NULL,
  boq_line_id uuid,
  original_qty numeric(18,6) NOT NULL,
  reserved_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE',
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stock_reservations_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stock_reservations_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_stock_reservations_1 CHECK (original_qty > 0),
  CONSTRAINT ck_stock_reservations_2 CHECK (status IN ('ACTIVE', 'CLOSED', 'CANCELLED')),
  CONSTRAINT ck_stock_reservations_3 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory: Append-only; initial RESERVE event equals original_qty; service validates remaining quantity.
CREATE TABLE reservation_events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  reservation_id uuid NOT NULL,
  event_type text NOT NULL,
  quantity numeric(18,6) NOT NULL,
  actor_id uuid NOT NULL,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_reservation_events_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_reservation_events_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_reservation_events_1 CHECK (event_type IN ('RESERVE', 'RELEASE', 'CONSUME', 'RESTORE')),
  CONSTRAINT ck_reservation_events_2 CHECK (quantity > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE material_issues (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  reference text NOT NULL,
  source_location_id uuid NOT NULL,
  destination_location_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  issued_by uuid,
  issued_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_material_issues_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_material_issues_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_material_issues_company_id_reference UNIQUE (company_id, reference),
  CONSTRAINT ck_material_issues_1 CHECK (status IN ('DRAFT', 'POSTED', 'CANCELLED')),
  CONSTRAINT ck_material_issues_2 CHECK (source_location_id <> destination_location_id),
  CONSTRAINT ck_material_issues_3 CHECK (row_version > 0)
);

-- 06 · Materials, procurement and inventory
CREATE TABLE material_issue_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  issue_id uuid NOT NULL,
  material_id uuid NOT NULL,
  boq_line_id uuid,
  reservation_id uuid,
  quantity numeric(18,6) NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_material_issue_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_material_issue_items_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_material_issue_items_1 CHECK (quantity > 0)
);

-- 06 · Materials, procurement and inventory: Posted header is append-only. One full reversal maximum per original; no partial reversal in initial design.
CREATE TABLE stock_movements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  reference text NOT NULL,
  kind text NOT NULL,
  project_id uuid,
  posted_by uuid NOT NULL,
  posted_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reason text,
  idempotency_key text NOT NULL,
  reverses_id uuid,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stock_movements_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stock_movements_company_id_reference UNIQUE (company_id, reference),
  CONSTRAINT uq_stock_movements_company_id_idempotency_key UNIQUE (company_id, idempotency_key),
  CONSTRAINT uq_stock_movements_company_id_reverses_id UNIQUE (company_id, reverses_id),
  CONSTRAINT uq_stock_movements_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_stock_movements_1 CHECK (kind IN ('RECEIPT', 'TRANSFER', 'ISSUE', 'INSTALL', 'RETURN', 'ADJUST_IN', 'ADJUST_OUT', 'REVERSAL')),
  CONSTRAINT ck_stock_movements_2 CHECK ((kind = 'REVERSAL') = (reverses_id IS NOT NULL)),
  CONSTRAINT ck_stock_movements_3 CHECK (kind NOT IN ('ISSUE','INSTALL','RETURN') OR project_id IS NOT NULL),
  CONSTRAINT ck_stock_movements_4 CHECK (kind NOT IN ('ADJUST_IN','ADJUST_OUT','REVERSAL') OR reason IS NOT NULL)
);

-- 06 · Materials, procurement and inventory: Service checks direction by kind, matches header project/line/source record and ownership; original postings unique via partial indexes.
CREATE TABLE stock_movement_lines (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  movement_id uuid NOT NULL,
  material_id uuid NOT NULL,
  from_location_id uuid,
  to_location_id uuid,
  quantity numeric(18,6) NOT NULL,
  project_id uuid,
  boq_line_id uuid,
  receipt_item_id uuid,
  issue_item_id uuid,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_stock_movement_lines_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_stock_movement_lines_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_stock_movement_lines_1 CHECK (quantity > 0),
  CONSTRAINT ck_stock_movement_lines_2 CHECK (num_nonnulls(from_location_id, to_location_id) >= 1),
  CONSTRAINT ck_stock_movement_lines_3 CHECK (from_location_id IS DISTINCT FROM to_location_id),
  CONSTRAINT ck_stock_movement_lines_4 CHECK (boq_line_id IS NULL OR project_id IS NOT NULL),
  CONSTRAINT ck_stock_movement_lines_5 CHECK (issue_item_id IS NULL OR project_id IS NOT NULL),
  CONSTRAINT ck_stock_movement_lines_6 CHECK (num_nonnulls(receipt_item_id, issue_item_id) <= 1)
);

-- 07 · Daily reports and issues
CREATE TABLE daily_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  reference text NOT NULL,
  report_date date NOT NULL,
  author_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  summary text,
  revision_no integer NOT NULL DEFAULT 1,
  supersedes_id uuid,
  reviewed_by uuid,
  reviewed_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_daily_reports_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_daily_reports_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_daily_reports_company_id_project_id_reference_revision_no UNIQUE (company_id, project_id, reference, revision_no),
  CONSTRAINT ck_daily_reports_1 CHECK (revision_no > 0),
  CONSTRAINT ck_daily_reports_2 CHECK (status IN ('DRAFT', 'SUBMITTED', 'REVIEWED', 'APPROVED', 'RETURNED')),
  CONSTRAINT ck_daily_reports_3 CHECK (status <> 'APPROVED' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_daily_reports_4 CHECK (row_version > 0)
);

-- 07 · Daily reports and issues
CREATE TABLE report_sites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  site_id uuid NOT NULL,
  visited_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_sites_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_sites_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_report_sites_company_id_project_id_report_id_site_id UNIQUE (company_id, project_id, report_id, site_id)
);

-- 07 · Daily reports and issues
CREATE TABLE report_workforce (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  member_id uuid,
  worker_name text NOT NULL,
  role text,
  hours numeric(18,6),
  contractor text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_workforce_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_workforce_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_report_workforce_1 CHECK (hours >= 0 AND hours <= 24)
);

-- 07 · Daily reports and issues
CREATE TABLE report_activities (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  site_id uuid,
  task_id uuid,
  description text NOT NULL,
  duration_hours numeric(18,6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_activities_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_activities_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_report_activities_1 CHECK (duration_hours >= 0)
);

-- 07 · Daily reports and issues: Observation only; referenced posted movement must be same project/material, validated by service.
CREATE TABLE report_material_usage (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  material_id uuid NOT NULL,
  quantity numeric(18,6) NOT NULL,
  movement_line_id uuid,
  remarks text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_material_usage_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_material_usage_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_report_material_usage_1 CHECK (quantity > 0)
);

-- 07 · Daily reports and issues
CREATE TABLE report_photos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  photo_id uuid NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_photos_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_photos_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_report_photos_company_id_project_id_report_id_photo_id UNIQUE (company_id, project_id, report_id, photo_id)
);

-- 07 · Daily reports and issues
CREATE TABLE report_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid NOT NULL,
  old_status text,
  new_status text NOT NULL,
  actor_id uuid NOT NULL,
  reason text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_report_history_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_report_history_company_id_project_id_id UNIQUE (company_id, project_id, id)
);

-- 07 · Daily reports and issues
CREATE TABLE project_issues (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  report_id uuid,
  task_id uuid,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL,
  status text NOT NULL DEFAULT 'OPEN',
  assigned_to uuid,
  resolution text,
  accepted_by uuid,
  resolved_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_project_issues_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_project_issues_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_project_issues_1 CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ACCEPTED')),
  CONSTRAINT ck_project_issues_2 CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  CONSTRAINT ck_project_issues_3 CHECK (status <> 'ACCEPTED' OR (accepted_by IS NOT NULL AND resolution IS NOT NULL)),
  CONSTRAINT ck_project_issues_4 CHECK (status <> 'RESOLVED' OR (resolved_at IS NOT NULL AND resolution IS NOT NULL)),
  CONSTRAINT ck_project_issues_5 CHECK (row_version > 0)
);

-- 08 · Testing and handover
CREATE TABLE test_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  name text NOT NULL,
  version_no integer NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  published_by uuid,
  published_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_templates_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_templates_company_id_name_version_no UNIQUE (company_id, name, version_no),
  CONSTRAINT ck_test_templates_1 CHECK (version_no > 0),
  CONSTRAINT ck_test_templates_2 CHECK (status IN ('DRAFT', 'PUBLISHED', 'RETIRED')),
  CONSTRAINT ck_test_templates_3 CHECK (status <> 'PUBLISHED' OR (published_by IS NOT NULL AND published_at IS NOT NULL))
);

-- 08 · Testing and handover
CREATE TABLE test_template_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  template_id uuid NOT NULL,
  code text NOT NULL,
  title text NOT NULL,
  required boolean NOT NULL DEFAULT true,
  value_kind text NOT NULL,
  unit text,
  acceptance_criteria jsonb NOT NULL DEFAULT '{}'::jsonb,
  standard_reference text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_template_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_template_items_company_id_template_id_code UNIQUE (company_id, template_id, code),
  CONSTRAINT ck_test_template_items_1 CHECK (value_kind IN ('NUMERIC', 'TEXT', 'BOOLEAN')),
  CONSTRAINT ck_test_template_items_2 CHECK (value_kind <> 'NUMERIC' OR unit IS NOT NULL)
);

-- 08 · Testing and handover
CREATE TABLE test_packages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  design_revision_id uuid,
  template_id uuid,
  reference text NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  reviewed_by uuid,
  reviewed_at timestamptz(6),
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_packages_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_packages_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_test_packages_company_id_project_id_reference UNIQUE (company_id, project_id, reference),
  CONSTRAINT ck_test_packages_1 CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'RETURNED')),
  CONSTRAINT ck_test_packages_2 CHECK (status <> 'APPROVED' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
  CONSTRAINT ck_test_packages_3 CHECK (row_version > 0)
);

-- 08 · Testing and handover: Snapshot of expected tests; optional typed target links must match the package design revision.
CREATE TABLE test_requirements (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  package_id uuid NOT NULL,
  source_item_id uuid,
  design_revision_id uuid,
  equipment_id uuid,
  string_id uuid,
  code text NOT NULL,
  title text NOT NULL,
  required boolean NOT NULL DEFAULT true,
  value_kind text NOT NULL,
  unit text,
  criteria_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  standard_reference text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_requirements_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_requirements_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_test_requirements_company_id_project_id_package_id_code UNIQUE (company_id, project_id, package_id, code),
  CONSTRAINT ck_test_requirements_1 CHECK (value_kind IN ('NUMERIC', 'TEXT', 'BOOLEAN')),
  CONSTRAINT ck_test_requirements_2 CHECK (value_kind <> 'NUMERIC' OR unit IS NOT NULL),
  CONSTRAINT ck_test_requirements_3 CHECK ((equipment_id IS NULL AND string_id IS NULL) OR design_revision_id IS NOT NULL),
  CONSTRAINT ck_test_requirements_4 CHECK (num_nonnulls(equipment_id, string_id) <= 1)
);

-- 08 · Testing and handover: Keep failed attempts; service validates value kind, criteria and authorized review.
CREATE TABLE test_records (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  requirement_id uuid NOT NULL,
  attempt_no integer NOT NULL,
  tested_by uuid NOT NULL,
  tested_at timestamptz(6) NOT NULL,
  instrument text,
  numeric_value numeric(18,6),
  text_value text,
  boolean_value boolean,
  unit text,
  result text NOT NULL,
  remarks text,
  reviewed_by uuid,
  reviewed_at timestamptz(6),
  acceptance_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_records_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_records_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_test_records_company_id_project_id_requiremen_8c82a6d4c0 UNIQUE (company_id, project_id, requirement_id, attempt_no),
  CONSTRAINT ck_test_records_1 CHECK (attempt_no > 0),
  CONSTRAINT ck_test_records_2 CHECK (result IN ('PASS', 'FAIL', 'NOT_APPLICABLE')),
  CONSTRAINT ck_test_records_3 CHECK ((result = 'NOT_APPLICABLE' AND remarks IS NOT NULL) OR (result <> 'NOT_APPLICABLE' AND num_nonnulls(numeric_value, text_value, boolean_value) = 1))
);

-- 08 · Testing and handover
CREATE TABLE test_evidence (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  test_record_id uuid NOT NULL,
  document_version_id uuid,
  photo_id uuid,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_test_evidence_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_test_evidence_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_test_evidence_1 CHECK (num_nonnulls(document_version_id, photo_id) = 1)
);

-- 08 · Testing and handover
CREATE TABLE handover_records (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  reference text NOT NULL,
  version_no integer NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT',
  handover_date date,
  client_name text,
  approved_by uuid,
  approved_at timestamptz(6),
  supersedes_id uuid,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_handover_records_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_handover_records_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_handover_records_company_id_project_id_refere_2c64b62c38 UNIQUE (company_id, project_id, reference, version_no),
  CONSTRAINT ck_handover_records_1 CHECK (version_no > 0),
  CONSTRAINT ck_handover_records_2 CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'RETURNED', 'SUPERSEDED')),
  CONSTRAINT ck_handover_records_3 CHECK (status <> 'APPROVED' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)),
  CONSTRAINT ck_handover_records_4 CHECK (row_version > 0)
);

-- 08 · Testing and handover
CREATE TABLE handover_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  handover_id uuid NOT NULL,
  title text NOT NULL,
  required boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'PENDING',
  document_version_id uuid,
  photo_id uuid,
  approved_by uuid,
  remarks text,
  row_version integer NOT NULL DEFAULT 1,
  updated_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_handover_items_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_handover_items_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT ck_handover_items_1 CHECK (status IN ('PENDING', 'VERIFIED', 'NOT_APPLICABLE')),
  CONSTRAINT ck_handover_items_2 CHECK (status NOT IN ('VERIFIED','NOT_APPLICABLE') OR approved_by IS NOT NULL),
  CONSTRAINT ck_handover_items_3 CHECK (status <> 'NOT_APPLICABLE' OR remarks IS NOT NULL),
  CONSTRAINT ck_handover_items_4 CHECK (row_version > 0)
);

-- 09 · Governance and future integration foundations: Append-only; redact credentials and sensitive file URLs. Entity reference is descriptive, not access authority.
CREATE TABLE audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid,
  actor_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  reason text,
  request_id text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_audit_logs_company_id_id UNIQUE (company_id, id)
);

-- 09 · Governance and future integration foundations
CREATE TABLE notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  project_id uuid,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  read_at timestamptz(6),
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_notifications_company_id_id UNIQUE (company_id, id)
);

-- 09 · Governance and future integration foundations: Future integration seam, no integration worker yet.
CREATE TABLE integration_project_links (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  provider text NOT NULL,
  external_project_id text NOT NULL,
  status text NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_integration_project_links_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_integration_project_links_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_integration_project_links_company_id_provider_9dd6af3cc4 UNIQUE (company_id, provider, external_project_id),
  CONSTRAINT uq_integration_project_links_company_id_project_id_provider UNIQUE (company_id, project_id, provider),
  CONSTRAINT ck_integration_project_links_1 CHECK (status IN ('ACTIVE', 'DISABLED'))
);

-- 09 · Governance and future integration foundations: Future Solar Designer import reconciliation and deduplication.
CREATE TABLE integration_imports (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  project_id uuid NOT NULL,
  link_id uuid NOT NULL,
  external_revision_id text NOT NULL,
  payload_checksum text NOT NULL,
  status text NOT NULL DEFAULT 'RECEIVED',
  design_revision_id uuid,
  error_summary text,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_integration_imports_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_integration_imports_company_id_project_id_id UNIQUE (company_id, project_id, id),
  CONSTRAINT uq_integration_imports_company_id_project_id_lin_2d6189e2c3 UNIQUE (company_id, project_id, link_id, external_revision_id),
  CONSTRAINT ck_integration_imports_1 CHECK (status IN ('RECEIVED', 'VALIDATED', 'IMPORTED', 'REJECTED'))
);

-- 09 · Governance and future integration foundations: General retry safety and future offline mutation keys. Store minimal response reference.
CREATE TABLE idempotency_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  operation text NOT NULL,
  request_key text NOT NULL,
  request_hash text NOT NULL,
  response_ref uuid,
  status text NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_idempotency_requests_company_id_id UNIQUE (company_id, id),
  CONSTRAINT uq_idempotency_requests_company_id_actor_id_oper_342d3a2ce8 UNIQUE (company_id, actor_id, operation, request_key),
  CONSTRAINT ck_idempotency_requests_1 CHECK (status IN ('PROCESSING', 'COMPLETED', 'FAILED'))
);

ALTER TABLE roles ADD CONSTRAINT fk_roles_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_company_id_role_id_roles FOREIGN KEY (company_id, role_id) REFERENCES roles (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_permission_id_permissions FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE company_members ADD CONSTRAINT fk_company_members_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE company_members ADD CONSTRAINT fk_company_members_user_id_users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE company_members ADD CONSTRAINT fk_company_members_company_id_role_id_roles FOREIGN KEY (company_id, role_id) REFERENCES roles (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE membership_invites ADD CONSTRAINT fk_membership_invites_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE membership_invites ADD CONSTRAINT fk_membership_invites_company_id_role_id_roles FOREIGN KEY (company_id, role_id) REFERENCES roles (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE membership_invites ADD CONSTRAINT fk_membership_invites_company_id_invited_by_company_members FOREIGN KEY (company_id, invited_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE clients ADD CONSTRAINT fk_clients_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE client_contacts ADD CONSTRAINT fk_client_contacts_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE client_contacts ADD CONSTRAINT fk_client_contacts_company_id_client_id_clients FOREIGN KEY (company_id, client_id) REFERENCES clients (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE projects ADD CONSTRAINT fk_projects_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE projects ADD CONSTRAINT fk_projects_company_id_client_id_clients FOREIGN KEY (company_id, client_id) REFERENCES clients (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE projects ADD CONSTRAINT fk_projects_company_id_manager_member_id_company_members FOREIGN KEY (company_id, manager_member_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_sites ADD CONSTRAINT fk_project_sites_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_sites ADD CONSTRAINT fk_project_sites_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_members ADD CONSTRAINT fk_project_members_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_members ADD CONSTRAINT fk_project_members_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_members ADD CONSTRAINT fk_project_members_company_id_member_id_company_members FOREIGN KEY (company_id, member_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_status_history ADD CONSTRAINT fk_project_status_history_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_status_history ADD CONSTRAINT fk_project_status_history_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_status_history ADD CONSTRAINT fk_project_status_history_company_id_actor_id_co_a9f34aed12 FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE file_objects ADD CONSTRAINT fk_file_objects_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE file_objects ADD CONSTRAINT fk_file_objects_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE file_objects ADD CONSTRAINT fk_file_objects_company_id_uploaded_by_company_members FOREIGN KEY (company_id, uploaded_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE documents ADD CONSTRAINT fk_documents_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE documents ADD CONSTRAINT fk_documents_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE documents ADD CONSTRAINT fk_documents_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_project_id_docum_043f595c87 FOREIGN KEY (company_id, project_id, document_id) REFERENCES documents (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_project_id_file__c0b68b679a FOREIGN KEY (company_id, project_id, file_id) REFERENCES file_objects (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_uploaded_by_company_members FOREIGN KEY (company_id, uploaded_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_versions ADD CONSTRAINT fk_document_versions_company_id_approved_by_company_members FOREIGN KEY (company_id, approved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE photos ADD CONSTRAINT fk_photos_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE photos ADD CONSTRAINT fk_photos_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE photos ADD CONSTRAINT fk_photos_company_id_project_id_file_id_file_objects FOREIGN KEY (company_id, project_id, file_id) REFERENCES file_objects (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE photos ADD CONSTRAINT fk_photos_company_id_project_id_site_id_project_sites FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE photos ADD CONSTRAINT fk_photos_company_id_uploaded_by_company_members FOREIGN KEY (company_id, uploaded_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_approvals ADD CONSTRAINT fk_project_approvals_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_approvals ADD CONSTRAINT fk_project_approvals_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_approvals ADD CONSTRAINT fk_project_approvals_company_id_project_id_docum_94d5ab3b53 FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_approvals ADD CONSTRAINT fk_project_approvals_company_id_reviewed_by_company_members FOREIGN KEY (company_id, reviewed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_requirements ADD CONSTRAINT fk_document_requirements_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_requirements ADD CONSTRAINT fk_document_requirements_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_requirements ADD CONSTRAINT fk_document_requirements_company_id_project_id_d_c0180fc1db FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_requirements ADD CONSTRAINT fk_document_requirements_company_id_project_id_a_9467a40d33 FOREIGN KEY (company_id, project_id, approval_id) REFERENCES project_approvals (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE document_requirements ADD CONSTRAINT fk_document_requirements_company_id_accepted_by__4a82dd49d9 FOREIGN KEY (company_id, accepted_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE workflow_templates ADD CONSTRAINT fk_workflow_templates_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE workflow_versions ADD CONSTRAINT fk_workflow_versions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE workflow_versions ADD CONSTRAINT fk_workflow_versions_company_id_template_id_work_07c41402d4 FOREIGN KEY (company_id, template_id) REFERENCES workflow_templates (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE workflow_versions ADD CONSTRAINT fk_workflow_versions_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE workflow_versions ADD CONSTRAINT fk_workflow_versions_company_id_published_by_company_members FOREIGN KEY (company_id, published_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stages ADD CONSTRAINT fk_template_stages_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stages ADD CONSTRAINT fk_template_stages_company_id_workflow_version_i_80e49331b2 FOREIGN KEY (company_id, workflow_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stage_dependencies ADD CONSTRAINT fk_template_stage_dependencies_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stage_dependencies ADD CONSTRAINT fk_template_stage_dependencies_company_id_workfl_75250ea7d8 FOREIGN KEY (company_id, workflow_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stage_dependencies ADD CONSTRAINT fk_template_stage_dependencies_company_id_workfl_5ff11c512b FOREIGN KEY (company_id, workflow_version_id, stage_id) REFERENCES template_stages (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_stage_dependencies ADD CONSTRAINT fk_template_stage_dependencies_company_id_workfl_7498f78bf4 FOREIGN KEY (company_id, workflow_version_id, prerequisite_id) REFERENCES template_stages (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_tasks ADD CONSTRAINT fk_template_tasks_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_tasks ADD CONSTRAINT fk_template_tasks_company_id_workflow_version_id_21872d5168 FOREIGN KEY (company_id, workflow_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_tasks ADD CONSTRAINT fk_template_tasks_company_id_workflow_version_id_ccf2a1307f FOREIGN KEY (company_id, workflow_version_id, stage_id) REFERENCES template_stages (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_task_dependencies ADD CONSTRAINT fk_template_task_dependencies_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_task_dependencies ADD CONSTRAINT fk_template_task_dependencies_company_id_workflo_1a86150ecc FOREIGN KEY (company_id, workflow_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_task_dependencies ADD CONSTRAINT fk_template_task_dependencies_company_id_workflo_f340f882ac FOREIGN KEY (company_id, workflow_version_id, task_id) REFERENCES template_tasks (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_task_dependencies ADD CONSTRAINT fk_template_task_dependencies_company_id_workflo_bb543ed0ce FOREIGN KEY (company_id, workflow_version_id, prerequisite_id) REFERENCES template_tasks (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_gates ADD CONSTRAINT fk_template_gates_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_gates ADD CONSTRAINT fk_template_gates_company_id_workflow_version_id_d210ccea09 FOREIGN KEY (company_id, workflow_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE template_gates ADD CONSTRAINT fk_template_gates_company_id_workflow_version_id_bbf91ec500 FOREIGN KEY (company_id, workflow_version_id, stage_id) REFERENCES template_stages (company_id, workflow_version_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_workflows ADD CONSTRAINT fk_project_workflows_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_workflows ADD CONSTRAINT fk_project_workflows_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_workflows ADD CONSTRAINT fk_project_workflows_company_id_source_version_i_6ef32e59f8 FOREIGN KEY (company_id, source_version_id) REFERENCES workflow_versions (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_workflows ADD CONSTRAINT fk_project_workflows_company_id_instantiated_by__76875d386d FOREIGN KEY (company_id, instantiated_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_stages ADD CONSTRAINT fk_project_stages_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_stages ADD CONSTRAINT fk_project_stages_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_stages ADD CONSTRAINT fk_project_stages_company_id_project_id_workflow_0b10694431 FOREIGN KEY (company_id, project_id, workflow_id) REFERENCES project_workflows (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_stages ADD CONSTRAINT fk_project_stages_company_id_source_stage_id_template_stages FOREIGN KEY (company_id, source_stage_id) REFERENCES template_stages (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_stages ADD CONSTRAINT fk_project_stages_company_id_completed_by_company_members FOREIGN KEY (company_id, completed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_dependencies ADD CONSTRAINT fk_stage_dependencies_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_dependencies ADD CONSTRAINT fk_stage_dependencies_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_dependencies ADD CONSTRAINT fk_stage_dependencies_company_id_project_id_stag_c0e3051b4e FOREIGN KEY (company_id, project_id, stage_id) REFERENCES project_stages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_dependencies ADD CONSTRAINT fk_stage_dependencies_company_id_project_id_prer_d3978fabd1 FOREIGN KEY (company_id, project_id, prerequisite_id) REFERENCES project_stages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_project_id_stage_id_project_stages FOREIGN KEY (company_id, project_id, stage_id) REFERENCES project_stages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_source_task_id_template_tasks FOREIGN KEY (company_id, source_task_id) REFERENCES template_tasks (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_assigned_to_company_members FOREIGN KEY (company_id, assigned_to) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE tasks ADD CONSTRAINT fk_tasks_company_id_verified_by_company_members FOREIGN KEY (company_id, verified_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_dependencies ADD CONSTRAINT fk_task_dependencies_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_dependencies ADD CONSTRAINT fk_task_dependencies_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_dependencies ADD CONSTRAINT fk_task_dependencies_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_dependencies ADD CONSTRAINT fk_task_dependencies_company_id_project_id_prere_ef776b2953 FOREIGN KEY (company_id, project_id, prerequisite_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_history ADD CONSTRAINT fk_task_history_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_history ADD CONSTRAINT fk_task_history_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_history ADD CONSTRAINT fk_task_history_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_history ADD CONSTRAINT fk_task_history_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_history ADD CONSTRAINT fk_stage_history_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_history ADD CONSTRAINT fk_stage_history_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_history ADD CONSTRAINT fk_stage_history_company_id_project_id_stage_id__c518ffbaa4 FOREIGN KEY (company_id, project_id, stage_id) REFERENCES project_stages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_history ADD CONSTRAINT fk_stage_history_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_comments ADD CONSTRAINT fk_task_comments_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_comments ADD CONSTRAINT fk_task_comments_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_comments ADD CONSTRAINT fk_task_comments_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_comments ADD CONSTRAINT fk_task_comments_company_id_author_id_company_members FOREIGN KEY (company_id, author_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_project_id_document__4f499c2c54 FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_project_id_photo_id_photos FOREIGN KEY (company_id, project_id, photo_id) REFERENCES photos (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE task_evidence ADD CONSTRAINT fk_task_evidence_company_id_added_by_company_members FOREIGN KEY (company_id, added_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_gates ADD CONSTRAINT fk_stage_gates_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_gates ADD CONSTRAINT fk_stage_gates_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_gates ADD CONSTRAINT fk_stage_gates_company_id_project_id_stage_id_project_stages FOREIGN KEY (company_id, project_id, stage_id) REFERENCES project_stages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stage_gates ADD CONSTRAINT fk_stage_gates_company_id_source_gate_id_template_gates FOREIGN KEY (company_id, source_gate_id) REFERENCES template_gates (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE gate_evaluations ADD CONSTRAINT fk_gate_evaluations_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE gate_evaluations ADD CONSTRAINT fk_gate_evaluations_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE gate_evaluations ADD CONSTRAINT fk_gate_evaluations_company_id_project_id_gate_i_a6ad97bf95 FOREIGN KEY (company_id, project_id, gate_id) REFERENCES stage_gates (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE gate_evaluations ADD CONSTRAINT fk_gate_evaluations_company_id_evaluated_by_company_members FOREIGN KEY (company_id, evaluated_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE equipment_catalog ADD CONSTRAINT fk_equipment_catalog_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_module_specs ADD CONSTRAINT fk_pv_module_specs_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_module_specs ADD CONSTRAINT fk_pv_module_specs_company_id_equipment_id_equipment_catalog FOREIGN KEY (company_id, equipment_id) REFERENCES equipment_catalog (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inverter_specs ADD CONSTRAINT fk_inverter_specs_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inverter_specs ADD CONSTRAINT fk_inverter_specs_company_id_equipment_id_equipment_catalog FOREIGN KEY (company_id, equipment_id) REFERENCES equipment_catalog (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE battery_specs ADD CONSTRAINT fk_battery_specs_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE battery_specs ADD CONSTRAINT fk_battery_specs_company_id_equipment_id_equipment_catalog FOREIGN KEY (company_id, equipment_id) REFERENCES equipment_catalog (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE design_revisions ADD CONSTRAINT fk_design_revisions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE design_revisions ADD CONSTRAINT fk_design_revisions_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE design_revisions ADD CONSTRAINT fk_design_revisions_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE design_revisions ADD CONSTRAINT fk_design_revisions_company_id_approved_by_company_members FOREIGN KEY (company_id, approved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE design_revisions ADD CONSTRAINT fk_design_revisions_company_id_project_id_supers_a0113fff0c FOREIGN KEY (company_id, project_id, supersedes_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_equipment ADD CONSTRAINT fk_project_equipment_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_equipment ADD CONSTRAINT fk_project_equipment_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_equipment ADD CONSTRAINT fk_project_equipment_company_id_project_id_desig_452e87b8a9 FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_equipment ADD CONSTRAINT fk_project_equipment_company_id_equipment_id_equ_c64e586c82 FOREIGN KEY (company_id, equipment_id) REFERENCES equipment_catalog (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE mppt_inputs ADD CONSTRAINT fk_mppt_inputs_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE mppt_inputs ADD CONSTRAINT fk_mppt_inputs_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE mppt_inputs ADD CONSTRAINT fk_mppt_inputs_company_id_project_id_design_revi_6cc33de418 FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE mppt_inputs ADD CONSTRAINT fk_mppt_inputs_company_id_project_id_design_revi_7ab3106911 FOREIGN KEY (company_id, project_id, design_revision_id, inverter_equipment_id) REFERENCES project_equipment (company_id, project_id, design_revision_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_strings ADD CONSTRAINT fk_pv_strings_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_strings ADD CONSTRAINT fk_pv_strings_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_strings ADD CONSTRAINT fk_pv_strings_company_id_project_id_design_revis_b4315b953d FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_strings ADD CONSTRAINT fk_pv_strings_company_id_project_id_design_revis_238c43b8e7 FOREIGN KEY (company_id, project_id, design_revision_id, mppt_id) REFERENCES mppt_inputs (company_id, project_id, design_revision_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE pv_strings ADD CONSTRAINT fk_pv_strings_company_id_project_id_design_revis_3d2f5e3789 FOREIGN KEY (company_id, project_id, design_revision_id, module_equipment_id) REFERENCES project_equipment (company_id, project_id, design_revision_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE cable_routes ADD CONSTRAINT fk_cable_routes_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE cable_routes ADD CONSTRAINT fk_cable_routes_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE cable_routes ADD CONSTRAINT fk_cable_routes_company_id_project_id_design_rev_2e9264f38b FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE cable_routes ADD CONSTRAINT fk_cable_routes_company_id_project_id_site_id_project_sites FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_project_id_site_id_project_sites FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_inspected_by_company_members FOREIGN KEY (company_id, inspected_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_reviewed_by_company_members FOREIGN KEY (company_id, reviewed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspections ADD CONSTRAINT fk_inspections_company_id_project_id_supersedes__0053a6df9f FOREIGN KEY (company_id, project_id, supersedes_id) REFERENCES inspections (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE roof_inspections ADD CONSTRAINT fk_roof_inspections_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE roof_inspections ADD CONSTRAINT fk_roof_inspections_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE roof_inspections ADD CONSTRAINT fk_roof_inspections_company_id_project_id_inspec_31cf41ed33 FOREIGN KEY (company_id, project_id, inspection_id) REFERENCES inspections (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE electrical_inspections ADD CONSTRAINT fk_electrical_inspections_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE electrical_inspections ADD CONSTRAINT fk_electrical_inspections_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE electrical_inspections ADD CONSTRAINT fk_electrical_inspections_company_id_project_id__a142038cee FOREIGN KEY (company_id, project_id, inspection_id) REFERENCES inspections (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspection_evidence ADD CONSTRAINT fk_inspection_evidence_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspection_evidence ADD CONSTRAINT fk_inspection_evidence_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspection_evidence ADD CONSTRAINT fk_inspection_evidence_company_id_project_id_ins_0e7d360153 FOREIGN KEY (company_id, project_id, inspection_id) REFERENCES inspections (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspection_evidence ADD CONSTRAINT fk_inspection_evidence_company_id_project_id_doc_e746f24278 FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE inspection_evidence ADD CONSTRAINT fk_inspection_evidence_company_id_project_id_photo_id_photos FOREIGN KEY (company_id, project_id, photo_id) REFERENCES photos (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE materials ADD CONSTRAINT fk_materials_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE materials ADD CONSTRAINT fk_materials_company_id_equipment_id_equipment_catalog FOREIGN KEY (company_id, equipment_id) REFERENCES equipment_catalog (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE suppliers ADD CONSTRAINT fk_suppliers_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_revisions ADD CONSTRAINT fk_boq_revisions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_revisions ADD CONSTRAINT fk_boq_revisions_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_revisions ADD CONSTRAINT fk_boq_revisions_company_id_project_id_design_re_bb5f1443da FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_revisions ADD CONSTRAINT fk_boq_revisions_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_revisions ADD CONSTRAINT fk_boq_revisions_company_id_approved_by_company_members FOREIGN KEY (company_id, approved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_lines ADD CONSTRAINT fk_boq_lines_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_lines ADD CONSTRAINT fk_boq_lines_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_lines ADD CONSTRAINT fk_boq_lines_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_items ADD CONSTRAINT fk_boq_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_items ADD CONSTRAINT fk_boq_items_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_items ADD CONSTRAINT fk_boq_items_company_id_project_id_boq_revision__40403ca6a7 FOREIGN KEY (company_id, project_id, boq_revision_id) REFERENCES boq_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE boq_items ADD CONSTRAINT fk_boq_items_company_id_project_id_boq_line_id_boq_lines FOREIGN KEY (company_id, project_id, boq_line_id) REFERENCES boq_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_locations ADD CONSTRAINT fk_stock_locations_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_locations ADD CONSTRAINT fk_stock_locations_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_locations ADD CONSTRAINT fk_stock_locations_company_id_project_id_site_id_28a3f0e780 FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_positions ADD CONSTRAINT fk_stock_positions_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_positions ADD CONSTRAINT fk_stock_positions_company_id_location_id_stock_locations FOREIGN KEY (company_id, location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_positions ADD CONSTRAINT fk_stock_positions_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_company_id_supplier_id_suppliers FOREIGN KEY (company_id, supplier_id) REFERENCES suppliers (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_orders ADD CONSTRAINT fk_purchase_orders_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_order_items ADD CONSTRAINT fk_purchase_order_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_order_items ADD CONSTRAINT fk_purchase_order_items_company_id_purchase_orde_9c8cf745f7 FOREIGN KEY (company_id, purchase_order_id) REFERENCES purchase_orders (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_order_items ADD CONSTRAINT fk_purchase_order_items_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_order_items ADD CONSTRAINT fk_purchase_order_items_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE purchase_order_items ADD CONSTRAINT fk_purchase_order_items_company_id_project_id_bo_62930a8da2 FOREIGN KEY (company_id, project_id, boq_line_id) REFERENCES boq_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipts ADD CONSTRAINT fk_goods_receipts_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipts ADD CONSTRAINT fk_goods_receipts_company_id_purchase_order_id_p_9b2cc62ca6 FOREIGN KEY (company_id, purchase_order_id) REFERENCES purchase_orders (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipts ADD CONSTRAINT fk_goods_receipts_company_id_created_by_company_members FOREIGN KEY (company_id, created_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipt_items ADD CONSTRAINT fk_goods_receipt_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipt_items ADD CONSTRAINT fk_goods_receipt_items_company_id_receipt_id_goods_receipts FOREIGN KEY (company_id, receipt_id) REFERENCES goods_receipts (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipt_items ADD CONSTRAINT fk_goods_receipt_items_company_id_purchase_order_fa8d920697 FOREIGN KEY (company_id, purchase_order_item_id) REFERENCES purchase_order_items (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipt_items ADD CONSTRAINT fk_goods_receipt_items_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE goods_receipt_items ADD CONSTRAINT fk_goods_receipt_items_company_id_location_id_st_6ccf8a35cf FOREIGN KEY (company_id, location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_location_id_stock_locations FOREIGN KEY (company_id, location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_project_id_boq__65d4f08dd0 FOREIGN KEY (company_id, project_id, boq_line_id) REFERENCES boq_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_reservations ADD CONSTRAINT fk_stock_reservations_company_id_reserved_by_company_members FOREIGN KEY (company_id, reserved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE reservation_events ADD CONSTRAINT fk_reservation_events_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE reservation_events ADD CONSTRAINT fk_reservation_events_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE reservation_events ADD CONSTRAINT fk_reservation_events_company_id_project_id_rese_56de464afd FOREIGN KEY (company_id, project_id, reservation_id) REFERENCES stock_reservations (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE reservation_events ADD CONSTRAINT fk_reservation_events_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issues ADD CONSTRAINT fk_material_issues_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issues ADD CONSTRAINT fk_material_issues_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issues ADD CONSTRAINT fk_material_issues_company_id_source_location_id_665222cd07 FOREIGN KEY (company_id, source_location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issues ADD CONSTRAINT fk_material_issues_company_id_destination_locati_2dd837f23c FOREIGN KEY (company_id, destination_location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issues ADD CONSTRAINT fk_material_issues_company_id_issued_by_company_members FOREIGN KEY (company_id, issued_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_project_id_is_f4dec7f7c4 FOREIGN KEY (company_id, project_id, issue_id) REFERENCES material_issues (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_project_id_bo_7fae9fd79c FOREIGN KEY (company_id, project_id, boq_line_id) REFERENCES boq_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE material_issue_items ADD CONSTRAINT fk_material_issue_items_company_id_project_id_re_9967fc3068 FOREIGN KEY (company_id, project_id, reservation_id) REFERENCES stock_reservations (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_company_id_posted_by_company_members FOREIGN KEY (company_id, posted_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movements ADD CONSTRAINT fk_stock_movements_company_id_reverses_id_stock_movements FOREIGN KEY (company_id, reverses_id) REFERENCES stock_movements (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_movement_id_s_376e19aacf FOREIGN KEY (company_id, movement_id) REFERENCES stock_movements (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_from_location_c8f6c3a8ac FOREIGN KEY (company_id, from_location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_to_location_i_a472db6748 FOREIGN KEY (company_id, to_location_id) REFERENCES stock_locations (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_project_id_bo_0b41e3d711 FOREIGN KEY (company_id, project_id, boq_line_id) REFERENCES boq_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_receipt_item__3754494dd4 FOREIGN KEY (company_id, receipt_item_id) REFERENCES goods_receipt_items (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE stock_movement_lines ADD CONSTRAINT fk_stock_movement_lines_company_id_project_id_is_2694dff2be FOREIGN KEY (company_id, project_id, issue_item_id) REFERENCES material_issue_items (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE daily_reports ADD CONSTRAINT fk_daily_reports_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE daily_reports ADD CONSTRAINT fk_daily_reports_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE daily_reports ADD CONSTRAINT fk_daily_reports_company_id_author_id_company_members FOREIGN KEY (company_id, author_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE daily_reports ADD CONSTRAINT fk_daily_reports_company_id_reviewed_by_company_members FOREIGN KEY (company_id, reviewed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE daily_reports ADD CONSTRAINT fk_daily_reports_company_id_project_id_supersede_d92b14b9de FOREIGN KEY (company_id, project_id, supersedes_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_sites ADD CONSTRAINT fk_report_sites_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_sites ADD CONSTRAINT fk_report_sites_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_sites ADD CONSTRAINT fk_report_sites_company_id_project_id_report_id__c2bbcb70ab FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_sites ADD CONSTRAINT fk_report_sites_company_id_project_id_site_id_project_sites FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_workforce ADD CONSTRAINT fk_report_workforce_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_workforce ADD CONSTRAINT fk_report_workforce_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_workforce ADD CONSTRAINT fk_report_workforce_company_id_project_id_report_58839a4b44 FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_workforce ADD CONSTRAINT fk_report_workforce_company_id_member_id_company_members FOREIGN KEY (company_id, member_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_activities ADD CONSTRAINT fk_report_activities_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_activities ADD CONSTRAINT fk_report_activities_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_activities ADD CONSTRAINT fk_report_activities_company_id_project_id_repor_c7055a66d1 FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_activities ADD CONSTRAINT fk_report_activities_company_id_project_id_site__e2325f2757 FOREIGN KEY (company_id, project_id, site_id) REFERENCES project_sites (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_activities ADD CONSTRAINT fk_report_activities_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_material_usage ADD CONSTRAINT fk_report_material_usage_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_material_usage ADD CONSTRAINT fk_report_material_usage_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_material_usage ADD CONSTRAINT fk_report_material_usage_company_id_project_id_r_43619e349c FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_material_usage ADD CONSTRAINT fk_report_material_usage_company_id_material_id_materials FOREIGN KEY (company_id, material_id) REFERENCES materials (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_material_usage ADD CONSTRAINT fk_report_material_usage_company_id_project_id_m_4d6014a3db FOREIGN KEY (company_id, project_id, movement_line_id) REFERENCES stock_movement_lines (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_photos ADD CONSTRAINT fk_report_photos_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_photos ADD CONSTRAINT fk_report_photos_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_photos ADD CONSTRAINT fk_report_photos_company_id_project_id_report_id_98ad7295a4 FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_photos ADD CONSTRAINT fk_report_photos_company_id_project_id_photo_id_photos FOREIGN KEY (company_id, project_id, photo_id) REFERENCES photos (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_history ADD CONSTRAINT fk_report_history_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_history ADD CONSTRAINT fk_report_history_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_history ADD CONSTRAINT fk_report_history_company_id_project_id_report_i_c120d4ec67 FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE report_history ADD CONSTRAINT fk_report_history_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_project_id_report_i_deed16bbb1 FOREIGN KEY (company_id, project_id, report_id) REFERENCES daily_reports (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_project_id_task_id_tasks FOREIGN KEY (company_id, project_id, task_id) REFERENCES tasks (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_assigned_to_company_members FOREIGN KEY (company_id, assigned_to) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE project_issues ADD CONSTRAINT fk_project_issues_company_id_accepted_by_company_members FOREIGN KEY (company_id, accepted_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_templates ADD CONSTRAINT fk_test_templates_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_templates ADD CONSTRAINT fk_test_templates_company_id_published_by_company_members FOREIGN KEY (company_id, published_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_template_items ADD CONSTRAINT fk_test_template_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_template_items ADD CONSTRAINT fk_test_template_items_company_id_template_id_test_templates FOREIGN KEY (company_id, template_id) REFERENCES test_templates (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_packages ADD CONSTRAINT fk_test_packages_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_packages ADD CONSTRAINT fk_test_packages_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_packages ADD CONSTRAINT fk_test_packages_company_id_project_id_design_re_b38f19b948 FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_packages ADD CONSTRAINT fk_test_packages_company_id_template_id_test_templates FOREIGN KEY (company_id, template_id) REFERENCES test_templates (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_packages ADD CONSTRAINT fk_test_packages_company_id_reviewed_by_company_members FOREIGN KEY (company_id, reviewed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_project_id_packa_5a5435376c FOREIGN KEY (company_id, project_id, package_id) REFERENCES test_packages (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_source_item_id_t_ec4eaeaa4f FOREIGN KEY (company_id, source_item_id) REFERENCES test_template_items (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_project_id_desig_53432c76e7 FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_project_id_desig_866259d7d9 FOREIGN KEY (company_id, project_id, design_revision_id, equipment_id) REFERENCES project_equipment (company_id, project_id, design_revision_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_requirements ADD CONSTRAINT fk_test_requirements_company_id_project_id_desig_9859e15803 FOREIGN KEY (company_id, project_id, design_revision_id, string_id) REFERENCES pv_strings (company_id, project_id, design_revision_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_records ADD CONSTRAINT fk_test_records_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_records ADD CONSTRAINT fk_test_records_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_records ADD CONSTRAINT fk_test_records_company_id_project_id_requiremen_b364923657 FOREIGN KEY (company_id, project_id, requirement_id) REFERENCES test_requirements (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_records ADD CONSTRAINT fk_test_records_company_id_tested_by_company_members FOREIGN KEY (company_id, tested_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_records ADD CONSTRAINT fk_test_records_company_id_reviewed_by_company_members FOREIGN KEY (company_id, reviewed_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_company_id_project_id_test_reco_2d35c1cc03 FOREIGN KEY (company_id, project_id, test_record_id) REFERENCES test_records (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_company_id_project_id_document__233b3ff594 FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE test_evidence ADD CONSTRAINT fk_test_evidence_company_id_project_id_photo_id_photos FOREIGN KEY (company_id, project_id, photo_id) REFERENCES photos (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_records ADD CONSTRAINT fk_handover_records_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_records ADD CONSTRAINT fk_handover_records_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_records ADD CONSTRAINT fk_handover_records_company_id_approved_by_company_members FOREIGN KEY (company_id, approved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_records ADD CONSTRAINT fk_handover_records_company_id_project_id_supers_f1d3145b4c FOREIGN KEY (company_id, project_id, supersedes_id) REFERENCES handover_records (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_project_id_handover_f91c404c56 FOREIGN KEY (company_id, project_id, handover_id) REFERENCES handover_records (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_project_id_document_6a2119db8a FOREIGN KEY (company_id, project_id, document_version_id) REFERENCES document_versions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_project_id_photo_id_photos FOREIGN KEY (company_id, project_id, photo_id) REFERENCES photos (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE handover_items ADD CONSTRAINT fk_handover_items_company_id_approved_by_company_members FOREIGN KEY (company_id, approved_by) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_company_id_recipient_id_company_members FOREIGN KEY (company_id, recipient_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_project_links ADD CONSTRAINT fk_integration_project_links_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_project_links ADD CONSTRAINT fk_integration_project_links_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_imports ADD CONSTRAINT fk_integration_imports_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_imports ADD CONSTRAINT fk_integration_imports_company_id_project_id_projects FOREIGN KEY (company_id, project_id) REFERENCES projects (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_imports ADD CONSTRAINT fk_integration_imports_company_id_project_id_lin_108bfe6f3d FOREIGN KEY (company_id, project_id, link_id) REFERENCES integration_project_links (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE integration_imports ADD CONSTRAINT fk_integration_imports_company_id_project_id_des_dfb8c01b23 FOREIGN KEY (company_id, project_id, design_revision_id) REFERENCES design_revisions (company_id, project_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE idempotency_requests ADD CONSTRAINT fk_idempotency_requests_company_id_companies FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE idempotency_requests ADD CONSTRAINT fk_idempotency_requests_company_id_actor_id_company_members FOREIGN KEY (company_id, actor_id) REFERENCES company_members (company_id, id) ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_role_permissions_permission_id ON role_permissions (permission_id);
CREATE INDEX ix_company_members_user_id_status ON company_members (user_id, status);
CREATE INDEX ix_company_members_company_id_role_id ON company_members (company_id, role_id);
CREATE INDEX ix_membership_invites_company_id_role_id ON membership_invites (company_id, role_id);
CREATE INDEX ix_membership_invites_company_id_invited_by ON membership_invites (company_id, invited_by);
CREATE INDEX ix_clients_company_id_name ON clients (company_id, name);
CREATE INDEX ix_client_contacts_company_id_client_id ON client_contacts (company_id, client_id);
CREATE INDEX ix_projects_company_id_status_target_date ON projects (company_id, status, target_date);
CREATE INDEX ix_projects_company_id_manager_member_id_status ON projects (company_id, manager_member_id, status);
CREATE INDEX ix_projects_company_id_client_id ON projects (company_id, client_id);
CREATE INDEX ix_project_members_company_id_member_id_active ON project_members (company_id, member_id, active);
CREATE INDEX ix_project_status_history_company_id_actor_id ON project_status_history (company_id, actor_id);
CREATE INDEX ix_file_objects_company_id_uploaded_by ON file_objects (company_id, uploaded_by);
CREATE INDEX ix_documents_company_id_project_id_category ON documents (company_id, project_id, category);
CREATE INDEX ix_documents_company_id_created_by ON documents (company_id, created_by);
CREATE INDEX ix_document_versions_company_id_project_id_file_id ON document_versions (company_id, project_id, file_id);
CREATE INDEX ix_document_versions_company_id_uploaded_by ON document_versions (company_id, uploaded_by);
CREATE INDEX ix_document_versions_company_id_approved_by ON document_versions (company_id, approved_by);
CREATE INDEX ix_photos_company_id_project_id_category_captured_at ON photos (company_id, project_id, category, captured_at);
CREATE INDEX ix_photos_company_id_project_id_file_id ON photos (company_id, project_id, file_id);
CREATE INDEX ix_photos_company_id_project_id_site_id ON photos (company_id, project_id, site_id);
CREATE INDEX ix_photos_company_id_uploaded_by ON photos (company_id, uploaded_by);
CREATE INDEX ix_project_approvals_company_id_project_id_status ON project_approvals (company_id, project_id, status);
CREATE INDEX ix_project_approvals_company_id_project_id_docum_c839815628 ON project_approvals (company_id, project_id, document_version_id);
CREATE INDEX ix_project_approvals_company_id_reviewed_by ON project_approvals (company_id, reviewed_by);
CREATE INDEX ix_document_requirements_company_id_project_id_d_a2aaa5d549 ON document_requirements (company_id, project_id, document_version_id);
CREATE INDEX ix_document_requirements_company_id_project_id_approval_id ON document_requirements (company_id, project_id, approval_id);
CREATE INDEX ix_document_requirements_company_id_accepted_by ON document_requirements (company_id, accepted_by);
CREATE INDEX ix_workflow_versions_company_id_created_by ON workflow_versions (company_id, created_by);
CREATE INDEX ix_workflow_versions_company_id_published_by ON workflow_versions (company_id, published_by);
CREATE INDEX ix_template_stage_dependencies_company_id_workfl_ec85579968 ON template_stage_dependencies (company_id, workflow_version_id, prerequisite_id);
CREATE INDEX ix_template_tasks_company_id_workflow_version_id_stage_id ON template_tasks (company_id, workflow_version_id, stage_id);
CREATE INDEX ix_template_task_dependencies_company_id_workflo_d0a6dd7e96 ON template_task_dependencies (company_id, workflow_version_id, prerequisite_id);
CREATE INDEX ix_template_gates_company_id_workflow_version_id ON template_gates (company_id, workflow_version_id);
CREATE INDEX ix_template_gates_company_id_workflow_version_id_stage_id ON template_gates (company_id, workflow_version_id, stage_id);
CREATE INDEX ix_project_workflows_company_id_source_version_id ON project_workflows (company_id, source_version_id);
CREATE INDEX ix_project_workflows_company_id_instantiated_by ON project_workflows (company_id, instantiated_by);
CREATE INDEX ix_project_stages_company_id_project_id_status_planned_date ON project_stages (company_id, project_id, status, planned_date);
CREATE INDEX ix_project_stages_company_id_project_id_workflow_id ON project_stages (company_id, project_id, workflow_id);
CREATE INDEX ix_project_stages_company_id_source_stage_id ON project_stages (company_id, source_stage_id);
CREATE INDEX ix_project_stages_company_id_completed_by ON project_stages (company_id, completed_by);
CREATE INDEX ix_stage_dependencies_company_id_project_id_prerequisite_id ON stage_dependencies (company_id, project_id, prerequisite_id);
CREATE INDEX ix_tasks_company_id_project_id_status_due_date ON tasks (company_id, project_id, status, due_date);
CREATE INDEX ix_tasks_company_id_assigned_to_status_due_date ON tasks (company_id, assigned_to, status, due_date);
CREATE INDEX ix_tasks_company_id_project_id_stage_id ON tasks (company_id, project_id, stage_id);
CREATE INDEX ix_tasks_company_id_source_task_id ON tasks (company_id, source_task_id);
CREATE INDEX ix_tasks_company_id_verified_by ON tasks (company_id, verified_by);
CREATE INDEX ix_task_dependencies_company_id_project_id_prerequisite_id ON task_dependencies (company_id, project_id, prerequisite_id);
CREATE INDEX ix_task_history_company_id_project_id_task_id_created_at ON task_history (company_id, project_id, task_id, created_at);
CREATE INDEX ix_task_history_company_id_actor_id ON task_history (company_id, actor_id);
CREATE INDEX ix_stage_history_company_id_project_id_stage_id ON stage_history (company_id, project_id, stage_id);
CREATE INDEX ix_stage_history_company_id_actor_id ON stage_history (company_id, actor_id);
CREATE INDEX ix_task_comments_company_id_project_id_task_id ON task_comments (company_id, project_id, task_id);
CREATE INDEX ix_task_comments_company_id_author_id ON task_comments (company_id, author_id);
CREATE INDEX ix_task_evidence_company_id_project_id_task_id ON task_evidence (company_id, project_id, task_id);
CREATE INDEX ix_task_evidence_company_id_project_id_document_version_id ON task_evidence (company_id, project_id, document_version_id);
CREATE INDEX ix_task_evidence_company_id_project_id_photo_id ON task_evidence (company_id, project_id, photo_id);
CREATE INDEX ix_task_evidence_company_id_added_by ON task_evidence (company_id, added_by);
CREATE INDEX ix_stage_gates_company_id_project_id_stage_id ON stage_gates (company_id, project_id, stage_id);
CREATE INDEX ix_stage_gates_company_id_source_gate_id ON stage_gates (company_id, source_gate_id);
CREATE INDEX ix_gate_evaluations_company_id_project_id_gate_id ON gate_evaluations (company_id, project_id, gate_id);
CREATE INDEX ix_gate_evaluations_company_id_evaluated_by ON gate_evaluations (company_id, evaluated_by);
CREATE INDEX ix_design_revisions_company_id_created_by ON design_revisions (company_id, created_by);
CREATE INDEX ix_design_revisions_company_id_approved_by ON design_revisions (company_id, approved_by);
CREATE INDEX ix_design_revisions_company_id_project_id_supersedes_id ON design_revisions (company_id, project_id, supersedes_id);
CREATE INDEX ix_project_equipment_company_id_equipment_id ON project_equipment (company_id, equipment_id);
CREATE INDEX ix_pv_strings_company_id_project_id_design_revis_993d27f22a ON pv_strings (company_id, project_id, design_revision_id, module_equipment_id);
CREATE INDEX ix_cable_routes_company_id_project_id_design_revision_id ON cable_routes (company_id, project_id, design_revision_id);
CREATE INDEX ix_cable_routes_company_id_project_id_site_id ON cable_routes (company_id, project_id, site_id);
CREATE INDEX ix_inspections_company_id_inspected_by ON inspections (company_id, inspected_by);
CREATE INDEX ix_inspections_company_id_reviewed_by ON inspections (company_id, reviewed_by);
CREATE INDEX ix_inspections_company_id_project_id_supersedes_id ON inspections (company_id, project_id, supersedes_id);
CREATE INDEX ix_inspection_evidence_company_id_project_id_inspection_id ON inspection_evidence (company_id, project_id, inspection_id);
CREATE INDEX ix_inspection_evidence_company_id_project_id_doc_e132122eab ON inspection_evidence (company_id, project_id, document_version_id);
CREATE INDEX ix_inspection_evidence_company_id_project_id_photo_id ON inspection_evidence (company_id, project_id, photo_id);
CREATE INDEX ix_materials_company_id_category_active ON materials (company_id, category, active);
CREATE INDEX ix_materials_company_id_equipment_id ON materials (company_id, equipment_id);
CREATE INDEX ix_boq_revisions_company_id_project_id_design_revision_id ON boq_revisions (company_id, project_id, design_revision_id);
CREATE INDEX ix_boq_revisions_company_id_created_by ON boq_revisions (company_id, created_by);
CREATE INDEX ix_boq_revisions_company_id_approved_by ON boq_revisions (company_id, approved_by);
CREATE INDEX ix_boq_lines_company_id_material_id ON boq_lines (company_id, material_id);
CREATE INDEX ix_boq_items_company_id_project_id_boq_line_id ON boq_items (company_id, project_id, boq_line_id);
CREATE INDEX ix_stock_locations_company_id_project_id_active ON stock_locations (company_id, project_id, active);
CREATE INDEX ix_stock_locations_company_id_project_id_site_id ON stock_locations (company_id, project_id, site_id);
CREATE INDEX ix_stock_positions_company_id_material_id ON stock_positions (company_id, material_id);
CREATE INDEX ix_purchase_orders_company_id_supplier_id ON purchase_orders (company_id, supplier_id);
CREATE INDEX ix_purchase_orders_company_id_created_by ON purchase_orders (company_id, created_by);
CREATE INDEX ix_purchase_order_items_company_id_material_id ON purchase_order_items (company_id, material_id);
CREATE INDEX ix_purchase_order_items_company_id_project_id ON purchase_order_items (company_id, project_id);
CREATE INDEX ix_purchase_order_items_company_id_project_id_boq_line_id ON purchase_order_items (company_id, project_id, boq_line_id);
CREATE INDEX ix_goods_receipts_company_id_purchase_order_id ON goods_receipts (company_id, purchase_order_id);
CREATE INDEX ix_goods_receipts_company_id_created_by ON goods_receipts (company_id, created_by);
CREATE INDEX ix_goods_receipt_items_company_id_receipt_id ON goods_receipt_items (company_id, receipt_id);
CREATE INDEX ix_goods_receipt_items_company_id_purchase_order_item_id ON goods_receipt_items (company_id, purchase_order_item_id);
CREATE INDEX ix_goods_receipt_items_company_id_material_id ON goods_receipt_items (company_id, material_id);
CREATE INDEX ix_goods_receipt_items_company_id_location_id ON goods_receipt_items (company_id, location_id);
CREATE INDEX ix_stock_reservations_company_id_location_id_mat_cb8997ff54 ON stock_reservations (company_id, location_id, material_id, status);
CREATE INDEX ix_stock_reservations_company_id_project_id_status ON stock_reservations (company_id, project_id, status);
CREATE INDEX ix_stock_reservations_company_id_material_id ON stock_reservations (company_id, material_id);
CREATE INDEX ix_stock_reservations_company_id_project_id_boq_line_id ON stock_reservations (company_id, project_id, boq_line_id);
CREATE INDEX ix_stock_reservations_company_id_reserved_by ON stock_reservations (company_id, reserved_by);
CREATE INDEX ix_reservation_events_company_id_project_id_reservation_id ON reservation_events (company_id, project_id, reservation_id);
CREATE INDEX ix_reservation_events_company_id_actor_id ON reservation_events (company_id, actor_id);
CREATE INDEX ix_material_issues_company_id_source_location_id ON material_issues (company_id, source_location_id);
CREATE INDEX ix_material_issues_company_id_destination_location_id ON material_issues (company_id, destination_location_id);
CREATE INDEX ix_material_issues_company_id_issued_by ON material_issues (company_id, issued_by);
CREATE INDEX ix_material_issue_items_company_id_project_id_issue_id ON material_issue_items (company_id, project_id, issue_id);
CREATE INDEX ix_material_issue_items_company_id_material_id ON material_issue_items (company_id, material_id);
CREATE INDEX ix_material_issue_items_company_id_project_id_boq_line_id ON material_issue_items (company_id, project_id, boq_line_id);
CREATE INDEX ix_material_issue_items_company_id_project_id_reservation_id ON material_issue_items (company_id, project_id, reservation_id);
CREATE INDEX ix_stock_movements_company_id_posted_at ON stock_movements (company_id, posted_at);
CREATE INDEX ix_stock_movements_company_id_project_id_posted_at ON stock_movements (company_id, project_id, posted_at);
CREATE INDEX ix_stock_movements_company_id_posted_by ON stock_movements (company_id, posted_by);
CREATE INDEX ix_stock_movement_lines_company_id_material_id_f_5c25a16e4b ON stock_movement_lines (company_id, material_id, from_location_id);
CREATE INDEX ix_stock_movement_lines_company_id_material_id_t_c6d2dfe660 ON stock_movement_lines (company_id, material_id, to_location_id);
CREATE INDEX ix_stock_movement_lines_company_id_project_id_boq_line_id ON stock_movement_lines (company_id, project_id, boq_line_id);
CREATE INDEX ix_stock_movement_lines_company_id_movement_id ON stock_movement_lines (company_id, movement_id);
CREATE INDEX ix_stock_movement_lines_company_id_from_location_id ON stock_movement_lines (company_id, from_location_id);
CREATE INDEX ix_stock_movement_lines_company_id_to_location_id ON stock_movement_lines (company_id, to_location_id);
CREATE INDEX ix_stock_movement_lines_company_id_receipt_item_id ON stock_movement_lines (company_id, receipt_item_id);
CREATE INDEX ix_stock_movement_lines_company_id_project_id_issue_item_id ON stock_movement_lines (company_id, project_id, issue_item_id);
CREATE INDEX ix_daily_reports_company_id_project_id_report_date ON daily_reports (company_id, project_id, report_date);
CREATE INDEX ix_daily_reports_company_id_status_report_date ON daily_reports (company_id, status, report_date);
CREATE INDEX ix_daily_reports_company_id_author_id ON daily_reports (company_id, author_id);
CREATE INDEX ix_daily_reports_company_id_reviewed_by ON daily_reports (company_id, reviewed_by);
CREATE INDEX ix_daily_reports_company_id_project_id_supersedes_id ON daily_reports (company_id, project_id, supersedes_id);
CREATE INDEX ix_report_sites_company_id_project_id_site_id ON report_sites (company_id, project_id, site_id);
CREATE INDEX ix_report_workforce_company_id_project_id_report_id ON report_workforce (company_id, project_id, report_id);
CREATE INDEX ix_report_workforce_company_id_member_id ON report_workforce (company_id, member_id);
CREATE INDEX ix_report_activities_company_id_project_id_report_id ON report_activities (company_id, project_id, report_id);
CREATE INDEX ix_report_activities_company_id_project_id_site_id ON report_activities (company_id, project_id, site_id);
CREATE INDEX ix_report_activities_company_id_project_id_task_id ON report_activities (company_id, project_id, task_id);
CREATE INDEX ix_report_material_usage_company_id_project_id_report_id ON report_material_usage (company_id, project_id, report_id);
CREATE INDEX ix_report_material_usage_company_id_material_id ON report_material_usage (company_id, material_id);
CREATE INDEX ix_report_material_usage_company_id_project_id_m_71dbea1c72 ON report_material_usage (company_id, project_id, movement_line_id);
CREATE INDEX ix_report_photos_company_id_project_id_photo_id ON report_photos (company_id, project_id, photo_id);
CREATE INDEX ix_report_history_company_id_project_id_report_id ON report_history (company_id, project_id, report_id);
CREATE INDEX ix_report_history_company_id_actor_id ON report_history (company_id, actor_id);
CREATE INDEX ix_project_issues_company_id_project_id_status ON project_issues (company_id, project_id, status);
CREATE INDEX ix_project_issues_company_id_project_id_report_id ON project_issues (company_id, project_id, report_id);
CREATE INDEX ix_project_issues_company_id_project_id_task_id ON project_issues (company_id, project_id, task_id);
CREATE INDEX ix_project_issues_company_id_assigned_to ON project_issues (company_id, assigned_to);
CREATE INDEX ix_project_issues_company_id_accepted_by ON project_issues (company_id, accepted_by);
CREATE INDEX ix_test_templates_company_id_published_by ON test_templates (company_id, published_by);
CREATE INDEX ix_test_packages_company_id_project_id_design_revision_id ON test_packages (company_id, project_id, design_revision_id);
CREATE INDEX ix_test_packages_company_id_template_id ON test_packages (company_id, template_id);
CREATE INDEX ix_test_packages_company_id_reviewed_by ON test_packages (company_id, reviewed_by);
CREATE INDEX ix_test_requirements_company_id_source_item_id ON test_requirements (company_id, source_item_id);
CREATE INDEX ix_test_requirements_company_id_project_id_desig_bf7436ed2a ON test_requirements (company_id, project_id, design_revision_id);
CREATE INDEX ix_test_requirements_company_id_project_id_desig_eeec14ae83 ON test_requirements (company_id, project_id, design_revision_id, equipment_id);
CREATE INDEX ix_test_requirements_company_id_project_id_desig_9d5f2e054f ON test_requirements (company_id, project_id, design_revision_id, string_id);
CREATE INDEX ix_test_records_company_id_tested_by ON test_records (company_id, tested_by);
CREATE INDEX ix_test_records_company_id_reviewed_by ON test_records (company_id, reviewed_by);
CREATE INDEX ix_test_evidence_company_id_project_id_test_record_id ON test_evidence (company_id, project_id, test_record_id);
CREATE INDEX ix_test_evidence_company_id_project_id_document_version_id ON test_evidence (company_id, project_id, document_version_id);
CREATE INDEX ix_test_evidence_company_id_project_id_photo_id ON test_evidence (company_id, project_id, photo_id);
CREATE INDEX ix_handover_records_company_id_approved_by ON handover_records (company_id, approved_by);
CREATE INDEX ix_handover_records_company_id_project_id_supersedes_id ON handover_records (company_id, project_id, supersedes_id);
CREATE INDEX ix_handover_items_company_id_project_id_handover_id ON handover_items (company_id, project_id, handover_id);
CREATE INDEX ix_handover_items_company_id_project_id_document_version_id ON handover_items (company_id, project_id, document_version_id);
CREATE INDEX ix_handover_items_company_id_project_id_photo_id ON handover_items (company_id, project_id, photo_id);
CREATE INDEX ix_handover_items_company_id_approved_by ON handover_items (company_id, approved_by);
CREATE INDEX ix_audit_logs_company_id_created_at ON audit_logs (company_id, created_at);
CREATE INDEX ix_audit_logs_company_id_project_id_created_at ON audit_logs (company_id, project_id, created_at);
CREATE INDEX ix_audit_logs_company_id_entity_type_entity_id ON audit_logs (company_id, entity_type, entity_id);
CREATE INDEX ix_audit_logs_company_id_actor_id ON audit_logs (company_id, actor_id);
CREATE INDEX ix_notifications_company_id_recipient_id_read_at_created_at ON notifications (company_id, recipient_id, read_at, created_at);
CREATE INDEX ix_notifications_company_id_project_id ON notifications (company_id, project_id);
CREATE INDEX ix_integration_imports_company_id_project_id_des_c65ebaff4e ON integration_imports (company_id, project_id, design_revision_id);

-- Conditional invariants that Prisma cannot express portably.
CREATE UNIQUE INDEX uq_current_approved_design ON design_revisions(company_id, project_id) WHERE status = 'APPROVED';
CREATE UNIQUE INDEX uq_current_approved_boq ON boq_revisions(company_id, project_id) WHERE status = 'APPROVED';
CREATE UNIQUE INDEX uq_stock_receipt_posting ON stock_movement_lines(company_id, receipt_item_id) WHERE receipt_item_id IS NOT NULL;
CREATE UNIQUE INDEX uq_stock_issue_posting ON stock_movement_lines(company_id, issue_item_id) WHERE issue_item_id IS NOT NULL;

-- Immutable posted ledger / history entries: correction via new rows.
CREATE FUNCTION solarwise.reject_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Append-only relation: %', TG_TABLE_NAME; END; $$;
CREATE TRIGGER stock_movements_append_only BEFORE UPDATE OR DELETE ON stock_movements FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER stock_movement_lines_append_only BEFORE UPDATE OR DELETE ON stock_movement_lines FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER reservation_events_append_only BEFORE UPDATE OR DELETE ON reservation_events FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER task_history_append_only BEFORE UPDATE OR DELETE ON task_history FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER stage_history_append_only BEFORE UPDATE OR DELETE ON stage_history FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER report_history_append_only BEFORE UPDATE OR DELETE ON report_history FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER project_status_history_append_only BEFORE UPDATE OR DELETE ON project_status_history FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();
CREATE TRIGGER gate_evaluations_append_only BEFORE UPDATE OR DELETE ON gate_evaluations FOR EACH ROW EXECUTE FUNCTION solarwise.reject_mutation();

-- Tenant filter. RLS supplements (does not replace) action and project authorization.
-- Runtime must be NOBYPASSRLS, NOSUPERUSER and not table owner.
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON companies USING (id = solarwise.current_company_id()) WITH CHECK (id = solarwise.current_company_id());
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON roles USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON role_permissions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_members FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON company_members USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE membership_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_invites FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON membership_invites USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON clients USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE client_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_contacts FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON client_contacts USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON projects USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_sites FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_sites USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_members FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_members USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_status_history FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_status_history USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE file_objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_objects FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON file_objects USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON documents USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON document_versions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON photos USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_approvals FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_approvals USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE document_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_requirements FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON document_requirements USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE workflow_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_templates FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON workflow_templates USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE workflow_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_versions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON workflow_versions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE template_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_stages FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON template_stages USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE template_stage_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_stage_dependencies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON template_stage_dependencies USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE template_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_tasks FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON template_tasks USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE template_task_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_task_dependencies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON template_task_dependencies USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE template_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_gates FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON template_gates USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_workflows FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_workflows USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_stages FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_stages USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stage_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE stage_dependencies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stage_dependencies USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON tasks USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE task_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_dependencies FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON task_dependencies USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE task_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_history FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON task_history USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stage_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE stage_history FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stage_history USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON task_comments USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE task_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON task_evidence USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stage_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE stage_gates FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stage_gates USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE gate_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE gate_evaluations FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON gate_evaluations USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE equipment_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment_catalog FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON equipment_catalog USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE pv_module_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE pv_module_specs FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON pv_module_specs USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE inverter_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE inverter_specs FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON inverter_specs USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE battery_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE battery_specs FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON battery_specs USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE design_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_revisions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON design_revisions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_equipment FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_equipment USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE mppt_inputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE mppt_inputs FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON mppt_inputs USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE pv_strings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pv_strings FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON pv_strings USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE cable_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE cable_routes FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON cable_routes USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspections FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON inspections USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE roof_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE roof_inspections FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON roof_inspections USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE electrical_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE electrical_inspections FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON electrical_inspections USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE inspection_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspection_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON inspection_evidence USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON materials USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON suppliers USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE boq_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE boq_revisions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON boq_revisions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE boq_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE boq_lines FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON boq_lines USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE boq_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE boq_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON boq_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stock_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_locations FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stock_locations USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stock_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_positions FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stock_positions USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON purchase_orders USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON purchase_order_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipts FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON goods_receipts USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE goods_receipt_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE goods_receipt_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON goods_receipt_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stock_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_reservations FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stock_reservations USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE reservation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservation_events FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON reservation_events USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE material_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_issues FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON material_issues USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE material_issue_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_issue_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON material_issue_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stock_movements USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE stock_movement_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movement_lines FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON stock_movement_lines USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_reports FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON daily_reports USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_sites FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_sites USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_workforce ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_workforce FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_workforce USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_activities FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_activities USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_material_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_material_usage FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_material_usage USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_photos FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_photos USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE report_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_history FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON report_history USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE project_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_issues FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON project_issues USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_templates FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_templates USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_template_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_template_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_template_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_packages FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_packages USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_requirements FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_requirements USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_records FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_records USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE test_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON test_evidence USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE handover_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_records FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON handover_records USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE handover_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE handover_items FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON handover_items USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON audit_logs USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON notifications USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE integration_project_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_project_links FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON integration_project_links USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE integration_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_imports FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON integration_imports USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());
ALTER TABLE idempotency_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON idempotency_requests USING (company_id = solarwise.current_company_id()) WITH CHECK (company_id = solarwise.current_company_id());

-- Do NOT grant tenant runtime direct SELECT on global users. Use restricted auth/provisioning path.
-- Provision roles/grants as deployment-specific migration before application access.
-- Runtime must have no TRUNCATE, CREATE, ALTER, ownership or BYPASSRLS rights.
-- Scope every tenant transaction via parameterized select set_config('app.company_id', $1, true).
-- Business transitions/graph checks, ledger balance posting, exact reversals, immutable published
-- template/approved design contents and membership checks require service code + integration tests.
COMMIT;
