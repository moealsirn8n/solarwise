import React,{useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {drawingPath,electricalPath,type ElectricalTarget} from './workspace-routes';
import {savedInverter,savedStrings,type SavedDesign,type SavedString} from './electrical-configuration';

type Props={api:(path:string)=>Promise<{data:SavedDesign}>;project:string;revision:string;target:ElectricalTarget};

export default function ElectricalRecord({api,project,revision,target}:Props){
 const [design,setDesign]=useState<SavedDesign|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{
  let active=true;
  api('/projects/'+project+'/designs/'+revision).then(r=>{if(active)setDesign(r.data);})
   .catch(e=>{if(active)setError(e.status===404?'Design revision unavailable in this project.':e.message);});
  return ()=>{active=false;};
 },[api,project,revision]);
 if(error)return <p role="alert">{error}</p>;
 if(!design)return <p role="status">Loading electrical configuration…</p>;
 const strings=savedStrings(design);
 const href=(t:ElectricalTarget)=>electricalPath(project,revision,t);
 const string=target.kind==='mppt'?undefined:strings.find(({target:t})=>
  target.kind==='string'?t.kind==='string'&&t.id===target.id:
  t.kind==='table-string'&&t.inverter===target.inverter&&t.mppt===target.mppt&&t.stringNo===target.stringNo);
 const key=target.kind==='mppt'?target.inverter:string?.inverter;
 const mppt=target.kind==='mppt'?target.mppt:string?.mppt;
 const inverter=key?savedInverter(design,key):null;
 const connected=strings.filter(s=>s.inverter===key&&s.mppt===mppt);
 const spec=inverter?.spec;
 const exists=target.kind==='mppt'?inverter&&(target.mppt<=Number(spec?.mpptCount)||connected.length>0):!!string;
 const stringLink=(s:SavedString)=><Link to={href(s.target)}>{s.name}</Link>;
 const boxes=design.layout?.combiners?.filter(c=>c.mode!=='routed'&&c.inverterId===key&&c.mpptNo===mppt)??[];
 const ports=mppt?spec?.pvInputsPerMppt?.[mppt-1]:undefined;
 const revisionLink=<Link to={drawingPath(project,{kind:'designs',id:revision})}>Design revision {design.revision.versionNo}</Link>;
 const type=target.kind==='mppt'?'MPPT configuration':'PV string';
 async function copy(){
  try{await navigator.clipboard.writeText(new URL(href(target),window.location.origin).href);setNotice('Link copied.');}
  catch{setNotice('Copy the address from your browser to share this configuration.');}
 }
 return <section className="panel"><nav aria-label="Electrical configuration breadcrumb">{revisionLink} / {type}</nav>
  {!exists?<p role="alert">{type} unavailable in this design revision.</p>:<>
   <h2>{string?string.name:inverter?.name+' · MPPT '+mppt}</h2>
   <button className="secondary" onClick={copy}>Copy {type} link</button> <span role="status">{notice}</span>
   {design.revision.archivedAt&&<p>Archived design revision</p>}
   {string?<><p>{string.moduleCount} modules{string.moduleName?' · '+string.moduleName:''}</p>
    {key&&mppt?<p><Link to={href({kind:'mppt',inverter:key,mppt})}>{inverter?.name??key} · MPPT {mppt}</Link>{string.input?' · PV input '+string.input:''}{string.combiner?' · '+string.combiner:''}</p>:<p>Unassigned string</p>}
    {string.panels&&<><h3>Panel order</h3><p>{string.panels.map(n=>'P'+n).join(' → ')}</p></>}
   </>:<>
    <p>{[spec?.manufacturer,spec?.model].filter(Boolean).join(' ')}</p>
    <dl><dt>Physical PV inputs</dt><dd>{ports??'Not recorded'}</dd>
     <dt>MPPT voltage range</dt><dd>{spec?.mpptMinVoltageV&&spec.mpptMaxVoltageV?spec.mpptMinVoltageV+'–'+spec.mpptMaxVoltageV+' V':'Not recorded'}</dd>
     <dt>Maximum input current</dt><dd>{mppt&&spec?.mpptMaxInputCurrentA?.[mppt-1]!=null?spec.mpptMaxInputCurrentA[mppt-1]+' A':'Not recorded'}</dd></dl>
    <h3>Connected strings</h3>{connected.length?<ul>{connected.map(s=><li key={href(s.target)}>{stringLink(s)} · {s.moduleCount} modules{s.input?' · PV input '+s.input:''}{s.combiner?' · '+s.combiner:''}</li>)}</ul>:<p>No strings assigned.</p>}
    {boxes.length>0&&<><h3>Combiner outputs</h3><ul>{boxes.map(c=><li key={c.id}>{c.name} · PV input {c.inputNo}</li>)}</ul></>}
   </>}
  </>}
 </section>;
}
