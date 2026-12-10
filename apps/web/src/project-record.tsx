import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {attachmentPath,libraryFilePath,projectPath,projectResources,resourcePath} from './workspace-routes';

type Task={title:string;description?:string;status:string;priority:string;dueDate?:string;stageTitle?:string;siteName?:string;assigneeName?:string;archivedAt?:string};
type Photo={description?:string;category:string;siteName?:string;capturedAt?:string;createdAt:string;fileId:string};
type DocumentDetail={document:{title:string;description?:string;category:string};versions:{id:string;versionNo:number;status:string;originalName:string;fileId:string;createdAt:string}[]};
type Detail={kind:'tasks'|'site-tasks';task:Task}|{kind:'documents';document:DocumentDetail}|{kind:'photos';photo:Photo};
type Props={api:(path:string)=>Promise<{data:any}>;projectId:string;kind:Detail['kind'];id:string;canReadFile:boolean};
const readable=(s:string)=>s.replaceAll('_',' ').toLowerCase();

export default function ProjectRecord({api,projectId,kind,id,canReadFile}:Props){
 const config=projectResources[kind];
 const [detail,setDetail]=useState<Detail|null>(null);
 const [error,setError]=useState('');
 const [copyStatus,setCopyStatus]=useState('');
 useEffect(()=>{
  let active=true;
  api('/projects/'+projectId+'/'+config.api+'/'+id).then(({data})=>{
   if(active)setDetail(kind==='documents'?{kind,document:data}:kind==='photos'?{kind,photo:data}:{kind,task:data});
  }).catch(e=>{if(active)setError(e.status===404?'Record unavailable in this project.':e.message);});
  return ()=>{active=false;};
 },[api,config,id,kind,projectId]);
 const parent=projectPath(projectId,config.section)+(kind==='photos'?'?view=photos':'');
 const title=detail?.kind==='documents'?detail.document.document.title:
  detail?.kind==='photos'?(detail.photo.description||readable(detail.photo.category)+' photo'):detail?.task.title;
 async function copy(){
  try{await navigator.clipboard.writeText(new URL(resourcePath(projectId,kind,id),location.origin).href);setCopyStatus('Link copied.');}
  catch{setCopyStatus('Copy the address from your browser to share this record.');}
 }
 return <section className="panel">
  <nav aria-label="Record breadcrumb"><Link to="/projects">Projects</Link> / <Link to={projectPath(projectId)}>Project overview</Link> / <Link to={parent}>{kind==='photos'?'Photos':config.section}</Link></nav>
  {error?<p role="alert">{error}</p>:!detail?<p role="status">Loading {config.label.toLowerCase()}…</p>:<>
   <h2>{title}</h2><button className="secondary" onClick={copy}>Copy {config.label.toLowerCase()} link</button> <span role="status">{copyStatus}</span>
   {detail.kind==='documents'?<>
    <p>{readable(detail.document.document.category)}</p><p>{detail.document.document.description}</p>
    <h3>Document versions</h3>
    {detail.document.versions.map(v=><article key={v.id}><strong>Version {v.versionNo}</strong> · {readable(v.status)} · {v.createdAt.slice(0,10)}<p>{canReadFile?<a href={libraryFilePath(projectId,v.fileId)} target="_blank" rel="noreferrer">{v.originalName}</a>:v.originalName} {canReadFile&&<Link to={attachmentPath('project',projectId,v.fileId)}>Open attachment</Link>}</p></article>)}
   </>:detail.kind==='photos'?<>
    <p>{readable(detail.photo.category)} · {detail.photo.siteName||'No site recorded'} · {(detail.photo.capturedAt||detail.photo.createdAt).slice(0,10)}</p>
    {canReadFile&&<a href={libraryFilePath(projectId,detail.photo.fileId)} target="_blank" rel="noreferrer"><img style={{display:'block',maxWidth:'100%',maxHeight:'60vh'}} src={libraryFilePath(projectId,detail.photo.fileId)} alt={title}/>Open original</a>} {canReadFile&&<Link to={attachmentPath('project',projectId,detail.photo.fileId)}>Open attachment</Link>}
   </>:<>
    <p>{detail.task.description}</p>
    <dl><dt>Status</dt><dd>{readable(detail.task.status)}{detail.task.archivedAt?' (archived)':''}</dd>
     <dt>Priority</dt><dd>{readable(detail.task.priority)}</dd><dt>Assigned to</dt><dd>{detail.task.assigneeName||'Unassigned'}</dd>
     <dt>Due date</dt><dd>{detail.task.dueDate||'No due date'}</dd>
     <dt>{kind==='tasks'?'Stage':'Site'}</dt><dd>{detail.task.stageTitle||detail.task.siteName}</dd></dl>
    <Link to={projectPath(projectId,config.section,id)}>Open task in {config.section}</Link>
   </>}
  </>}
 </section>;
}
