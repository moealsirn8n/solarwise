BEGIN;
SET LOCAL search_path=solarwise,public;
-- Coordinates pre-exist; no old sites are modified. Existing RLS and permissions apply.
ALTER TABLE project_sites ADD COLUMN google_maps_url text;
ALTER TABLE project_sites ADD CONSTRAINT ck_project_sites_google_maps_url_length CHECK (char_length(google_maps_url) BETWEEN 1 AND 2048);
INSERT INTO schema_migrations(version) VALUES ('022_site_map_links');
COMMIT;
