import type {Layout} from './designer-rules';
import type {ScheduleCatalog} from './designer-documentation';
export const drawingModes=['physical','mppt','strings','wiring','clean','numbering'] as const;
export type DrawingMode=typeof drawingModes[number];
export const drawingNames:Record<DrawingMode,string>={physical:'Physical layout',mppt:'MPPT color',strings:'String sequence',wiring:'Wiring / polarity',clean:'Clean installation layout',numbering:'Panel numbering'};
export function orderedDrawingModes(selected:readonly DrawingMode[]){return drawingModes.filter(v=>selected.includes(v));}
export function drawingDisplay(mode:DrawingMode){return {dimensions:mode==='physical',series:mode==='strings'||mode==='wiring',homeruns:mode==='wiring',sequence:mode==='strings'||mode==='wiring',polarity:mode==='wiring',labels:mode!=='clean',numbers:mode==='numbering'};}
export type ExportSite={id:string;name?:string;area?:string|null;address?:string|null};
export type ExportProjectDetails={client:string;sites:string;area:string;address:string;villa:string;plot:string;systemType:string;dc:string;ac:string;ratio:string;modules:string;inverters:string;strings:string;optimizers:string};
const text=(v:unknown)=>typeof v==='string'?v.trim():'';
const join=(vs:string[])=>Array.from(new Set(vs.filter(Boolean))).join(' / ');
export function exportProjectDetails(l:Layout,catalog:ScheduleCatalog[],sites:ExportSite[],project:{client?:string;systemType?:string;villa?:string;plot?:string;optimizerModel?:string;optimizerCount?:number}):ExportProjectDetails{
 const cat=new Map(catalog.map(c=>[c.id,c]));const ids=new Set(l.structures.map(s=>s.siteId));const covered=sites.filter(s=>ids.has(s.id));
 // Do not attribute a drawing to the currently selected editor site or guess missing villa/plot fields.
 const used=ids.size?covered:sites.length===1?sites:[];const missing=ids.size-covered.length;
 const siteLabel=join(used.map(s=>text(s.name)))+(missing?`${used.length?' / ':''}${missing} site(s) unavailable`:'');
 const modelList=(items:{equipmentId:string}[],field:string,unit:string)=>{const counts=new Map<string,number>();for(const i of items)counts.set(i.equipmentId,(counts.get(i.equipmentId)??0)+1);return [...counts].map(([id,n])=>{const c=cat.get(id),name=[text(c?.manufacturer),text(c?.model)].filter(Boolean).join(' ')||'Unknown model',power=rating(c?.specifications[field]);return `${n} × ${name}${power===null?'':` (${power} ${unit})`}`;}).join(' / ')||'—';};
 const rating=(v:unknown)=>{const n=typeof v==='number'||(typeof v==='string'&&v.trim())?Number(v):NaN;return Number.isFinite(n)&&n>0?n:null;};
 const sum=(items:{equipmentId:string}[],field:string)=>{const vals=items.map(i=>rating(cat.get(i.equipmentId)?.specifications[field]));return vals.some(v=>v===null)?null:vals.reduce<number>((n,v)=>n+(v??0),0);};
 const watts=sum(l.panels,'ratedPowerW'),dc=watts===null?null:watts/1000,ac=sum(l.inverters,'ratedPowerKw');const known=new Set(l.panels.map(p=>p.id));const assigned=new Set(l.strings.flatMap(s=>s.panelIds).filter(id=>known.has(id))).size;const lengths=[...new Set(l.strings.map(s=>s.panelIds.length))].sort((a,b)=>a-b);
 return {client:text(project.client)||'—',sites:siteLabel||'—',area:join(used.map(s=>text(s.area)))||'—',address:join(used.map(s=>text(s.address)))||'—',villa:text(project.villa),plot:text(project.plot),systemType:({ON_GRID:'On-grid',OFF_GRID:'Off-grid',HYBRID:'Hybrid'} as Record<string,string>)[project.systemType??'']||text(project.systemType)||'—',dc:dc===null?'—':`${dc.toFixed(3)} kWp`,ac:ac===null?'—':`${ac.toFixed(3)} kW`,ratio:dc!==null&&ac!==null&&ac>0?(dc/ac).toFixed(3):'—',modules:modelList(l.panels,'ratedPowerW','Wp'),inverters:modelList(l.inverters,'ratedPowerKw','kW'),strings:`${l.strings.length} strings · ${assigned}/${l.panels.length} assigned${lengths.length?` · ${lengths.join('/')} panels/string`:''}`,optimizers:project.optimizerCount&&project.optimizerCount>0?`${project.optimizerCount} × ${text(project.optimizerModel)||'model not recorded'}`:text(project.optimizerModel)||'Not recorded'};
}
