/** Project navigation names are also API/deep-link targets. Grouping must not rename them. */
export const projectGroups = [
 {label:'Project',sections:['Overview','Reports']},
 {label:'Planning',sections:['Workflow','Schedule']},
 {label:'Engineering',sections:['Engineering','Visual Designer']},
 {label:'Site operations',sections:['Site Operations','Daily Activities']},
 {label:'Materials',sections:['Materials']},
 {label:'Quality & handover',sections:['Inspections','Issues','Approvals','Testing','Handover']},
 {label:'Documents',sections:['Project Library']},
 {label:'Management',sections:['Sites','Team','History']},
] as const;
export function projectNavigation(codes:readonly string[]){return projectGroups.map(g=>({label:g.label,sections:g.sections.filter(s=>(s!=='Site Operations'||codes.includes('project.site.read'))&&(!['Schedule','Reports'].includes(s)||codes.includes('project.read')))}));}
export function projectValue(v:unknown,unit=''):string {return typeof v==='string'&&v.trim()!==''||typeof v==='number'&&Number.isFinite(v)?String(v)+(unit?' '+unit:''):'—';}
export function projectLabel(v:unknown):string{return typeof v==='string'&&v?v.replace(/_/g,' ').toLowerCase().replace(/^./,c=>c.toUpperCase()):'—';}
export function designMetrics(data:Record<string,any>){const s=data.summary??{};const dc=Number(s.dcCapacityKwp),ac=Number(s.acCapacityKw);return [
 ['DC capacity',projectValue(s.dcCapacityKwp,'kWp')],['AC capacity',projectValue(s.acCapacityKw,'kW')],
 ['Solar modules',projectValue(s.panelCount)],...(Array.isArray(data.layout?.structures)?[['Structures',projectValue(data.layout.structures.length)]]:[]),['Strings',projectValue(data.layout?.strings?.length??s.stringCount)],
 ['DC / AC ratio',Number.isFinite(dc)&&Number.isFinite(ac)&&ac>0&&s.dcCapacityKwp!=null?(dc/ac).toFixed(3):'—'],
 ...(data.layout?[['Terminated strings',projectValue(s.stringCount)]]:[]),
 ...(Number(s.batteryCapacityKwh)>0?[['Storage',projectValue(s.batteryCapacityKwh,'kWh')]]:[]),
 ['Optimizers',projectValue(data.revision?.gridConnection?.optimizerCount)]
 ];}
export function equipmentSpecs(kind:string,s:Record<string,any>){const fields:Record<string,[string,string,string?][]>= {PV_MODULE:[['Rated power','ratedPowerW','W'],['Voc','vocV','V'],['Vmp','vmpV','V'],['Isc','iscA','A'],['Imp','impA','A']],INVERTER:[['AC rating','ratedPowerKw','kW'],['MPPT count','mpptCount'],['Max DC voltage','maxDcVoltageV','V'],['MPPT min voltage','mpptMinVoltageV','V'],['MPPT max voltage','mpptMaxVoltageV','V']],BATTERY:[['Capacity','capacityKwh','kWh'],['Nominal voltage','nominalVoltageV','V']]};return [...(kind==='INVERTER'&&s.inverterType?[['Type',projectLabel(s.inverterType)]]:[]),...(fields[kind]??[]).map(([label,key,unit])=>[label,projectValue(s[key],unit)])];}

/** Overview reads stored snapshots; do not infer equipment from a UUID. */
export function stringDisplay(data:Record<string,any>,row:Record<string,any>){
 const eq:Record<string,any>[]=Array.isArray(data.equipment)?data.equipment:[];
 const describe=(label:unknown,kind:string)=>{const e=eq.find(v=>v.label===label&&v.equipmentType===kind);const name=e?[e.specSnapshot?.manufacturer,e.specSnapshot?.model].filter(Boolean).join(' '):'';if(name)return name;return typeof label==='string'&&!/^(INV-|PV-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(label)?label:(kind==='INVERTER'?'Inverter (model not recorded)':'PV module (model not recorded)');};
 const inverter=(Array.isArray(data.layout?.inverters)?data.layout.inverters:[]).find((v:Record<string,any>)=>'INV-'+v.id===row.inverterLabel);
 const chains:Record<string,any>[]=Array.isArray(data.layout?.strings)?data.layout.strings:[];
 const chain=chains.find((v:Record<string,any>,index:number)=>inverter&&v.inverterId===inverter.id&&Number(v.mpptNo)===Number(row.mpptNo)&&Number(v.combinerId?101+index:v.inputNo)===Number(row.stringNo));
 return {inverter:[inverter?.name,describe(row.inverterLabel,'INVERTER')].filter(Boolean).join(' · '),module:describe(row.moduleLabel,'PV_MODULE'),string:chain?.name||'String '+projectValue(row.stringNo),...(chain?.combinerId?{combiner:(data.layout?.combiners??[]).find((b:Record<string,any>)=>b.id===chain.combinerId)?.name??'Combiner',combinerInput:chain.combinerInputNo,physicalInput:chain.inputNo}:{})};
}
export function overviewAttention(data:Record<string,any>,codes:readonly string[]){
 const specs=[['openTasks','Open tasks','Workflow','project.read'],['overdue','Overdue requirements','Workflow','project.read'],['pendingMaterials','Pending material requests','Materials','inventory.project_read'],['openIssues','Open issues','Issues','issue.read'],['pendingApprovals','Pending approvals','Approvals','approval.read']] as const;
 return specs.filter(([, , ,permission])=>codes.includes(permission)).map(([key,label,destination])=>({key,label,destination,value:typeof data[key]==='number'&&Number.isInteger(data[key])&&data[key]>=0?data[key]:null}));
}
export function overviewActions(codes:readonly string[],mutable:boolean){
 const actions=[['Visual Designer','Open Designer','engineering.read'],['Engineering','Engineering details','engineering.read'],['Daily Activities',mutable&&codes.includes('report.write')?'Log / view activity':'View activities','report.read'],['Site Operations','Site tasks','project.site.read'],['Materials',mutable&&codes.includes('inventory.issue')?'Request / view materials':'View materials','inventory.project_read'],['Workflow','Plan & manage tasks','project.read'],['Project Library','Project library','document.read'],['Testing','Testing','test.read'],['Approvals','Approvals','approval.read']] as const;
 return actions.filter(([, ,permission])=>codes.includes(permission)).map(([destination,label])=>({destination,label}));
}
