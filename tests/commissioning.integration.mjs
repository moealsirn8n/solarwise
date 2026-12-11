// Run only on disposable local database and file root.
import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw Error('Disposable local database required');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/solarwise')throw Error('Only local solarwise');}
const suffix=randomUUID().slice(0,8),base='http://127.0.0.1:3000/api/v1',actors={};
async function call(who,path,method='GET',body,version){const a=actors[who]??={};const r=await fetch(base+path,{method,headers:{Origin:process.env.APP_ORIGIN,...(a.cookie?{Cookie:a.cookie}:{}),...(method==='GET'?{}:{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':randomUUID(),...(version?{'If-Match':`"${version}"`}:{})})},body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];if(r.headers.get('content-type')?.includes('application/json')){const v=await r.json();if(v.data?.csrfToken)a.csrf=v.data.csrfToken;return {status:r.status,data:v.data,error:v.error,page:v.page};}return {status:r.status,bytes:Buffer.from(await r.arrayBuffer()),headers:r.headers};}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.error));return r.data;};
for(const who of ['a','b'])ok(await call(who,'/auth/register','POST',{email:`commission-${who}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:who,companyName:'Library '+who,slug:`comm-${who}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'}),201);
const c=ok(await call('a','/clients','POST',{name:'Commissioning client'}),201),p=ok(await call('a','/projects','POST',{clientId:c.id,name:'PV',reference:'C-'+suffix,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Roof',address:'Test site'}}),201),path='/projects/'+p.id;
const pk=path+'/commissioning/packages';assert.equal((await call('a',pk,'POST',{reference:'Before activation'})).status,409);const active=ok(await call('a',path+'/start','POST',{},p.rowVersion),201);
assert.equal((await call('a',pk,'POST',{reference:'Before design'})).status,409);assert.equal((await call('b',pk)).status,404);
const panel=ok(await call('a','/equipment-catalog','POST',{manufacturer:'Test',model:'P550',category:'PV_MODULE',ratedPowerW:550,vocV:49,iscA:14,vmpV:41,impA:13,vocTempCoeffPct:-0.3,vmpTempCoeffPct:-0.3}),201),inv=ok(await call('a','/equipment-catalog','POST',{manufacturer:'Test',model:'I10',category:'INVERTER',ratedPowerKw:10,maxDcVoltageV:1000,mpptCount:2,pvInputsPerMppt:[2,2],mpptMaxInputCurrentA:[28,28],mpptMaxShortCircuitCurrentA:[30,30],mpptMinVoltageV:75,mpptMaxVoltageV:950,inverterType:'STRING'}),201);
const d=ok(await call('a',path+'/designs','POST',{equipment:[{equipmentId:panel.id,label:'PV1',quantity:20},{equipmentId:inv.id,label:'I1',quantity:1}],strings:[{inverterLabel:'I1',moduleLabel:'PV1',mpptNo:1,stringNo:1,moduleCount:20}]}),201);let dr=ok(await call('a',path+'/designs/'+d.revision.id+'/submit','POST',{},d.revision.rowVersion),201);dr=ok(await call('a',path+'/designs/'+dr.id+'/approve','POST',{assessment:{method:'calculated',coldC:20,hotC:30,source:'Synthetic site worksheet and module datasheet, fixture revision 1'}},dr.rowVersion),201);
let k=ok(await call('a',pk,'POST',{reference:'Commission tests'}),201);assert.equal(k.requirements.filter(r=>r.stringId).length,4);assert.equal(k.counts.required,k.requirements.filter(r=>r.required).length);assert.equal(k.requirements.find(r=>r.code.startsWith('ISC-')).required,false);assert.equal(k.requirements.filter(r=>r.mpptId).length,1);const kp=pk+'/'+k.package.id;
assert.equal((await call('a',kp+'/submit','POST',{},k.package.rowVersion)).status,409);
const num=k.requirements.find(r=>r.valueKind==='NUMERIC'&&r.required);assert.equal((await call('a',kp+'/requirements/'+num.id+'/attempts','POST',{result:'PASS',numericValue:1,testedAt:new Date().toISOString()},k.package.rowVersion)).status,400);
const payload=r=>({result:'PASS',testedAt:new Date().toISOString(),criteria:'Synthetic test fixture criterion, not a real limit',...(r.valueKind==='NUMERIC'?{numericValue:1,instrument:'Fixture meter'}:r.valueKind==='BOOLEAN'?{booleanValue:true}:{textValue:'Fixture check'})});
k=ok(await call('a',kp+'/requirements/'+num.id+'/attempts','POST',{...payload(num),result:'FAIL',numericValue:0,remarks:'Original reading'},k.package.rowVersion),201);
const original=k.requirements.find(r=>r.id===num.id).latestRecordId;
for(const r of k.requirements.filter(r=>r.required)){k=ok(await call('a',kp+'/requirements/'+r.id+'/attempts','POST',payload(r),k.package.rowVersion),201);}
const attemptPath=path+'/commissioning/records/'+original;
const historical=ok(await call('a',attemptPath));
assert.equal(historical.attemptNo,1);
assert.equal(historical.result,'FAIL');
assert.equal(historical.remarks,'Original reading');
assert.equal(historical.packageId,k.package.id);
assert.equal(historical.testedByName,'a');
assert.equal((await call('b',attemptPath)).status,404);
k=ok(await call('a',kp+'/submit','POST',{},k.package.rowVersion),201);k=ok(await call('a',kp+'/approve','POST',{},k.package.rowVersion),201);assert.equal(k.package.status,'APPROVED');assert.equal((await call('a',kp+'/requirements/'+num.id+'/attempts','POST',payload(num),k.package.rowVersion)).status,400);
let issue=ok(await call('a',path+'/issues','POST',{title:'Test snag',description:'Fixture',severity:'CRITICAL'}),201);assert.equal((await call('a',path+'/issues/'+issue.id+'/accept','POST',{reason:'Fixture'},issue.rowVersion)).status,409);issue=ok(await call('a',path+'/issues/'+issue.id+'/resolve','POST',{reason:'Corrected'},issue.rowVersion),201);assert.equal(issue.status,'RESOLVED');
let ap=ok(await call('a',path+'/approvals','POST',{title:'Authority applicability',kind:'GRID',required:true}),201);ap=ok(await call('a',path+'/approvals/'+ap.id+'/not-applicable','POST',{reason:'Synthetic fixture only'},ap.rowVersion),201);assert.equal(ap.status,'NOT_APPLICABLE');
const h=ok(await call('a',path+'/handovers','POST',{reference:'H-1',clientName:'Fixture',handoverDate:'2026-11-18'}),201);assert.equal(h.items.length,9);assert.equal((await call('a',path+'/handovers/'+h.record.id+'/submit','POST',{},h.record.rowVersion)).status,409);assert.equal((await call('a',path+'/close','POST',{},active.rowVersion)).status,409);assert.equal((await call('b',path+'/handovers/'+h.record.id)).status,404);
console.log('Phase 6 commissioning, approval and fail-closed handover live checks passed');
// Draft handover cannot be exported; tenant scope is still checked first.
assert.equal((await call('a',path+'/exports/handover/'+h.record.id)).status,404);
assert.equal((await call('b',path+'/exports/handover/'+h.record.id)).status,404);
// RC9: register actual units scoped to the approved engineering design, with history and duplicate/count guards.
const assetPath=path+'/commissioning-assets';
const options=ok(await call('a',assetPath+'/options'));assert.equal(options.current.id,dr.id);
const line=options.equipment.find(e=>e.equipmentType==='INVERTER');assert.ok(line);
const assetBody={equipmentId:line.id,revisionId:dr.id,serialNumber:'INV-'+suffix,installedDate:'2026-11-18',warrantyStart:'2026-11-18',warrantyEnd:'2031-11-18',warrantyReference:'Fixture warranty',notes:'Fixture'};
assert.equal((await call('b',assetPath)).status,404);
assert.equal((await call('a',assetPath,'POST',{...assetBody,warrantyEnd:'2025-01-01'})).status,400);
let asset=ok(await call('a',assetPath,'POST',assetBody),201);
assert.equal((await call('a',assetPath,'POST',{...assetBody,serialNumber:'SECOND-'+suffix})).status,409);
const panelLine=options.equipment.find(e=>e.equipmentType==='PV_MODULE');assert.ok(panelLine);
assert.equal((await call('a',assetPath,'POST',{...assetBody,equipmentId:panelLine.id,serialNumber:assetBody.serialNumber.toLowerCase()})).status,409);
const editBody={serialNumber:assetBody.serialNumber,installedDate:assetBody.installedDate,warrantyStart:assetBody.warrantyStart,warrantyEnd:'2032-11-18',warrantyReference:'Updated fixture',notes:'Fixture'};
assert.equal((await call('a',assetPath+'/'+asset.id,'PATCH',editBody,999)).status,412);
asset=ok(await call('a',assetPath+'/'+asset.id,'PATCH',editBody,asset.rowVersion));
assert.equal(ok(await call('a',assetPath)).find(a=>a.id===asset.id).warrantyEnd,'2032-11-18');
asset=ok(await call('a',assetPath+'/'+asset.id+'/archive-state','POST',{archived:true,reason:'Incorrect fixture entry'},asset.rowVersion),201);
assert.equal(ok(await call('a',assetPath)).length,0);assert.equal(ok(await call('a',assetPath+'?archived=true')).length,1);
asset=ok(await call('a',assetPath+'/'+asset.id+'/archive-state','POST',{archived:false,reason:'Restored fixture entry'},asset.rowVersion),201);
assert.equal(ok(await call('a',assetPath)).length,1);
console.log('RC9 scoped commissioning register, warranty dates, duplicate prevention, quantity limit and archival live checks passed');

// RC10: unknown serials are distinct registered units, with optional dates and warranty details.
const noDetails={equipmentId:panelLine.id,revisionId:dr.id};
let unnamed=ok(await call('a',assetPath,'POST',noDetails),201);
assert.equal(unnamed.serialNumber,null);assert.equal(unnamed.warrantyStart,null);assert.equal(unnamed.warrantyEnd,null);
const another=ok(await call('a',assetPath,'POST',{...noDetails,serialNumber:'   ',warrantyReference:null}),201);
assert.equal(another.serialNumber,null);assert.notEqual(unnamed.id,another.id);
assert.equal((await call('a',assetPath+'/'+unnamed.id,'PATCH',{serialNumber:assetBody.serialNumber},unnamed.rowVersion)).status,409);
unnamed=ok(await call('a',assetPath+'/'+unnamed.id,'PATCH',{serialNumber:'PANEL-'+suffix},unnamed.rowVersion));
assert.equal(unnamed.serialNumber,'PANEL-'+suffix);
unnamed=ok(await call('a',assetPath+'/'+unnamed.id,'PATCH',{serialNumber:null},unnamed.rowVersion));assert.equal(unnamed.serialNumber,null);
unnamed=ok(await call('a',assetPath+'/'+unnamed.id+'/archive-state','POST',{archived:true,reason:'Fixture'},unnamed.rowVersion),201);
unnamed=ok(await call('a',assetPath+'/'+unnamed.id+'/archive-state','POST',{archived:false,reason:'Fixture'},unnamed.rowVersion),201);
assert.equal(unnamed.serialNumber,null);
console.log('RC10 optional serials and warranty details live checks passed');
