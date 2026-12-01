# SolarWise — Relational Data Dictionary

**Draft baseline:** 88 tables. SQL types, keys and checks are generated from the same design definitions as the Prisma mirror.

All tables have UUID `id` and `created_at`. All tenant tables have `company_id`; project tables additionally have `project_id`. `row_version` and `updated_at` mark mutable records (service must increment/update on writes). `?` = nullable. Default values and exact foreign keys/checks are in `schema.postgresql.sql`.

## 01 · Company and access

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `companies` | `name` text, `slug` text, `timezone` text, `currency` text, `status` text, `settings` jsonb | Tenant root; RLS on id. Provision via dedicated service. |
| `users` | `email_normalized` text, `password_hash` text?, `active` boolean | Authentication-only data, never exposed by tenant queries. External auth may replace password_hash. |
| `permissions` | `code` text, `description` text | System-managed permission codes, read-only to runtime. |
| `roles` | `name` text, `description` text?, `active` boolean | See SQL for exact constraints. |
| `role_permissions` | `role_id` uuid, `permission_id` uuid | See SQL for exact constraints. |
| `company_members` | `user_id` uuid, `role_id` uuid, `display_name` text, `status` text | Use this ID for all tenant actors, not a raw global user ID. |
| `membership_invites` | `role_id` uuid, `email_normalized` text, `token_hash` text, `expires_at` timestamptz(6), `accepted_at` timestamptz(6)?, `invited_by` uuid | Hash invite tokens; expire/revoke in service. |

## 02 · Clients and projects

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `clients` | `name` text, `email` text?, `phone` text?, `address` text?, `archived_at` timestamptz(6)? | See SQL for exact constraints. |
| `client_contacts` | `client_id` uuid, `name` text, `email` text?, `phone` text?, `position` text? | See SQL for exact constraints. |
| `projects` | `client_id` uuid, `reference` text, `name` text, `description` text?, `application` text, `system_type` text, `status` text, `manager_member_id` uuid?, `start_date` date?, `target_date` date?, `closed_at` timestamptz(6)?, `archived_at` timestamptz(6)? | See SQL for exact constraints. |
| `project_sites` | `name` text, `address` text, `latitude` numeric(18,6)?, `longitude` numeric(18,6)?, `timezone` text? | See SQL for exact constraints. |
| `project_members` | `member_id` uuid, `project_role` text, `active` boolean | Project scope is separate from company action permissions. |
| `project_status_history` | `old_status` text?, `new_status` text, `actor_id` uuid, `reason` text? | Append-only closure, reopening and status changes. |

## 03 · Private files and documentation

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `file_objects` | `storage_key` text, `content_type` text, `byte_size` bigint, `sha256` text?, `state` text, `uploaded_by` uuid | Object metadata; key must use company/project prefix. Pending object is not downloadable. |
| `documents` | `title` text, `category` text, `description` text?, `created_by` uuid, `archived_at` timestamptz(6)? | See SQL for exact constraints. |
| `document_versions` | `document_id` uuid, `file_id` uuid, `version_no` integer, `uploaded_by` uuid, `status` text, `approved_by` uuid?, `approved_at` timestamptz(6)?, `remarks` text? | File content/version immutable; authorization and status transitions audited. |
| `photos` | `file_id` uuid, `site_id` uuid?, `category` text, `description` text?, `captured_at` timestamptz(6)?, `uploaded_by` uuid | See SQL for exact constraints. |
| `project_approvals` | `title` text, `authority` text?, `kind` text, `status` text, `required` boolean, `document_version_id` uuid?, `submitted_at` timestamptz(6)?, `decision_at` timestamptz(6)?, `reviewed_by` uuid?, `remarks` text? | See SQL for exact constraints. |
| `document_requirements` | `title` text, `weight` numeric(18,6), `required` boolean, `status` text, `document_version_id` uuid?, `approval_id` uuid?, `accepted_by` uuid?, `exclusion_reason` text? | See SQL for exact constraints. |

