import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkPolygon,fits,polygonArea,proposeRoof,applyRoofProposal} from '../apps/web/src/roof-layout.ts';
import {geometryError,corners} from '../apps/web/src/layout-geometry.ts';
import {emptyLayout,validateLayout} from '../apps/web/src/designer-rules.ts';
import {footprint} from '../apps/web/src/engineering-dimensions.ts';
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const model={id:'pv',category:'PV_MODULE',specifications:{widthMm:1000,lengthMm:2000,ratedPowerW:500}};
const base={boundary:rect(0,0,1000,800),obstacles:[],mmPerUnit:10,setbackMm:500,clearanceMm:500,gapMm:100,rowGapMm:100,orientation:'portrait',angleDeg:0};
test('UI14 exact metric dimensions, setbacks, capacity and non-overlapping groups',()=>{
 const p=proposeRoof(base,model);assert.equal(p.placements.length,24);assert.equal(p.structures,3);assert.equal(p.kwp,12);assert.equal(p.areaM2,80);assert.equal(p.placements[0].w,100);assert.equal(p.placements[0].h,200);assert.ok(p.placements.every(q=>fits(q.corners,base.boundary,[],50,50)));
 let n=0;const l=applyRoofProposal(emptyLayout(),base,model,'site',()=>`id${++n}`);assert.equal(l.panels.length,24);assert.equal(l.structures.length,3);assert.equal(geometryError(l),null);assert.equal(validateLayout(l,[model]).errors.length,0);assert.equal(l.strings.length,0);assert.deepEqual(l.roofLayout,base);assert.equal(footprint(l,l.structures[0],[model]).width,8700);
});
test('UI14 landscape and rotated grid still fit with real dimensions',()=>{
 for(const angleDeg of [0,17,90,179,270]){const plan={...base,orientation:'landscape',angleDeg};const p=proposeRoof(plan,model);assert.ok(p.placements.length>0);assert.ok(p.placements.every(q=>fits(q.corners,plan.boundary,[],50,50)));let n=0;const l=applyRoofProposal(emptyLayout(),plan,model,'site',()=>`id${++n}`);assert.equal(geometryError(l),null);assert.ok(l.panels.every(q=>q.rotation===(angleDeg+90)%360));}
});
test('UI14 obstacle wholly inside a module and clearance rejected',()=>{
 assert.equal(fits(rect(100,100,100,200),base.boundary,[rect(125,125,5,5)],0,0),false);
 assert.equal(fits(rect(100,100,100,200),base.boundary,[rect(220,125,5,5)],0,21),false);
 assert.equal(fits(rect(100,100,100,200),base.boundary,[rect(220,125,5,5)],0,19),true);
 const plan={...base,obstacles:[rect(250,220,200,200)]},p=proposeRoof(plan,model);assert.ok(p.placements.length<24);assert.ok(p.placements.every(q=>fits(q.corners,plan.boundary,plan.obstacles,50,50)));
});
test('UI14 concave roof cannot bridge notch even when all corners fit',()=>{const roof=[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:60,y:100},{x:60,y:40},{x:40,y:40},{x:40,y:100},{x:0,y:100}];checkPolygon(roof);assert.equal(polygonArea(roof),8800);assert.equal(fits(rect(20,30,60,50),roof,[],0,0),false);});
test('UI14 rejects invalid geometry and missing module dimensions or scale',()=>{assert.throws(()=>checkPolygon([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}]));assert.throws(()=>checkPolygon([{x:0,y:0},{x:0,y:0},{x:10,y:10}]));assert.throws(()=>proposeRoof({...base,mmPerUnit:0},model));assert.throws(()=>proposeRoof(base,{...model,specifications:{ratedPowerW:500}}));assert.throws(()=>proposeRoof({...base,gapMm:0},model));assert.throws(()=>proposeRoof({...base,boundary:rect(0,0,100000,100000)},model));});
test('UI14 no overwrite of components or stale calibrated scale',()=>{let n=0;const l=applyRoofProposal(emptyLayout(),base,model,'site',()=>`id${++n}`);assert.throws(()=>applyRoofProposal(l,base,model,'site',()=>`id${++n}`),/empty drawing/);assert.throws(()=>applyRoofProposal({...emptyLayout(),roof:{fileId:'file',x:0,y:0,w:1000,h:800,rotation:0,opacity:.5,mmPerUnit:5}},base,model,'site',()=>`id${++n}`),/calibrated/);assert.throws(()=>applyRoofProposal(emptyLayout(),base,model,'',()=>`id${++n}`),/site/);});
test('UI14 zero fitting modules are not applied',()=>{const plan={...base,boundary:rect(0,0,100,100)};assert.equal(proposeRoof(plan,model).placements.length,0);assert.throws(()=>applyRoofProposal(emptyLayout(),plan,model,'site',()=>`id`),/No panels/);});
test('UI14 designer uses explicit preview/apply, existing commit and persisted JSON',()=>{const src=n=>readFileSync(new URL('../'+n,import.meta.url),'utf8');const tools=src('apps/web/src/roof-layout-tools.tsx'),designer=src('apps/web/src/designer.tsx'),schema=src('apps/api/src/designer-schema.ts');assert.match(tools,/Generate panel layout/);assert.match(tools,/Apply layout to drawing/);assert.match(tools,/previewKey===key/);assert.match(tools,/applyRoofProposal\(layout,effective,model,siteId/);assert.match(designer,/apply=\{\(next,modelId\)=>\{if\(!commit\(next\)\)return false/);assert.match(schema,/roofLayout:z.object\(/);assert.match(designer,/RoofLayoutOutline plan=\{layout.roofLayout\}/);});
