import type {Catalog,Layout} from './designer-rules';
export type RevisionOption={id:string;status:string;versionNo:number;hasLayout?:boolean;hasSld?:boolean;isProjectDesign?:boolean;archivedAt?:string|null};
// A drawing spans the project and may include multiple sites. Prefer the explicitly selected project design.
export function defaultVisualRevision<T extends RevisionOption>(list:T[]):T|undefined {
 const eligible=list.filter(r=>r.hasLayout&&!r.archivedAt);
 const latest=(a:T[])=>a.sort((a,b)=>b.versionNo-a.versionNo)[0];
 return latest(eligible.filter(r=>r.isProjectDesign))??latest(eligible.filter(r=>r.status==='APPROVED'))??latest(eligible.filter(r=>r.status==='PUBLISHED'))??latest(eligible.filter(r=>r.status==='DRAFT'||r.status==='SUBMITTED'))??latest(eligible);
}
export function replaceInverterModel(layout:Layout,invId:string,modelId:string,catalog:Catalog[],validate:(l:Layout,c:Catalog[])=>{errors:string[]}):Layout {
 const model=catalog.find(c=>c.id===modelId),inv=layout.inverters.find(i=>i.id===invId);
 if(!inv||model?.category!=='INVERTER')throw Error('Select an inverter and a valid replacement model');
 const spec=model.specifications,ports=Array.from({length:Math.min(100,Number(spec.mpptCount)||0)},(_,i)=>Number(spec.pvInputsPerMppt?.[i]??0)).reduce((a,b)=>a+b,0);
 if(!ports)throw Error('Replacement inverter has no physical PV inputs. Complete its equipment specifications first.');
 const next={...layout,inverters:layout.inverters.map(i=>i.id===invId?{...i,equipmentId:modelId,h:Math.max(90,i.h,ports*25+45)}:i)};
 const validation=validate(next,catalog);if(validation.errors.length)throw Error(validation.errors.join('; '));return next;
}

export function visibleVisualRevisions<T extends RevisionOption>(list:readonly T[],includeArchived=false):T[]{return list.filter(r=>r.hasLayout&&(includeArchived||!r.archivedAt));}

export function bulkDrawingEligible(r:RevisionOption,action:'archive'|'delete-draft'){return !r.isProjectDesign&&(action==='archive'?!r.archivedAt&&!['APPROVED','SUBMITTED'].includes(r.status):r.status==='DRAFT'&&!r.hasSld);}
