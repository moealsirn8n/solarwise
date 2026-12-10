import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {activityPath,attachmentPath,equipmentPath,projectPath,type AttachmentOwner} from './workspace-routes';

type Metadata={originalName:string;contentType:string;byteSize:number|string;kind:string;projectId?:string|null};
type Props={api:(path:string)=>Promise<{data:Metadata}>;type:AttachmentOwner;ownerId:string;id:string};

export default function AttachmentRecord({api,type,ownerId,id}:Props){
 const file=type==='project'?'/projects/'+ownerId+'/library/files/'+id:'/workspace-files/'+type+'/'+ownerId+'/'+id;
 const [data,setData]=useState<Metadata|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  api(file+'/metadata').then(r=>{if(active)setData(r.data);})
   .catch(e=>{if(active)setError(e.status===404?'Attachment unavailable.':e.message);});
  return ()=>{active=false;};
 },[api,file]);
 if(error)return <p role="alert">{error}</p>;
 if(!data)return <p role="status">Loading attachment…</p>;
 const parent=type==='activity'?activityPath(data.projectId,ownerId):type==='equipment'?equipmentPath(ownerId):
  projectPath(ownerId,'Project Library')+(data.kind==='PHOTO'?'?view=photos':'');
 const url='/api/v1'+file;
 async function copy(){
  try{await navigator.clipboard.writeText(new URL(attachmentPath(type,ownerId,id),location.origin).href);setNotice('Attachment link copied.');}
  catch{setNotice('Copy the address from your browser to share this attachment.');}
 }
 return <section className="panel"><nav aria-label="Attachment breadcrumb"><Link to={parent}>{type==='project'?'Project library':type==='activity'?'Daily activity':'Equipment model'}</Link> / Attachment</nav>
  <h2>{data.originalName}</h2><p>{data.kind.replaceAll('_',' ').toLowerCase()} · {data.contentType} · {Number(data.byteSize).toLocaleString()} bytes</p>
  <div className="actions"><button className="secondary" onClick={copy}>Copy attachment link</button>
   <a href={url} target="_blank" rel="noreferrer">Open original file</a></div><span role="status">{notice}</span>
  {data.contentType==='application/pdf'?<iframe title={data.originalName} src={url} style={{width:'100%',height:'65vh'}}/>:
   data.contentType.startsWith('image/')&&<img src={url} alt={data.originalName} style={{display:'block',maxWidth:'100%',maxHeight:'65vh'}}/>}
 </section>;
}
