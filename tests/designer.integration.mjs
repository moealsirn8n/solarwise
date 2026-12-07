// Run only against a disposable development database and live local API.
import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';import pg from 'pg';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw new Error('Set SOLARWISE_TEST_DISPOSABLE=1 only for an isolated disposable local database.');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['localhost','127.0.0.1'].includes(u.hostname)||u.pathname!=='/solarwise')throw new Error('Local solarwise test database required: '+k);}const base='http://127.0.0.1:3000/api/v1';const origin=process.env.APP_ORIGIN;const suffix=randomUUID().slice(0,8);const actors={};
async function call(actor,path,method='GET',body,options={}){const a=actors[actor]??={};const headers={Origin:origin,...(a.cookie?{Cookie:a.cookie}:{}),...(method!=='GET'?{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':randomUUID()}:{}),...options};const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];const content=r.status===204?null:await r.json();if(content?.data?.csrfToken)a.csrf=content.data.csrfToken;return {status:r.status,data:content?.data,error:content?.error,page:content?.page};}
const reg=n=>({email:`${n}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:n,companyName:'Test '+n,slug:`test-${n.toLowerCase()}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'});
let a=await call('a','/auth/register','POST',reg('A'));assert.equal(a.status,201,JSON.stringify(a.error));let b=await call('b','/auth/register','POST',reg('B'));assert.equal(b.status,201,JSON.stringify(b.error));const ca=a.data.activeCompanyId,cb=b.data.activeCompanyId;assert.notEqual(ca,cb);assert.equal((await call('a','/company')).data.id,ca);assert.equal((await call('b','/company')).data.id,cb);
const ar=await call('a','/company/roles');const br=await call('b','/company/roles');assert.equal(ar.status,200);assert.equal(br.status,200);assert.equal((await call('a','/company/roles/'+br.data[0].id)).status,404);assert.equal((await call('a','/auth/select-company','POST',{companyId:cb})).status,403);
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.error));return r.data;};
const tag=r=>({'If-Match':`"${r.rowVersion}"`});
const c1=ok(await call('a','/clients','POST',{name:'Client A'}),201),c2=ok(await call('b','/clients','POST',{name:'Client B'}),201);
assert.equal((await call('a','/clients/'+c2.id)).status,404);
const body={clientId:c1.id,name:'Solar installation',reference:'P-'+suffix,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Roof',address:'Test site'}};
assert.equal((await call('a','/projects','POST',{...body,clientId:c2.id})).status,404);
const p=ok(await call('a','/projects','POST',body),201);assert.equal((await call('b','/projects/'+p.id)).status,404);assert.equal(ok(await call('b','/projects')).length,0);
const path='/projects/'+p.id, designs=path+'/designs', inspections=path+'/inspections';
const panelBody={manufacturer:'Test',model:'P550',category:'PV_MODULE',ratedPowerW:550,vocV:49,iscA:14,vmpV:41,impA:13,vocTempCoeffPct:-0.3,vmpTempCoeffPct:-0.3};
const invBody={manufacturer:'Test',model:'I10',category:'INVERTER',ratedPowerKw:10,maxDcVoltageV:1000,mpptCount:2,inverterType:'STRING',pvInputsPerMppt:[2,1],mpptMinVoltageV:80,mpptMaxVoltageV:800,mpptMaxInputCurrentA:[28,14],mpptMaxShortCircuitCurrentA:[30,15]};
const panel=ok(await call('a','/equipment-catalog','POST',panelBody),201),inv=ok(await call('a','/equipment-catalog','POST',invBody),201),other=ok(await call('b','/equipment-catalog','POST',panelBody),201);
assert.equal(ok(await call('b','/equipment-catalog')).length,1);
const shape=()=>({id:randomUUID(),x:10,y:10,w:100,h:100,rotation:0});
const site=ok(await call('a',path+'/sites'))[0];const l={structures:[{...shape(),w:500,h:250,siteId:site.id,name:'A',kind:'rail',tilt:10,azimuth:180},{...shape(),x:600,w:500,h:250,siteId:site.id,name:'B',kind:'rail',tilt:10,azimuth:180}],panels:[],inverters:[{...shape(),equipmentId:inv.id,name:'INV1'}],strings:[]};
for(let j=0;j<4;j++)l.panels.push({...shape(),x:l.structures[j%2].x+Math.floor(j/2)*150,y:50,w:50,h:65,equipmentId:panel.id,structureId:l.structures[j%2].id});
for(let j=0;j<2;j++)l.strings.push({id:randomUUID(),name:'String '+(j+1),panelIds:l.panels.slice(j*2,j*2+2).map(p=>p.id),inverterId:l.inverters[0].id,mpptNo:1,inputNo:j+1,positivePath:[],negativePath:[]});
const invalid=structuredClone(l);invalid.strings[1].inputNo=1;assert.equal((await call('a',designs,'POST',{layout:invalid})).status,400);
invalid.strings[1].inputNo=3;assert.equal((await call('a',designs,'POST',{layout:invalid})).status,400);
const foreign=structuredClone(l);foreign.panels[0].equipmentId=other.id;assert.equal((await call('a',designs,'POST',{layout:foreign})).status,404);
const overlap=structuredClone(l);Object.assign(overlap.panels[2],{x:overlap.panels[0].x,y:overlap.panels[0].y});assert.equal((await call('a',designs,'POST',{layout:overlap})).status,400);
let d=ok(await call('a',designs,'POST',{layout:l}),201);assert.equal(d.summary.panelCount,4);assert.equal(d.summary.dcCapacityKwp,2.2);assert.equal(d.summary.stringCount,2);assert.equal(d.layoutValidation.mppts[0].stringCount,2);assert.deepEqual(d.layout,l);
assert.equal((await call('b',designs+'/'+d.revision.id)).status,404);
assert.equal((await call('a',designs+'/'+d.revision.id,'PATCH',{equipment:[],strings:[]},tag(d.revision))).status,409);
const old=d.revision;l.panels[0].x=55;d=ok(await call('a',designs+'/'+old.id,'PATCH',{layout:l},tag(old)));assert.equal(d.layout.panels[0].x,55);assert.equal((await call('a',designs+'/'+old.id,'PATCH',{layout:l},tag(old))).status,412);
let r=ok(await call('a',designs+'/'+old.id+'/submit','POST',{},tag(d.revision)),201);assert.equal((await call('a',designs+'/'+old.id+'/approve','POST',{},tag(r))).status,409);r=ok(await call('a',designs+'/'+old.id+'/approve','POST',{assessment:{method:'calculated',coldC:20,hotC:30,source:'Synthetic site worksheet and module datasheet, fixture revision 1'}},tag(r)),201);assert.equal(r.gridConnection.approvalAssessment.version,'RC12');assert.equal(r.status,'APPROVED');assert.equal((await call('a',designs+'/'+old.id,'PATCH',{layout:l},tag(r))).status,409);
assert.equal(ok(await call('a',designs+'/current')).layout.panels[0].x,55);
// A visual candidate with the same overloaded tracker as the tabular fixture must also be refused.
const belowRating=ok(await call('a','/equipment-catalog','POST',{...invBody,model:'Current gate fixture',mpptMaxInputCurrentA:[25,14],mpptMaxShortCircuitCurrentA:[27,15]}),201);
const overloaded=structuredClone(l);overloaded.inverters[0].equipmentId=belowRating.id;
const candidate=ok(await call('a',designs,'POST',{layout:overloaded}),201);
const pending=ok(await call('a',designs+'/'+candidate.revision.id+'/submit','POST',{},tag(candidate.revision)),201);
const failure=await call('a',designs+'/'+pending.id+'/approve','POST',{assessment:{method:'calculated',coldC:20,hotC:30,source:'Visual current fixture'}},tag(pending));
assert.equal(failure.status,409);assert.match(failure.error.message,/combined IMP/);assert.match(failure.error.message,/combined ISC/);
assert.equal(ok(await call('a',designs+'/current')).revision.id,old.id);
// RC4: equipment revisions, publication, lifecycle and legacy approvals.
const updated=ok(await call('a','/equipment-catalog/'+inv.id,'PATCH',{...invBody,pvInputsPerMppt:[2,2]}));assert.equal(updated.revisionNo,2);assert.ok(ok(await call('a','/equipment-catalog/'+inv.id)).archivedAt);assert.equal((await call('b','/equipment-catalog/'+inv.id,'PATCH',invBody)).status,404);assert.equal(ok(await call('a','/equipment-catalog')).some(v=>v.id===inv.id),false);
const corrected=structuredClone(l);corrected.inverters[0].equipmentId=updated.id;let working=ok(await call('a',designs,'POST',{layout:corrected}),201);const workingId=working.revision.id;
working=ok(await call('a',designs+'/'+workingId+'/manage','POST',{action:'publish'},tag(working.revision)),201);assert.equal(working.revision.status,'PUBLISHED');assert.equal(working.revision.isProjectDesign,true);assert.equal(working.revision.approvedAt,null);assert.equal(ok(await call('a',designs+'/current')).revision.id,workingId);assert.equal((await call('a',designs+'/'+workingId,'PATCH',{layout:corrected},tag(working.revision))).status,409);assert.equal((await call('a',designs+'/'+workingId+'/manage','POST',{action:'archive'},tag(working.revision))).status,409);assert.equal((await call('b',designs+'/'+workingId+'/manage','POST',{action:'rename',title:'Other'},tag(working.revision))).status,404);
working=ok(await call('a',designs+'/'+workingId+'/manage','POST',{action:'rename',title:'Main layout'},tag(working.revision)),201);assert.equal(working.revision.title,'Main layout');assert.equal(ok(await call('a',designs)).find(v=>v.id===workingId).hasLayout,true);
let newDraft=ok(await call('a',designs,'POST',{layout:corrected}),201);newDraft=ok(await call('a',designs+'/'+newDraft.revision.id+'/manage','POST',{action:'archive'},tag(newDraft.revision)),201);assert.ok(newDraft.revision.archivedAt);newDraft=ok(await call('a',designs+'/'+newDraft.revision.id+'/manage','POST',{action:'restore'},tag(newDraft.revision)),201);assert.equal(newDraft.revision.archivedAt,null);newDraft=ok(await call('a',designs+'/'+newDraft.revision.id+'/manage','POST',{action:'publish'},tag(newDraft.revision)),201);assert.equal(ok(await call('a',designs+'/'+workingId)).revision.isProjectDesign,false);assert.equal(ok(await call('a',designs+'/current')).revision.id,newDraft.revision.id);assert.equal(ok(await call('a',designs+'/'+old.id)).revision.status,'APPROVED');
console.log('Visual Designer and RC4 lifecycle integration checks passed');
// Designer Enhancements 2: manual series routes and numbering are persisted, while electrical topology remains unchanged.
const routed=structuredClone(corrected);const selectedString=routed.strings[0];const [fromPanelId,toPanelId]=selectedString.panelIds;
selectedString.seriesPaths=[{fromPanelId,toPanelId,bends:[{x:200,y:-30},{x:500,y:-30}]}];
const routingDraft=ok(await call('a',designs,'POST',{layout:routed}),201);assert.deepEqual(routingDraft.layout,routed);
const reordered=structuredClone(routed);[reordered.panels[0],reordered.panels[1]]=[reordered.panels[1],reordered.panels[0]];
const renumbered=ok(await call('a',designs+'/'+routingDraft.revision.id,'PATCH',{layout:reordered},tag(routingDraft.revision)));assert.deepEqual(renumbered.layout,reordered);assert.deepEqual(renumbered.summary,routingDraft.summary);
const wrongRoute=structuredClone(reordered);wrongRoute.strings[0].seriesPaths[0].toPanelId=wrongRoute.strings[1].panelIds[0];assert.equal((await call('a',designs+'/'+routingDraft.revision.id,'PATCH',{layout:wrongRoute},tag(renumbered.revision))).status,400);
assert.deepEqual(ok(await call('a',designs+'/'+routingDraft.revision.id)).layout,reordered);assert.equal((await call('b',designs+'/'+routingDraft.revision.id)).status,404);
console.log('Designer Enhancements 2 series route round-trip, renumbering and invalid adjacency checks passed');
// Designer Enhancements 3: documentation is optional, scoped and round-trips with the visual revision.
const documented=structuredClone(reordered);documented.annotations=[{id:randomUUID(),kind:'arrow',x:40,y:290,targetX:50,targetY:50,text:'Cable entry point',size:16},{id:randomUUID(),kind:'note',x:150,y:295,targetX:210,targetY:335,text:'Verify clearances on site',size:14}];documented.branding={company:'Test engineering company',drawingNo:'TEST-01',preparedBy:'Engineer'};
const docDraft=ok(await call('a',designs,'POST',{layout:documented}),201);assert.deepEqual(docDraft.layout,documented);assert.deepEqual(ok(await call('a',designs+'/'+docDraft.revision.id)).layout,documented);assert.equal((await call('b',designs+'/'+docDraft.revision.id)).status,404);
const invalidDoc=structuredClone(documented);invalidDoc.branding.logo='data:image/svg+xml;base64,AAAA';assert.equal((await call('a',designs+'/'+docDraft.revision.id,'PATCH',{layout:invalidDoc},tag(docDraft.revision))).status,400);
const invalidArrow=structuredClone(documented);invalidArrow.annotations[0].targetX=invalidArrow.annotations[0].x;invalidArrow.annotations[0].targetY=invalidArrow.annotations[0].y;assert.equal((await call('a',designs+'/'+docDraft.revision.id,'PATCH',{layout:invalidArrow},tag(docDraft.revision))).status,400);assert.deepEqual(ok(await call('a',designs+'/'+docDraft.revision.id)).layout,documented);
console.log('Designer Enhancements 3 annotations and branding round-trip, invalid payload and tenant isolation checks passed');
// VD-09: new dimension fields survive persistence; stale simultaneous saves cannot replace the winner.
const refined=structuredClone(documented);refined.annotations.push({id:randomUUID(),kind:'dimension',x:10,y:20,targetX:110,targetY:20,text:'100.00 canvas units',size:14,dimensionAxis:'horizontal',dimensionOffset:30});
const vd9=ok(await call('a',designs,'POST',{layout:refined}),201);assert.deepEqual(vd9.layout,refined);
const refinedA=structuredClone(refined),refinedB=structuredClone(refined);refinedA.annotations.at(-1).dimensionOffset=40;refinedB.annotations.at(-1).dimensionOffset=50;
const keyA=randomUUID(),keyB=randomUUID();const same=tag(vd9.revision),url=designs+'/'+vd9.revision.id;
const simultaneous=await Promise.all([call('a',url,'PATCH',{layout:refinedA},{...same,'Idempotency-Key':keyA}),call('a',url,'PATCH',{layout:refinedB},{...same,'Idempotency-Key':keyB})]);assert.deepEqual(simultaneous.map(v=>v.status).sort(),[200,412]);
const winner=simultaneous[0].status===200?0:1,winningLayout=winner===0?refinedA:refinedB;assert.deepEqual(ok(await call('a',url)).layout,winningLayout);
const replay=ok(await call('a',url,'PATCH',{layout:winningLayout},{...same,'Idempotency-Key':winner===0?keyA:keyB}));assert.equal(replay.revision.rowVersion,simultaneous[winner].data.revision.rowVersion);assert.deepEqual(replay.layout,winningLayout);
const invalidOffset=structuredClone(winningLayout);invalidOffset.annotations.at(-1).dimensionOffset=100001;assert.equal((await call('a',url,'PATCH',{layout:invalidOffset},tag(replay.revision))).status,400);
// Save and reload a synthetic 5,000-panel drawing, never a real customer project.
const largeStructure={...shape(),x:0,y:0,w:6000,h:6000,name:'VD09 synthetic grid',siteId:site.id,kind:'roof',panelGap:5};const largeLayout={structures:[largeStructure],panels:Array.from({length:5000},(_,i)=>({...shape(),x:20+i%100*52,y:30+Math.floor(i/100)*75,w:42,h:65,structureId:largeStructure.id,equipmentId:panel.id})),inverters:[],strings:[]};const largeStart=performance.now();const largeDraft=ok(await call('a',designs,'POST',{layout:largeLayout}),201);const largeLoaded=ok(await call('a',designs+'/'+largeDraft.revision.id));assert.deepEqual(largeLoaded.layout,largeLayout);console.log(`VD09 disposable 5000 panel save/reload: ${(performance.now()-largeStart).toFixed(1)} ms`);


// UI-06.2 protects site IDs inside layout JSON, including archived revision history.
const protectedSite=ok(await call('a',path+'/sites','POST',{name:'Historical design site',address:''}),201);
const historical=structuredClone(corrected);historical.structures.forEach(s=>s.siteId=protectedSite.id);
let historicalRevision=ok(await call('a',designs,'POST',{layout:historical}),201);
assert.equal((await call('a',path+'/sites/'+protectedSite.id+'/delete','POST',{},tag(protectedSite))).status,409);
historicalRevision=ok(await call('a',designs+'/'+historicalRevision.revision.id+'/manage','POST',{action:'archive'},tag(historicalRevision.revision)),201);
assert.equal((await call('a',path+'/sites/'+protectedSite.id+'/delete','POST',{},tag(protectedSite))).status,409);
assert.ok(ok(await call('a',path+'/sites')).some(s=>s.id===protectedSite.id));
console.log('UI-06.2 historical visual design site protection passed');

// UI07.1: group revisions without rewriting existing published design; validate corrected draft and safe deletion.
const correctionSpec={...invBody,pvInputsPerMppt:[2,2],mpptMaxInputCurrentA:[32,32],mpptMaxShortCircuitCurrentA:[48,48]};
const newest=ok(await call('a','/equipment-catalog/'+updated.id,'PATCH',correctionSpec));
assert.deepEqual(newest.specifications.mpptMaxInputCurrentA,[32,32]);assert.deepEqual(newest.specifications.mpptMaxShortCircuitCurrentA,[48,48]);
assert.equal(ok(await call('a','/equipment-catalog/'+newest.id,'PATCH',correctionSpec)).id,newest.id);
const history=ok(await call('a','/equipment-catalog/'+inv.id+'/history'));assert.ok(history.revisions.find(v=>v.id===inv.id).usage.blocked);assert.ok(history.revisions.find(v=>v.id===updated.id).usage.designs.some(v=>v.designId===workingId));
assert.equal((await call('b','/equipment-catalog/'+inv.id+'/history')).status,404);
assert.equal((await call('a','/equipment-catalog/'+inv.id+'/delete-unused','POST',{confirm:true})).status,409);
const prior=ok(await call('a',designs+'/'+workingId));const applyPath=designs+'/'+workingId+'/apply-equipment-revision';
assert.equal((await call('a',applyPath,'POST',{fromEquipmentId:updated.id,toEquipmentId:newest.id},{'If-Match':`"${prior.revision.rowVersion+1}"`})).status,412);
const fixed=ok(await call('a',applyPath,'POST',{fromEquipmentId:updated.id,toEquipmentId:newest.id},tag(prior.revision)),201);
assert.equal(fixed.copied,true);assert.equal(fixed.revision.status,'DRAFT');assert.equal(fixed.layout.inverters[0].equipmentId,newest.id);assert.deepEqual(fixed.layout.strings,prior.layout.strings);assert.deepEqual(ok(await call('a',designs+'/'+workingId)).layout,prior.layout);assert.equal(ok(await call('a',designs+'/current')).revision.id,newDraft.revision.id);
// UI-10: retrying the same untouched correction must reuse its draft.
const reused=ok(await call('a',applyPath,'POST',{fromEquipmentId:updated.id,toEquipmentId:newest.id},tag(prior.revision)),201);assert.equal(reused.reused,true);assert.equal(reused.revision.id,fixed.revision.id);
assert.equal((await call('a','/equipment-catalog','POST',{...invBody,manufacturer:invBody.manufacturer.toLowerCase(),model:invBody.model.toLowerCase()})).status,409);
const spare=ok(await call('a','/equipment-catalog','POST',{...invBody,model:'Unreferenced I20'}),201);assert.equal(ok(await call('a','/equipment-catalog/'+spare.id+'/delete-unused','POST',{confirm:true}),201).deleted,true);assert.equal((await call('a','/equipment-catalog/'+spare.id)).status,404);
console.log('UI07.1 equipment usage, revision correction and safe deletion integration checks passed');
// UI07.2: retain historical published design, remove obsolete draft, never reuse its version.
assert.equal((await call('a',designs+'/'+workingId+'/delete-draft','POST',{confirm:true},tag(ok(await call('a',designs+'/'+workingId)).revision))).status,409);
assert.equal((await call('b',designs+'/'+fixed.revision.id+'/delete-draft','POST',{confirm:true},tag(fixed.revision))).status,404);
assert.equal((await call('a',designs+'/'+fixed.revision.id+'/delete-draft','POST',{confirm:true},{'If-Match':'"999999"'})).status,412);
assert.equal(ok(await call('a',designs+'/'+fixed.revision.id+'/delete-draft','POST',{confirm:true},tag(fixed.revision)),201).deleted,true);
assert.equal((await call('a',designs+'/'+fixed.revision.id)).status,404);
const fresh=ok(await call('a',designs,'POST',{layout:fixed.layout}),201);assert.ok(fresh.revision.versionNo>fixed.revision.versionNo);
// UI-10: bulk deletion rejects protected rows and stale versions atomically.
const bulk=designs+'/bulk-manage', bulkFresh={id:fresh.revision.id,rowVersion:fresh.revision.rowVersion};
assert.equal((await call('b',bulk,'POST',{action:'delete-draft',confirm:true,drawings:[bulkFresh]})).status,404);
assert.equal((await call('a',bulk,'POST',{action:'delete-draft',confirm:true,drawings:[bulkFresh,{id:workingId,rowVersion:prior.revision.rowVersion}]})).status,409);
assert.equal((await call('a',designs+'/'+fresh.revision.id)).status,200);
assert.equal((await call('a',bulk,'POST',{action:'delete-draft',confirm:true,drawings:[{...bulkFresh,rowVersion:bulkFresh.rowVersion+1}]})).status,409);
const bulkExtra=ok(await call('a',designs,'POST',{layout:fixed.layout}),201);
assert.equal(ok(await call('a',bulk,'POST',{action:'delete-draft',confirm:true,drawings:[bulkFresh,{id:bulkExtra.revision.id,rowVersion:bulkExtra.revision.rowVersion}]}),201).changed,2);
assert.equal((await call('a',designs+'/'+fresh.revision.id)).status,404);
assert.equal((await call('a',designs+'/'+bulkExtra.revision.id)).status,404);
const tempModel={...invBody,model:'UI072 test cleanup'};
const temp1=ok(await call('a','/equipment-catalog','POST',tempModel),201);
const temp2=ok(await call('a','/equipment-catalog/'+temp1.id,'PATCH',{...tempModel,ratedPowerKw:11}));
assert.equal((await call('a','/equipment-catalog/'+temp2.id+'/cleanup-unused','POST',{ids:[temp1.id,temp2.id],confirm:true})).status,409);
assert.equal((await call('a','/equipment-catalog/'+temp1.id)).status,200);
assert.equal(ok(await call('a','/equipment-catalog/'+temp2.id+'/cleanup-unused','POST',{ids:[temp1.id],confirm:true}),201).deleted,1);
assert.equal((await call('a','/equipment-catalog/'+temp1.id)).status,404);
assert.equal((await call('a','/equipment-catalog/'+temp2.id)).status,200);
console.log('UI07.2 safe cleanup integration checks passed');

// UI07.2.1: an archived higher-numbered revision is removable when an active
// specification survives. Never reuse the deleted revision's number.
const temp3=ok(await call('a','/equipment-catalog/'+temp2.id,'PATCH',{...tempModel,ratedPowerKw:12}));
ok(await call('a','/equipment-catalog/'+temp3.id+'/archive','POST'),201);
ok(await call('a','/equipment-catalog/'+temp2.id+'/restore','POST'),201);
assert.equal((await call('a','/equipment-catalog/'+temp2.id+'/delete-unused','POST',{confirm:true})).status,409);
assert.equal((await call('a','/equipment-catalog/'+temp2.id+'/cleanup-unused','POST',{ids:[temp2.id,temp3.id],confirm:true})).status,409);
assert.equal((await call('a','/equipment-catalog/'+temp3.id)).status,200);
assert.equal(ok(await call('a','/equipment-catalog/'+temp3.id+'/delete-unused','POST',{confirm:true}),201).deleted,true);
const temp4=ok(await call('a','/equipment-catalog/'+temp2.id,'PATCH',{...tempModel,ratedPowerKw:13}));
assert.ok(temp4.revisionNo>temp3.revisionNo);
ok(await call('a','/equipment-catalog/'+temp4.id+'/archive','POST'),201);
ok(await call('a','/equipment-catalog/'+temp2.id+'/restore','POST'),201);
assert.equal(ok(await call('a','/equipment-catalog/'+temp2.id+'/cleanup-unused','POST',{ids:[temp4.id],confirm:true}),201).deleted,1);
assert.equal((await call('a','/equipment-catalog/'+temp4.id)).status,404);
assert.equal((await call('a','/equipment-catalog/'+temp2.id)).status,200);
console.log('UI07.2.1 archived higher revision cleanup checks passed');

// UI-18: saved SLDs preserve topology and protect their source drawing.
const sldDrawing=ok(await call('a',designs,'POST',{layout:fixed.layout}),201);
const sldPath=designs+'/'+sldDrawing.revision.id;
const sldSource=ok(await call('a',sldPath+'/sld-source'));
assert.equal(sldSource.sourceRowVersion,sldDrawing.revision.rowVersion);
assert.ok(sldSource.graph.nodes.some(n=>n.kind==='inverter'));
assert.notEqual((await call('b',sldPath+'/sld-source')).status,200);
const badGraph=structuredClone(sldSource.graph);badGraph.nodes[0].label='Tampered source';
assert.equal((await call('a',sldPath+'/sld-revisions','POST',{sourceRowVersion:sldSource.sourceRowVersion,graph:badGraph})).status,400);
const payload={sourceRowVersion:sldSource.sourceRowVersion,graph:sldSource.graph};
assert.equal((await call('a',sldPath+'/sld-revisions','POST',{...payload,sourceRowVersion:payload.sourceRowVersion+1})).status,409);
assert.notEqual((await call('b',sldPath+'/sld-revisions','POST',payload)).status,201);
const firstSld=ok(await call('a',sldPath+'/sld-revisions','POST',payload),201);
const secondSld=ok(await call('a',sldPath+'/sld-revisions','POST',{...payload,graph:{...payload.graph,title:'Second SLD'}}),201);
assert.equal(secondSld.revisionNo,firstSld.revisionNo+1);
assert.deepEqual(ok(await call('a',designs+'/sld-history/'+firstSld.id)).graph,payload.graph);
assert.notEqual((await call('b',designs+'/sld-history/'+firstSld.id)).status,200);
assert.ok(ok(await call('a',designs)).find(r=>r.id===sldDrawing.revision.id).hasSld);
assert.equal((await call('a',sldPath+'/delete-draft','POST',{confirm:true},tag(sldDrawing.revision))).status,409);
assert.equal((await call('a',designs+'/bulk-manage','POST',{action:'delete-draft',confirm:true,drawings:[{id:sldDrawing.revision.id,rowVersion:sldDrawing.revision.rowVersion}]})).status,409);
assert.deepEqual(ok(await call('a',sldPath)).layout,sldDrawing.layout);
assert.equal(ok(await call('a',sldPath)).revision.rowVersion,sldDrawing.revision.rowVersion);
console.log('UI18 SLD persistence, tenant scope, stale version and protected source checks passed');
