BEGIN;
SET LOCAL search_path=solarwise,public;
-- Preserve existing company UI modes; new companies default to direct procurement.
ALTER TABLE companies ADD COLUMN procurement_mode text NOT NULL DEFAULT 'BOTH' CHECK (procurement_mode IN ('DIRECT','WAREHOUSE','BOTH'));
ALTER TABLE companies ALTER COLUMN procurement_mode SET DEFAULT 'DIRECT';
GRANT UPDATE (procurement_mode) ON companies TO sw_runtime;
CREATE TABLE material_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), company_id uuid NOT NULL,
 project_id uuid NOT NULL, site_id uuid NOT NULL, material_id uuid NOT NULL,
 requested_qty numeric(18,6) NOT NULL CHECK(requested_qty>0), needed_by date, notes text,
 requested_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(company_id,id), UNIQUE(company_id,project_id,material_id,id),
 FOREIGN KEY(company_id,project_id,site_id) REFERENCES project_sites(company_id,project_id,id),
 FOREIGN KEY(company_id,material_id) REFERENCES materials(company_id,id),
 FOREIGN KEY(company_id,requested_by) REFERENCES company_members(company_id,id)
);
ALTER TABLE material_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE material_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY company_scope ON material_requests USING (company_id=solarwise.current_company_id()) WITH CHECK(company_id=solarwise.current_company_id());
GRANT SELECT,INSERT ON material_requests TO sw_runtime;
CREATE INDEX ix_material_requests_project ON material_requests(company_id,project_id,created_at);
ALTER TABLE purchase_order_items ADD COLUMN material_request_id uuid;
ALTER TABLE purchase_order_items ADD CONSTRAINT request_project_required CHECK(material_request_id IS NULL OR project_id IS NOT NULL);
ALTER TABLE purchase_order_items ADD CONSTRAINT request_line_match FOREIGN KEY(company_id,project_id,material_id,material_request_id) REFERENCES material_requests(company_id,project_id,material_id,id);
CREATE INDEX ix_purchase_request ON purchase_order_items(company_id,material_request_id);
ALTER TABLE stock_locations ADD COLUMN direct_delivery boolean NOT NULL DEFAULT false;
ALTER TABLE stock_locations ADD CONSTRAINT direct_site_required CHECK(NOT direct_delivery OR (scope='PROJECT' AND site_id IS NOT NULL));
CREATE UNIQUE INDEX uq_direct_site ON stock_locations(company_id,project_id,site_id) WHERE direct_delivery;
INSERT INTO schema_migrations(version) VALUES ('008_direct_procurement');
COMMIT;
