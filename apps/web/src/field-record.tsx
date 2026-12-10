import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {WorkspaceAttachments,LinkedMaterials,LinkedSiteTasks} from './activities';
import {activityPath,drawingPath,projectPath,projectResources,resourcePath} from './workspace-routes';

type API=(path:string)=>Promise<any>;
type EventSummary={eventNo:string;componentKind:string;status:string};
type Observation=EventSummary&{componentId:string;observedDate:string;recordedByName:string;notes:string;designRevisionId:string;versionNo:number;activityId?:string};
type Activity={title:string;activityDate:string;activityTime?:string;category:string;authorName:string;siteName?:string;description:string;legacy:boolean;archivedAt?:string};
type Detail={kind:'activities';activity:Activity}|{kind:'observations';event:Observation};
const label=(value:string)=>value.toLowerCase().replaceAll('_',' ');

function ActivityObservations({api,project,id}:{api:API;project:string;id:string}){
 const [items,setItems]=useState<EventSummary[]>([]),[next,setNext]=useState<string|null>(null);
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const path='/projects/'+project+'/activities/'+id+'/observations';
 useEffect(()=>{
  let active=true;
  api(path).then(r=>{if(active){setItems(r.data);setNext(r.page.nextCursor);}}).catch(e=>{if(active)setError(e.message);});
  return ()=>{active=false;};
 },[api,path]);
 async function more(){
  if(!next||busy)return;
  setBusy(true);setError('');
  try{const r=await api(path+'?before='+next);setItems(old=>[...old,...r.data]);setNext(r.page.nextCursor);}
  catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <>{error&&<p role="alert">{error}</p>}{items.length>0&&<><h3>Installation observations</h3><ul>{items.map(e=><li key={e.eventNo}><Link to={resourcePath(project,'observations',e.eventNo)}>Observation {e.eventNo}</Link> · {label(e.componentKind)} · {label(e.status)}</li>)}</ul>{next&&<button disabled={busy} onClick={more}>Load more observations</button>}</>}</>;
}

export default function FieldRecord({api,projectId,kind,id,codes}:{api:API;projectId?:string;kind:Detail['kind'];id:string;codes:string[]}){
 const [data,setData]=useState<Detail|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  const path=projectId?resourcePath(projectId,kind,id):'/activities/entry/'+id;
  api(path).then(r=>{if(active)setData(kind==='activities'?{kind,activity:r.data}:{kind,event:r.data});})
   .catch(e=>{if(active)setError(e.status===404?(projectId?'Record unavailable in this project.':'Activity unavailable.') : e.message);});
  return ()=>{active=false;};
 },[api,projectId,kind,id]);
 const name=projectResources[kind].label;
 async function copy(){
  try{await navigator.clipboard.writeText(location.href);setNotice('Link copied.');}
  catch{setNotice('Copy the address from your browser to share this record.');}
 }
 return <section className="panel">
  <nav aria-label="Record breadcrumb">{projectId&&<><Link to={projectPath(projectId)}>Project overview</Link> / </>}
   <Link to={projectId?projectPath(projectId,projectResources[kind].section):'/activities'}>{projectResources[kind].section}</Link></nav>
  {error?<p role="alert">{error}</p>:!data?<p role="status">Loading {name.toLowerCase()}…</p>:<>
   <h2>{data.kind==='activities'?data.activity.title:'Installation observation '+id}</h2>
   <button className="secondary" onClick={copy}>Copy {kind==='activities'?'activity':'observation'} link</button> <span role="status">{notice}</span>
   {data.kind==='activities'?<>
    <p>{data.activity.activityDate} {data.activity.activityTime?.slice(0,5)} · {data.activity.category} · {data.activity.authorName}{data.activity.siteName&&' · '+data.activity.siteName}{data.activity.archivedAt&&' · Archived'}</p>
    <p className="al-description">{data.activity.description}</p>
    {!data.activity.legacy&&<>
     {codes.includes('file.read')&&<WorkspaceAttachments api={api} type="activity" id={id}/>}
     {projectId&&codes.includes('engineering.read')&&<ActivityObservations api={api} project={projectId} id={id}/>}
     {projectId&&codes.includes('project.site.read')&&<LinkedSiteTasks api={api} id={id}/>}
     {projectId&&codes.includes('inventory.project_read')&&<LinkedMaterials api={api} id={id}/>}
    </>}
   </>:projectId&&<>
    <p>{data.event.observedDate} · {data.event.recordedByName}</p>
    <dl><dt>Component</dt><dd>{label(data.event.componentKind)} · {data.event.componentId}</dd><dt>Recorded status</dt><dd>{label(data.event.status)}</dd></dl>
    <p>{data.event.notes}</p>
    <p><Link to={drawingPath(projectId,{kind:'designs',id:data.event.designRevisionId})}>Design revision {data.event.versionNo}</Link></p>
    {data.event.activityId&&<Link to={activityPath(projectId,data.event.activityId)}>Open linked daily activity</Link>}
   </>}
  </>}
 </section>;
}
