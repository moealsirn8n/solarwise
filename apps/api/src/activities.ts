import {Controller,Get,Post,Patch,Req,Res,Body,Param,Query,BadRequestException,NotFoundException} from '@nestjs/common';
import type {Request,Response} from 'express';
import {z} from 'zod';
import {randomUUID,createHash} from 'node:crypto';
import {run,wrap,Ctx} from './company';
import {parse,uuid,one,etag,permitted,audit} from './db';
import {decodeFile,MAX_FILE_BYTES,safeFileName} from './library-rules';
import {putPrivate,readPrivate} from './storage';
import {recordInstallation} from './design-integration';
import {createSiteTask} from './site-operations';
import {createMaterialRequest} from './inventory';
import {siteComponentOptions,nextDay} from './daily-activity-rules';
const id=(s:string)=>parse(uuid,s);
const rows=async(x:Ctx,q:string,p:any[]=[]) => (await x.c.query(q,p)).rows;
const row=async(x:Ctx,q:string,p:any[]=[])=>one(await rows(x,q,p));
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{try{nextDay(s);return true;}catch{return false;}},'Invalid date');
const fields=z.object({activityDate:date,activityTime:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),title:z.string().trim().min(1).max(120),category:z.enum(['Installation','Site visit','Procurement','Meeting','Maintenance','Other']),description:z.string().max(4000),siteId:uuid.nullable()}).strict();
const file=z.object({name:z.string().min(1).max(200),mime:z.enum(['application/pdf','image/png','image/jpeg']),base64:z.string().max(Math.ceil(MAX_FILE_BYTES/3)*4),kind:z.enum(['PHOTO','DOCUMENT','CARD_IMAGE','DATASHEET'])}).strict();
const access=`p.archived_at IS NULL AND ($1::boolean OR EXISTS(SELECT 1 FROM project_members pm WHERE pm.project_id=p.id AND pm.member_id=$2 AND pm.active))`;
const scope=(x:Ctx)=>[x.a.codes.includes('project.read_all'),x.a.id];
async function site(x:Ctx,s:string|null,write=false){if(!s)return null;permitted(x.a.codes.includes('project.read'));return row(x,`SELECT s.project_id FROM project_sites s JOIN projects p ON p.id=s.project_id WHERE ${access} AND s.id=$3 AND (NOT $4::boolean OR p.status IN ('DRAFT','ACTIVE','ON_HOLD'))`,[...scope(x),s,write]);}
async function activity(x:Ctx,i:string){const r=await row(x,'SELECT * FROM activity_entries WHERE id=$1',[id(i)]);await site(x,r.site_id);return r;}
function writable(x:Ctx,r:any){permitted(r.author_id===x.a.id||x.a.codes.includes('report.review'));}
async function log(x:Ctx,action:string,r:any,old:any=null){await audit(x.c,x.a,action,'activity',r.id,old,r,undefined,(x.req as any).requestId);}
const activityRows=`SELECT a.*,a.activity_date::text activity_date FROM (SELECT a.id,a.company_id,a.project_id,a.site_id,a.author_id,a.activity_date,a.activity_time,a.title,a.category,a.description,a.archived_at,a.row_version,a.created_at,a.updated_at,s.name site_name,p.name project_name,m.display_name author_name,false legacy,NULL::uuid report_id FROM activity_entries a LEFT JOIN project_sites s ON s.id=a.site_id LEFT JOIN projects p ON p.id=a.project_id JOIN company_members m ON m.id=a.author_id WHERE (a.site_id IS NULL OR ($3::boolean AND ${access})) UNION ALL SELECT a.id,a.company_id,a.project_id,a.site_id,r.author_id,r.report_date,NULL::time,left(a.description,120),'Project report',a.description,NULL::timestamptz,r.row_version,a.created_at,r.updated_at,s.name,p.name,m.display_name,true,r.id FROM report_activities a JOIN daily_reports r ON r.company_id=a.company_id AND r.id=a.report_id JOIN projects p ON p.id=a.project_id LEFT JOIN project_sites s ON s.id=a.site_id JOIN company_members m ON m.id=r.author_id WHERE $3::boolean AND ${access}) a`;

