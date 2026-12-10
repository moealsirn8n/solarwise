import 'reflect-metadata';
import {Module,Controller,Get,Req,ForbiddenException,ServiceUnavailableException,Catch,ExceptionFilter,ArgumentsHost,HttpException} from '@nestjs/common';
import type {NestExpressApplication} from '@nestjs/platform-express';
import {NestFactory} from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import express from 'express';
import type {Request,Response,NextFunction} from 'express';
import {AuthController} from './auth';
import {CompanyController,AuditController} from './company';
import {ClientsController,WorkflowsController,ProjectsController} from './projects';
import {EquipmentController,DesignsController,InspectionsController,RequirementsController} from './engineering';
import {MaterialsController,SuppliersController,InventoryController,ProjectInventoryController,PurchaseOrdersController,ReceiptsController} from './inventory';
import {runtime,auth,safeEqual} from './db';
import {ActivitiesController,FieldRecordsController,WorkspaceFilesController} from './activities';
import {ReportsController,LibraryController} from './library';
import {DashboardController} from './dashboard';
import {WorkspaceController} from './workspace';
import {ExportsController} from './exports';
import {SiteOperationsController} from './site-operations';
import {DesignIntegrationController} from './design-integration';
import {storageConfig} from './storage-rules';
import {validateDeployment} from './deployment-rules';
import {CommissioningAssetsController} from './commissioning-assets';
import {CommissioningController,IssuesController,HandoversController,ApprovalsController} from './commissioning';
async function databaseReadiness(){let timeout:ReturnType<typeof setTimeout>|undefined;try{await Promise.race([(async()=>{await Promise.all([runtime.query('SELECT id FROM companies LIMIT 0'),runtime.query('SELECT project_reference_prefix,project_reference_width FROM companies LIMIT 0'),runtime.query('SELECT id FROM client_contacts LIMIT 0'),runtime.query('SELECT id FROM projects LIMIT 0'),runtime.query('SELECT id FROM workflow_versions LIMIT 0'),runtime.query('SELECT id,title,archived_at,is_project_design FROM design_revisions LIMIT 0'),runtime.query('SELECT design_revision_id FROM design_layouts LIMIT 0'),runtime.query('SELECT id FROM inspections LIMIT 0'),runtime.query('SELECT id FROM activity_entries LIMIT 0'),runtime.query('SELECT activity_id FROM material_requests LIMIT 0'),runtime.query('SELECT id FROM workspace_attachments LIMIT 0'),runtime.query('SELECT design_revision_id FROM design_designations LIMIT 0'),runtime.query('SELECT event_no FROM installation_events LIMIT 0'),runtime.query('SELECT id,serial_number,warranty_start,warranty_end,warranty_reference FROM commissioning_assets LIMIT 0'),runtime.query('SELECT id FROM site_task_events LIMIT 0'),runtime.query('SELECT id,source_design_id,source_row_version,graph FROM single_line_diagrams LIMIT 0'),runtime.query('SELECT id,planned_start_date,schedule_milestone,schedule_note FROM site_tasks LIMIT 0'),runtime.query('SELECT planned_start_date,schedule_milestone,schedule_note FROM tasks LIMIT 0'),runtime.query('SELECT site_id,due_date FROM project_issues LIMIT 0'),runtime.query('SELECT id FROM equipment_catalog LIMIT 0'),runtime.query('SELECT id FROM stock_positions LIMIT 0'),runtime.query('SELECT id FROM daily_reports LIMIT 0'),runtime.query('SELECT original_name FROM file_objects LIMIT 0'),runtime.query('SELECT mppt_id FROM test_requirements LIMIT 0'),runtime.query('SELECT approval_snapshot FROM handover_records LIMIT 0'),runtime.query('SELECT area FROM project_sites LIMIT 0'),runtime.query('SELECT reminder_key FROM reminder_reads LIMIT 0'),runtime.query('SELECT storage_backend FROM file_objects LIMIT 0'),runtime.query('SELECT enabled FROM email_reminder_preferences LIMIT 0'),runtime.query('SELECT local_day FROM email_reminder_deliveries LIMIT 0'),auth.query('SELECT token_hash FROM auth_sessions LIMIT 0'),auth.query('SELECT id FROM permissions LIMIT 0')]);const nullable=await runtime.query("SELECT is_nullable FROM information_schema.columns WHERE table_schema='solarwise' AND table_name='commissioning_assets' AND column_name='serial_number'");if(nullable.rows[0]?.is_nullable!=='YES')throw Error('Asset metadata migration required');})(),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error('Database readiness timeout')),10000);})]);}finally{if(timeout)clearTimeout(timeout);}}
@Controller('health') class HealthController{
 @Get('live') live(){return {data:{status:'ok'}};}
 @Get('ready') async ready(@Req() req:Request){if(!process.env.READINESS_TOKEN||!safeEqual(req.headers.authorization,`Bearer ${process.env.READINESS_TOKEN}`))throw new ForbiddenException();try{await databaseReadiness();return {data:{status:'ok'}};}catch{throw new ServiceUnavailableException();}}
}
@Catch() class SafeErrors implements ExceptionFilter{catch(e:any,host:ArgumentsHost){const h=host.switchToHttp(),req=h.getRequest(),res=h.getResponse();const status=e instanceof HttpException?e.getStatus():e?.code==='23505'||e?.code==='23503'?409:e?.code==='23514'||e?.code==='22007'||e?.code==='22008'||e?.code==='22P02'?400:500;const data=e instanceof HttpException?e.getResponse():null;const body=data!==null&&typeof data==='object'?data as {message?:unknown;fields?:unknown;fieldErrors?:unknown}:null;const message=status===500?'Internal server error':typeof data==='string'?data:typeof body?.message==='string'?body.message:'Request could not be completed';if(status===500)console.error('Request failed',req.requestId,e?.code??e?.name);res.status(status).json({error:{code:`HTTP_${status}`,message,details:status!==500&&Array.isArray(body?.fields)?body.fields:[],fieldErrors:status!==500&&Array.isArray(body?.fieldErrors)?body.fieldErrors:[],requestId:req.requestId}});}}
@Module({controllers:[AuthController,CompanyController,AuditController,HealthController,ClientsController,WorkflowsController,ProjectsController,EquipmentController,DesignsController,InspectionsController,RequirementsController,MaterialsController,SuppliersController,InventoryController,ProjectInventoryController,PurchaseOrdersController,ReceiptsController,ReportsController,LibraryController,ActivitiesController,FieldRecordsController,WorkspaceFilesController,CommissioningController,IssuesController,HandoversController,ApprovalsController,DashboardController,WorkspaceController,ExportsController,DesignIntegrationController,SiteOperationsController,CommissioningAssetsController]}) class AppModule{}
async function boot(){try{validateDeployment(process.env);storageConfig(process.env);}catch{console.error('Invalid deployment configuration: check APP_ORIGIN, cookie security, database credentials, readiness token and storage/scanning settings.');throw Error('Configuration rejected');}const app=await NestFactory.create<NestExpressApplication>(AppModule,{logger:['error','warn','log']});if(process.env.TRUST_LOOPBACK_PROXY==='true')app.set('trust proxy','loopback');app.useBodyParser('json',{limit:'12mb'});app.setGlobalPrefix('api/v1');app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'","data:","blob:"]}}}));app.use(cookieParser());app.use((req:Request,res:Response,next:NextFunction)=>{(req as any).requestId=randomUUID();res.setHeader('X-Request-ID',(req as any).requestId);res.setHeader('Cache-Control','no-store');next();});if(process.env.SERVE_WEB==='true'){const web=resolve(__dirname,'../../web/dist');if(!existsSync(resolve(web,'index.html')))throw Error('Frontend build missing');// Only the built asset directory is public. Keep API requests with Nest.
 app.use('/assets',express.static(resolve(web,'assets'),{index:false,dotfiles:'deny',redirect:false}));
 app.use((req:Request,res:Response,next:NextFunction)=>{
  if(req.method!=='GET'&&req.method!=='HEAD')return next();
  if(/^\/api(?:\/|$)/i.test(req.path))return next();
  if(req.path!=='/index.html'&&(/^\/(?:assets|private-files)(?:\/|$)/i.test(req.path)||req.path.split('/').some(segment=>segment.includes('.'))))
   return res.status(404).type('text/plain').send('Not found');
  if(!req.accepts('html'))return next();
  return res.sendFile(resolve(web,'index.html'));
 });
}app.useGlobalFilters(new SafeErrors());if(process.env.SERVE_WEB==='true'){try{await databaseReadiness();}catch{console.error('Database readiness failed: check PostgreSQL, credentials and migration status.');throw Error('Database unavailable');}}await app.listen(Number(process.env.PORT??3000),'127.0.0.1');}
boot().catch(()=>{console.error('API failed to start');process.exit(1);});
