export type Roof={fileId:string;x:number;y:number;w:number;h:number;rotation:number;opacity:number;mmPerUnit?:number};
export type Climate={coldC:number;hotC:number};
// Canonical visual revision. Coordinates are schematic canvas units, not metres.
export type Shape={id:string;x:number;y:number;w:number;h:number;rotation:number};
export type Structure=Shape&{name:string;siteId:string;kind:string;tilt?:number;azimuth?:number;panelsLocked?:boolean;panelGap?:number;physical?:{gapX:number;gapY:number;left:number;right:number;top:number;bottom:number}};
export type Panel=Shape&{equipmentId:string;structureId:string};
export type Inverter=Shape&{equipmentId:string;name:string};
export type Point={x:number;y:number};
export type SeriesPath={fromPanelId:string;toPanelId:string;bends:Point[]};
export type Combiner=Shape&{name:string;equipmentId?:string;inputCount:number;mode?:'combined'|'routed';inverterId:string;mpptNo:number;inputNo:number;maxVoltageV?:number;maxCurrentA?:number;maxShortCircuitA?:number;protectionNotes?:string;inputMaxCurrentA?:number;inputMaxShortCircuitA?:number;manufacturerReference?:string};
export type Chain={combinerId?:string;combinerInputNo?:number;id:string;name:string;panelIds:string[];inverterId:string|null;mpptNo:number;inputNo:number;positivePath:Point[];negativePath:Point[];seriesPaths?:SeriesPath[]};
export type Annotation={id:string;kind:'text'|'note'|'arrow'|'dimension';x:number;y:number;targetX:number;targetY:number;text:string;size:number;dimensionAxis?:'free'|'horizontal'|'vertical';dimensionOffset?:number};
export type DrawingBranding={company?:string;drawingNo?:string;preparedBy?:string;logo?:string};
export type RoofLayoutPlan={boundary:Point[];obstacles:Point[][];edgeSetbacksMm?:number[];obstacleClearancesMm?:number[];mmPerUnit:number;setbackMm:number;clearanceMm:number;gapMm:number;rowGapMm:number;orientation:"portrait"|"landscape"|"auto"|"mixed";angleDeg:number};
export type PanelSerial={panelId:string;moduleSerial?:string;optimizerSerial?:string};
export type Layout={panelSerials?:PanelSerial[];combiners?:Combiner[];roofLayout?:RoofLayoutPlan;previousRoofLayouts?:RoofLayoutPlan[];structures:Structure[];panels:Panel[];inverters:Inverter[];strings:Chain[];roof?:Roof;climate?:Climate;annotations?:Annotation[];branding?:DrawingBranding};
export type Catalog={id:string;category:string;specifications:Record<string,any>};
export const emptyLayout=():Layout=>({structures:[],panels:[],inverters:[],strings:[]});
export const inputCount=(spec:Record<string,any>,mppt:number):number=>Number(spec.pvInputsPerMppt?.[mppt-1]??0);
export const panelLabel=(id:string)=>'PV-'+id;
export const inverterLabel=(id:string)=>'INV-'+id;
// DB string numbers are logical identifiers for combined strings, not physical PV input numbers.
export const storedStringNo=(l:Layout,s:Chain)=>s.combinerId?101+l.strings.indexOf(s):s.inputNo;
export const outputKey=(s:{inverterId:string|null;mpptNo:number;inputNo:number})=>`${s.inverterId}/${s.mpptNo}/${s.inputNo}`;
export const routedCombiner=(b:Combiner)=>b.mode==='routed';
export function combinerIntegrity(l:Layout,catalog:Catalog[]){
 const errors:string[]=[],boxes=l.combiners??[],outputs=new Map<string,string>(),inputs=new Set<string>();
 const validPort=(d:{inverterId:string|null;mpptNo:number;inputNo:number})=>{const inv=l.inverters.find(i=>i.id===d.inverterId),spec=catalog.find(c=>c.id===inv?.equipmentId)?.specifications??{};return !!inv&&Number.isInteger(d.mpptNo)&&Number.isInteger(d.inputNo)&&d.mpptNo>=1&&d.mpptNo<=Number(spec.mpptCount??0)&&d.inputNo>=1&&d.inputNo<=inputCount(spec,d.mpptNo);};
 const reserve=(key:string,owner:string)=>{if(outputs.has(key))errors.push('Inverter PV input already occupied: '+key);else outputs.set(key,owner);};
 if(boxes.length>100)errors.push('Drawing limit: 100 combiner boxes');
 for(const b of boxes){
 if(b.mode!==undefined&&b.mode!=='combined'&&b.mode!=='routed')errors.push(b.name+': invalid routing mode');
 if(!Number.isInteger(b.inputCount)||b.inputCount<1||b.inputCount>32)errors.push(b.name+': choose 1–32 combiner inputs');
 if(![b.x,b.y,b.w,b.h,b.rotation].every(Number.isFinite)||Math.abs(b.x)>100000||Math.abs(b.y)>100000||b.w<5||b.h<60+b.inputCount*24||b.w>100000||b.h>100000||Math.abs(b.rotation)>360)errors.push(b.name+': invalid geometry');
 if(!routedCombiner(b)){if(!validPort(b))errors.push(b.name+': invalid inverter output destination');reserve(outputKey(b),b.id);}
 if(b.equipmentId&&catalog.find(c=>c.id===b.equipmentId)?.category!=='OTHER')errors.push(b.name+': select an Other equipment catalog model');
 }
 for(const s of l.strings.filter(s=>!!s.combinerId)){const b=boxes.find(v=>v.id===s.combinerId),n=s.combinerInputNo??0,key=s.combinerId+'/'+n;
 if(!b||!Number.isInteger(n)||n<1||n>b.inputCount||!validPort(s)||(!routedCombiner(b)&&outputKey(s)!==outputKey(b)))errors.push(s.name+': invalid combiner connection; use DC combiner controls');
 if(inputs.has(key))errors.push('Combiner input already occupied: '+key);inputs.add(key);
 if(b&&routedCombiner(b))reserve(outputKey(s),s.id);
 }
 for(const s of l.strings.filter(s=>!s.combinerId)){if(s.combinerInputNo!==undefined)errors.push(s.name+': combiner input without box');if(s.inverterId&&outputs.has(outputKey(s)))errors.push(s.name+': inverter input reserved by combiner');}
 return errors;
}
function parallelCurrent(strings:{imp:number;isc:number}[], field:'imp'|'isc') {
 // Catalog currents have at most six decimal places. Sum microamps before comparing ratings.
 return strings.reduce((total,s)=>total+Math.round(s[field]*1_000_000),0)/1_000_000;
}
export function validateLayout(l:Layout,catalog:Catalog[]){
 const errors:string[]=[],warnings:string[]=[],cat=new Map(catalog.map(c=>[c.id,c])),structures=new Map(l.structures.map(s=>[s.id,s])),panels=new Map(l.panels.map(p=>[p.id,p])),inverters=new Map(l.inverters.map(i=>[i.id,i]));
 errors.push(...combinerIntegrity(l,catalog));
 const ids=[...l.structures,...l.panels,...l.inverters,...(l.combiners??[]),...l.strings,...l.annotations??[]].map(s=>s.id);if(new Set(ids).size!==ids.length)errors.push('Duplicate component identity');
 const equipment:{equipmentId:string;label:string;quantity:number}[]=[],counts=new Map<string,number>(),assigned=new Set<string>(),occupied=new Set<string>(),groups=new Map<string,{s:Chain;voc:number;vmp:number;isc:number;imp:number;spec:Record<string,any>;moduleId:string;orientation:string}[]>();
 const strings:{inverterLabel:string;moduleLabel:string;mpptNo:number;stringNo:number;moduleCount:number}[]=[];
 for(const p of l.panels){if(!structures.has(p.structureId))errors.push('Panel has no valid structure: '+p.id);if(cat.get(p.equipmentId)?.category!=='PV_MODULE')errors.push('Invalid panel model: '+p.id);counts.set(p.equipmentId,(counts.get(p.equipmentId)??0)+1);}
 for(const [equipmentId,quantity] of counts)equipment.push({equipmentId,label:panelLabel(equipmentId),quantity});
 for(const i of l.inverters){if(cat.get(i.equipmentId)?.category!=='INVERTER')errors.push('Invalid inverter model: '+i.name);equipment.push({equipmentId:i.equipmentId,label:inverterLabel(i.id),quantity:1});}
 for(const b of l.combiners??[]){if(b.equipmentId)equipment.push({equipmentId:b.equipmentId,label:'CB-'+b.id,quantity:1});}
 for(const s of l.strings){const links=new Set<string>();for(const route of s.seriesPaths??[]){const at=s.panelIds.indexOf(route.fromPanelId),key=route.fromPanelId+'/'+route.toPanelId;if(at<0||s.panelIds[at+1]!==route.toPanelId||links.has(key)||route.bends.length<1||route.bends.length>50||route.bends.some(p=>![p.x,p.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)))errors.push('Invalid series cable route: '+s.name);links.add(key);}if(!s.panelIds.length){errors.push('Empty string: '+s.name);continue;}const pp=s.panelIds.map(id=>panels.get(id));for(const p of pp){if(!p){errors.push('Unknown panel in '+s.name);continue;}if(assigned.has(p.id))errors.push('Panel assigned twice: '+p.id);assigned.add(p.id);}if(pp.some(p=>!p))continue;const model=pp[0]!.equipmentId;if(pp.some(p=>p!.equipmentId!==model)){errors.push('Mixed panel models in '+s.name+' are not supported');continue;}const ps=cat.get(model)?.specifications??{};const orientation=[...new Set(pp.map(p=>{const st=structures.get(p!.structureId);return `${st?.azimuth??'?'}:${st?.tilt??'?'}`;}))];if(orientation.length>1)warnings.push(s.name+': mixed tilt/orientation requires engineering review');
 if(!s.inverterId){warnings.push(s.name+': string not terminated at inverter');continue;}const inv=inverters.get(s.inverterId),spec=inv&&cat.get(inv.equipmentId)?.specifications;if(!inv||!spec){errors.push('Unknown inverter for '+s.name);continue;}if(s.mpptNo<1||s.mpptNo>Number(spec.mpptCount??0)){errors.push('Invalid MPPT for '+s.name);continue;}const n=inputCount(spec,s.mpptNo);if(!n)errors.push(inv.name+': record physical PV inputs per MPPT in equipment catalog');else if(s.inputNo<1||s.inputNo>n)errors.push('PV input exceeds manufacturer count: '+s.name);const port=`${inv.id}/${s.mpptNo}/${s.inputNo}`;if(!s.combinerId){if(occupied.has(port))errors.push('PV input already occupied: '+port);occupied.add(port);}
 const voc=Number(ps.vocV)*pp.length,vmp=Number(ps.vmpV)*pp.length,isc=Number(ps.iscA),imp=Number(ps.impA);if(![voc,vmp,isc,imp].every(v=>Number.isFinite(v)&&v>0))errors.push('Missing panel electrical specification');if(voc>Number(spec.maxDcVoltageV))warnings.push(s.name+': STC Voc exceeds maximum DC voltage');const min=spec.mpptMinVoltageV,max=spec.mpptMaxVoltageV;if(!(min>0&&max>=min))warnings.push(inv.name+': MPPT voltage range not recorded');else if(vmp<min||vmp>max)warnings.push(s.name+': STC Vmp outside MPPT voltage range');const k=`${inv.id}/${s.mpptNo}`;const g=groups.get(k)??[];g.push({s,voc,vmp,isc,imp,spec,moduleId:model,orientation:orientation.sort().join(',')});groups.set(k,g);strings.push({inverterLabel:inverterLabel(inv.id),moduleLabel:panelLabel(model),mpptNo:s.mpptNo,stringNo:storedStringNo(l,s),moduleCount:pp.length});}
 const thermal=thermalChecks(l,catalog);
 // A combiner sums parallel current; voltage is the highest string voltage, never their sum.
 for(const b of l.combiners??[]){const g=[...groups.values()].flat().filter(v=>v.s.combinerId===b.id);const missing:string[]=[];
 if(!b.equipmentId)missing.push('catalog model');
 if(!(Number(b.maxVoltageV)>0&&Number(b.maxCurrentA)>0&&Number(b.maxShortCircuitA)>0))missing.push('circuit voltage/current ratings');
 if(!(Number(b.inputMaxCurrentA)>0&&Number(b.inputMaxShortCircuitA)>0)||!b.manufacturerReference?.trim())missing.push('verified physical PV input ratings and manufacturer authorization/reference');
 if(!b.protectionNotes?.trim())missing.push('DC protection details');
 if(missing.length)warnings.push(`${b.name}: Specifications not verified — ${g.length} connected string(s). Missing: ${missing.join('; ')}. Engineering approval pending.`);
 if(!g.length){warnings.push(b.name+': no strings connected');continue;}
 if(routedCombiner(b)){for(const v of g){const label=b.name+' / IN '+v.s.combinerInputNo;
 if(Number(b.maxVoltageV)>0&&v.voc>Number(b.maxVoltageV))warnings.push(label+': STC Voc exceeds routed circuit voltage rating');
 if(Number(b.maxCurrentA)>0&&v.imp>Number(b.maxCurrentA))warnings.push(label+': Imp exceeds routed circuit current rating');
 if(Number(b.maxShortCircuitA)>0&&v.isc>Number(b.maxShortCircuitA))warnings.push(label+': Isc exceeds routed circuit short circuit rating');
 if(Number(b.maxVoltageV)>0&&thermal.checks.some(t=>t.id===v.s.id&&t.coldVoc!==null&&t.coldVoc>Number(b.maxVoltageV)))warnings.push(label+': cold Voc exceeds routed circuit voltage rating');
 if(Number(b.inputMaxCurrentA)>0&&v.imp>Number(b.inputMaxCurrentA))warnings.push(label+': Imp exceeds physical inverter input rating');
 if(Number(b.inputMaxShortCircuitA)>0&&v.isc>Number(b.inputMaxShortCircuitA))warnings.push(label+': Isc exceeds physical inverter input short circuit rating');
 }continue;}
 const voc=Math.max(...g.map(v=>v.voc)),imp=parallelCurrent(g,'imp'),isc=parallelCurrent(g,'isc');
 if(Number(b.maxVoltageV)>0&&voc>Number(b.maxVoltageV))warnings.push(b.name+': STC Voc exceeds combiner voltage rating');
 if(Number(b.maxCurrentA)>0&&imp>Number(b.maxCurrentA))warnings.push(b.name+': combined Imp exceeds combiner current rating');
 if(Number(b.maxShortCircuitA)>0&&isc>Number(b.maxShortCircuitA))warnings.push(b.name+': combined Isc exceeds combiner short circuit rating');
 const cold=thermal.checks.filter(v=>g.some(x=>x.s.id===v.id));if(Number(b.maxVoltageV)>0&&cold.some(v=>v.coldVoc!==null&&v.coldVoc>Number(b.maxVoltageV)))warnings.push(b.name+': cold Voc exceeds combiner voltage rating');
 // A per-MPPT aggregate rating is not proof that one physical connector can carry combined current.
 if(Number(b.inputMaxCurrentA)>0&&imp>Number(b.inputMaxCurrentA))warnings.push(b.name+': combined Imp exceeds physical inverter input rating');if(Number(b.inputMaxShortCircuitA)>0&&isc>Number(b.inputMaxShortCircuitA))warnings.push(b.name+': combined Isc exceeds physical inverter input short circuit rating');
 }
 const mppts=[];for(const [key,g] of groups){const first=g[0],imp=parallelCurrent(g,'imp'),isc=parallelCurrent(g,'isc'),idx=first.s.mpptNo-1,lim=Number(first.spec.mpptMaxInputCurrentA?.[idx]),short=Number(first.spec.mpptMaxShortCircuitCurrentA?.[idx]);if(!(lim>0&&short>0))warnings.push(key+': MPPT current limits missing');if(lim>0&&imp>lim)warnings.push(key+': combined Imp exceeds MPPT current limit');if(short>0&&isc>short)warnings.push(key+': combined Isc exceeds MPPT short circuit limit');if(g.some(x=>x.moduleId!==first.moduleId||x.s.panelIds.length!==first.s.panelIds.length))warnings.push(key+': unequal parallel strings require review');if(g.some(x=>x.orientation!==first.orientation))warnings.push(key+': differing string orientation requires review');mppts.push({inverterId:first.s.inverterId,mpptNo:first.s.mpptNo,stringCount:g.length,imp,isc});}
 if(l.panels.some(p=>!assigned.has(p.id)))warnings.push('Unassigned panels remain');
 warnings.push(...thermal.warnings);
 return {errors:[...new Set(errors)],warnings:[...new Set(warnings)],equipment,strings,mppts,panelCount:l.panels.length,structureCount:l.structures.length,dcCapacityKwp:equipment.reduce((n,e)=>n+(cat.get(e.equipmentId)?.category==='PV_MODULE'?e.quantity*Number(cat.get(e.equipmentId)?.specifications.ratedPowerW??0)/1000:0),0)};
}
// A series chain is ordered from negative end to positive end. Join only free ends.
export function joinSeries(l:Layout,positive:string,negative:string,id:string):Layout{
 if(positive===negative||!l.panels.some(p=>p.id===positive)||!l.panels.some(p=>p.id===negative))throw Error('Choose different valid panels');const a=l.strings.find(s=>s.panelIds.includes(positive)),b=l.strings.find(s=>s.panelIds.includes(negative));if(a&&b&&a.id===b.id)throw Error('Cannot form a loop');if(a&&(a.inverterId||a.panelIds.at(-1)!==positive)||b&&(b.inverterId||b.panelIds[0]!==negative))throw Error('Terminal already connected; detach string first');return {...l,strings:[...l.strings.filter(s=>s.id!==a?.id&&s.id!==b?.id),{id:a?.id??b?.id??id,name:a?.name??b?.name??'String '+id.slice(0,6),panelIds:[...(a?.panelIds??[positive]),...(b?.panelIds??[negative])],inverterId:null,mpptNo:1,inputNo:1,positivePath:[],negativePath:[],...((a?.seriesPaths?.length||b?.seriesPaths?.length)?{seriesPaths:[...(a?.seriesPaths??[]),...(b?.seriesPaths??[])]}:{})}]};
}