async function activityDetail(x:Ctx,project:string|null,entry:string){
 return wrap(await row(x,`${activityRows} WHERE a.id=$4 AND a.project_id IS NOT DISTINCT FROM $5::uuid`,
  [...scope(x),x.a.codes.includes('project.read'),id(entry),project]));
}

@Controller('projects/:p') export class FieldRecordsController {
 @Get('activities/:i') dailyActivity(@Req() req:Request,@Param('p') p:string,@Param('i') i:string){
  return run(req,'report.read',x=>activityDetail(x,p,i));
 }
 @Get('observations/:n') observation(@Req() req:Request,@Param('p') p:string,@Param('n') n:string){
  return run(req,'engineering.read',async x=>{
   if(!/^[1-9][0-9]{0,18}$/.test(n)||BigInt(n)>9223372036854775807n)throw new NotFoundException();
   const r=await row(x,`SELECT e.event_no,e.component_id,e.component_kind,e.status,e.notes,
    e.observed_date::text observed_date,m.display_name recorded_by_name,e.design_revision_id,d.version_no,
    CASE WHEN $3::boolean THEN e.activity_id END activity_id
    FROM installation_events e JOIN company_members m ON m.id=e.recorded_by AND m.company_id=e.company_id
    JOIN design_revisions d ON d.company_id=e.company_id AND d.project_id=e.project_id AND d.id=e.design_revision_id
    WHERE e.project_id=$1 AND e.event_no=$2::bigint`,[p,n,x.a.codes.includes('report.read')]);
   return wrap(r);
  });
 }
 @Get('activities/:i/observations') linkedObservations(@Req() req:Request,@Param('p') p:string,@Param('i') i:string,@Query() raw:unknown){
  return run(req,'engineering.read',async x=>{
   permitted(x.a.codes.includes('report.read'));
   const {before}=parse(z.object({before:z.string().regex(/^[1-9][0-9]{0,18}$/).refine(s=>s.length<19||s<='9223372036854775807').optional()}).strict(),raw);
   const events=await rows(x,`SELECT event_no,component_kind,status FROM installation_events WHERE project_id=$1 AND activity_id=$2
    AND ($3::bigint IS NULL OR event_no<$3) ORDER BY event_no DESC LIMIT 51`,[p,id(i),before??null]);
   return {...wrap(events.slice(0,50)),page:{nextCursor:events.length>50?events[49].event_no:null}};
  });
 }
}
@Controller('activities') export class ActivitiesController {
 @Get('sites') sites(@Req() req:Request){return run(req,'report.read',async x=>wrap(x.a.codes.includes('project.read')?await rows(x,`SELECT s.id,s.name,p.name project_name,p.id project_id FROM project_sites s JOIN projects p ON p.id=s.project_id WHERE ${access} ORDER BY p.name,s.name`,scope(x)):[]));}
 @Get() list(@Req() req:Request,@Query() q:any){return run(req,'report.read',async x=>{const b=parse(z.object({projectId:uuid.optional(),siteId:uuid.optional(),from:date.optional(),to:date.optional(),limit:z.coerce.number().int().min(1).max(100).default(50),offset:z.coerce.number().int().min(0).max(1000000).default(0),archived:z.enum(['true','false']).optional()}).strict(),q);const result=await rows(x,`${activityRows} WHERE ($4::uuid IS NULL OR a.project_id=$4) AND ($5::uuid IS NULL OR a.site_id=$5) AND ($6::date IS NULL OR a.activity_date >= $6) AND ($7::date IS NULL OR a.activity_date <= $7) AND (a.archived_at IS NULL OR $8::boolean) ORDER BY a.activity_date DESC,a.activity_time DESC NULLS LAST,a.id LIMIT $9 OFFSET $10`,[...scope(x),x.a.codes.includes('project.read'),b.projectId??null,b.siteId??null,b.from??null,b.to??null,b.archived==='true',b.limit+1,b.offset]);return {...wrap(result.slice(0,b.limit)),page:{nextOffset:result.length>b.limit?b.offset+b.limit:null}};});}
 @Get('entry/:i') generalActivity(@Req() req:Request,@Param('i') i:string){return run(req,'report.read',x=>activityDetail(x,null,i));}
 @Get(':i/installation') installation(@Req() req:Request,@Param('i') i:string){return run(req,'report.read',async x=>{const a=await activity(x,i);if(!a.project_id||!x.a.codes.includes('engineering.read'))return wrap([]);return wrap(await rows(x,`SELECT d.version_no,e.design_revision_id,e.component_kind,e.status,count(*)::int AS component_count FROM installation_events e JOIN design_revisions d ON d.company_id=e.company_id AND d.project_id=e.project_id AND d.id=e.design_revision_id WHERE e.project_id=$1 AND e.activity_id=$2 GROUP BY d.version_no,e.design_revision_id,e.component_kind,e.status ORDER BY d.version_no DESC,e.component_kind,e.status`,[a.project_id,i]));});}
 @Get(':i/site-tasks') linkedTasks(@Req() req:Request,@Param('i') i:string){return run(req,'report.read',async x=>{const a=await activity(x,i);if(!a.project_id||!x.a.codes.includes('project.site.read'))return wrap([]);return wrap(await rows(x,`SELECT id,task_id,title,action,old_status,new_status,notes,created_at FROM site_task_events WHERE project_id=$1 AND site_id=$2 AND activity_id=$3 ORDER BY created_at DESC,id DESC LIMIT 100`,[a.project_id,a.site_id,a.id]));});}
 @Get('daily-options') dailyOptions(@Req() req:Request,@Query() raw:any){return run(req,'report.read',async x=>{const b=parse(z.object({siteId:uuid}).strict(),raw),s=await site(x,b.siteId,true);const p=s.project_id;const can=(...codes:string[])=>codes.every(c=>x.a.codes.includes(c));const d=can('engineering.read','report.write')?(await rows(x,`SELECT d.id,d.title,d.version_no,l.layout FROM design_revisions d JOIN design_layouts l ON l.company_id=d.company_id AND l.project_id=d.project_id AND l.design_revision_id=d.id WHERE d.project_id=$1 AND d.is_project_design AND d.archived_at IS NULL AND d.status IN ('PUBLISHED','APPROVED','SUPERSEDED')`,[p]))[0]:null;const states=d?await rows(x,'SELECT DISTINCT ON(component_id) component_id,status FROM installation_events WHERE project_id=$1 AND design_revision_id=$2 ORDER BY component_id,event_no DESC',[p,d.id]):[];return wrap({projectId:p,design:d?{id:d.id,title:d.title,versionNo:d.version_no,components:siteComponentOptions(d.layout,b.siteId,states)}:null,canTasks:can('task.assign','project.site.read','report.write'),canMaterials:can('inventory.issue','material.read','inventory.project_read','report.write')});});}
 @Get(':i/material-requests') linkedMaterials(@Req() req:Request,@Param('i') i:string){return run(req,'report.read',async x=>{const a=await activity(x,i);if(!a.project_id||!x.a.codes.includes('inventory.project_read'))return wrap([]);return wrap(await rows(x,`SELECT r.id,r.requested_qty,r.needed_by::text needed_by,r.notes,m.name material_name,m.unit FROM material_requests r JOIN materials m ON m.company_id=r.company_id AND m.id=r.material_id WHERE r.project_id=$1 AND r.site_id=$2 AND r.activity_id=$3 ORDER BY r.created_at,r.id`,[a.project_id,a.site_id,a.id]));});}
 @Post('daily') daily(@Req() req:Request,@Body() raw:any){return run(req,'report.write',async x=>{permitted(x.a.codes.includes('report.read'));const b=parse(z.object({activity:fields.extend({siteId:uuid}),installation:z.object({revisionId:uuid,observations:z.array(z.object({componentIds:z.array(uuid).min(1).max(1500),status:z.enum(['NOT_STARTED','IN_PROGRESS','INSTALLED'])}).strict()).min(1).max(3)}).strict().optional(),tasks:z.array(z.string().trim().min(1).max(120)).max(20).default([]),materials:z.array(z.object({materialId:uuid,quantity:z.string().max(20),neededBy:date.optional(),notes:z.string().max(1000).optional()}).strict()).max(20).default([])}).strict(),raw);const a=b.activity,s=await site(x,a.siteId,true),p=s.project_id;
 if(b.tasks.length)permitted(x.a.codes.includes('task.assign')&&x.a.codes.includes('project.site.read'));if(b.materials.length)permitted(x.a.codes.includes('inventory.issue')&&x.a.codes.includes('material.read')&&x.a.codes.includes('inventory.project_read'));if(b.installation){permitted(x.a.codes.includes('engineering.read'));const ids=b.installation.observations.flatMap(o=>o.componentIds);if(ids.length>1500||new Set(ids).size!==ids.length)throw new BadRequestException('Choose each component only once (maximum 1500).');}
 if(new Set(b.materials.map(m=>m.materialId)).size!==b.materials.length)throw new BadRequestException('Combine quantities for each material into one request.');
 const r=await row(x,'INSERT INTO activity_entries(company_id,project_id,site_id,author_id,activity_date,activity_time,title,category,description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',[x.a.company_id,p,a.siteId,x.a.id,a.activityDate,a.activityTime,a.title,a.category,a.description]);await log(x,'activity.create',r);
 if(b.installation)for(const o of b.installation.observations)await recordInstallation(x,p,b.installation.revisionId,{...o,observedDate:a.activityDate,notes:'Daily site activity',activityId:r.id});
 for(const title of b.tasks)await createSiteTask(x,p,{siteId:a.siteId,title,description:'',priority:'NORMAL',dueDate:nextDay(a.activityDate),assignedTo:null},r.id);
 for(const m of b.materials)await createMaterialRequest(x,p,{...m,siteId:a.siteId},r.id);
 return wrap(r);});}
 @Post() create(@Req() req:Request,@Body() raw:any){return run(req,'report.write',async x=>{const b=parse(fields,raw),s=await site(x,b.siteId,true);const r=await row(x,'INSERT INTO activity_entries(company_id,project_id,site_id,author_id,activity_date,activity_time,title,category,description) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',[x.a.company_id,s?.project_id??null,b.siteId,x.a.id,b.activityDate,b.activityTime,b.title,b.category,b.description]);await log(x,'activity.create',r);return wrap(r);});}
 @Patch(':i') edit(@Req() req:Request,@Param('i') i:string,@Body() raw:any){return run(req,'report.write',async x=>{const old=await activity(x,i);writable(x,old);await site(x,old.site_id,true);etag(req,old);if(old.archived_at)throw new BadRequestException('Restore activity first');const b=parse(fields,raw),s=await site(x,b.siteId,true);if(b.siteId!==old.site_id&&((await rows(x,'SELECT 1 FROM installation_events WHERE activity_id=$1 LIMIT 1',[i])).length||(await rows(x,'SELECT 1 FROM site_task_events WHERE activity_id=$1 LIMIT 1',[i])).length||(await rows(x,'SELECT 1 FROM material_requests WHERE activity_id=$1 LIMIT 1',[i])).length))throw new BadRequestException('This activity is linked to installation history or site task history or material requests. Its site cannot be changed; create a separate activity instead.');const r=await row(x,'UPDATE activity_entries SET project_id=$2,site_id=$3,activity_date=$4,activity_time=$5,title=$6,category=$7,description=$8,row_version=row_version+1,updated_at=now() WHERE id=$1 RETURNING *',[i,s?.project_id??null,b.siteId,b.activityDate,b.activityTime,b.title,b.category,b.description]);await log(x,'activity.edit',r,old);return wrap(r);});}
 @Post(':i/:state') archive(@Req() req:Request,@Param('i') i:string,@Param('state') state:string){return run(req,'report.write',async x=>{if(!['archive','restore'].includes(state))throw new NotFoundException();const old=await activity(x,i);writable(x,old);await site(x,old.site_id,true);etag(req,old);const r=await row(x,'UPDATE activity_entries SET archived_at=CASE WHEN $2::boolean THEN now() ELSE NULL END,row_version=row_version+1,updated_at=now() WHERE id=$1 RETURNING *',[i,state==='archive']);await log(x,'activity.'+state,r,old);return wrap(r);});}
}
async function owner(x:Ctx,type:string,i:string,write=false){if(type==='activity'){permitted(x.a.codes.includes(write?'report.write':'report.read'));const a=await activity(x,i);if(write){writable(x,a);await site(x,a.site_id,true);if(a.archived_at)throw new BadRequestException('Restore activity first');}return a.project_id as string|null;}else if(type==='equipment'){permitted(x.a.codes.includes(write?'engineering.catalog.write':'engineering.catalog.read'));await row(x,'SELECT id FROM equipment_catalog WHERE id=$1',[id(i)]);}else throw new NotFoundException();}
async function workspaceFile(x:Ctx,t:string,i:string,f:string){
 const parentProject=await owner(x,t,i);
 const file=await row(x,`SELECT *,coalesce(activity_id,equipment_id) project_id FROM workspace_attachments
  WHERE id=$1 AND ${t==='activity'?'activity_id':'equipment_id'}=$2 AND archived_at IS NULL`,[id(f),i]);
 return {file,parentProject};
}
@Controller('workspace-files') export class WorkspaceFilesController {
 @Get(':type/:i') list(@Req() req:Request,@Param('type') t:string,@Param('i') i:string){return run(req,'file.read',async x=>{await owner(x,t,i);return wrap(await rows(x,`SELECT id,original_name,kind,content_type,byte_size FROM workspace_attachments WHERE ${t==='activity'?'activity_id':'equipment_id'}=$1 AND archived_at IS NULL ORDER BY created_at DESC LIMIT 100`,[i]));});}
 @Post(':type/:i') upload(@Req() req:Request,@Param('type') t:string,@Param('i') i:string,@Body() raw:any){return run(req,'file.upload',async x=>{await owner(x,t,i,true);const b=parse(file,raw);if(t==='activity'&&!['PHOTO','DOCUMENT'].includes(b.kind)||t==='equipment'&&!['PHOTO','CARD_IMAGE','DATASHEET','DOCUMENT'].includes(b.kind)||['PHOTO','CARD_IMAGE'].includes(b.kind)&&b.mime==='application/pdf'||b.kind==='DATASHEET'&&b.mime!=='application/pdf')throw new BadRequestException('Invalid attachment type');let bytes:Buffer;try{bytes=decodeFile(b.base64,b.mime);}catch(e){throw new BadRequestException((e as Error).message);}const f=randomUUID(),stored=await putPrivate(x.a.company_id,i,f,bytes,b.mime);if(b.kind==='CARD_IMAGE')await x.c.query("UPDATE workspace_attachments SET archived_at=now() WHERE equipment_id=$1 AND kind='CARD_IMAGE' AND archived_at IS NULL",[i]);const created=await row(x,'INSERT INTO workspace_attachments(id,company_id,activity_id,equipment_id,storage_key,storage_backend,content_type,byte_size,sha256,original_name,kind) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,original_name,kind',[f,x.a.company_id,t==='activity'?i:null,t==='equipment'?i:null,stored.key,stored.backend,b.mime,bytes.length,createHash('sha256').update(bytes).digest('hex'),safeFileName(b.name),b.kind]);await audit(x.c,x.a,'workspace_attachment.upload','workspace_attachment',created.id,null,created,undefined,(x.req as any).requestId);return wrap(created);});}
 @Post(':type/:i/:f/archive') remove(@Req() req:Request,@Param('type') t:string,@Param('i') i:string,@Param('f') f:string){return run(req,'file.upload',async x=>{await owner(x,t,i,true);const r=await row(x,`UPDATE workspace_attachments SET archived_at=now() WHERE id=$1 AND ${t==='activity'?'activity_id':'equipment_id'}=$2 RETURNING id,kind,original_name`,[id(f),i]);await audit(x.c,x.a,'workspace_attachment.archive','workspace_attachment',r.id,null,r,undefined,(x.req as any).requestId);return wrap(r);});}
 @Get(':type/:i/:f/metadata') metadata(@Req() req:Request,@Param('type') t:string,@Param('i') i:string,@Param('f') f:string){
  return run(req,'file.read',async x=>{
   const {file,parentProject}=await workspaceFile(x,t,i,f);
   return wrap({original_name:file.original_name,content_type:file.content_type,byte_size:file.byte_size,kind:file.kind,project_id:parentProject??null});
  });
 }
 @Get(':type/:i/:f') async get(@Req() req:Request,@Res() res:Response,@Param('type') t:string,@Param('i') i:string,@Param('f') f:string){const {file:m}=await run(req,'file.read',x=>workspaceFile(x,t,i,f));const bytes=await readPrivate(m);res.setHeader('Content-Type',m.content_type);res.setHeader('Content-Disposition',`inline; filename="${safeFileName(m.original_name)}"`);res.setHeader('Content-Security-Policy',"sandbox; default-src 'none'");res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','private, no-store');res.send(bytes);}
}