## 04 · Workflow templates and execution

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `workflow_templates` | `name` text, `description` text?, `origin` text, `seed_code` text?, `archived_at` timestamptz(6)? | See SQL for exact constraints. |
| `workflow_versions` | `template_id` uuid, `version_no` integer, `status` text, `created_by` uuid, `published_by` uuid?, `published_at` timestamptz(6)? | Published content immutable; retired versions still valid for history. |
| `template_stages` | `workflow_version_id` uuid, `code` text, `title` text, `sort_order` integer, `weight` numeric(18,6), `mandatory` boolean | See SQL for exact constraints. |
| `template_stage_dependencies` | `workflow_version_id` uuid, `stage_id` uuid, `prerequisite_id` uuid | See SQL for exact constraints. |
| `template_tasks` | `workflow_version_id` uuid, `stage_id` uuid, `code` text, `title` text, `description` text?, `category` text, `weight` numeric(18,6), `mandatory` boolean, `requires_verification` boolean, `sort_order` integer | See SQL for exact constraints. |
| `template_task_dependencies` | `workflow_version_id` uuid, `task_id` uuid, `prerequisite_id` uuid | See SQL for exact constraints. |
| `template_gates` | `workflow_version_id` uuid, `stage_id` uuid, `gate_type` text, `title` text, `configuration` jsonb, `mandatory` boolean | See SQL for exact constraints. |
| `project_workflows` | `source_version_id` uuid?, `name` text, `instantiated_by` uuid, `change_version` integer | One project workflow; changes explicitly audited, not replaced by template edits. |
| `project_stages` | `workflow_id` uuid, `source_stage_id` uuid?, `code` text, `title` text, `sort_order` integer, `weight` numeric(18,6), `mandatory` boolean, `status` text, `planned_date` date?, `completed_at` timestamptz(6)?, `completed_by` uuid?, `exclusion_reason` text? | Stages are lifecycle milestones; no separate duplicated milestones table. |
| `stage_dependencies` | `stage_id` uuid, `prerequisite_id` uuid | See SQL for exact constraints. |
| `tasks` | `stage_id` uuid, `source_task_id` uuid?, `code` text, `title` text, `description` text?, `category` text, `assigned_to` uuid?, `status` text, `priority` text, `due_date` date?, `weight` numeric(18,6), `mandatory` boolean, `requires_verification` boolean, `verified_by` uuid?, `verified_at` timestamptz(6)?, `exclusion_reason` text?, `blocked_reason` text? | Project-specific checklist requirement/task; category INSTALLATION contributes to installation progress. |
| `task_dependencies` | `task_id` uuid, `prerequisite_id` uuid | See SQL for exact constraints. |
| `task_history` | `task_id` uuid, `old_status` text?, `new_status` text, `actor_id` uuid, `reason` text? | See SQL for exact constraints. |
| `stage_history` | `stage_id` uuid, `old_status` text?, `new_status` text, `actor_id` uuid, `reason` text? | See SQL for exact constraints. |
| `task_comments` | `task_id` uuid, `author_id` uuid, `body` text | See SQL for exact constraints. |
| `task_evidence` | `task_id` uuid, `document_version_id` uuid?, `photo_id` uuid?, `added_by` uuid | See SQL for exact constraints. |
| `stage_gates` | `stage_id` uuid, `source_gate_id` uuid?, `gate_type` text, `title` text, `configuration` jsonb, `mandatory` boolean | Evaluate current domain state at completion; cached pass does not authorize transition. |
| `gate_evaluations` | `gate_id` uuid, `outcome` text, `evaluated_by` uuid?, `evaluated_at` timestamptz(6), `evidence` jsonb, `reason` text? | Append-only evaluation/sign-off history. |

