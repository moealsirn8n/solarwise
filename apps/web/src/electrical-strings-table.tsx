import React,{useState} from 'react';
import {Link} from 'react-router-dom';
import {electricalPath} from './workspace-routes';
import {savedInverter,savedStrings,type SavedDesign} from './electrical-configuration';

function MpptPicker({project,revision,inverter,name,count}:{project:string;revision:string;inverter:string;name:string;count:number}){
 const [number,setNumber]=useState('1'),mppt=Number(number);
 return <p><label>{name} · MPPT number <input type="number" min={1} max={count} value={number} onChange={e=>setNumber(e.target.value)}/></label>
  {' of '+count+' '}{Number.isInteger(mppt)&&mppt>=1&&mppt<=count&&<Link to={electricalPath(project,revision,{kind:'mppt',inverter,mppt})}>Open MPPT {mppt}</Link>}</p>;
}
export function ElectricalStringsTable({project,design}:{project:string;design:SavedDesign}){
 const revision=design.revision.id;
 const inverters=design.layout?design.layout.inverters.map(i=>i.id):design.equipment.filter(e=>e.equipmentType==='INVERTER').map(e=>e.label);
 return <><h3>String configuration</h3><table><thead><tr><th>Inverter</th><th>MPPT</th><th>String</th><th>Modules</th></tr></thead><tbody>
  {savedStrings(design).map(s=>{
   const path=electricalPath(project,revision,s.target);
   return <tr key={path}><td>{s.inverter?(savedInverter(design,s.inverter)?.name??s.inverter):'Unassigned'}</td>
    <td>{s.inverter?<Link to={electricalPath(project,revision,{kind:'mppt',inverter:s.inverter,mppt:s.mppt})}>MPPT {s.mppt}</Link>:'—'}</td>
    <td><Link to={path}>{s.name}</Link></td><td>{s.moduleCount}{s.moduleName&&' × '+s.moduleName}</td></tr>;
  })}</tbody></table>{inverters.length>0&&<details><summary>MPPT configurations</summary>{inverters.map(key=>{
   const inverter=savedInverter(design,key);
   return inverter?.spec.mpptCount?<MpptPicker key={revision+key} project={project} revision={revision} inverter={key} name={inverter.name} count={inverter.spec.mpptCount}/>:null;
  })}</details>}</>;
}
