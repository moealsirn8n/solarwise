export type Equipment={label:string;category:string;quantity:number;spec:{ratedPowerW?:number;ratedPowerKw?:number;mpptCount?:number;pvInputsPerMppt?:number[];maxDcVoltageV?:number;vocV?:number;capacityKwh?:number}};
export type StringInput={inverterLabel:string;moduleLabel:string;mpptNo:number;stringNo:number;moduleCount:number};
// Catalog STC values are not a compliance or temperature-corrected calculation.
export function summarize(equipment:Equipment[],strings:StringInput[],combined=false){
 const errors:string[]=[],warnings:string[]=[],byLabel=new Map(equipment.map(e=>[e.label,e])),seen=new Set<string>(),used=new Map<string,number>();
 if(byLabel.size!==equipment.length)errors.push('Equipment labels must be unique');
 let dc=0,ac=0,battery=0,panels=0;
 for(const e of equipment){if(e.category==='PV_MODULE'){dc+=e.quantity*(e.spec.ratedPowerW??0)/1000;panels+=e.quantity;}if(e.category==='INVERTER')ac+=e.quantity*(e.spec.ratedPowerKw??0);if(e.category==='BATTERY')battery+=e.quantity*(e.spec.capacityKwh??0);}
 for(const s of strings){const i=byLabel.get(s.inverterLabel),m=byLabel.get(s.moduleLabel);const key=JSON.stringify([s.inverterLabel,s.mpptNo,s.stringNo]);if(seen.has(key))errors.push('Duplicate string '+key);seen.add(key);if(i?.category!=='INVERTER'||m?.category!=='PV_MODULE'){errors.push('String must reference an inverter and module group');continue;}if(s.mpptNo>(i.spec.mpptCount??0))errors.push('MPPT exceeds catalog count');const cap=i.spec.pvInputsPerMppt?.[s.mpptNo-1];if(cap!=null&&s.stringNo>cap&&!(combined&&s.stringNo>100))errors.push('PV input exceeds catalog count');used.set(m.label,(used.get(m.label)??0)+s.moduleCount);if(s.moduleCount*(m.spec.vocV??0)>(i.spec.maxDcVoltageV??Infinity))warnings.push(`String ${s.inverterLabel}/${s.mpptNo}/${s.stringNo}: STC Voc exceeds listed maximum DC voltage; engineering review required`);}
 for(const e of equipment.filter(e=>e.category==='PV_MODULE')){const n=used.get(e.label)??0;if(n>e.quantity)errors.push('String modules exceed available modules: '+e.label);else if(n!==e.quantity)warnings.push('Not all modules assigned to strings: '+e.label);}
 return {dcCapacityKwp:Number(dc.toFixed(6)),acCapacityKw:Number(ac.toFixed(6)),batteryCapacityKwh:Number(battery.toFixed(6)),panelCount:panels,stringCount:strings.length,errors,warnings};
}