## 05 · Solar engineering and site inspections

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `equipment_catalog` | `category` text, `manufacturer` text, `model` text, `revision_no` integer, `specifications` jsonb, `archived_at` timestamptz(6)? | Versioned typed equipment library; project snapshot is authoritative. |
| `pv_module_specs` | `equipment_id` uuid, `rated_power_w` numeric(18,6), `voc_v` numeric(18,6), `isc_a` numeric(18,6), `vmp_v` numeric(18,6), `imp_a` numeric(18,6), `temperature_coefficients` jsonb | See SQL for exact constraints. |
| `inverter_specs` | `equipment_id` uuid, `rated_power_kw` numeric(18,6), `max_dc_voltage_v` numeric(18,6), `mppt_count` integer, `electrical_limits` jsonb | See SQL for exact constraints. |
| `battery_specs` | `equipment_id` uuid, `chemistry` text, `nominal_voltage_v` numeric(18,6), `capacity_kwh` numeric(18,6), `specifications` jsonb | See SQL for exact constraints. |
| `design_revisions` | `version_no` integer, `source` text, `status` text, `dc_capacity_kwp` numeric(18,6)?, `ac_capacity_kw` numeric(18,6)?, `mounting_type` text?, `grid_connection` jsonb, `notes` text?, `created_by` uuid, `approved_by` uuid?, `approved_at` timestamptz(6)?, `supersedes_id` uuid? | One current approved revision per project enforced by partial index; approval supersedes previous. |
| `project_equipment` | `design_revision_id` uuid, `equipment_id` uuid?, `equipment_type` text, `label` text, `quantity` numeric(18,6), `spec_snapshot` jsonb, `override_reason` text? | One row per physical configured inverter; other equipment can be grouped. |
| `mppt_inputs` | `design_revision_id` uuid, `inverter_equipment_id` uuid, `mppt_no` integer | See SQL for exact constraints. |
| `pv_strings` | `design_revision_id` uuid, `mppt_id` uuid, `module_equipment_id` uuid, `string_no` integer, `module_count` integer, `notes` text? | See SQL for exact constraints. |
| `cable_routes` | `design_revision_id` uuid, `site_id` uuid?, `source` text, `destination` text, `cable_type` text, `cross_section_mm2` numeric(18,6), `length_m` numeric(18,6), `notes` text? | See SQL for exact constraints. |
| `inspections` | `site_id` uuid, `inspection_type` text, `version_no` integer, `status` text, `inspected_by` uuid, `inspected_at` timestamptz(6)?, `reviewed_by` uuid?, `reviewed_at` timestamptz(6)?, `notes` text?, `supersedes_id` uuid? | See SQL for exact constraints. |
| `roof_inspections` | `inspection_id` uuid, `roof_type` text?, `condition` text?, `length_m` numeric(18,6)?, `width_m` numeric(18,6)?, `usable_area_m2` numeric(18,6)?, `tilt_deg` numeric(18,6)?, `orientation_deg` numeric(18,6)?, `shading` text?, `access_safety` text?, `structural_suitability` text?, `obstacles` jsonb, `extra` jsonb | See SQL for exact constraints. |
| `electrical_inspections` | `inspection_id` uuid, `mdb_details` jsonb, `meter_db_details` jsonb, `breaker_rating_a` numeric(18,6)?, `breaker_poles` integer?, `spare_capacity_a` numeric(18,6)?, `earthing` text?, `solar_db_location` text?, `inverter_location` text?, `infrastructure` jsonb, `cable_route_notes` text? | See SQL for exact constraints. |
| `inspection_evidence` | `inspection_id` uuid, `document_version_id` uuid?, `photo_id` uuid? | See SQL for exact constraints. |

