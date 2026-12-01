export type ObservationStatus='NOT_STARTED'|'IN_PROGRESS'|'INSTALLED';
export function observationGroups(values:Record<string,string>){return (['NOT_STARTED','IN_PROGRESS','INSTALLED'] as ObservationStatus[]).map(status=>({status,componentIds:Object.entries(values).filter(([,v])=>v===status).map(([id])=>id)})).filter(g=>g.componentIds.length);}
export function nextLocalDay(date:string){const d=new Date(date+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return '';d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);}
export function validPhoto(file:{size:number,type:string}){return file.size>0&&file.size<=8*1024*1024&&['image/jpeg','image/png'].includes(file.type);}
