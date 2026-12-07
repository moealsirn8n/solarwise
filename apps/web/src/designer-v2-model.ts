import type {Layout,Point} from './designer-rules';
import {center,local} from './layout-geometry.ts';
import {dimensionLabel} from './designer-documentation.ts';
export type WorkspacePreferences={leftWidth:number;rightWidth:number;leftOpen:boolean;rightOpen:boolean};
export const clampSidebar=(n:number)=>Math.max(180,Math.min(420,Math.round(Number.isFinite(n)?n:240)));
export function readWorkspacePreferences(raw:string|null):WorkspacePreferences{
 let p:Record<string,unknown>={};try{const value=raw?JSON.parse(raw):null;if(value&&typeof value==='object'&&!Array.isArray(value))p=value;}catch{}
 return {leftWidth:typeof p.leftWidth==='number'?clampSidebar(p.leftWidth):240,rightWidth:typeof p.rightWidth==='number'?clampSidebar(p.rightWidth):280,leftOpen:typeof p.leftOpen==='boolean'?p.leftOpen:true,rightOpen:typeof p.rightOpen==='boolean'?p.rightOpen:true};
}
export type ExplorerNode={key:string;id:string;kind:'group'|'site'|'structure'|'panel'|'inverter'|'combiner'|'string'|'roof'|'obstacle'|'annotation'|'row'|'mppt';label:string;detail?:string;ids?:string[];points?:Point[];structureId?:string;inverterId?:string;mpptNo?:number;children?:ExplorerNode[]};
export function buildExplorer(layout:Layout,sites:{id:string;name:string}[]):ExplorerNode[]{
 const groups=new Map<string,ExplorerNode[]>(),panels=new Map<string,ExplorerNode[]>();
 const panelIndex=new Map(layout.panels.map((p,i)=>[p.id,i+1]));
 for(const p of layout.panels){const children=panels.get(p.structureId)??[];children.push({key:`panel:${p.id}`,id:p.id,kind:'panel',label:`Panel P${panelIndex.get(p.id)}`,ids:[p.id]});panels.set(p.structureId,children);}
 const panelById=new Map(layout.panels.map(p=>[p.id,p]));
 for(const st of layout.structures){
  const children=panels.get(st.id)??[],list=groups.get(st.siteId)??[];
  const ordered=children.map(n=>({n,p:panelById.get(n.id)!,c:local(center(panelById.get(n.id)!),st)})).sort((a,b)=>a.c.y-b.c.y||a.c.x-b.c.x||a.n.id.localeCompare(b.n.id));
  const rows:typeof ordered[]=[];
  for(const item of ordered){const row=rows.at(-1),first=row?.[0];if(first&&Math.abs(item.c.y-first.c.y)<=Math.min(5,Math.min(first.p.w,first.p.h,item.p.w,item.p.h)*.2))row!.push(item);else rows.push([item]);}
  const rowNodes=rows.map((row,i):ExplorerNode=>{const members=row.sort((a,b)=>a.c.x-b.c.x).map(v=>v.n);return {key:`row:${st.id}:${i}`,id:`row:${st.id}:${i}`,kind:'row',label:`Row ${i+1}`,detail:`${members.length} panels`,structureId:st.id,ids:members.map(n=>n.id),children:members};});
  list.push({key:`structure:${st.id}`,id:st.id,kind:'structure',label:st.name||'Structure',detail:`${children.length} panels`,ids:[st.id],children:rowNodes});groups.set(st.siteId,list);
 }
 const siteNames=new Map(sites.map(s=>[s.id,s.name]));
 const siteNodes=[...groups].map(([id,children]):ExplorerNode=>({key:`site:${id}`,id,kind:'site',label:siteNames.get(id)||'Unlisted site',detail:`${children.length} structures`,ids:children.flatMap(s=>s.ids??[]),children}));
 const known=new Set(layout.structures.map(s=>s.id));const orphans=[...panels].filter(([id])=>!known.has(id)).flatMap(([,children])=>children);
 if(orphans.length)siteNodes.push({key:'orphan-panels',id:'orphan-panels',kind:'group',label:'Panels without structure',children:orphans});
 const group=(id:string,label:string,children:ExplorerNode[]):ExplorerNode=>({key:id,id,kind:'group',label:`${label} (${children.length})`,children});
 const invNodes=layout.inverters.map((i):ExplorerNode=>{const strings=layout.strings.filter(s=>s.inverterId===i.id),mppts=[...new Set(strings.map(s=>s.mpptNo))].sort((a,b)=>a-b);return {key:`inverter:${i.id}`,id:i.id,kind:'inverter',label:i.name,ids:[i.id],detail:`${strings.length} strings`,children:mppts.map(m=>{const assigned=strings.filter(s=>s.mpptNo===m);return {key:`mppt:${i.id}:${m}`,id:`mppt:${i.id}:${m}`,kind:'mppt',label:`MPPT ${m}`,inverterId:i.id,mpptNo:m,detail:`${assigned.length} strings`,ids:assigned.flatMap(s=>s.panelIds),children:assigned.map(s=>({key:`mppt-string:${i.id}:${m}:${s.id}`,id:s.id,kind:'string',label:s.name,detail:`${s.panelIds.length} panels · PV ${s.inputNo}`,ids:s.panelIds}))};})};});
 const boxNodes=(layout.combiners??[]).map((b):ExplorerNode=>({key:`combiner:${b.id}`,id:b.id,kind:'combiner',label:b.name,detail:`${b.inputCount} inputs · ${b.mode??'combined'}`,ids:[b.id]}));
 const stringNodes=layout.strings.map((s):ExplorerNode=>({key:`string:${s.id}`,id:s.id,kind:'string',label:s.name,detail:`${s.panelIds.length} panels · ${s.inverterId?'MPPT '+s.mpptNo:'unassigned'}`,ids:s.panelIds}));
 const assigned=new Set(layout.strings.flatMap(s=>s.panelIds));
 const constraints:ExplorerNode[]=[];
 for(const [i,p] of (layout.previousRoofLayouts??[]).entries())constraints.push({key:`previous-roof:${i}`,id:`previous-roof:${i}`,kind:"roof",label:`Roof plan ${i+1}`,points:p.boundary},...p.obstacles.map((points,j):ExplorerNode=>({key:`previous-roof:${i}:obstacle:${j}`,id:`previous-roof:${i}:obstacle:${j}`,kind:"obstacle",label:`Roof ${i+1} obstacle ${j+1}`,points})));
 if(layout.roofLayout)constraints.push({key:'roof-layout',id:'roof-layout',kind:'roof',label:'Roof boundary',detail:`${layout.roofLayout.boundary.length} vertices`,points:layout.roofLayout.boundary},...layout.roofLayout.obstacles.map((points,i):ExplorerNode=>({key:`obstacle:${i}`,id:`obstacle:${i}`,kind:'obstacle',label:`Obstacle ${i+1}`,detail:`${points.length} vertices`,points})));
 if(layout.roof){const {x,y,w,h,rotation}=layout.roof,cx=x+w/2,cy=y+h/2,a=rotation*Math.PI/180;const points=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>({x:cx+u*Math.cos(a)-v*Math.sin(a),y:cy+u*Math.sin(a)+v*Math.cos(a)}));constraints.push({key:'roof-image',id:'roof-image',kind:'roof',label:'Roof background',detail:layout.roof.mmPerUnit?'Calibrated':'Not calibrated',points});}
 return [group('sites','Sites & structures',siteNodes),group('constraints','Roof & obstacles',constraints),group('electrical','Electrical',[group('inverters','Inverters',invNodes),group('combiners','Combiners',boxNodes),group('strings','Strings',stringNodes),{key:'unassigned',id:'unassigned',kind:'group',label:'Unassigned panels',children:layout.panels.filter(p=>!assigned.has(p.id)).map(p=>({key:`unassigned:${p.id}`,id:p.id,kind:'panel',label:`Panel P${panelIndex.get(p.id)}`,ids:[p.id]}))}]),group('annotations','Annotations',(layout.annotations??[]).map(a=>({key:`annotation:${a.id}`,id:a.id,kind:'annotation',label:a.kind==='dimension'?dimensionLabel(a,{x:a.targetX,y:a.targetY},layout.roof?.mmPerUnit):a.text||'Annotation',detail:a.kind,points:[{x:a.x,y:a.y},...(a.kind==='dimension'||a.kind==='arrow'?[{x:a.targetX,y:a.targetY}]:[])]})))];
}
