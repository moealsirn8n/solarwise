import React,{useEffect,useState} from 'react';
import {TaskForm} from './site-operations';

type Material = {id:string,name:string,unit:string,requested:string,received:string,neededBy:string|null,notes:string|null};
type Site = {id:string,name:string,taskId:string|null,rowVersion:number,assignedTo:string|null,title:string|null,status:string|null,dueDate:string|null,assignee:string|null,blockReason:string|null,materials:Material[]|null};
type Props = {api:(path:string,method?:string,body?:Record<string,any>,version?:number)=>Promise<any>,projectId:string,projectStatus:string,permissions:string[],memberId:string,openTask:(id:string)=>void};
const statusLabels:Record<string,string>={NOT_STARTED:'Not started',IN_PROGRESS:'In progress',BLOCKED:'Blocked'};

export function SiteReadiness({api,projectId,projectStatus,permissions,memberId,openTask}:Props){
 const base='/projects/'+projectId+'/site-operations';
 const [sites,setSites]=useState<Site[]|null>(null);
 const [error,setError]=useState('');
 const [revision,setRevision]=useState(0);
 const [reading,setReading]=useState(true);
 const [pending,setPending]=useState(false);
 const [expanded,setExpanded]=useState<string|null>(null);
 const [note,setNote]=useState('');
 const [form,setForm]=useState<{site:Site,members:Record<string,any>[],error:string}|null>(null);
 const busy=pending||reading;
 const canAdd=permissions.includes('task.assign')&&['ACTIVE','DRAFT','ON_HOLD'].includes(projectStatus);
 useEffect(()=>{
  let active=true;
  setReading(true);
  api(base+'/readiness').then(v=>{if(active)setSites(v.data);})
   .catch(e=>{if(active){setError(e.message);setSites(null);}})
   .finally(()=>{if(active)setReading(false);});
  return ()=>{active=false;};
 },[api,base,revision]);
 function refresh(){setReading(true);setRevision(v=>v+1);}
 async function resume(site:Site){
  setPending(true);setError('');
  try{
   await api(base+'/tasks/'+site.taskId+'/status','POST',{status:'IN_PROGRESS',notes:expanded===site.id?note.trim():''},site.rowVersion);
   setExpanded(null);setNote('');
  }catch(e){setError((e as Error).message);}
  finally{setPending(false);refresh();}
 }
 async function newTask(site:Site){
  setPending(true);setError('');
  try{const v=await api(base+'/options');setForm({site,members:v.data.members,error:''});}
  catch(e){setError((e as Error).message);}
  finally{setPending(false);}
 }
 async function saveTask(body:Record<string,any>){
  setPending(true);
  try{await api(base+'/tasks','POST',body);setForm(null);refresh();}
  catch(e){setForm(f=>f&&{...f,error:(e as Error).message});}
  finally{setPending(false);}
 }
 return <section className="panel" aria-label="Site readiness">
  <div className="project-head"><h2>Site readiness</h2><button className="secondary" disabled={busy} onClick={()=>{setError('');refresh();}}>Refresh readiness</button></div>
  {error&&<p className="error" role="alert">{error}</p>}
  {!sites&&reading&&<p role="status">Loading site tasks…</p>}
  {sites?.length===0&&<p>No sites in this project.</p>}
  {sites?.map(site=>{
   const canResume=site.status==='BLOCKED'&&projectStatus==='ACTIVE'&&permissions.includes('task.work')&&(permissions.includes('task.assign')||site.assignedTo===memberId);
   const open=expanded===site.id;
   return <div key={site.id} className="readiness-site">
    <div className="readiness-row">
     {site.taskId?<button type="button" className="secondary readiness-summary" aria-expanded={open} aria-controls={'readiness-'+site.id} onClick={()=>{setExpanded(open?null:site.id);setNote('');}}>
      <strong>{site.name}</strong><span>{site.title}</span><span>{statusLabels[site.status!]}</span><span>{site.assignee||'Unassigned'}</span>
     </button>:<div className="readiness-summary"><strong>{site.name}</strong><span>No open site task recorded.</span></div>}
     {canResume&&<button disabled={busy} onClick={()=>void resume(site)}>Resume task</button>}
     {canAdd&&<button className="secondary" disabled={busy} onClick={()=>void newTask(site)}>Add task</button>}
    </div>
    {site.taskId&&<div id={'readiness-'+site.id} hidden={!open}>
     {site.blockReason&&<p>{site.blockReason}</p>}
     {site.dueDate&&<p>Due {site.dueDate}</p>}
     {projectStatus!=='ACTIVE'&&<p>Site work requires an active project.</p>}
     {site.materials===null?<p>Linked material checks are unavailable with your permissions.</p>:site.materials.map(m=><details key={m.id}>
      <summary>Check outstanding delivery · {m.name}</summary>
      <p>Request from the same daily activity · {m.id}</p>
      <p>Received {m.received} of {m.requested} {m.unit}{m.neededBy&&' · Needed by '+m.neededBy}</p>{m.notes&&<p>{m.notes}</p>}
     </details>)}
     {canResume&&open&&<label>Work notes (optional)<textarea value={note} maxLength={2000} onChange={e=>setNote(e.target.value)}/></label>}
     <button className="secondary" onClick={()=>openTask(site.taskId!)}>Open task · {site.title}</button>
    </div>}
   </div>;
  })}
  {form&&<TaskForm task={null} sites={[form.site]} siteId={form.site.id} members={form.members} busy={pending} error={form.error} onSave={saveTask} onCancel={()=>setForm(null)}/>}
 </section>;
}
