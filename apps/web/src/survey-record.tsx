import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {InspectionFields} from './engineering';
import {attachmentPath,projectPath,resourcePath,surveyResources,type SurveyResource} from './workspace-routes';

type Row=Record<string,any>;
type Props={api:(path:string)=>Promise<{data:Row}>;project:string;kind:SurveyResource;id:string};
function Fields({values}:{values:[string,unknown][]}){
 return <dl className="inspection-details">{values.map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value==null||value===''?'—':String(value)}</dd></React.Fragment>)}</dl>;
}
export default function SurveyRecord({api,project,kind,id}:Props){
 const config=surveyResources[kind];
 const [data,setData]=useState<Row|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  api('/projects/'+project+'/'+config.api+'/'+id).then(r=>{if(active)setData(r.data);})
   .catch(e=>{if(active)setError(e.status===404?'Record unavailable in this project.':e.message);});
  return ()=>{active=false;};
 },[api,project,config,id]);
 async function copy(){
  try{await navigator.clipboard.writeText(new URL(resourcePath(project,kind,id),location.origin).href);setNotice('Link copied.');}
  catch{setNotice('Copy the address from your browser to share this record.');}
 }
 if(error)return <p role="alert">{error}</p>;
 if(!data)return <p role="status">Loading {config.label.toLowerCase()}…</p>;
 const inspection=data.inspection;
 const title=kind==='issues'||kind==='approvals'?data.title:
  kind==='handover'?data.record.reference+' · v'+data.record.versionNo:
  kind==='inspections'?(inspection.inspectionType==='ROOF'?'Roof':'Electrical')+' inspection · Rev '+inspection.versionNo:
  kind==='commissioning-packages'?data.package.reference:kind==='commissioning-assets'?data.label+' · '+(data.serialNumber||'Serial not provided'):data.title+' · Attempt '+data.attemptNo;
 return <section className="panel"><nav aria-label="Record breadcrumb"><Link to={projectPath(project)}>Project overview</Link> / <Link to={projectPath(project,config.section)}>{config.section}</Link></nav>
  <h2>{title}</h2><button className="secondary" onClick={copy}>Copy {config.label.toLowerCase()} link</button> <span role="status">{notice}</span>
  {kind==='issues'?<Fields values={[['Status',data.status],['Severity',data.severity],['Description',data.description],['Site',data.siteName],['Assigned to',data.assigneeName],['Due',data.dueDate],['Resolution',data.resolution]]}/>:
   kind==='approvals'?<Fields values={[['Status',data.status],['Authority',data.authority],['Kind',data.kind],['Required',data.required?'Yes':'No'],['Submitted',data.submittedAt?.slice(0,10)],['Decision date',data.decisionAt?.slice(0,10)],['Remarks',data.remarks]]}/>:
   kind==='handover'?<><Fields values={[['Status',data.record.status],['Client',data.record.clientName],['Handover date',data.record.handoverDate?.slice(0,10)]]}/>
    <h3>Handover checklist</h3><ul>{data.items.map((item:Row)=><li key={item.id}>{item.title} · {item.required?'Required':'Optional'} · {item.status}{item.remarks&&<p>{item.remarks}</p>}</li>)}</ul></>:
   kind==='inspections'?<><Fields values={[['Site',inspection.siteName],['Status',inspection.status],['Inspected',inspection.inspectedAt?.slice(0,10)]]}/><InspectionFields selected={data}/><p>{inspection.notes}</p></>:
   kind==='commissioning-packages'?<><p>{data.package.status}</p><h3>Test requirements</h3><ul>{data.requirements.map((r:Row)=><li key={r.id}>{r.title} · {r.latestRecordId?<Link to={resourcePath(project,'commissioning',r.latestRecordId)}>Attempt {r.attemptNo} · {r.result}</Link>:'Not recorded'}</li>)}</ul></>:
   kind==='commissioning-assets'?<Fields values={[['Design revision',data.designVersion],['Model',[data.specSnapshot?.manufacturer,data.specSnapshot?.model].filter(Boolean).join(' ')],['Installed',data.installedDate],['Warranty start',data.warrantyStart],['Warranty end',data.warrantyEnd],['Warranty reference',data.warrantyReference],['Status',data.archivedAt?'Archived':'Active'],['Notes',data.notes]]}/>:
   <><p><Link to={resourcePath(project,'commissioning-packages',data.packageId)}>{data.packageReference}</Link></p>
    <Fields values={[['Result',data.result],['Measurement',data.numericValue!=null?[data.numericValue,data.unit].filter(v=>v!=null).join(' '):data.textValue??data.booleanValue],
     ['Tested at',new Date(data.testedAt).toLocaleString()],['Tested by',data.testedByName],['Instrument',data.instrument],['Acceptance criteria',data.acceptanceSnapshot?.criteria],['Standard reference',data.acceptanceSnapshot?.standardReference],['Remarks',data.remarks]]}/>
    {!!data.evidence.length&&<><h3>Evidence</h3><ul>{data.evidence.map((f:Row)=><li key={f.fileId}><Link to={attachmentPath('project',project,f.fileId)}>{f.originalName}</Link></li>)}</ul></>}
   </>}
 </section>;
}
