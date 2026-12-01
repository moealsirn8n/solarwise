BEGIN;
SET LOCAL search_path=solarwise,public;
GRANT SELECT,INSERT ON materials,suppliers,stock_locations,boq_lines,boq_items,purchase_order_items,goods_receipt_items,material_issue_items,stock_movements,stock_movement_lines,reservation_events TO sw_runtime;
GRANT SELECT,INSERT,UPDATE ON stock_positions,stock_reservations,boq_revisions,purchase_orders,goods_receipts,material_issues TO sw_runtime;
CREATE FUNCTION guard_boq_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM solarwise.boq_revisions WHERE company_id=NEW.company_id AND project_id=NEW.project_id AND id=NEW.boq_revision_id AND status='DRAFT') THEN RAISE EXCEPTION 'BOQ revision is not a draft' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER draft_boq_items BEFORE INSERT ON boq_items FOR EACH ROW EXECUTE FUNCTION guard_boq_insert();
CREATE INDEX ix_material_equipment_lookup ON materials(company_id,equipment_id) WHERE active;
INSERT INTO schema_migrations(version) VALUES ('007_inventory');
COMMIT;