## 06 · Materials, procurement and inventory

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `materials` | `code` text, `name` text, `category` text, `manufacturer` text?, `model` text?, `unit` text, `specifications` jsonb, `active` boolean, `equipment_id` uuid? | See SQL for exact constraints. |
| `suppliers` | `name` text, `email` text?, `phone` text?, `address` text?, `active` boolean | See SQL for exact constraints. |
| `boq_revisions` | `version_no` integer, `design_revision_id` uuid?, `status` text, `created_by` uuid, `approved_by` uuid?, `approved_at` timestamptz(6)? | Approved revision immutable; preserve stable BOQ lines as identity across revisions. |
| `boq_lines` | `code` text, `material_id` uuid, `description` text? | Stable BOQ identity; does not change material once referenced. |
| `boq_items` | `boq_revision_id` uuid, `boq_line_id` uuid, `required_qty` numeric(18,6), `approved_qty` numeric(18,6)?, `unit_cost` numeric(18,4)? | See SQL for exact constraints. |
| `stock_locations` | `name` text, `scope` text, `site_id` uuid?, `address` text?, `active` boolean; `project_id` (optional project scope) | Warehouse/site stock. Exclusive location may only serve its owning project until explicitly transferred. |
| `stock_positions` | `location_id` uuid, `material_id` uuid, `on_hand_qty` numeric(18,6), `reserved_qty` numeric(18,6) | Transactional projection; not a manual stock-edit API. |
| `purchase_orders` | `supplier_id` uuid, `reference` text, `currency` text, `status` text, `ordered_at` timestamptz(6)?, `created_by` uuid | See SQL for exact constraints. |
| `purchase_order_items` | `purchase_order_id` uuid, `material_id` uuid, `boq_line_id` uuid?, `ordered_qty` numeric(18,6), `unit_cost` numeric(18,4)?, `line_no` integer; `project_id` (optional project scope) | See SQL for exact constraints. |
| `goods_receipts` | `purchase_order_id` uuid?, `reference` text, `supplier_delivery_reference` text?, `received_at` timestamptz(6)?, `status` text, `created_by` uuid | Support opening stock/other receipt only through authorized inventory commands with provenance. |
| `goods_receipt_items` | `receipt_id` uuid, `purchase_order_item_id` uuid?, `material_id` uuid, `location_id` uuid, `quantity` numeric(18,6) | See SQL for exact constraints. |
| `stock_reservations` | `location_id` uuid, `material_id` uuid, `boq_line_id` uuid?, `original_qty` numeric(18,6), `reserved_by` uuid, `status` text | See SQL for exact constraints. |
| `reservation_events` | `reservation_id` uuid, `event_type` text, `quantity` numeric(18,6), `actor_id` uuid, `reason` text? | Append-only; initial RESERVE event equals original_qty; service validates remaining quantity. |
| `material_issues` | `reference` text, `source_location_id` uuid, `destination_location_id` uuid, `status` text, `issued_by` uuid?, `issued_at` timestamptz(6)? | See SQL for exact constraints. |
| `material_issue_items` | `issue_id` uuid, `material_id` uuid, `boq_line_id` uuid?, `reservation_id` uuid?, `quantity` numeric(18,6) | See SQL for exact constraints. |
| `stock_movements` | `reference` text, `kind` text, `posted_by` uuid, `posted_at` timestamptz(6), `reason` text?, `idempotency_key` text, `reverses_id` uuid?; `project_id` (optional project scope) | Posted header is append-only. One full reversal maximum per original; no partial reversal in initial design. |
| `stock_movement_lines` | `movement_id` uuid, `material_id` uuid, `from_location_id` uuid?, `to_location_id` uuid?, `quantity` numeric(18,6), `boq_line_id` uuid?, `receipt_item_id` uuid?, `issue_item_id` uuid?; `project_id` (optional project scope) | Service checks direction by kind, matches header project/line/source record and ownership; original postings unique via partial indexes. |

## 07 · Daily reports and issues

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `daily_reports` | `reference` text, `report_date` date, `author_id` uuid, `status` text, `summary` text?, `revision_no` integer, `supersedes_id` uuid?, `reviewed_by` uuid?, `reviewed_at` timestamptz(6)? | See SQL for exact constraints. |
| `report_sites` | `report_id` uuid, `site_id` uuid, `visited_at` timestamptz(6)? | See SQL for exact constraints. |
| `report_workforce` | `report_id` uuid, `member_id` uuid?, `worker_name` text, `role` text?, `hours` numeric(18,6)?, `contractor` text? | See SQL for exact constraints. |
| `report_activities` | `report_id` uuid, `site_id` uuid?, `task_id` uuid?, `description` text, `duration_hours` numeric(18,6)? | See SQL for exact constraints. |
| `report_material_usage` | `report_id` uuid, `material_id` uuid, `quantity` numeric(18,6), `movement_line_id` uuid?, `remarks` text? | Observation only; referenced posted movement must be same project/material, validated by service. |
| `report_photos` | `report_id` uuid, `photo_id` uuid | See SQL for exact constraints. |
| `report_history` | `report_id` uuid, `old_status` text?, `new_status` text, `actor_id` uuid, `reason` text? | See SQL for exact constraints. |
| `project_issues` | `report_id` uuid?, `task_id` uuid?, `title` text, `description` text, `severity` text, `status` text, `assigned_to` uuid?, `resolution` text?, `accepted_by` uuid?, `resolved_at` timestamptz(6)? | See SQL for exact constraints. |

