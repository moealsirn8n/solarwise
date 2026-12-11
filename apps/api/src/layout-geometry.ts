import type {Layout,Panel,Point,Shape,Structure} from './designer-rules';
export const angle=(v:number)=>((v%360)+360)%360;
export const center=(s:Shape):Point=>({x:s.x+s.w/2,y:s.y+s.h/2});
export function rotate(p:Point,o:Point,degrees:number):Point {const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x-o.x,y=p.y-o.y;return{x:o.x+x*c-y*s,y:o.y+x*s+y*c};}
export function corners(s:Shape):Point[]{const c=center(s);return [{x:s.x,y:s.y},{x:s.x+s.w,y:s.y},{x:s.x+s.w,y:s.y+s.h},{x:s.x,y:s.y+s.h}].map(p=>rotate(p,c,s.rotation));}
export const local=(p:Point,s:Shape)=>rotate(p,center(s),-s.rotation);
export const world=(p:Point,s:Shape)=>rotate(p,center(s),s.rotation);
export const gapOf=(s?:Structure)=>s?.panelGap??5;
const epsilon=1e-6;
function segmentDistance(p:Point,a:Point,b:Point){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
// Exact separation for oriented rectangles, including diagonal corners. Negative means intersection.
export function panelClearance(a:Shape,b:Shape):number {const A=corners(a),B=corners(b);let separated=false;for(const s of [a,b]){const t=s.rotation*Math.PI/180;for(const u of [{x:Math.cos(t),y:Math.sin(t)},{x:-Math.sin(t),y:Math.cos(t)}]){const p=A.map(v=>v.x*u.x+v.y*u.y),q=B.map(v=>v.x*u.x+v.y*u.y);if(Math.max(Math.min(...q)-Math.max(...p),Math.min(...p)-Math.max(...q))>=-epsilon)separated=true;}}if(!separated)return -1;let best=Infinity;for(const [P,Q] of [[A,B],[B,A]])for(const p of P)for(let j=0;j<4;j++)best=Math.min(best,segmentDistance(p,Q[j],Q[(j+1)%4]));return best;}
export type Bounds={left:number;top:number;right:number;bottom:number};
export function shapeBounds(s:Shape,pad=0):Bounds {const c=center(s),a=s.rotation*Math.PI/180,hw=(Math.abs(Math.cos(a))*s.w+Math.abs(Math.sin(a))*s.h)/2,hh=(Math.abs(Math.sin(a))*s.w+Math.abs(Math.cos(a))*s.h)/2;return {left:c.x-hw-pad,top:c.y-hh-pad,right:c.x+hw+pad,bottom:c.y+hh+pad};}
const intersects=(a:Bounds,b:Bounds)=>a.left<=b.right&&a.right>=b.left&&a.top<=b.bottom&&a.bottom>=b.top;
type SpatialEntry={index:number;bounds:Bounds};
type SpatialNode={bounds:Bounds;entries?:SpatialEntry[];left?:SpatialNode;right?:SpatialNode};
function buildSpatial(entries:SpatialEntry[]):SpatialNode|undefined {if(!entries.length)return undefined;const bounds=entries.reduce((a,v)=>({left:Math.min(a.left,v.bounds.left),top:Math.min(a.top,v.bounds.top),right:Math.max(a.right,v.bounds.right),bottom:Math.max(a.bottom,v.bounds.bottom)}),{left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity});if(entries.length<=12)return {bounds,entries};const x=bounds.right-bounds.left>=bounds.bottom-bounds.top;entries.sort((a,b)=>x?(a.bounds.left+a.bounds.right)-(b.bounds.left+b.bounds.right):(a.bounds.top+a.bounds.bottom)-(b.bounds.top+b.bounds.bottom));const mid=Math.floor(entries.length/2);return {bounds,left:buildSpatial(entries.slice(0,mid)),right:buildSpatial(entries.slice(mid))};}
export function spatialIndex(shapes:Shape[],padding:(shape:Shape,index:number)=>number=()=>0){const bounds=shapes.map((shape,i)=>shapeBounds(shape,padding(shape,i)));const tree=buildSpatial(bounds.map((b,index)=>({bounds:b,index})));return {bounds,query(area:Bounds):number[]{const out:number[]=[];const visit=(n?:SpatialNode)=>{if(!n||!intersects(area,n.bounds))return;if(n.entries){for(const e of n.entries)if(intersects(area,e.bounds))out.push(e.index);}else{visit(n.left);visit(n.right);}};visit(tree);return out;}};}
export function geometryError(l:Layout,before?:Layout):string|null {const st=new Map(l.structures.map(s=>[s.id,s])),old=new Map(before?.panels.map(p=>[p.id,p])??[]),oldSt=new Map(before?.structures.map(s=>[s.id,s])??[]);const changed=(p:Panel)=>{const q=old.get(p.id);return !q||p.x!==q.x||p.y!==q.y||p.w!==q.w||p.h!==q.h||p.rotation!==q.rotation||p.structureId!==q.structureId||gapOf(st.get(p.structureId))!==gapOf(oldSt.get(p.structureId));};const changedIds=new Set(l.panels.filter(changed).map(p=>p.id));const changedStructures=new Set(l.structures.filter(s=>JSON.stringify(s)!==JSON.stringify(oldSt.get(s.id))).map(s=>s.id));const index=spatialIndex(l.panels,(_p,i)=>gapOf(st.get(l.panels[i].structureId))+epsilon);for(let i=0;i<l.panels.length;i++){const a=l.panels[i],s=st.get(a.structureId);if(!s)return `Panel P${i+1} has no structure`;if(!before||changedIds.has(a.id)||changedStructures.has(s.id)){if(corners(a).some(p=>{const q=local(p,s);return q.x<s.x-epsilon||q.x>s.x+s.w+epsilon||q.y<s.y-epsilon||q.y>s.y+s.h+epsilon;}))return `Panel P${i+1} is outside ${s.name}. Fit or arrange the structure first.`;}for(const j of index.query(index.bounds[i]).filter(j=>j>i).sort((a,b)=>a-b)){const b=l.panels[j];if(before&&!changedIds.has(a.id)&&!changedIds.has(b.id))continue;const gap=Math.max(gapOf(s),gapOf(st.get(b.structureId)));if(Math.hypot(center(a).x-center(b).x,center(a).y-center(b).y)>Math.hypot(a.w,a.h)/2+Math.hypot(b.w,b.h)/2+gap)continue;if(panelClearance(a,b)<gap-epsilon)return `Panels P${i+1} and P${j+1} are too close or overlap (minimum gap ${gap}).`;}}return null;}
export function expandedIds(l:Layout,ids:string[],lockedDrag=false):Set<string>{const out=new Set(ids);if(lockedDrag)for(const p of l.panels)if(out.has(p.id)&&l.structures.some(s=>s.id===p.structureId&&s.panelsLocked))out.add(p.structureId);for(const p of l.panels)if(out.has(p.structureId))out.add(p.id);return out;}
export function fitStructure(l:Layout,id:string,expandOnly=false):Layout {const s=l.structures.find(v=>v.id===id);if(!s)return l;const ps=l.panels.filter(p=>p.structureId===id);if(!ps.length)return l;const pts=ps.flatMap(p=>corners(p).map(q=>local(q,s)));const padding=12;let x=Math.min(...pts.map(p=>p.x))-padding,y=Math.min(...pts.map(p=>p.y))-28,r=Math.max(...pts.map(p=>p.x))+padding,b=Math.max(...pts.map(p=>p.y))+padding;if(expandOnly){x=Math.min(x,s.x);y=Math.min(y,s.y);r=Math.max(r,s.x+s.w);b=Math.max(b,s.y+s.h);}const c=world({x:(x+r)/2,y:(y+b)/2},s);const w=r-x,h=b-y;return {...l,structures:l.structures.map(v=>v.id===id?{...v,x:c.x-w/2,y:c.y-h/2,w,h}:v)};}
export function fitAffected(l:Layout,ids:Set<string>):Layout {let next=l;for(const s of l.structures)if(!ids.has(s.id)&&l.panels.some(p=>p.structureId===s.id&&ids.has(p.id)))next=fitStructure(next,s.id,true);return next;}
// Spread existing grid rows or columns only when their new panel footprints need clearance.
function spacedPanelCenters(panels:Panel[],structure:Structure,axis:'x'|'y'){
 const sorted=panels.map(panel=>{
  const position=local(center(panel),structure)[axis];
  const bounds=shapeBounds({...panel,rotation:panel.rotation-structure.rotation});
  const width=axis==='x'?bounds.right-bounds.left:bounds.bottom-bounds.top;
  return {id:panel.id,position,half:width/2};
 }).sort((a,b)=>a.position-b.position);
 const bands:{position:number;half:number;ids:string[];offset:number}[]=[];
 for(const item of sorted){
  const band=bands.at(-1);
  if(band&&Math.abs(band.position-item.position)<epsilon){band.ids.push(item.id);band.half=Math.max(band.half,item.half);}
  else bands.push({position:item.position,half:item.half,ids:[item.id],offset:0});
 }
 for(let i=1;i<bands.length;i++){
  const previous=bands[i-1],band=bands[i];
  band.offset=Math.max(0,previous.position+previous.offset+previous.half+gapOf(structure)+band.half-band.position);
 }
 const shift=(bands.at(-1)?.offset??0)/2;
 const positions=new Map<string,number>();
 for(const band of bands)for(const id of band.ids)positions.set(id,band.position+band.offset-shift);
 return positions;
}
export function turnPanelOrientation(layout:Layout,selection:string[]):Layout{
 const ids=expandedIds(layout,selection);
 const changed=layout.panels.filter(p=>ids.has(p.id));
 if(!changed.length)return layout;
 let next={...layout,panels:layout.panels.map(p=>ids.has(p.id)?{...p,rotation:angle(p.rotation+90)}:p)};
 for(const structureId of new Set(changed.map(p=>p.structureId))){
  const structure=layout.structures.find(s=>s.id===structureId)!;
  const panels=next.panels.filter(p=>p.structureId===structureId);
  // Check panel spacing independently of the frame, which can grow to fit.
  const localLayout=fitStructure({...next,structures:[structure],panels},structureId,true);
  if(geometryError(localLayout,layout)){
   const xs=spacedPanelCenters(panels,structure,'x'),ys=spacedPanelCenters(panels,structure,'y');
   next={...next,panels:next.panels.map(p=>{
    if(p.structureId!==structureId)return p;
    const c=world({x:xs.get(p.id)!,y:ys.get(p.id)!},structure);
    return {...p,x:c.x-p.w/2,y:c.y-p.h/2};
   })};
  }
  const outside=next.panels.some(p=>p.structureId===structureId&&corners(p).some(c=>{
   const q=local(c,structure);
   return q.x<structure.x-epsilon||q.y<structure.y-epsilon||q.x>structure.x+structure.w+epsilon||q.y>structure.y+structure.h+epsilon;
  }));
  if(outside)next=fitStructure(next,structureId,true);
 }
 return next;
}
export function rotateSelection(l:Layout,selection:string[],delta:number):Layout {const ids=expandedIds(l,selection),all=[...l.structures,...l.panels,...l.inverters,...(l.combiners??[])].filter(s=>ids.has(s.id));if(!all.length)return l;const pts=all.flatMap(corners);const pivot=all.length===1?center(all[0]):{x:(Math.min(...pts.map(p=>p.x))+Math.max(...pts.map(p=>p.x)))/2,y:(Math.min(...pts.map(p=>p.y))+Math.max(...pts.map(p=>p.y)))/2};const transform=<T extends Shape>(s:T):T=>{if(!ids.has(s.id))return s;const c=rotate(center(s),pivot,delta);return {...s,x:c.x-s.w/2,y:c.y-s.h/2,rotation:angle(s.rotation+delta)};};return fitAffected({...l,structures:l.structures.map(transform),panels:l.panels.map(transform),inverters:l.inverters.map(transform),...(l.combiners?{combiners:l.combiners.map(transform)}:{})},ids);}
// Place panels in the structure's local axes. Each cell accommodates the largest rotated footprint.
export function arrange(l:Layout,id:string,ids:string[],columns:number,delta=0,requestedGap?:number,append=false,at?:Point):Layout {const s=l.structures.find(v=>v.id===id);if(!s||!Number.isInteger(columns)||columns<1||columns>100)throw Error('Select a structure and 1–100 columns');const g=requestedGap??gapOf(s);if(!Number.isFinite(g)||g<1||g>1000)throw Error('Panel gap must be 1–1000 canvas units');const requested=new Set(ids);const selected=l.panels.filter(p=>p.structureId===id&&requested.has(p.id));if(!selected.length)return l;const rest=l.panels.filter(p=>p.structureId===id&&!requested.has(p.id));const rel=selected.map(p=>({...p,rotation:angle(p.rotation+delta)}));const footprint=rel.map(p=>{const q=corners({...p,x:0,y:0,rotation:p.rotation-s.rotation});return {w:Math.max(...q.map(p=>p.x))-Math.min(...q.map(p=>p.x)),h:Math.max(...q.map(p=>p.y))-Math.min(...q.map(p=>p.y))};});const cw=Math.max(...footprint.map(p=>p.w)),ch=Math.max(...footprint.map(p=>p.h));const restPts=rest.flatMap(p=>corners(p).map(q=>local(q,s)));const start=at?local(at,s):{x:s.x+12,y:append&&restPts.length?Math.max(...restPts.map(p=>p.y))+g:s.y+28};const positions=new Map(rel.map((p,i)=>{const c=world({x:start.x+(i%columns)*(cw+g)+cw/2,y:start.y+Math.floor(i/columns)*(ch+g)+ch/2},s);return [p.id,{...p,x:c.x-p.w/2,y:c.y-p.h/2}];}));const next={...l,structures:l.structures.map(v=>v.id===id?{...v,panelGap:g}:v),panels:l.panels.map(p=>positions.get(p.id)??p)};return fitStructure(next,id,true);}

// A half-turn changes physical terminal positions without translating any panel or changing its footprint.
export function flipPanelTerminals(l:Layout,selection:string[]):Layout {const ids=expandedIds(l,selection);return {...l,panels:l.panels.map(p=>ids.has(p.id)?{...p,rotation:angle(p.rotation+180)}:p)};}
// Row/column selection uses the mounting structure's local axes, including rotated structures.
export function panelAxisSelection(l:Layout,seedId:string,axis:'row'|'column'):string[]{const seed=l.panels.find(p=>p.id===seedId);if(!seed)return [];const s=l.structures.find(st=>st.id===seed.structureId);if(!s)return [];const across=axis==='row'?'y':'x',along=axis==='row'?'x':'y';const origin=local(center(seed),s);return l.panels.filter(p=>p.structureId===s.id).map(p=>({p,c:local(center(p),s)})).filter(({p,c})=>Math.abs(c[across]-origin[across])<=Math.min(5,Math.min(seed.w,seed.h,p.w,p.h)*.2)).sort((a,b)=>a.c[along]-b.c[along]||a.p.id.localeCompare(b.p.id)).map(({p})=>p.id);}
export function panelsInBox(l:Layout,a:Point,b:Point):string[]{return l.panels.filter(p=>{const c=center(p);return c.x>=Math.min(a.x,b.x)&&c.x<=Math.max(a.x,b.x)&&c.y>=Math.min(a.y,b.y)&&c.y<=Math.max(a.y,b.y);}).map(p=>p.id);}
