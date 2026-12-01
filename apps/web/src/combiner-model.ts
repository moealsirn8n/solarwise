import type {Layout,Chain,Combiner,Catalog,Point} from './designer-rules';
import {combinerIntegrity,outputKey,routedCombiner} from './designer-rules.ts';
export const disconnectCombiner=(s:Chain):Chain=>({...s,combinerId:undefined,combinerInputNo:undefined,inverterId:null,positivePath:[],negativePath:[]});
// Input slots are explicit; changing destination resets affected route points but not string series wiring.
export type Destination=Pick<Combiner,'inverterId'|'mpptNo'|'inputNo'>;
export function applyCombiner(layout:Layout,box:Combiner,assignments:Record<number,string>,catalog:Catalog[],destinations:Record<number,Destination>={}):Layout{
 const assigned=Object.entries(assignments).filter(([,id])=>id).map(([n,id])=>({n:Number(n),id}));
 if(new Set(assigned.map(a=>a.id)).size!==assigned.length)throw Error('A string can occupy only one combiner input.');
 if(assigned.some(a=>!Number.isInteger(a.n)||a.n<1||a.n>box.inputCount||!layout.strings.some(s=>s.id===a.id)))throw Error('Invalid combiner input or string.');
 if(routedCombiner(box)&&assigned.some(a=>!destinations[a.n]))throw Error('Choose an output destination for every connected string.');
 if(routedCombiner(box)&&assigned.length){const first=destinations[assigned[0].n];box={...box,...first};}
 const old=layout.combiners?.find(b=>b.id===box.id);const selected=new Map(assigned.map(a=>[a.id,a.n]));
 if(layout.strings.some(s=>selected.has(s.id)&&s.combinerId&&s.combinerId!==box.id))throw Error('Detach the string from its other combiner first.');
 const strings=layout.strings.map(s=>{const n=selected.get(s.id);if(n!==undefined){const destination=routedCombiner(box)?destinations[n]:box;const same=s.combinerId===box.id&&s.combinerInputNo===n&&outputKey(s)===outputKey(destination);return {...s,combinerId:box.id,combinerInputNo:n,inverterId:destination.inverterId,mpptNo:destination.mpptNo,inputNo:destination.inputNo,positivePath:same?s.positivePath:[],negativePath:same?s.negativePath:[]};}return s.combinerId===box.id?disconnectCombiner(s):s;});
 const next={...layout,combiners:old?(layout.combiners??[]).map(b=>b.id===box.id?box:b):[...(layout.combiners??[]),box],strings};
 const errors=combinerIntegrity(next,catalog);if(errors.length)throw Error(errors.join('; '));return next;
}
export function removeCombiner(l:Layout,id:string):Layout{return {...l,combiners:(l.combiners??[]).filter(b=>b.id!==id),strings:l.strings.map(s=>s.combinerId===id?disconnectCombiner(s):s)};}
const rotated=(b:Combiner,p:Point):Point=>{const a=b.rotation*Math.PI/180,cx=b.x+b.w/2,cy=b.y+b.h/2,x=p.x-cx,y=p.y-cy;return{x:cx+x*Math.cos(a)-y*Math.sin(a),y:cy+x*Math.sin(a)+y*Math.cos(a)};};
export const combinerTerminal=(b:Combiner,n:number,pol:'+'|'-')=>rotated(b,{x:b.x,y:b.y+48+(n-1)*24+(pol==='+'?6:-6)});
export const combinerOutput=(b:Combiner,pol:'+'|'-',n=1)=>rotated(b,{x:b.x+b.w,y:routedCombiner(b)?b.y+48+(n-1)*24+(pol==='+'?6:-6):b.y+b.h/2+(pol==='+'?7:-7)});
