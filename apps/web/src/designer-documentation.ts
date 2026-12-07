import type {Layout,Point,Annotation,DrawingBranding,Catalog} from './designer-rules';
import {stringElectrical} from './engineering-dimensions.ts';
export const stringColors=['#2464a1','#11846f','#be852a','#914a9c','#c75540','#527b39'] as const;
export type ExportPreset='current'|'layout'|'wiring'|'complete';
export const MAX_ANNOTATIONS=100;
export const MAX_LOGO=160000;
export type ScheduleCatalog=Catalog & {manufacturer?:string;model?:string;revisionNo?:number};
export type ScheduleRow={cells:string[];color?:string};
export type ScheduleTable={title:string;subtitle:string;columns:{label:string;width:number}[];rows:ScheduleRow[]};
export type SchedulePage={table:ScheduleTable;rows:ScheduleRow[];part:number;parts:number};
const coord=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=100000;
export function changeAnnotation(layout:Layout,id:string,update:Partial<Omit<Annotation,'id'|'kind'>>):Layout{
 const a=layout.annotations?.find(a=>a.id===id);if(!a)throw Error('Select an existing annotation');
 const next={...a,...update,text:(update.text??a.text).trim()};
 if(!next.text||next.text.length>160||!coord(next.x)||!coord(next.y)||!coord(next.targetX)||!coord(next.targetY)||!Number.isFinite(next.size)||next.size<10||next.size>48)throw Error('Invalid annotation: text (1–160 characters), size (10–48), or coordinates');
 if(next.dimensionOffset!==undefined&&!coord(next.dimensionOffset))throw Error('Invalid dimension offset');
 if((next.kind==='arrow'||next.kind==='dimension')&&Math.hypot(next.targetX-next.x,next.targetY-next.y)<1)throw Error('Arrow must have distinct endpoints');
 if(next.kind==='dimension')next.text=dimensionLabel({x:next.x,y:next.y},{x:next.targetX,y:next.targetY},layout.roof?.mmPerUnit);
 return {...layout,annotations:layout.annotations!.map(v=>v.id===id?next:v)};
}
export function addAnnotation(layout:Layout,id:string,kind:Annotation['kind'],p:Point,text:string):Layout{
 if((layout.annotations?.length??0)>=MAX_ANNOTATIONS)throw Error('Maximum 100 annotations per drawing');
 if([...layout.structures,...layout.panels,...layout.inverters,...layout.strings,...layout.annotations??[]].some(a=>a.id===id))throw Error('Duplicate annotation identity');
 const targetX=p.x>99940?p.x-60:p.x+60,targetY=p.y>99960?p.y-40:p.y+40;
 const a:Annotation={id,kind,x:p.x,y:p.y,targetX,targetY,text,size:14};
 return changeAnnotation({...layout,annotations:[...layout.annotations??[],a]},id,{});
}
export function removeAnnotation(l:Layout,id:string):Layout{return {...l,annotations:(l.annotations??[]).filter(a=>a.id!==id)};}
export function arrowHead(a:Point,b:Point,size:number):Point[]{const angle=Math.atan2(b.y-a.y,b.x-a.x),r=Math.max(7,size*.7);return [b,{x:b.x-r*Math.cos(angle-.5),y:b.y-r*Math.sin(angle-.5)},{x:b.x-r*Math.cos(angle+.5),y:b.y-r*Math.sin(angle+.5)}];}
export function validLogo(v:string){return v.length<=MAX_LOGO&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);}
export function updateBranding(l:Layout,patch:Partial<DrawingBranding>):Layout{const b={...l.branding,...patch};for(const k of ['company','drawingNo','preparedBy'] as const){if(b[k]!==undefined){b[k]=b[k]!.trim();if(b[k]!.length>100)throw Error('Branding fields must be at most 100 characters');}}if(b.logo&&!validLogo(b.logo))throw Error('Logo must be an embedded PNG or JPEG up to 160,000 characters');return {...l,branding:b};}
export function presetSettings(p:Exclude<ExportPreset,'current'>){return {view:p==='layout'?'physical':'wiring',sequence:p!=='layout',legend:p!=='layout',schedules:p==='complete',dimensions:p!=='wiring',wiring:p!=='layout'};}
const f=(n:unknown,places=1)=>typeof n==='number'&&Number.isFinite(n)&&n>0?n.toFixed(places):'—';
const label=(c:ScheduleCatalog|undefined)=>c?[c.manufacturer,c.model].filter(Boolean).join(' ')||'Catalog model (name unavailable)':'Unknown model';
export function schedules(l:Layout,catalog:ScheduleCatalog[]):ScheduleTable[]{
 const cat=new Map(catalog.map(c=>[c.id,c]));const iMap=new Map(l.inverters.map(i=>[i.id,i]));
 const stringRows=l.strings.map((s,i)=>{const e=stringElectrical(l,s.panelIds,catalog,l.climate?.coldC??null);const inverter=s.inverterId?iMap.get(s.inverterId):undefined;return {color:stringColors[i%stringColors.length],cells:[s.name,String(s.panelIds.length),f(e?.voc),f(e?.vmp),f(e?.coldVoc),f(e?.kwp,3),inverter?.name??'Unassigned',inverter?`${s.combinerId?((l.combiners??[]).find(b=>b.id===s.combinerId)?.name??'Combiner')+' '+s.combinerInputNo+' → ':''}${s.mpptNo} / ${s.inputNo}`:'—']};});
 const counts=new Map<string,{type:string;id:string;qty:number}>();for(const [type,items] of [['PV module',l.panels],['Inverter',l.inverters]] as const){for(const item of items){const key=type+'/'+item.equipmentId,r=counts.get(key)??{type,id:item.equipmentId,qty:0};r.qty++;counts.set(key,r);}}
 for(const b of l.combiners??[]){const id=b.equipmentId??b.id,key="DC combiner/"+id,r=counts.get(key)??{type:"DC combiner",id,qty:0};r.qty++;counts.set(key,r);}
 const eqRows=[...counts.values()].map(r=>{const c=cat.get(r.id),p=r.type==='PV module'?c?.specifications.ratedPowerW:c?.specifications.ratedPowerKw;const unit=r.type==='PV module'?' Wp':' kW';const rated=f(p,2);return {cells:[r.type,label(c),c?.revisionNo==null?'—':String(c.revisionNo),String(r.qty),rated==='—'?rated:rated+unit]};});
 return [{title:'String schedule',subtitle:'STC voltages and DC capacity from recorded module data. Cold Voc requires valid module temperature coefficients and design temperature. — = unavailable; unassigned strings are included.',columns:[{label:'String',width:18},{label:'Modules',width:9},{label:'Voc (V)',width:10},{label:'Vmp (V)',width:10},{label:'Cold Voc (V)',width:12},{label:'DC kWp',width:11},{label:'Inverter',width:20},{label:'MPPT / PV',width:10}],rows:stringRows},{title:'Equipment schedule',subtitle:'Quantities and ratings from components in this drawing only; not a procurement BOM. Model revisions are listed separately.',columns:[{label:'Type',width:17},{label:'Manufacturer / model',width:48},{label:'Rev.',width:9},{label:'Qty',width:9},{label:'Unit rating',width:17}],rows:eqRows}];
}
export function paginateSchedules(tables:ScheduleTable[],pageSize=18):SchedulePage[]{if(!Number.isInteger(pageSize)||pageSize<1||pageSize>18)throw Error('Invalid schedule page size');return tables.flatMap(table=>{const parts=Math.max(1,Math.ceil(table.rows.length/pageSize));return Array.from({length:parts},(_,i)=>({table,rows:table.rows.slice(i*pageSize,(i+1)*pageSize),part:i+1,parts}));});}

export function dimensionLabel(a:Point,b:Point,scale?:number):string {const length=Math.hypot(b.x-a.x,b.y-a.y);return scale&&Number.isFinite(scale)&&scale>0?`${(length*scale/1000).toFixed(3)} m`:`${length.toFixed(2)} canvas units`; }
