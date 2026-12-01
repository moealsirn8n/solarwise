// Run against a disposable local database AND private file root. Creates test records/files.
import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw Error('Disposable local database required');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/solarwise')throw Error('Only local solarwise');}
const suffix=randomUUID().slice(0,8),base='http://127.0.0.1:3000/api/v1',actors={};
async function call(who,path,method='GET',body,version,key){const a=actors[who]??={};const r=await fetch(base+path,{method,headers:{Origin:process.env.APP_ORIGIN,...(a.cookie?{Cookie:a.cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':key??randomUUID(),...(version?{'If-Match':`"${version}"`}:{})})},body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];if(r.headers.get('content-type')?.includes('application/json')){const v=await r.json();if(v.data?.csrfToken)a.csrf=v.data.csrfToken;return {status:r.status,data:v.data,error:v.error,page:v.page};}return {status:r.status,bytes:Buffer.from(await r.arrayBuffer()),headers:r.headers};}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.error));return r.data;};
for(const who of ['a','b'])ok(await call(who,'/auth/register','POST',{email:`rc8-${who}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:who,companyName:'RC8 '+who,slug:`rc8-${who}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'}),201);
const c=ok(await call('a','/clients','POST',{name:'Client'}),201),p=ok(await call('a','/projects','POST',{clientId:c.id,name:'Test project',reference:'RC8-'+suffix,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Roof',address:'Test site'}}),201),site=ok(await call('a','/projects/'+p.id+'/sites'))[0];
const project='/projects/'+p.id,ops=project+'/site-operations';const second=ok(await call('a',project+'/sites','POST',{name:'Second roof',address:'Test site 2'}),201);
const options=ok(await call('a',ops+'/options'));assert.equal(options.sites.length,2);assert.ok(options.members.some(m=>m.id===options.memberId));
const body={siteId:site.id,title:'Install inverter',description:'Fit equipment',priority:'URGENT',dueDate:'2026-11-25',assignedTo:options.memberId};
let task=ok(await call('a',ops+'/tasks','POST',body),201);assert.equal(task.status,'NOT_STARTED');assert.equal(ok(await call('a',ops+'/tasks?siteId='+second.id)).length,0);assert.equal(ok(await call('a',ops+'/tasks?mine=true'))[0].id,task.id);
assert.notEqual((await call('b',ops+'/tasks')).status,200);assert.notEqual((await call('b',ops+'/tasks','POST',body)).status,201);
assert.notEqual((await call('a',ops+'/tasks','POST',{...body,siteId:randomUUID()})).status,201);assert.notEqual((await call('a',ops+'/tasks','POST',{...body,assignedTo:randomUUID()})).status,201);
assert.equal((await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'IN_PROGRESS'},task.rowVersion)).status,409);
assert.notEqual((await call('a',ops+'/tasks/'+task.id,'PATCH',{...body,siteId:second.id},task.rowVersion)).status,200);
const old=task.rowVersion;task=ok(await call('a',ops+'/tasks/'+task.id,'PATCH',{...body,title:'Mount inverter'},task.rowVersion));assert.equal(task.title,'Mount inverter');assert.equal((await call('a',ops+'/tasks/'+task.id,'PATCH',body,old)).status,412);
ok(await call('a',project+'/start','POST',{},p.rowVersion),201);
const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));const date=parts.year+'-'+parts.month+'-'+parts.day;const activityPayload={activityDate:date,activityTime:null,title:'Mount inverter',category:'Installation',description:'Photo evidence',siteId:site.id};
const activity=ok(await call('a','/activities','POST',activityPayload),201);const other=ok(await call('a','/activities','POST',{...activityPayload,siteId:second.id}),201);
assert.notEqual((await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'IN_PROGRESS',activityId:other.id},task.rowVersion)).status,201);
task=ok(await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'IN_PROGRESS',activityId:activity.id},task.rowVersion),201);
assert.equal(ok(await call('a','/activities/'+activity.id+'/site-tasks'))[0].taskId,task.id);
assert.notEqual((await call('a','/activities/'+activity.id,'PATCH',{...activityPayload,siteId:second.id},activity.rowVersion)).status,200);
assert.notEqual((await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'BLOCKED',notes:''},task.rowVersion)).status,201);
task=ok(await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'BLOCKED',notes:'Awaiting cable'},task.rowVersion),201);
task=ok(await call('a',ops+'/tasks/'+task.id+'/status','POST',{status:'COMPLETE'},task.rowVersion),201);assert.equal(ok(await call('a',ops+'/summary')).tasks.complete,1);
const history=await call('a',ops+'/tasks/'+task.id+'/history?limit=2');assert.equal(history.status,200);assert.equal(history.data.length,2);assert.equal(history.page.nextOffset,2);
const issue=ok(await call('a',project+'/issues','POST',{title:'Loose rail',description:'Check fixing',severity:'HIGH',siteId:site.id,dueDate:'2026-11-25',assignedTo:options.memberId}),201);assert.equal(issue.siteId,site.id);assert.equal(ok(await call('a',project+'/issues?siteId='+second.id)).length,0);
const changed=ok(await call('a',project+'/issues/'+issue.id,'PATCH',{title:'Loose rail',description:'Check fixing',severity:'CRITICAL',siteId:site.id,dueDate:'2026-11-26',assignedTo:options.memberId},issue.rowVersion));assert.notEqual((await call('a',project+'/issues/'+issue.id+'/accept','POST',{reason:'test'},changed.rowVersion)).status,201);
const week=ok(await call('a',ops+'/weekly?from='+date+'&siteId='+site.id));assert.equal(week.activities.count,1);assert.ok(week.events.count>=4);assert.equal(week.issues.count,1);assert.equal(ok(await call('a',ops+'/weekly?from='+date+'&siteId='+second.id)).events.count,0);
const reqs=ok(await call('a','/dashboard/requirements?kind=TASK&openOnly=false&requirementSearch=Mount%20inverter'));assert.ok(reqs.some(r=>r.id===task.id&&r.destination==='Site Operations'));
task=ok(await call('a',ops+'/tasks/'+task.id+'/archive-state','POST',{archived:true,reason:'File complete'},task.rowVersion),201);assert.equal(ok(await call('a',ops+'/tasks')).length,0);assert.equal(ok(await call('a',ops+'/tasks?archived=true'))[0].id,task.id);
task=ok(await call('a',ops+'/tasks/'+task.id+'/archive-state','POST',{archived:false,reason:'Review again'},task.rowVersion),201);assert.equal(task.archivedAt,null);assert.equal(ok(await call('a',ops+'/tasks'))[0].id,task.id);
console.log('RC8 disposable site tasks, site filters, history, safety, snags, weekly reports and dashboard integration checks passed');
// UI-11 transaction, repeat key safety, cross-tenant rejection and linked requests.
const mat=ok(await call('a','/materials','POST',{code:'UI11-CABLE-'+suffix,name:'Daily activity cable',category:'DC cables',unit:'m'}),201);
const ui11={activity:{...activityPayload,title:'UI11 unified '+suffix},tasks:['Complete DC routing'],materials:[{materialId:mat.id,quantity:'25.5',neededBy:'2026-12-01',notes:'Next shift'}]};
assert.notEqual((await call('b','/activities/daily-options?siteId='+site.id)).status,200);
const choices=ok(await call('a','/activities/daily-options?siteId='+site.id));assert.equal(choices.projectId,p.id);assert.equal(choices.canTasks,true);assert.equal(choices.canMaterials,true);
const key=randomUUID();const saved=ok(await call('a','/activities/daily','POST',ui11,undefined,key),201);const replay=ok(await call('a','/activities/daily','POST',ui11,undefined,key),201);assert.equal(replay.id,saved.id);
assert.equal(ok(await call('a','/activities/'+saved.id+'/site-tasks')).length,1);const linked=ok(await call('a','/activities/'+saved.id+'/material-requests'));assert.equal(linked.length,1);assert.equal(Number(linked[0].requestedQty),25.5);
assert.ok(ok(await call('a',project+'/material-requests')).some(r=>r.id===linked[0].id));assert.notEqual((await call('a','/activities/'+saved.id,'PATCH',{...ui11.activity,siteId:second.id},saved.rowVersion)).status,200);
assert.notEqual((await call('b','/activities/daily','POST',ui11)).status,201);assert.notEqual((await call('b','/activities/'+saved.id+'/material-requests')).status,200);
const invalid={...ui11,activity:{...ui11.activity,title:'UI11 rollback '+suffix},tasks:['Should roll back '+suffix],materials:[{materialId:randomUUID(),quantity:'1'}]};assert.notEqual((await call('a','/activities/daily','POST',invalid)).status,201);
assert.ok(!ok(await call('a','/activities?siteId='+site.id)).some(r=>r.title===invalid.activity.title));assert.ok(!ok(await call('a',ops+'/tasks?siteId='+site.id)).some(r=>r.title===invalid.tasks[0]));
console.log('UI11 unified field activity transaction, replay protection and material linkage checks passed');
// UI-13 scheduling uses real site and workflow tasks; run only in disposable environment.
const schedulePath=project+'/schedule';let schedule=ok(await call('a',schedulePath));assert.ok(schedule.tasks.some(t=>t.kind==='WORKFLOW'));assert.notEqual((await call('b',schedulePath)).status,200);
const dailyTask=ok(await call('a',ops+'/tasks?siteId='+site.id)).find(t=>t.title==='Complete DC routing');assert.ok(dailyTask);
const schedulePayload={plannedStartDate:'2027-01-01',dueDate:'2027-01-04',scheduleMilestone:false,scheduleNote:'Awaiting materials',assignedTo:options.memberId};
assert.notEqual((await call('b',schedulePath+'/site/'+dailyTask.id,'PATCH',schedulePayload,dailyTask.rowVersion)).status,200);
assert.notEqual((await call('a',schedulePath+'/site/'+dailyTask.id,'PATCH',{...schedulePayload,plannedStartDate:'2027-01-05'},dailyTask.rowVersion)).status,200);
const scheduled=ok(await call('a',schedulePath+'/site/'+dailyTask.id,'PATCH',schedulePayload,dailyTask.rowVersion));assert.equal(scheduled.status,dailyTask.status);assert.equal(scheduled.rowVersion,dailyTask.rowVersion+1);
assert.equal((await call('a',schedulePath+'/site/'+dailyTask.id,'PATCH',schedulePayload,dailyTask.rowVersion)).status,412);
schedule=ok(await call('a',schedulePath));const planned=schedule.tasks.find(t=>t.id===dailyTask.id&&t.kind==='SITE');assert.equal(planned.plannedStartDate,'2027-01-01');assert.equal(planned.dueDate,'2027-01-04');assert.equal(planned.scheduleNote,'Awaiting materials');assert.equal(planned.actualStart,null);
const finishedTask=schedule.tasks.find(t=>t.id===task.id&&t.kind==='SITE');assert.ok(finishedTask.actualStart);assert.ok(finishedTask.actualFinish);assert.equal((await call('a',schedulePath+'/site/'+task.id,'PATCH',schedulePayload,task.rowVersion)).status,409);
const edge=schedule.dependencies[0];if(edge){const prev=schedule.tasks.find(t=>t.id===edge.prerequisiteId&&t.kind==='WORKFLOW'),next=schedule.tasks.find(t=>t.id===edge.taskId&&t.kind==='WORKFLOW');assert.ok(prev&&next);ok(await call('a',schedulePath+'/workflow/'+prev.id,'PATCH',{...schedulePayload,plannedStartDate:'2027-01-01',dueDate:'2027-01-04'},prev.rowVersion));assert.equal((await call('a',schedulePath+'/workflow/'+next.id,'PATCH',{...schedulePayload,plannedStartDate:'2027-01-03',dueDate:'2027-01-08'},next.rowVersion)).status,409);ok(await call('a',schedulePath+'/workflow/'+next.id,'PATCH',{...schedulePayload,plannedStartDate:'2027-01-04',dueDate:'2027-01-08'},next.rowVersion));}
console.log('UI13 disposable scheduling, stale version, protected work, dependency and tenant checks passed');
