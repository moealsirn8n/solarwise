// Read-only catalog audit, with the actual configured application role connections.
import dotenv from 'dotenv';
import pg from 'pg';
import {readdirSync} from 'node:fs';
dotenv.config();
const runtime=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
const auth=new pg.Pool({connectionString:process.env.AUTH_DATABASE_URL,max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
const requiredMigrations=readdirSync(new URL('../database/migrations/',import.meta.url)).filter(f=>/^\d{3}_.+\.sql$/.test(f)).sort().map(f=>f.slice(0,-4));
const probes=['activity_entries','workspace_attachments','design_designations','installation_events','site_tasks','site_task_events','commissioning_assets','single_line_diagrams'];
const authTables=['users','companies','company_members','roles','role_permissions','permissions','membership_invites','auth_sessions','auth_rate_limits','audit_logs'];
const errors=[];
async function audit(){
 if(!process.env.DATABASE_URL||!process.env.AUTH_DATABASE_URL)throw Error('Configure DATABASE_URL and AUTH_DATABASE_URL first');
 for(const [name,pool,bypass] of [['sw_runtime',runtime,false],['sw_auth',auth,true]]){
  const {rows:[r]}=await pool.query(`SELECT current_user AS name, current_database() AS db, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb, rolinherit, rolreplication, rolcanlogin FROM pg_roles WHERE rolname=current_user`);
  if(r.name!==name||r.db!=='solarwise'||r.rolsuper||r.rolbypassrls!==bypass||r.rolcreaterole||r.rolcreatedb||r.rolinherit||r.rolreplication||!r.rolcanlogin)errors.push('Unexpected role privileges: '+name);
  const {rows:memberships}=await pool.query(`SELECT parent.rolname FROM pg_auth_members m JOIN pg_roles parent ON parent.oid=m.roleid JOIN pg_roles child ON child.oid=m.member WHERE child.rolname=current_user`);
  if(memberships.length)errors.push('Unexpected role memberships: '+name);
  const {rows:[p]}=await pool.query(`SELECT has_schema_privilege(current_user,'solarwise','CREATE') AS sw,has_schema_privilege(current_user,'public','CREATE') AS pub`);
  if(p.sw||p.pub)errors.push('Unexpected schema CREATE privilege: '+name);
 }
 const {rows:tables}=await runtime.query(`SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity,pg_get_userbyid(c.relowner) AS owner, EXISTS(SELECT 1 FROM pg_attribute a WHERE a.attrelid=c.oid AND a.attname='company_id' AND a.attnum>0 AND NOT a.attisdropped) AS tenant, EXISTS(SELECT 1 FROM pg_policy p WHERE p.polrelid=c.oid) AS policy,has_table_privilege('sw_runtime',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') AS runtime_access,has_any_column_privilege('sw_runtime',c.oid,'SELECT,INSERT,UPDATE,REFERENCES') AS runtime_column,has_table_privilege('sw_auth',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') AS auth_access,has_any_column_privilege('sw_auth',c.oid,'SELECT,INSERT,UPDATE,REFERENCES') AS auth_column FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='solarwise' AND c.relkind IN ('r','p') ORDER BY c.relname`);
 for(const t of tables){
  if((t.tenant||t.relname==='companies')&&(t.runtime_access||t.runtime_column)&&(!t.relrowsecurity||!t.relforcerowsecurity||!t.policy))errors.push('Missing forced tenant policy: '+t.relname);
  if(['sw_runtime','sw_auth'].includes(t.owner))errors.push('Application role owns table: '+t.relname);
  if((t.auth_access||t.auth_column)&&!authTables.includes(t.relname))errors.push('Unexpected auth table privilege: '+t.relname);
  if(['users','auth_sessions','auth_rate_limits'].includes(t.relname)&&(t.runtime_access||t.runtime_column))errors.push('Runtime can access auth-only table: '+t.relname);
 }
 for(const name of probes){if(!tables.some(t=>t.relname===name))errors.push('Missing table: '+name);else await runtime.query(`SELECT company_id FROM solarwise.${name} LIMIT 0`).catch(()=>errors.push('Runtime read probe failed: '+name));}
 const {rows:serial}=await runtime.query("SELECT is_nullable FROM information_schema.columns WHERE table_schema='solarwise' AND table_name='commissioning_assets' AND column_name='serial_number'");
 if(serial[0]?.is_nullable!=='YES')errors.push('Migration 021 missing: optional commissioning serial');
 const {rows:location}=await runtime.query("SELECT is_nullable FROM information_schema.columns WHERE table_schema='solarwise' AND table_name='project_sites' AND column_name='google_maps_url'");
 if(location[0]?.is_nullable!=='YES')errors.push('Migration 022 missing: site Google Maps link');
 const {rows:[siteDelete]}=await runtime.query("SELECT has_table_privilege(current_user,'solarwise.project_sites','DELETE') AS allowed, EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='solarwise.project_sites'::regclass AND tgname='guard_site_deletion' AND tgenabled IN ('O','A') AND NOT tgisinternal) AS guard");
 if(!siteDelete.allowed||!siteDelete.guard)errors.push('Migration 023 missing: guarded site deletion');
 const {rows:[equipmentDelete]}=await runtime.query("SELECT has_table_privilege(current_user,'solarwise.equipment_catalog','DELETE') AS allowed, EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='solarwise.equipment_catalog'::regclass AND tgname='guard_equipment_deletion' AND tgenabled IN ('O','A') AND NOT tgisinternal) AS guard");
 if(!equipmentDelete.allowed||!equipmentDelete.guard)errors.push('Migration 024 missing: guarded equipment deletion');
 const {rows:[draftDelete]}=await runtime.query("SELECT has_table_privilege(current_user,'solarwise.design_revisions','DELETE') AS allowed, has_table_privilege(current_user,'solarwise.design_layouts','DELETE') AS layout_allowed, EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='solarwise.design_revisions'::regclass AND tgname='guard_draft_deletion' AND tgenabled IN ('O','A') AND NOT tgisinternal) AS guard");
 if(!draftDelete.allowed||!draftDelete.layout_allowed||!draftDelete.guard)errors.push('Migration 025 missing: guarded draft deletion');
 const {rows:dailyLink}=await runtime.query("SELECT 1 FROM pg_constraint WHERE conrelid='solarwise.material_requests'::regclass AND conname='fk_material_activity_site' AND contype='f' AND convalidated");
 if(!dailyLink.length)errors.push('Migration 026 missing: material activity link');
 const {rows:scheduleColumns}=await runtime.query("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='solarwise' AND table_name IN ('tasks','site_tasks') AND column_name IN ('planned_start_date','schedule_milestone','schedule_note')");
 if(scheduleColumns.length!==6)errors.push('Migration 027 missing: task scheduling fields');
 const {rows:[sld]}=await runtime.query("SELECT has_table_privilege(current_user,'solarwise.single_line_diagrams','INSERT') AS can_insert,has_table_privilege(current_user,'solarwise.single_line_diagrams','UPDATE,DELETE,TRUNCATE') AS can_change");
 if(!sld.can_insert||sld.can_change)errors.push('Migration 028 missing: append-only SLD privileges');
 // Migration metadata is intentionally not granted to application roles. Verify using an optional admin command separately.
 console.log('Audited '+tables.length+' tables and two application roles.');
 console.log('Expected migration files: '+requiredMigrations.length+' (verify applied versions using the administrator command in INSTALLATION.md).');
 if(errors.length){for(const e of errors)console.error(e);throw Error('Database security audit failed');}
 console.log('Database catalog security audit passed; behavioral isolation tests are still required.');
}
try{await audit();}catch(e){console.error(e.code?`Database audit failed (${e.code})`:e.message);process.exitCode=1;}finally{await Promise.all([runtime.end(),auth.end()]);}