const number=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const positive=(v:unknown):v is number=>number(v)&&v>0;
const coeff=(v:unknown):v is number=>number(v)&&v>=-2&&v<=0;
export function thermalChecks(l:Layout,catalog:Catalog[]){const conditions=l.climate;const checks:{id:string;name:string;coldVoc:number|null;hotVmp:number|null;coldVmp:number|null;issues:string[]}[]=[],warnings:string[]=[];if(!conditions)return {checks,warnings};const {coldC,hotC}=conditions;const cat=new Map(catalog.map(c=>[c.id,c.specifications])),panels=new Map(l.panels.map(p=>[p.id,p])),inv=new Map(l.inverters.map(i=>[i.id,i]));for(const s of l.strings){const specs=s.panelIds.map(id=>cat.get(panels.get(id)?.equipmentId??'')??{});const sum=(key:string,k:string,temp:number)=>{if(!specs.length||!specs.every(p=>positive(p[key])&&coeff(p[k])))return null;const values=specs.map(p=>p[key]*(1+p[k]*(temp-25)/100));return values.every(positive)?values.reduce((a,b)=>a+b,0):null;};const coldVoc=sum('vocV','vocTempCoeffPct',coldC),hotVmp=sum('vmpV','vmpTempCoeffPct',hotC),coldVmp=sum('vmpV','vmpTempCoeffPct',coldC),issues:string[]=[];const i=s.inverterId?cat.get(inv.get(s.inverterId)?.equipmentId??''):undefined;if(coldVoc===null)issues.push('Cold Voc unavailable: module Voc coefficient missing or temperature model invalid');if(hotVmp===null||coldVmp===null)issues.push('Temperature-adjusted Vmp unavailable: module Vmp coefficient missing or temperature model invalid');if(i){if(!positive(i.maxDcVoltageV))issues.push('Inverter maximum DC voltage missing');else if(coldVoc!==null&&coldVoc>i.maxDcVoltageV)issues.push('Cold Voc exceeds maximum DC voltage');if(!positive(i.mpptMinVoltageV)||!positive(i.mpptMaxVoltageV))issues.push('MPPT voltage range missing');else{if(hotVmp!==null&&hotVmp<i.mpptMinVoltageV)issues.push('Hot Vmp below minimum MPPT voltage');if(coldVmp!==null&&coldVmp>i.mpptMaxVoltageV)issues.push('Cold Vmp above maximum MPPT voltage');}}else issues.push('Unassigned inverter: voltage limits not checked');checks.push({id:s.id,name:s.name,coldVoc,hotVmp,coldVmp,issues});warnings.push(...issues.map(v=>s.name+': '+v));}return {checks,warnings};}
