import type {Point,Layout,Chain} from './designer-rules';
import {orthogonal,routeCable} from './engineering-dimensions.ts';
import type {Box} from './engineering-dimensions.ts';
export type Polarity='+'|'-';
export const pathKey=(pol:Polarity)=>pol==='+'?'positivePath':'negativePath';
const same=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)<1e-7;
export function compactPath(points:Point[]):Point[]{const dedup=points.filter((p,j)=>!j||!same(p,points[j-1]));const out:Point[]=[];for(const p of dedup){while(out.length>=2){const a=out[out.length-2],b=out[out.length-1];const ux=b.x-a.x,uy=b.y-a.y,vx=p.x-b.x,vy=p.y-b.y;if(Math.abs(ux*vy-uy*vx)>1e-7||ux*vx+uy*vy<0)break;out.pop();}out.push(p);}return out;}
export function terminalLead(p:Point,rotation:number,distance:number):Point{const r=rotation*Math.PI/180;return {x:p.x+Math.cos(r)*distance,y:p.y+Math.sin(r)*distance};}
// The final approach always comes from the exterior of the inverter, not along its terminal column.
export function homeRun(a:Point,b:Point,sourceRotation:number,targetRotation:number,pol:Polarity,bends:Point[],boxes:Box[]){
 const start=terminalLead(a,sourceRotation,pol==='+'?14:-14),end=terminalLead(b,targetRotation,-24);
 const core=compactPath(bends.length?orthogonal([start,...bends,end]):routeCable(start,end,boxes,pol==='+'?8:-8).points);
 return {core,points:compactPath([a,...core,b])};
}
// Move a segment perpendicular to itself. Connection endpoints are immutable; add elbows at boundaries.
export function shiftSegment(core:Point[],index:number,target:Point,keepPoints=false):Point[]{
 const a=core[index],b=core[index+1];if(!a||!b||same(a,b)||!Number.isFinite(target.x)||!Number.isFinite(target.y))throw Error('Select a valid cable segment');
 const horizontal=Math.abs(a.y-b.y)<1e-7;if(!horizontal&&Math.abs(a.x-b.x)>=1e-7)throw Error('Only orthogonal segments can be moved');
 const axis=horizontal?'y':'x',v=target[axis];if(Math.abs(v)>100000)throw Error('Invalid route coordinate');
 const moved=[{...a,[axis]:v},{...b,[axis]:v}];
 const before=core.slice(0,index),after=core.slice(index+2),aligned=(u:Point,v:Point)=>Math.abs(u.x-v.x)<1e-7||Math.abs(u.y-v.y)<1e-7;const raw=[...before,...(!before.length||!aligned(before.at(-1)!,moved[0])?[a]:[]),...moved,...(!after.length||!aligned(after[0],moved[1])?[b]:[]),...after];const points=keepPoints?raw.filter((p,i)=>!i||!same(p,raw[i-1])):compactPath(raw);
 const stored=points.slice(1,-1);if(stored.length>50||stored.some(p=>![p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)))throw Error('Route exceeds 50 bend points or canvas limits');return stored;
}
// Pick the closest non-zero, orthogonal leg even when the pointer lands on an endpoint lead.
export function nearestCableSegment(core:Point[],p:Point):number|null{let best:number|null=null,dist=Infinity;for(let i=0;i<core.length-1;i++){const a=core[i],b=core[i+1],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;if(len<1e-14||Math.abs(dx)>=1e-7&&Math.abs(dy)>=1e-7)continue;const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len));const d=(p.x-a.x-dx*t)**2+(p.y-a.y-dy*t)**2;if(d<dist){dist=d;best=i;}}return best;}
// Preserve the click offset (including a pointer within the hit stroke but not on its center).
export function dragSegmentTarget(core:Point[],index:number,start:Point,current:Point,step=0):Point{const a=core[index],b=core[index+1];if(!a||!b||same(a,b))throw Error('Select a valid cable segment');const axis=Math.abs(a.y-b.y)<1e-7?'y':'x';const delta=current[axis]-start[axis];if(Math.abs(delta)<1e-7)return {...a};const v=a[axis]+delta;return {...a,[axis]:step>0?Math.round(v/step)*step:v};}
// Insert an explicit waypoint on any displayed leg. Preserve earlier stored anchors, including collinear points.
export function editableRouteCore(core:Point[],stored:Point[]){return stored.length&&core.length>=2?orthogonal([core[0],...stored,core.at(-1)!]).filter((p,i,all)=>!i||!same(p,all[i-1])):core;}
export function insertRoutePoint(core:Point[],stored:Point[],p:Point):{bends:Point[];index:number}{
 if(core.length<2)throw Error('Cable has no editable length');const a=core[0],b=core.at(-1)!;
 // Materialize orthogonal elbows before inserting so the original geometry does not change.
 const points=editableRouteCore(core,stored);const anchors=points.slice(1,-1);let best:{index:number;point:Point;dist:number}|null=null;
 for(let i=0;i<points.length-1;i++){const u=points[i],v=points[i+1],dx=v.x-u.x,dy=v.y-u.y,len=dx*dx+dy*dy;if(len<1e-14)continue;const t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.y-u.y)*dy)/len));const q={x:u.x+t*dx,y:u.y+t*dy},dist=(q.x-p.x)**2+(q.y-p.y)**2;if(!best||dist<best.dist)best={index:i,point:q,dist};}
 if(!best)throw Error('Cable has no editable segment');const n=best.point;const existing=anchors.findIndex(v=>same(v,n));if(same(n,a)||same(n,b))throw Error('Click between the cable endpoints to add a point');const bends=existing>=0?anchors:[...anchors.slice(0,best.index),n,...anchors.slice(best.index)];if(bends.length>50)throw Error('Maximum 50 points per cable. Remove a point or reset the route.');if(bends.some(q=>![q.x,q.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=100000)))throw Error('Invalid route coordinate');return {bends,index:existing>=0?existing:best.index};
}
export function moveRoutePoint(bends:Point[],index:number,start:Point,current:Point,step=0){const original=bends[index];if(!original)throw Error('Select an existing cable point');const q={x:original.x+current.x-start.x,y:original.y+current.y-start.y};if(step>0){q.x=Math.round(q.x/step)*step;q.y=Math.round(q.y/step)*step;}if(![q.x,q.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=100000))throw Error('Invalid route coordinate');return bends.map((p,j)=>j===index?q:p);}
export function routeMidpoint(core:Point[]){const parts=core.slice(1).map((b,j)=>({a:core[j],b,length:Math.hypot(b.x-core[j].x,b.y-core[j].y)}));const p=parts.reduce<typeof parts[number]|undefined>((a,b)=>!a||b.length>a.length?b:a,undefined);return p?{x:(p.a.x+p.b.x)/2,y:(p.a.y+p.b.y)/2}:core[0];}
export function cableLabel(s:Chain,index:number,pol:Polarity,mode:'full'|'compact'|'off'){return mode==='compact'?`S${index+1} ${pol}`:`${s.name.length>26?s.name.slice(0,25)+'…':s.name} ${pol}`;}
export type EditLocks={structures:boolean;inverters:boolean;strings:boolean};
export function lockError(before:Layout,after:Layout,locks:EditLocks){if(locks.structures&&(JSON.stringify(before.structures)!==JSON.stringify(after.structures)||JSON.stringify(before.panels)!==JSON.stringify(after.panels)))return 'Structures and panels are locked. Unlock them to edit.';if(locks.inverters&&(JSON.stringify(before.inverters)!==JSON.stringify(after.inverters)||JSON.stringify(before.combiners??[])!==JSON.stringify(after.combiners??[])))return 'Inverters are locked. Unlock them to edit.';if(locks.strings&&(JSON.stringify(before.strings)!==JSON.stringify(after.strings)||JSON.stringify(before.combiners??[])!==JSON.stringify(after.combiners??[])))return 'String wiring is locked. Unlock it to edit.';return '';}
export function sheetSize(paper:'A3'|'A4'){return paper==='A3'?{w:4000,h:2770}:{w:2770,h:1900};}
export function viewTitle(view:string){return ({physical:'Physical layout',strings:'String sequence',mppt:'MPPT colors',wiring:'Wiring / polarity',installation:'Installation progress'} as Record<string,string>)[view]??'Solar layout';}

// A full selection of the panels on a structure is equivalent to selecting the structure itself.
export function completeStructureIds(l:Layout,selected:string[]){const ids=new Set(selected);return l.structures.filter(s=>{const ps=l.panels.filter(p=>p.structureId===s.id);return ids.has(s.id)||(ps.length>0&&ps.every(p=>ids.has(p.id)));}).map(s=>s.id);}
export function localIsoDate(date:Date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export function uprightAdjustment(angle:number){const r=((angle%360)+360)%360;return r>90&&r<=270?180:0;}
