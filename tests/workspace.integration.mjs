// Run only on disposable local database and file root.
import assert from 'node:assert/strict';import pg from 'pg';import {createHash,randomBytes,randomUUID} from 'node:crypto';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw Error('Disposable local database required');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/solarwise')throw Error('Only local solarwise');}
const suffix=randomUUID().slice(0,8),base='http://127.0.0.1:3000/api/v1',actors={};
async function call(who,path,method='GET',body,version){const a=actors[who]??={};const r=await fetch(base+path,{method,headers:{Origin:process.env.APP_ORIGIN,...(a.cookie?{Cookie:a.cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':randomUUID(),...(version?{'If-Match':`"${version}"`}:{})})},body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];if(r.headers.get('content-type')?.includes('application/json')){const v=await r.json();if(v.data?.csrfToken)a.csrf=v.data.csrfToken;return {status:r.status,data:v.data,error:v.error,page:v.page,unreadCount:v.unreadCount};}return {status:r.status,bytes:Buffer.from(await r.arrayBuffer()),headers:r.headers};}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.error));return r.data;};
for(const who of ['a','b'])ok(await call(who,'/auth/register','POST',{email:`work-${who}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:who,companyName:'Dashboard '+who,slug:`work-${who}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'}),201);
const a=ok(await call('a','/auth/me')),owner=a.memberships.find(m=>m.companyId===a.activeCompanyId).id;
const c=ok(await call('a','/clients','POST',{name:'Workspace client'}),201);
const body={clientId:c.id,name:'Workspace fixture '+suffix,reference:'W-'+suffix,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Roof A',address:'Workspace test location',area:'Al Reef'}};
const p=ok(await call('a','/projects','POST',body),201),path='/projects/'+p.id;
const p2=ok(await call('a','/projects','POST',{...body,name:'Restricted '+suffix,reference:'W2-'+suffix}),201);
const g=ok(await call('a',path+'/workflow'));
const task=ok(await call('a',path+'/requirements','POST',{stageId:g.stages[0].id,title:'Unique overdue '+suffix,priority:'URGENT',dueDate:'2000-01-01'}),201);
const search=ok(await call('a','/workspace/search?q='+encodeURIComponent('Unique overdue '+suffix)));assert.equal(search[0].id,task.id);
assert.deepEqual(ok(await call('b','/workspace/search?q='+encodeURIComponent(suffix))),[]);
assert.equal((await call('a','/workspace/search?q=x')).status,400);
const inbox=await call('a','/workspace/reminders');const r=ok(inbox).find(r=>r.id===task.id);assert.equal(r.reason,'OVERDUE');assert.equal(r.read,false);assert.ok(inbox.unreadCount>=1);
assert.equal((await call('b','/workspace/reminders/read','POST',{key:r.key})).status,404);
assert.deepEqual(ok(await call('b','/workspace/reminders')),[]);
assert.equal(ok(await call('a','/workspace/reminders/read','POST',{key:r.key})).read,true);
assert.ok(!ok(await call('a','/workspace/reminders')).some(x=>x.key===r.key));assert.equal(ok(await call('a','/workspace/reminders?unread=false')).find(x=>x.key===r.key).read,true);
const updated=ok(await call('a',path+'/tasks/'+task.id,'PATCH',{priority:'HIGH'},task.rowVersion));assert.ok(ok(await call('a','/workspace/reminders')).some(x=>x.id===task.id&&x.key!==r.key));
// Permission- and project-scoped member has independent read state.
const role=ok(await call('a','/company/roles','POST',{name:'Workspace limited '+suffix,permissionCodes:['project.read','notification.read']}),201);
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1}),conn=await pool.connect(),raw=randomBytes(32).toString('hex'),staffEmail='work-staff-'+suffix+'@example.test';
try{await conn.query('BEGIN');await conn.query("SELECT set_config('app.company_id',$1,true)",[a.activeCompanyId]);await conn.query("INSERT INTO solarwise.membership_invites(company_id,role_id,email_normalized,token_hash,expires_at,invited_by) VALUES($1,$2,$3,$4,now()+interval '1 hour',$5)",[a.activeCompanyId,role.id,staffEmail,createHash('sha256').update(raw).digest('hex'),owner]);await conn.query('COMMIT');}finally{conn.release();await pool.end();}
const staff=ok(await call('staff','/auth/accept-invite','POST',{token:raw,displayName:'Staff',password:'Long-test-staff-password-1'}));ok(await call('staff','/auth/login','POST',{email:staffEmail,password:'Long-test-staff-password-1'}));assert.deepEqual(ok(await call('staff','/workspace/search?q='+suffix)),[]);ok(await call('a',path+'/members','POST',{memberId:staff.memberId,projectRole:'REVIEWER'}),201);
assert.ok(ok(await call('staff','/workspace/search?q='+suffix)).every(x=>x.projectId===p.id));const r2=ok(await call('staff','/workspace/reminders')).find(x=>x.id===task.id);assert.equal(r2.read,false);await call('a','/workspace/reminders/read','POST',{key:r2.key});assert.ok(ok(await call('staff','/workspace/reminders')).some(x=>x.key===r2.key));
console.log('Workspace search, reminder renewal, per-member acknowledgement and tenant/project scope passed');
// Release 0.9: per-employee opt-in; no default opt-in or cross-company mutation.
assert.equal(ok(await call('a','/workspace/email-preference')).enabled,false);
assert.equal(ok(await call('a','/workspace/email-preference','POST',{enabled:true})).enabled,true);
assert.equal(ok(await call('a','/workspace/email-preference')).enabled,true);
assert.equal(ok(await call('b','/workspace/email-preference')).enabled,false);
assert.equal(ok(await call('staff','/workspace/email-preference')).enabled,false);
assert.equal(ok(await call('a','/workspace/email-preference','POST',{enabled:false})).enabled,false);
const report=await call('a',path+'/exports/summary');assert.equal(report.status,200);assert.match(report.bytes.toString(),/Workspace fixture/);assert.match(report.headers.get('content-type'),/text\/html/);assert.equal((await call('b',path+'/exports/summary')).status,404);assert.equal((await call('staff','/projects/'+p2.id+'/exports/summary')).status,404);
