import type {Layout} from './designer-rules';
import type {ElectricalTarget} from './workspace-routes';

type Spec={manufacturer?:string;model?:string;mpptCount?:number;pvInputsPerMppt?:number[];mpptMinVoltageV?:number;mpptMaxVoltageV?:number;mpptMaxInputCurrentA?:number[]};
type Equipment={label:string;equipmentType:string;equipmentId:string;specSnapshot:Spec};
type TableString={inverterLabel:string;mpptNo:number;stringNo:number;moduleLabel:string;moduleCount:number};
export type SavedDesign={revision:{id:string;versionNo:number;title?:string;archivedAt?:string};equipment:Equipment[];layout:Layout|null;strings:TableString[]};
export type SavedString={target:ElectricalTarget;name:string;inverter:string|null;mppt:number;input?:number;moduleCount:number;moduleName:string;panels?:number[];combiner?:string};
export function savedStrings(design:SavedDesign):SavedString[]{
 const layout=design.layout;
 if(!layout)return design.strings.map(s=>({target:{kind:'table-string',inverter:s.inverterLabel,mppt:s.mpptNo,stringNo:s.stringNo},
  name:'String '+s.stringNo,inverter:s.inverterLabel,mppt:s.mpptNo,moduleCount:s.moduleCount,moduleName:s.moduleLabel}));
 const panels=new Map(layout.panels.map((p,i)=>[p.id,{number:i+1,item:p.equipmentId}]));
 const models=new Map(design.equipment.map(e=>[e.equipmentId,[e.specSnapshot.manufacturer,e.specSnapshot.model].filter(Boolean).join(' ')]));
 return layout.strings.map(s=>({target:{kind:'string',id:s.id},name:s.name,inverter:s.inverterId,mppt:s.mpptNo,input:s.inputNo,
  moduleCount:s.panelIds.length,moduleName:models.get(panels.get(s.panelIds[0])?.item??'')??'',
  panels:s.panelIds.map(id=>panels.get(id)!.number),combiner:layout.combiners?.find(c=>c.id===s.combinerId)?.name}));
}
export function savedInverter(design:SavedDesign,key:string){
 const visual=design.layout?.inverters.find(v=>v.id===key);
 const equipment=design.equipment.find(e=>e.equipmentType==='INVERTER'&&(design.layout?visual&&e.equipmentId===visual.equipmentId:e.label===key));
 if(!equipment)return null;
 return {name:visual?.name??equipment.label,spec:equipment.specSnapshot};
}
