// Run only against a disposable development database and live local API.
import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';import pg from 'pg';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw new Error('Set SOLARWISE_TEST_DISPOSABLE=1 only for an isolated disposable local database.');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['localhost','127.0.0.1'].includes(u.hostname)||u.pathname!=='/solarwise')throw new Error('Local solarwise test database required: '+k);}const base='http://127.0.0.1:3000/api/v1';const origin=process.env.APP_ORIGIN;const suffix=randomUUID().slice(0,8);const actors={};
async function call(actor,path,method='GET',body,options={}){const a=actors[actor]??={};const headers={Origin:origin,...(a.cookie?{Cookie:a.cookie}:{}),...(method!=='GET'?{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':randomUUID()}:{}),...options};const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];const content=r.status===204?null:await r.json();if(content?.data?.csrfToken)a.csrf=content.data.csrfToken;return {status:r.status,data:content?.data,error:content?.error,page:content?.page};}
const reg=n=>({email:`${n}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:n,companyName:'Test '+n,slug:`test-${n.toLowerCase()}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'});
const badPassword=await call('short','/auth/register','POST',{...reg('Short'),password:'12345'});assert.equal(badPassword.status,400);assert.ok(badPassword.error.fieldErrors.some(f=>f.field==='password'));
let a=await call('a','/auth/register','POST',{...reg('A'),password:'Sw!123'});assert.equal(a.status,201,JSON.stringify(a.error));let b=await call('b','/auth/register','POST',reg('B'));assert.equal(b.status,201,JSON.stringify(b.error));const ca=a.data.activeCompanyId,cb=b.data.activeCompanyId;assert.notEqual(ca,cb);assert.equal((await call('a','/company')).data.id,ca);assert.equal((await call('b','/company')).data.id,cb);
const ar=await call('a','/company/roles');const br=await call('b','/company/roles');assert.equal(ar.status,200);assert.equal(br.status,200);assert.equal((await call('a','/company/roles/'+br.data[0].id)).status,404);assert.equal((await call('a','/auth/select-company','POST',{companyId:cb})).status,403);
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.error));return r.data;};
const tag=r=>({'If-Match':`"${r.rowVersion}"`});
const c1=ok(await call('a','/clients','POST',{name:'Client A'}),201),c2=ok(await call('b','/clients','POST',{name:'Client B'}),201);
assert.equal((await call('a','/clients/'+c2.id)).status,404);
const body={clientId:c1.id,name:'Solar installation',reference:'P-'+suffix,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Roof',address:'Test site'}};
assert.equal((await call('a','/projects','POST',{...body,clientId:c2.id})).status,404);
const p=ok(await call('a','/projects','POST',body),201);assert.equal((await call('b','/projects/'+p.id)).status,404);assert.equal(ok(await call('b','/projects')).length,0);
const path='/projects/'+p.id;let graph=ok(await call('a',path+'/workflow'));assert.equal(graph.stages.length,8);assert.equal(graph.tasks.length,8);
let active=ok(await call('a',path+'/start','POST',{},tag(p)),201);assert.equal(active.status,'ACTIVE');assert.equal((await call('a',path+'/hold','POST',{reason:'Stale'},tag(p))).status,412);
const first=graph.stages[0],second=graph.stages[1];assert.equal((await call('a',path+'/stages/'+second.id+'/start','POST',{},tag(second))).status,409);
const stagePath=path+'/stages/'+first.id;let started=ok(await call('a',stagePath+'/start','POST',{},tag(first)),201);assert.equal((await call('a',stagePath+'/complete','POST',{},tag(started))).status,409);
let task=graph.tasks.find(t=>t.stageId===first.id);const tp=path+'/tasks/'+task.id;
for(const action of ['start','complete','submit'])task=ok(await call('a',tp+'/'+action,'POST',{},tag(task)),201);
assert.equal(ok(await call('a',path+'/progress')).verifiedTasks.percent,0);
task=ok(await call('a',tp+'/verify','POST',{},tag(task)),201);assert.equal(ok(await call('a',path+'/progress')).verifiedTasks.percent,12.5);
started=ok(await call('a',stagePath+'/complete','POST',{},tag(started)),201);assert.equal(started.status,'COMPLETED');
const t=ok(await call('a','/workflow-templates','POST',{name:'Custom '+suffix}),201);const vp='/workflow-templates/'+t.id+'/versions';
assert.equal((await call('a',vp,'POST',{stages:[{code:'A',title:'A',dependsOn:['B']},{code:'B',title:'B',dependsOn:['A']}]})).status,400);
let v=ok(await call('a',vp,'POST',{stages:[{code:'A',title:'A'}],tasks:[{code:'TASK_A',stage:'A',title:'Check A'}]}),201);assert.equal(v.status,'DRAFT');
assert.equal((await call('a','/projects','POST',{...body,reference:'draft-'+suffix,workflowVersionId:v.id})).status,409);
v=ok(await call('a',vp+'/'+v.id+'/publish','POST',{}),201);const custom=ok(await call('a','/projects','POST',{...body,reference:'custom-'+suffix,workflowVersionId:v.id}),201);
let v2=ok(await call('a',vp,'POST',{stages:[{code:'B',title:'Different'}]}),201);ok(await call('a',vp+'/'+v2.id+'/publish','POST',{}),201);assert.equal(ok(await call('a','/projects/'+custom.id+'/workflow')).stages[0].title,'A');
// Project-only member: not assigned means invisible, even with valid tenant/session.
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});const conn=await pool.connect();const raw=randomBytes(32).toString('hex');const staffEmail='staff-'+suffix+'@example.test';const staffRole=ar.data.find(r=>r.name==='Site Supervisor');const owner=a.data.memberships.find(m=>m.companyId===ca).id;
try{await conn.query('BEGIN');await conn.query("SELECT set_config('app.company_id',$1,true)",[ca]);await conn.query("INSERT INTO solarwise.membership_invites(company_id,role_id,email_normalized,token_hash,expires_at,invited_by) VALUES($1,$2,$3,$4,now()+interval '1 hour',$5)",[ca,staffRole.id,staffEmail,createHash('sha256').update(raw).digest('hex'),owner]);await conn.query('COMMIT');}finally{conn.release();await pool.end();}
const staff=ok(await call('staff','/auth/accept-invite','POST',{token:raw,displayName:'Staff',password:'Long-test-staff-password-1'}));ok(await call('staff','/auth/login','POST',{email:staffEmail,password:'Long-test-staff-password-1'}));assert.equal(ok(await call('staff','/projects')).length,0);assert.equal((await call('staff',path)).status,404);const assignment=ok(await call('a',path+'/members','POST',{memberId:staff.memberId,projectRole:'SITE_SUPERVISOR'}),201);assert.equal(ok(await call('staff',path)).id,p.id);assert.equal((await call('staff','/projects/'+custom.id)).status,404);ok(await call('a',path+'/members/'+assignment.id,'PATCH',{active:false},tag(assignment)));assert.equal((await call('staff',path)).status,404);
// RC2: automatic and manual references, tenant-specific sequence, atomic inline client creation.
let settings=ok(await call('a','/company'));settings=ok(await call('a','/company','PATCH',{projectReferencePrefix:'FEFCO',projectReferenceWidth:4},tag(settings)));
const draft={name:'Inline project',application:'RESIDENTIAL',site:{}};
const firstAuto=ok(await call('a','/projects','POST',{...draft,newClient:{name:'Inline client',contactPerson:'Site contact'}}),201);
assert.equal(firstAuto.reference,'FEFCO-0001');assert.equal(firstAuto.systemType,'ON_GRID');
const sites=ok(await call('a','/projects/'+firstAuto.id+'/sites'));assert.equal(sites[0].name,draft.name);assert.equal(sites[0].address,'');
const found=ok(await call('a','/clients?search=Inline%20client'));assert.equal(found[0].contactPerson,'Site contact');
assert.equal((await call('a','/projects','POST',{...draft,reference:firstAuto.reference,newClient:{name:'Should roll back'}})).status,409);
assert.equal(ok(await call('a','/clients?search=Should%20roll%20back')).length,0);
assert.equal((await call('a','/projects','POST',{...draft,clientId:c1.id,newClient:{name:'Ambiguous'}})).status,400);
assert.equal((await call('a','/projects','POST',{...draft})).status,400);
const concurrent=await Promise.all([1,2].map(i=>call('a','/projects','POST',{...draft,name:'Concurrent '+i,clientId:c1.id})));assert.deepEqual(concurrent.map(r=>ok(r,201).reference).sort(),['FEFCO-0002','FEFCO-0003']);
const bs=ok(await call('b','/company'));ok(await call('b','/company','PATCH',{projectReferencePrefix:'FEFCO'},tag(bs)));assert.equal(ok(await call('b','/projects','POST',{...draft,clientId:c2.id}),201).reference,'FEFCO-0001');
console.log('Phase 2 live project/workflow and RC2 creation checks passed');
