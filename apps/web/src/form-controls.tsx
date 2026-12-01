import React,{useEffect,useId,useRef,useState} from 'react';
import {filterOptions,mayDismiss,type SelectOption} from './form-model';
import './form-controls.css';
/** Native modal keeps focus and keyboard navigation inside the drawer. No network calls. */
export function FormDrawer({title,description,busy=false,error,onClose,children}:{title:string,description?:string,busy?:boolean,error?:string,onClose:()=>void,children:React.ReactNode}){
 const dialog=useRef<HTMLDialogElement|null>(null),dirty=useRef(false),heading=useId(),descriptionId=useId();
 useEffect(()=>{const el=dialog.current;if(!el)return;const previous=document.activeElement as HTMLElement|null;el.showModal();return()=>{if(el.open)el.close();if(previous?.isConnected)previous.focus();};},[]);
 const dismiss=()=>{if(mayDismiss(busy,dirty.current,()=>window.confirm('Discard unsaved changes?')))onClose();};
 return <dialog ref={el=>{dialog.current=el;}} className="sw-form-drawer" aria-labelledby={heading} aria-describedby={description?descriptionId:undefined} aria-busy={busy} onCancel={e=>{e.preventDefault();dismiss();}} onChangeCapture={e=>{if(e.target instanceof HTMLElement&&!e.target.hasAttribute('data-sw-search'))dirty.current=true;}} onInvalidCapture={e=>{if(e.target instanceof HTMLElement){let d=e.target.closest('details');while(d){d.open=true;d=d.parentElement?.closest('details')??null;}}}}>
  <div className="sw-form-head"><div><h2 id={heading}>{title}</h2>{description&&<p id={descriptionId}>{description}</p>}</div><button type="button" className="secondary sw-form-close" disabled={busy} onClick={dismiss} aria-label="Close editor">×</button></div>
  <div className="sw-form-body">{error&&<p className="error sw-form-error" role="alert">{error}</p>}{busy&&<p className="sw-form-busy" role="status">Saving or loading…</p>}{children}</div>
 </dialog>;
}
export function FormSection({title,description,children}:{title:string,description?:string,children:React.ReactNode}){return <section className="sw-form-section"><h3>{title}</h3>{description&&<p className="sw-form-hint">{description}</p>}<div className="sw-form-grid">{children}</div></section>;}
/** Native select submits the UUID, not the typed text; search never changes selection. */
export function SearchSelect({name,label,options,required=false,defaultValue='',placeholder='Select…',disabled=false}:{name:string,label:string,options:SelectOption[],required?:boolean,defaultValue?:string,placeholder?:string,disabled?:boolean}){
 const [query,setQuery]=useState(''),[selected,setSelected]=useState(defaultValue),id=useId();
 const current=options.some(([key])=>key===selected)?selected:'';
 const shown=filterOptions(options,query,current),matches=filterOptions(options,query,'').length;
 return <div className="sw-search-select"><label htmlFor={id}>{label}</label>{options.length>6&&<input type="search" data-sw-search="true" aria-label={'Search '+label.toLowerCase()+' options'} placeholder="Search available options…" value={query} disabled={disabled} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}}/>}<select id={id} name={name} value={current} required={required} disabled={disabled} onChange={e=>setSelected(e.target.value)}><option value="">{placeholder}</option>{shown.map(([key,text])=><option key={key} value={key}>{text}</option>)}</select>{query&&<small role="status">{matches} matching of {options.length} loaded options{current&&!filterOptions(options,query,'').some(([v])=>v===current)?' · current selection retained':''}</small>}</div>;
}
