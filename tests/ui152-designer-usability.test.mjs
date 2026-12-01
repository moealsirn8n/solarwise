import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {exactRoof,roofComparison,proposeRoof,applyRoofProposal,obstacleTransform,polygonArea,fits} from '../apps/web/src/roof-layout.ts';
import {middlePanCamera,isMiddleHeld} from '../apps/web/src/middle-pan.ts';
import {emptyLayout,validateLayout} from '../apps/web/src/designer-rules.ts';
import {validateLayout as serverValidate} from '../apps/api/src/designer-rules.ts';
import {applyCombiner} from '../apps/web/src/combiner-model.ts';
import {geometryError} from '../apps/web/src/layout-geometry.ts';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const pv={id:'pv',category:'PV_MODULE',specifications:{widthMm:1134,lengthMm:2382,ratedPowerW:620,vocV:48.95,vmpV:40.9,impA:15.16,iscA:16.15}};
const plan={boundary:exactRoof(10,8,10,{x:550,y:370}),mmPerUnit:10,obstacles:[],setbackMm:500,clearanceMm:500,gapMm:20,rowGapMm:300,orientation:'mixed',angleDeg:0};
test('UI14.1 exact rectangle uses metric dimensions and centers on the requested location',()=>{assert.equal(polygonArea(plan.boundary)*plan.mmPerUnit**2/1e6,80);assert.deepEqual(plan.boundary[0],{x:50,y:-30});assert.throws(()=>exactRoof(0,8));assert.throws(()=>exactRoof(NaN,8));});
test('UI14.1 orientation comparison and mixed layouts improve this 10×8 m roof',()=>{assert.deepEqual(roofComparison(plan,pv).map(a=>a.proposal.placements.length),[14,15]);assert.equal(proposeRoof({...plan,orientation:'auto'},pv).placements.length,15);const p=proposeRoof(plan,pv);assert.equal(p.placements.length,17);assert.deepEqual(new Set(p.placements.map(q=>q.rotation)),new Set([0,90]));assert.ok(p.placements.every(q=>fits(q.corners,plan.boundary,[],50,50)));let i=0;const l=applyRoofProposal(emptyLayout(),plan,pv,'site',()=>`id${++i}`);assert.equal(l.panels.length,17);assert.equal(geometryError(l),null);assert.equal(l.roofLayout.orientation,'mixed');});
test('UI14.1 moved and resized obstacles change the proposal without violating clearances',()=>{const p=exactRoof(2,2,10,{x:550,y:370});const moved=obstacleTransform(p,{x:0,y:0},{x:40,y:50});assert.deepEqual(moved[0],{x:p[0].x+40,y:p[0].y+50});const resized=obstacleTransform(moved,{x:0,y:0},{x:100,y:50},true);assert.equal(polygonArea(resized),300*250);for(const angleDeg of [0,17,90]){const q={...plan,obstacles:[resized],angleDeg};const proposal=proposeRoof(q,pv);assert.ok(proposal.placements.every(v=>fits(v.corners,q.boundary,q.obstacles,50,50)));let n=0;assert.equal(geometryError(applyRoofProposal(emptyLayout(),q,pv,'site',()=>`id${++n}`)),null);}});
test('UI14.1 middle wheel drag pans from immutable camera; never changes scale',()=>{const c={x:10,y:20,w:1000,h:800},d={pointerId:1,startX:10,startY:20,unitsPerPixel:2,camera:c};assert.deepEqual(middlePanCamera(d,110,70),{x:-190,y:-80,w:1000,h:800});assert.deepEqual(c,{x:10,y:20,w:1000,h:800});assert.ok(isMiddleHeld(4)&&isMiddleHeld(5));assert.ok(!isMiddleHeld(0)&&!isMiddleHeld(1));for(const f of ['designer.tsx','roof-layout-tools.tsx'])assert.match(read('apps/web/src/'+f),/\.\.\.middlePan\.props/);assert.match(read('apps/web/src/use-middle-pan.ts'),/onPointerDownCapture/);assert.match(read('apps/web/src/use-middle-pan.ts'),/onAuxClickCapture/);});
const shape=id=>({id,x:0,y:0,w:155,h:180,rotation:0});
const inv={id:'inv',category:'INVERTER',specifications:{mpptCount:2,pvInputsPerMppt:[2,2],mpptMaxInputCurrentA:[32,32],mpptMaxShortCircuitCurrentA:[48,48],maxDcVoltageV:1100,mpptMinVoltageV:100,mpptMaxVoltageV:1000}};
const catalog=[pv,inv];
const inputs=Array.from({length:12},(_,i)=>i);
const layout={structures:[{...shape('st'),name:'Roof',siteId:'site',kind:'roof',tilt:10,azimuth:180}],panels:inputs.flatMap(i=>Array.from({length:4},(_,j)=>({...shape(`p${i}-${j}`),structureId:'st',equipmentId:'pv'}))),inverters:[0,1,2].map(i=>({...shape(`i${i}`),name:`Inverter ${i+1}`,equipmentId:'inv'})),strings:inputs.map(i=>({id:`s${i}`,name:`String ${i+1}`,panelIds:Array.from({length:4},(_,j)=>`p${i}-${j}`),inverterId:null,mpptNo:1,inputNo:1,positivePath:[],negativePath:[]}))};
const assigned=Object.fromEntries(inputs.map(i=>[i+1,`s${i}`])),destinations=Object.fromEntries(inputs.map(i=>[i+1,{inverterId:`i${Math.floor(i/4)}`,mpptNo:Math.floor(i%4/2)+1,inputNo:i%2+1}]));
const box={...shape('b'),name:'Combiner 1',h:348,mode:'routed',inputCount:12,inverterId:'i0',mpptNo:1,inputNo:1};
test('UI15.2 basic mode allows 12 routed circuits with one missing-spec warning; server agrees',()=>{const l=applyCombiner(layout,box,assigned,catalog,destinations);const v=validateLayout(l,catalog);assert.deepEqual(v.errors,[]);assert.equal(v.mppts.length,6);assert.ok(v.mppts.every(m=>m.imp===30.32&&m.isc===32.3));assert.equal(v.warnings.length,1);assert.match(v.warnings[0],/Specifications not verified.*12 connected string/);assert.deepEqual(serverValidate(l,catalog),v);assert.match(read('apps/api/src/engineering.ts'),/for \(const finding of \[\.\.\.checked.errors,\.\.\.checked.warnings\]\) issues.add\(finding\)/);});
test('UI15.2 missing ratings do not suppress violations of known limits',()=>{const l=applyCombiner(layout,{...box,maxCurrentA:10},assigned,catalog,destinations),v=validateLayout(l,catalog);assert.equal(v.warnings.filter(w=>w.includes('Specifications not verified')).length,1);assert.equal(v.warnings.filter(w=>w.includes('exceeds routed circuit current rating')).length,12);const lower=catalog.map(c=>c.id==='inv'?{...c,specifications:{...c.specifications,mpptMaxInputCurrentA:[20,20]}}:c);assert.equal(validateLayout(l,lower).warnings.filter(w=>w.includes('exceeds MPPT current limit')).length,6);});

// These are sibling components. Identical saved revision keys caused React to
// leave orphaned combiner DOM nodes during camera rerenders.
test('UI15.2.1 designer tool keys are distinct and stable across saved drawing camera updates',()=>{
 const source=read('apps/web/src/designer.tsx');
 for(const [name,expression] of [['SingleLineTools','`sld:${projectId}`'],['CombinerTools',"`combiner:${rev?.id??'unsaved'}`"],['RoofLayoutTools',"`roof:${rev?.id??'unsaved'}`"]]){
  assert.equal(source.split('<'+name+' ').length-1,1,name+' rendered once');
  assert.ok(source.includes('<'+name+' key={'+expression+'}'),name+' must have a stable unique namespace');
 }
});

test('UI15.2.2 each designer tool owns a separate permanent host slot',()=>{
 const source=read('apps/web/src/designer.tsx');
 for(const [name,slot] of [['SingleLineTools','sld'],['CombinerTools','combiner'],['RoofLayoutTools','roof']]){
  const prefix=`<div key="designer-${slot}-slot" data-designer-tool="${slot}"><${name} `;
  assert.equal(source.split(prefix).length-1,1);
 }
});
