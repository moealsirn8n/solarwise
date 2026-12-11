import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {equipmentPath,inventoryPath,projectPath} from './workspace-routes';

type Props={api:(path:string)=>Promise<{data:Record<string,any>}>;kind:'materials'|'material-requests';id:string;project?:string;codes:string[]};
export default function InventoryRecord({api,kind,id,project,codes}:Props){
 const path=inventoryPath(kind,id,project),material=kind==='materials';
 const [row,setRow]=useState<Record<string,any>|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  api(path).then(r=>{if(active)setRow(r.data);}).catch(e=>{if(active)setError(e.status===404?'Record unavailable.':e.message);});
  return ()=>{active=false;};
 },[api,path]);
 async function copy(){
  try{await navigator.clipboard.writeText(new URL(path,location.origin).href);setNotice('Link copied.');}
  catch{setNotice('Copy the address from your browser to share this record.');}
 }
 if(error)return <p role="alert">{error}</p>;
 if(!row)return <p role="status">Loading {material?'material':'material request'}…</p>;
 const fields=material?[['Code',row.code],['Category',row.category],['Unit',row.unit],['Manufacturer',row.manufacturer],['Model',row.model],['Status',row.active?'Active':'Inactive']]:
  [['Project',row.projectName],['Delivery site',row.siteName],['Requested',row.requestedQty+' '+row.unit],['Ordered',row.orderedQty+' '+row.unit],['Delivered',row.deliveredQty+' '+row.unit],['Needed by',row.neededBy?.slice(0,10)],['Notes',row.notes]];
 return <section className="panel"><nav aria-label="Inventory breadcrumb"><Link to={project?projectPath(project,'Materials'):'/materials'}>{project?'Project materials':'Materials'}</Link></nav>
  <h2>{material?row.name:'Material request · '+row.materialName}</h2>
  <button className="secondary" onClick={copy}>Copy {material?'material':'material request'} link</button> <span role="status">{notice}</span>
  <dl>{fields.map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value||'—'}</dd></React.Fragment>)}</dl>
  {!material&&codes.includes('material.read')&&<Link to={inventoryPath('materials',row.materialId)}>Open material · {row.materialName}</Link>}
  {material&&row.equipmentId&&codes.includes('engineering.catalog.read')&&<Link to={equipmentPath(row.equipmentId)}>Open linked equipment</Link>}
 </section>;
}
