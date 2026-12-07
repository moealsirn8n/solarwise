import type {Layout,Shape,Point} from './designer-rules';
import {expandedIds,shapeBounds,angle,center,fitAffected,geometryError} from './layout-geometry.ts';
export const MAX_LAYOUT_PANELS=5000;
export function layoutShapes(l:Layout):Shape[]{return [...l.structures,...l.panels,...l.inverters,...(l.combiners??[])];}
function transformSelection(l:Layout,ids:Set<string>,transform:<T extends Shape>(p:T)=>T):Layout{
 const map=<T extends Shape>(items:T[])=>items.map(p=>ids.has(p.id)?transform(p):p);
 return {...l,structures:map(l.structures),panels:map(l.panels),inverters:map(l.inverters),...(l.combiners?{combiners:map(l.combiners)}:{})};
}
export function selectionBounds(l:Layout,selection:string[]){const ids=expandedIds(l,selection,true),shapes=layoutShapes(l).filter(p=>ids.has(p.id));if(!shapes.length)return null;return shapes.map(p=>shapeBounds(p)).reduce((a,b)=>({left:Math.min(a.left,b.left),top:Math.min(a.top,b.top),right:Math.max(a.right,b.right),bottom:Math.max(a.bottom,b.bottom)}));}
export function translateCad(l:Layout,selection:string[],dx:number,dy:number):Layout{
 if(![dx,dy].every(Number.isFinite)||Math.abs(dx)>200000||Math.abs(dy)>200000)throw Error('Enter valid drawing offsets');const ids=expandedIds(l,selection,true);return transformSelection(l,ids,p=>({...p,x:p.x+dx,y:p.y+dy}));
}
export function mirrorCad(l:Layout,selection:string[],axis:'x'|'y'):Layout{
 const ids=expandedIds(l,selection,true),b=selectionBounds(l,selection);if(!b)return l;
 if(l.inverters.some(p=>ids.has(p.id))||(l.combiners??[]).some(p=>ids.has(p.id))||l.strings.some(s=>s.panelIds.some(id=>ids.has(id))))throw Error('Mirror is geometry-only. Select unconnected panels or structures; connected equipment is protected.');
 const c=(axis==='x'?b.left+b.right:b.top+b.bottom)/2;
 return fitAffected(transformSelection(l,ids,p=>({...p,[axis]:2*c-p[axis]-(axis==='x'?p.w:p.h),rotation:angle(axis==='x'?180-p.rotation:-p.rotation)})),ids);
}
export function arrayCad(l:Layout,selection:string[],rows:number,columns:number,dx:number,dy:number,makeId:()=>string):{layout:Layout;ids:string[]}{
 const selected=new Set(selection),structures=l.structures.filter(s=>selected.has(s.id));
 if(!structures.length||selection.some(id=>!structures.some(s=>s.id===id)))throw Error('Select complete structures in the Explorer for rectangular arrays.');
 if(!Number.isInteger(rows)||!Number.isInteger(columns)||rows<1||columns<1||rows>100||columns>100||rows*columns<2||![dx,dy].every(Number.isFinite)||columns>1&&dx===0||rows>1&&dy===0)throw Error('Enter valid rows, columns and nonzero pitch.');
 const copies=rows*columns-1,stIds=new Set(structures.map(s=>s.id)),panels=l.panels.filter(p=>stIds.has(p.structureId));
 if(l.structures.length+copies*structures.length>100||l.panels.length+copies*panels.length>MAX_LAYOUT_PANELS)throw Error('Array exceeds drawing limits (100 structures / 5,000 panels).');
 const out={...l,structures:[...l.structures],panels:[...l.panels]},ids:string[]=[],used=new Set(layoutShapes(l).map(p=>p.id));
 const fresh=()=>{const id=makeId();if(used.has(id))throw Error('Duplicate object ID');used.add(id);return id;};
 for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){if(!r&&!c)continue;const map=new Map<string,string>();for(const s of structures){const id=fresh();map.set(s.id,id);ids.push(id);const suffix=` array ${r+1}-${c+1}`;out.structures.push({...s,id,name:s.name.slice(0,120-suffix.length)+suffix,x:s.x+c*dx,y:s.y+r*dy});}for(const p of panels)out.panels.push({...p,id:fresh(),structureId:map.get(p.structureId)!,x:p.x+c*dx,y:p.y+r*dy});}
 if([...out.structures,...out.panels].some(p=>Math.abs(p.x)>100000||Math.abs(p.y)>100000))throw Error('Array exceeds drawing coordinates');const error=geometryError(out,l);if(error)throw Error(error);return {layout:out,ids};
}
// Session locks are editing aids, not engineering permissions or persisted design data.
export function objectLockError(before:Layout,after:Layout,locked:Set<string>):string|null{if(!locked.size)return null;const next=new Map(layoutShapes(after).map(p=>[p.id,p]));return layoutShapes(before).some(p=>locked.has(p.id)&&JSON.stringify(p)!==JSON.stringify(next.get(p.id)))?'Locked object would change. Unlock it first.':null;}
export function measurementText(a:Point,b:Point,mmPerUnit?:number){const length=Math.hypot(b.x-a.x,b.y-a.y);if(!Number.isFinite(length)||length<=0)throw Error('Select two distinct measurement points');return mmPerUnit&&Number.isFinite(mmPerUnit)&&mmPerUnit>0?`${(length*mmPerUnit/1000).toFixed(3)} m (snapshot)`:`${length.toFixed(2)} canvas units (uncalibrated snapshot)`;}