## 08 · Testing and handover

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `test_templates` | `name` text, `version_no` integer, `status` text, `published_by` uuid?, `published_at` timestamptz(6)? | See SQL for exact constraints. |
| `test_template_items` | `template_id` uuid, `code` text, `title` text, `required` boolean, `value_kind` text, `unit` text?, `acceptance_criteria` jsonb, `standard_reference` text? | See SQL for exact constraints. |
| `test_packages` | `design_revision_id` uuid?, `template_id` uuid?, `reference` text, `status` text, `reviewed_by` uuid?, `reviewed_at` timestamptz(6)? | See SQL for exact constraints. |
| `test_requirements` | `package_id` uuid, `source_item_id` uuid?, `design_revision_id` uuid?, `equipment_id` uuid?, `string_id` uuid?, `code` text, `title` text, `required` boolean, `value_kind` text, `unit` text?, `criteria_snapshot` jsonb, `standard_reference` text? | Snapshot of expected tests; optional typed target links must match the package design revision. |
| `test_records` | `requirement_id` uuid, `attempt_no` integer, `tested_by` uuid, `tested_at` timestamptz(6), `instrument` text?, `numeric_value` numeric(18,6)?, `text_value` text?, `boolean_value` boolean?, `unit` text?, `result` text, `remarks` text?, `reviewed_by` uuid?, `reviewed_at` timestamptz(6)?, `acceptance_snapshot` jsonb | Keep failed attempts; service validates value kind, criteria and authorized review. |
| `test_evidence` | `test_record_id` uuid, `document_version_id` uuid?, `photo_id` uuid? | See SQL for exact constraints. |
| `handover_records` | `reference` text, `version_no` integer, `status` text, `handover_date` date?, `client_name` text?, `approved_by` uuid?, `approved_at` timestamptz(6)?, `supersedes_id` uuid? | See SQL for exact constraints. |
| `handover_items` | `handover_id` uuid, `title` text, `required` boolean, `status` text, `document_version_id` uuid?, `photo_id` uuid?, `approved_by` uuid?, `remarks` text? | See SQL for exact constraints. |

## 09 · Governance and future integration foundations

| Table | Domain columns (SQL type; ? nullable) | Notes |
|---|---|---|
| `audit_logs` | `actor_id` uuid?, `action` text, `entity_type` text, `entity_id` uuid?, `before_data` jsonb?, `after_data` jsonb?, `reason` text?, `request_id` text?; `project_id` (optional project scope) | Append-only; redact credentials and sensitive file URLs. Entity reference is descriptive, not access authority. |
| `notifications` | `recipient_id` uuid, `kind` text, `title` text, `body` text, `read_at` timestamptz(6)?; `project_id` (optional project scope) | See SQL for exact constraints. |
| `integration_project_links` | `provider` text, `external_project_id` text, `status` text | Future integration seam, no integration worker yet. |
| `integration_imports` | `link_id` uuid, `external_revision_id` text, `payload_checksum` text, `status` text, `design_revision_id` uuid?, `error_summary` text? | Future Solar Designer import reconciliation and deduplication. |
| `idempotency_requests` | `actor_id` uuid, `operation` text, `request_key` text, `request_hash` text, `response_ref` uuid?, `status` text | General retry safety and future offline mutation keys. Store minimal response reference. |
