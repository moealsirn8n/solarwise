import {Controller,Get,Post,Req,Query,Body,NotFoundException,HttpCode} from '@nestjs/common';
import type {Request} from 'express';
import {z} from 'zod';
import {run,wrap,type Ctx} from './company';
import {parse} from './db';
import {context,reqCte} from './dashboard';
import {reminderReasonSql,reminderKeySql} from './workspace-rules';
const searchSchema=z.object({q:z.string().trim().min(2).max(160),offset:z.coerce.number().int().min(0).max(1000000).default(0),limit:z.coerce.number().int().min(1).max(100).default(25)}).strict();
@Controller('workspace') export class WorkspaceController{
 @Get('search') search(@Req() req:Request,@Query() q:any){return run(req,'project.read',async x=>{
  const b=parse(searchSchema,q),c=context(x,{}),term=c.arg(b.q),lim=c.arg(b.limit+1),off=c.arg(b.offset);
  const sources=[`SELECT p.id,p.id project_id,p.reference,p.name project_name,'PROJECT'::text kind,p.name title,p.status detail,'Overview'::text destination FROM scoped p`,
  `SELECT r.id,r.project_id,r.reference,r.project_name,r.kind,r.title,r.status,r.destination FROM queue r`];
  if(c.can('project.site.read'))sources.push(`SELECT s.id,p.id,p.reference,p.name,'SITE',s.name,concat_ws(' · ',s.area,s.address),'Sites' FROM scoped p JOIN project_sites s ON s.company_id=p.company_id AND s.project_id=p.id`);
  if(c.can('engineering.read'))sources.push(`SELECT e.id,p.id,p.reference,p.name,'EQUIPMENT',concat_ws(' ',e.spec_snapshot->>'manufacturer',e.spec_snapshot->>'model',e.label),e.equipment_type,'Engineering' FROM scoped p JOIN project_equipment e ON e.company_id=p.company_id AND e.project_id=p.id AND e.design_revision_id=p.design_id`);
  if(c.can('document.read'))sources.push(`SELECT d.id,p.id,p.reference,p.name,'DOCUMENT',d.title,d.category,'Project Library' FROM scoped p JOIN documents d ON d.company_id=p.company_id AND d.project_id=p.id WHERE d.archived_at IS NULL`);
  if(c.can('report.read'))sources.push(`SELECT r.id,p.id,p.reference,p.name,'REPORT',r.reference,r.summary,'Daily Activities' FROM scoped p JOIN daily_reports r ON r.company_id=p.company_id AND r.project_id=p.id`);
  const r=await x.c.query(`${reqCte(c)}, matches AS (${sources.join(' UNION ALL ')}) SELECT * FROM matches WHERE strpos(lower(concat_ws(' ',title,reference,project_name,detail)),lower(${term}))>0 ORDER BY CASE WHEN kind='PROJECT' THEN 0 ELSE 1 END,lower(title),kind,id LIMIT ${lim} OFFSET ${off}`,c.params);
  return {...wrap(r.rows.slice(0,b.limit)),page:{nextOffset:r.rows.length>b.limit?b.offset+b.limit:null,limit:b.limit}};
 });}
 @Get('email-preference') preference(@Req() req:Request){return run(req,'notification.read',async x=>{const q=await x.c.query('SELECT enabled FROM email_reminder_preferences WHERE company_id=$1 AND recipient_id=$2',[x.a.company_id,x.a.id]);return wrap({enabled:q.rows[0]?.enabled??false});});}
 @Post('email-preference') @HttpCode(200) setPreference(@Req() req:Request,@Body() raw:any){return run(req,'notification.read',async x=>{const b=parse(z.object({enabled:z.boolean()}).strict(),raw);await x.c.query('INSERT INTO email_reminder_preferences(company_id,recipient_id,enabled) VALUES($1,$2,$3) ON CONFLICT(company_id,recipient_id) DO UPDATE SET enabled=EXCLUDED.enabled,updated_at=now()',[x.a.company_id,x.a.id,b.enabled]);return wrap(b);});}
 @Get('reminders') reminders(@Req() req:Request,@Query() q:any){return run(req,'notification.read',async x=>{
  const b=parse(z.object({offset:z.coerce.number().int().min(0).max(1000000).default(0),limit:z.coerce.number().int().min(1).max(100).default(25),unread:z.enum(['true','false']).default('true')}).strict(),q);
  const c=reminderContext(x),condition=b.unread==='true'?'NOT "read"':'true';
  const count=await x.c.query(`${c.sql} SELECT count(*) FILTER(WHERE NOT "read")::int unread_count,count(*) FILTER(WHERE ${condition})::int total FROM inbox`,c.params);
  const limit=c.arg(b.limit),offset=c.arg(b.offset);
  const rows=await x.c.query(`${c.sql} SELECT * FROM inbox WHERE ${condition} ORDER BY overdue DESC,CASE priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 ELSE 2 END,due_date NULLS LAST,kind,id LIMIT ${limit} OFFSET ${offset}`,c.params);
  const {unread_count,total}=count.rows[0];return {...wrap(rows.rows),unreadCount:unread_count,page:{limit:b.limit,nextOffset:total>b.offset+b.limit?b.offset+b.limit:null}};
 });}
 @Post('reminders/read') @HttpCode(200) read(@Req() req:Request,@Body() raw:any){return run(req,'notification.read',async x=>{
  const b=parse(z.object({key:z.string().regex(/^[a-f0-9]{64}$/)}).strict(),raw);const c=reminderContext(x),key=c.arg(b.key);if(!(await x.c.query(`${c.sql} SELECT 1 FROM inbox WHERE key=${key}`,c.params)).rowCount)throw new NotFoundException('Reminder not found or no longer active');
  await x.c.query('INSERT INTO reminder_reads(company_id,recipient_id,reminder_key) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[x.a.company_id,x.a.id,b.key]);return wrap({key:b.key,read:true});
 });}
}
export function reminderContext(x:Ctx){
 const c=context(x,{});
 // Filter first, then calculate keys and per-recipient acknowledgements in SQL.
 const sql=`${reqCte(c)}, candidates AS (SELECT queue.*,${reminderReasonSql} AS reason FROM queue WHERE is_open AND ($2::boolean OR assigned_to IS NULL OR assigned_to=$3 OR EXISTS(SELECT 1 FROM scoped p WHERE p.id=queue.project_id AND p.manager_member_id=$3)) AND (overdue OR priority='URGENT' OR status IN ('BLOCKED','AWAITING_VERIFICATION') OR due_date BETWEEN today AND today+3)), keyed AS (SELECT candidates.*,${reminderKeySql} AS key FROM candidates WHERE reason IS NOT NULL), inbox AS (SELECT k.*,r.read_at IS NOT NULL AS "read" FROM keyed k LEFT JOIN reminder_reads r ON r.company_id=$1 AND r.recipient_id=$3 AND r.reminder_key=k.key)`;
 return {...c,sql};
}
