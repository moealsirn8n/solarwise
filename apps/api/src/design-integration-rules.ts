export type ComponentKind='PANEL'|'STRUCTURE'|'INVERTER'|'STRING';
export type InstallationStatus='NOT_STARTED'|'IN_PROGRESS'|'INSTALLED';
type Layout={structures:{id:string;siteId:string}[];panels:{id:string;structureId:string;equipmentId:string}[];inverters:{id:string;equipmentId:string}[];strings:{id:string;panelIds:string[];inverterId:string|null;mpptNo?:number;inputNo?:number;positivePath?:unknown[];negativePath?:unknown[]}[]};
export type Component={id:string;kind:ComponentKind;siteIds:string[]};
export function components(layout:Layout):Component[]{
 const structureSite=new Map(layout.structures.map(s=>[s.id,s.siteId]));
 const panelSites=new Map(layout.panels.map(p=>[p.id,structureSite.get(p.structureId)]));
 const sites=(ids:string[])=>[...new Set(ids.map(id=>panelSites.get(id)).filter((v):v is string=>!!v))];
 return [...layout.structures.map(s=>({id:s.id,kind:'STRUCTURE' as const,siteIds:[s.siteId]})),...layout.panels.map(p=>({id:p.id,kind:'PANEL' as const,siteIds:sites([p.id])})),...layout.inverters.map(i=>({id:i.id,kind:'INVERTER' as const,siteIds:sites(layout.strings.filter(s=>s.inverterId===i.id).flatMap(s=>s.panelIds))})),...layout.strings.map(s=>({id:s.id,kind:'STRING' as const,siteIds:sites(s.panelIds)}))];
}
export function selectedComponents(layout:Layout,ids:string[],activitySite?:string|null){
 const byId=new Map(components(layout).map(c=>[c.id,c]));if(!ids.length||new Set(ids).size!==ids.length)throw Error('Select unique saved components');
 return ids.map(id=>{const c=byId.get(id);if(!c)throw Error('Component is not in the saved design');if(activitySite&&(c.siteIds.length!==1||c.siteIds[0]!==activitySite))throw Error('Activity must belong to the same site as every selected component');return c;});
}
export function progressSummary(layout:Layout,states:{componentId:string;status:InstallationStatus}[]){
 const map=new Map(states.map(s=>[s.componentId,s.status]));return (['PANEL','STRUCTURE','INVERTER','STRING'] as const).map(kind=>{const all=components(layout).filter(c=>c.kind===kind),installed=all.filter(c=>map.get(c.id)==='INSTALLED').length,inProgress=all.filter(c=>map.get(c.id)==='IN_PROGRESS').length;return {kind,total:all.length,installed,inProgress,notStarted:all.length-installed-inProgress};});
}
export function compareLayouts(a:Layout,b:Layout){
 const before=components(a),after=components(b),am=new Map(before.map(v=>[v.id,v.kind])),bm=new Map(after.map(v=>[v.id,v.kind]));
 const items=(l:Layout)=>new Map([...l.panels,...l.inverters].map(v=>[v.id,v.equipmentId]));const ae=items(a),be=items(b);
 const priorStrings=new Map(a.strings.map(v=>[v.id,v]));const stringChanged=b.strings.filter(v=>{const old=priorStrings.get(v.id);return old&&(JSON.stringify(old.panelIds)!==JSON.stringify(v.panelIds)||old.inverterId!==v.inverterId||old.mpptNo!==v.mpptNo||old.inputNo!==v.inputNo);}).length;
 return {stringChanged,added:after.filter(v=>am.get(v.id)!==v.kind).length,removed:before.filter(v=>bm.get(v.id)!==v.kind).length,equipmentChanged:[...be].filter(([id,e])=>ae.has(id)&&ae.get(id)!==e).length, counts:(['PANEL','STRUCTURE','INVERTER','STRING'] as const).map(kind=>({kind,before:before.filter(v=>v.kind===kind).length,after:after.filter(v=>v.kind===kind).length}))};
}
export function equipmentShortage(designed:number,requested:number,delivered:number){return {remainingToRequest:Math.max(0,designed-Math.max(requested,delivered)),remainingDelivery:Math.max(0,designed-delivered)};}
