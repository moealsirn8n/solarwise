type RecordData=Record<string,any>;
export type DesignIssue={severity:'warning'|'error';title:string;detail:string;equipmentId?:string;mppts?:number[]};
const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
/** Presentation only. Do not modify stored validation or reclassify a warning as approval. */
export function designIssues(data:RecordData):DesignIssue[]{
 const inverters:Array<RecordData>=Array.isArray(data.layout?.inverters)?data.layout.inverters:[],equipment:Array<RecordData>=Array.isArray(data.equipment)?data.equipment:[];
 const invs=new Map(inverters.map((i,n)=>[String(i.id).toLowerCase(),{name:i.name||'Inverter '+(n+1),equipmentId:typeof i.equipmentId==='string'?i.equipmentId:undefined}]));
 const names=new Map<string,string>();for(const i of inverters)names.set('INV-'+i.id,i.name||'Inverter');for(const e of equipment){if(typeof e.label==='string'&&e.label.startsWith('PV-'))names.set(e.label,[e.specSnapshot?.manufacturer,e.specSnapshot?.model].filter(Boolean).join(' ')||'PV module group');}
 const readable=(text:string)=>{for(const [id,name] of names)text=text.split(id).join(name);return text.replace(new RegExp(uuid,'gi'),id=>invs.get(id.toLowerCase())?.name??'Unidentified component');};
 const result:DesignIssue[]=[],groups=new Map<string,DesignIssue>(),seen=new Set<string>();
 for(const severity of ['error','warning'] as const){const list=data.summary?.[severity==='error'?'errors':'warnings'];for(const raw of Array.isArray(list)?list:[]){if(typeof raw!=='string'||seen.has(severity+'|'+raw))continue;seen.add(severity+'|'+raw);
 const match=raw.match(new RegExp('^('+uuid+')/(\\d+): (.+)$','i'));
 if(match){const [,id,mppt,reason]=match,inv=invs.get(id.toLowerCase()),name=inv?.name??'Unidentified inverter';const missing=reason==='MPPT current limits missing',exceeded=/combined (Imp|Isc) exceeds MPPT/.test(reason);const key=severity+'|'+id+'|'+reason;
 const existing=groups.get(key);if(existing){if(!existing.mppts!.includes(Number(mppt)))existing.mppts!.push(Number(mppt));continue;}
 const issue:DesignIssue={severity:severity==='error'||exceeded?'error':'warning',title:missing?'Incomplete inverter specifications':exceeded?'MPPT current limit exceeded':'MPPT needs review',detail:name+' — '+(missing?'Maximum operating input current and/or maximum short-circuit current per MPPT is missing. Current validation is incomplete.':readable(reason)),equipmentId:inv?.equipmentId,mppts:[Number(mppt)]};groups.set(key,issue);result.push(issue);
 }else{const exceeded=/exceeds maximum DC voltage|outside MPPT voltage range|below minimum MPPT voltage|above maximum MPPT voltage/.test(raw);result.push({severity:severity==='error'||exceeded?'error':'warning',title:severity==='error'?'Electrical validation error':exceeded?'Electrical limit violation':'Engineering review',detail:readable(raw)});}
 }}return result.map(i=>i.mppts?{...i,mppts:[...i.mppts].sort((a,b)=>a-b)}:i);
}
