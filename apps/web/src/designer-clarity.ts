import {validateLayout} from './designer-rules.ts';
import {footprint} from './engineering-dimensions.ts';
import type {Layout,Chain,Point,Catalog,Structure} from './designer-rules';
// Order is the canonical negative-to-positive chain, not geometric panel numbering.
export function stringSequence(l:Layout,s:Chain){
 const map=new Map(l.panels.map(p=>[p.id,p]));
 const nodes=s.panelIds.flatMap((id,j)=>{const p=map.get(id);return p?[{id,x:p.x+p.w/2,y:p.y+p.h/2,order:j+1,first:j===0,last:j===s.panelIds.length-1}]:[];});
 const segments=nodes.slice(1).map((b,j)=>{const a=nodes[j];const points:Point[]=[{x:a.x,y:a.y}];if(Math.abs(a.x-b.x)>.001&&Math.abs(a.y-b.y)>.001)points.push({x:(a.x+b.x)/2,y:a.y},{x:(a.x+b.x)/2,y:b.y});points.push({x:b.x,y:b.y});const parts=points.slice(1).map((p,k)=>({a:points[k],b:p,length:Math.hypot(p.x-points[k].x,p.y-points[k].y)}));const longest=parts.reduce((u,v)=>v.length>u.length?v:u,parts[0]);const {a:u,b:v,length}=longest;const dx=length?(v.x-u.x)/length:0,dy=length?(v.y-u.y)/length:0,x=(v.x+u.x)/2,y=(v.y+u.y)/2;const arrow=`M${x+dx*5} ${y+dy*5} L${x-dx*4-dy*4} ${y-dy*4+dx*4} L${x-dx*4+dy*4} ${y-dy*4-dx*4} Z`;return {points,arrow};});return {nodes,segments};
}
// Preserve string ordering, reject nonexistent/occupied inputs before changing any routes.
export function assignmentCandidate(l:Layout,catalog:Catalog[],id:string,inverterId:string,mpptNo:number,inputNo:number):Layout{
 const c=l.strings.find(s=>s.id===id);if(!c)throw Error('String not found');if(c.combinerId)throw Error('Detach this string using DC combiner controls first.');if((l.combiners??[]).some(b=>b.mode!=='routed'&&b.inverterId===inverterId&&b.mpptNo===mpptNo&&b.inputNo===inputNo))throw Error('PV input occupied by a combiner output.');if(!l.inverters.some(i=>i.id===inverterId))throw Error('Inverter not found');if(!Number.isInteger(mpptNo)||!Number.isInteger(inputNo)||mpptNo<1||inputNo<1)throw Error('Invalid PV input');if(l.strings.some(s=>s.id!==id&&s.inverterId===inverterId&&s.mpptNo===mpptNo&&s.inputNo===inputNo))throw Error('PV input already occupied. Choose a free input.');if(c.inverterId===inverterId&&c.mpptNo===mpptNo&&c.inputNo===inputNo)return l;
 const next={...l,strings:l.strings.map(s=>s.id===id?{...s,inverterId,mpptNo,inputNo,positivePath:[],negativePath:[]}:s)};const errors=validateLayout(next,catalog).errors;if(errors.length)throw Error(errors.join('; '));return next;
}
export function dimensionState(l:Layout,s:Structure,catalog:Catalog[]){const ps=l.panels.filter(p=>p.structureId===s.id);if(!ps.length)return 'No panels · dimensions pending';if(!s.physical)return 'Enable physical dimensions';if(ps.some(p=>{const spec=catalog.find(c=>c.id===p.equipmentId)?.specifications;return !(Number(spec?.widthMm)>0&&Number(spec?.lengthMm)>0);}))return 'Panel dimensions missing';return footprint(l,s,catalog)?'':'Irregular grid · dimensions unavailable';}
