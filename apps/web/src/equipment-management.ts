// Keep exact catalog identity; revisions are not separate installed devices.
type Model=Record<string,any>;
export const equipmentFamilyKey=(r:Model)=>JSON.stringify([r.category,r.manufacturer,r.model]);
export function groupEquipment<T extends Model>(items:readonly T[]){
 const groups=new Map<string,T[]>();
 for(const r of items){const key=equipmentFamilyKey(r);const group=groups.get(key)??[];group.push(r);groups.set(key,group);}
 return Array.from(groups.values(),revisions=>{revisions.sort((a,b)=>b.revisionNo-a.revisionNo);return {current:revisions.find(r=>!r.archivedAt)??revisions[0],revisions};}).sort((a,b)=>(a.current.manufacturer+' '+a.current.model).localeCompare(b.current.manufacturer+' '+b.current.model));
}

export function activeEquipment<T extends Model>(items:readonly T[]):T[]{return groupEquipment(items).map(g=>g.current).filter(r=>!r.archivedAt);}

export function equipmentUse(r:Model):'current'|'draft'|'historical'|'protected'|'unused'{
 const u=r.usage;if(!u)return 'protected';
 if(u.designs.some((d:Model)=>d.isProjectDesign&&!d.archivedAt&&!d.projectArchivedAt))return 'current';
 if(u.designs.some((d:Model)=>d.status==='DRAFT'&&!d.archivedAt&&!d.projectArchivedAt))return 'draft';
 if(u.designs.length)return 'historical';
 return u.blocked?'protected':'unused';
}
// An archived revision can be newer than the active specification. Preserve the
// active revisions; if the entire family is archived, retain its newest entry.
export function cleanupCandidates<T extends Model>(revisions:readonly T[]):T[]{
 const ordered=[...revisions].sort((a,b)=>b.revisionNo-a.revisionNo);
 const retained=ordered.find(r=>!r.archivedAt)??ordered[0];
 return ordered.filter(r=>!!r.archivedAt&&r.id!==retained?.id&&r.usage&&!r.usage.blocked);
}
export function canRemoveEquipment(r:Model,revisions:readonly Model[]){return !!r.usage&&!r.usage.blocked&&(revisions.length===1&&revisions[0].id===r.id||cleanupCandidates(revisions).some(v=>v.id===r.id));}

// UI-10: model identity warning is advisory; server continues to enforce identity.
export const normalizedEquipmentName=(v:unknown)=>String(v??'').trim().replace(/\s+/g,' ').toLowerCase();
export function matchingEquipment(items:readonly Model[],identity:Model){return groupEquipment(items).filter(g=>g.current.category===identity.category&&normalizedEquipmentName(g.current.manufacturer)===normalizedEquipmentName(identity.manufacturer)&&normalizedEquipmentName(g.current.model)===normalizedEquipmentName(identity.model));}
export function specificationDiff(a:Model,b:Model){const x=a.specifications??{},y=b.specifications??{};return [...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>!['manufacturer','model','category'].includes(k)&&JSON.stringify(x[k]??null)!==JSON.stringify(y[k]??null)).sort().map(key=>({key,before:x[key]??null,after:y[key]??null}));}
export function updateTargets(revisions:readonly Model[]){const latest=revisions.find(r=>!r.archivedAt);return latest?revisions.filter(r=>r.revisionNo<latest.revisionNo).flatMap(r=>(r.usage?.designs??[]).filter((d:Model)=>d.isProjectDesign&&!d.archivedAt&&!d.projectArchivedAt&&['DRAFT','ACTIVE','ON_HOLD'].includes(d.projectStatus)).map((d:Model)=>({r,d}))):[];}
export function usageMatrixRows(revisions:readonly Model[]){const latest=[...revisions].sort((a,b)=>b.revisionNo-a.revisionNo).find(r=>!r.archivedAt);return revisions.flatMap(r=>(r.usage?.designs??[]).map((d:Model)=>({model:r.manufacturer+' '+r.model,revision:r.revisionNo,project:d.projectName,reference:d.projectReference,title:d.title??'Drawing '+d.versionNo,version:d.versionNo,usage:d.isProjectDesign&&!d.archivedAt&&!d.projectArchivedAt?'Current design':d.status==='DRAFT'&&!d.archivedAt&&!d.projectArchivedAt?'Active draft':'Historical',update:latest&&latest.revisionNo>r.revisionNo?'Update available':latest?.id===r.id?'Up to date':'Archived / no newer active revision',id:d.designId+':'+r.id})));}
