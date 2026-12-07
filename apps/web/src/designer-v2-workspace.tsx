import React,{useEffect,useMemo,useRef,useState} from 'react';
import type {Layout,Shape,Point} from './designer-rules';
import {buildExplorer,readWorkspacePreferences,clampSidebar, type ExplorerNode,type WorkspacePreferences} from './designer-v2-model';

export function useWorkspacePreferences(){
 const [prefs,setPrefs]=useState<WorkspacePreferences>(()=>{try{return readWorkspacePreferences(localStorage.getItem('solarwise.designer.workspace.v2'));}catch{return readWorkspacePreferences(null);}});
 useEffect(()=>{try{localStorage.setItem('solarwise.designer.workspace.v2',JSON.stringify(prefs));}catch{/* Storage may be disabled. */}},[prefs]);
 return [prefs,setPrefs] as const;
}
export function SidebarResize({side,width,onWidth}:{side:'left'|'right';width:number;onWidth:(v:number)=>void}){
 const drag=useRef<{x:number;width:number;pointer:number}|null>(null);
 return <div className={`vd2-resize vd2-resize-${side}`} role="separator" tabIndex={0} aria-label={`Resize ${side==='left'?'explorer':'inspector'}`} aria-orientation="vertical" aria-valuemin={180} aria-valuemax={420} aria-valuenow={width} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,width,pointer:e.pointerId};}} onPointerMove={e=>{const d=drag.current;if(d?.pointer===e.pointerId)onWidth(clampSidebar(d.width+(e.clientX-d.x)*(side==='left'?1:-1)));}} onPointerUp={e=>{if(drag.current?.pointer===e.pointerId){drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}} onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();onWidth(clampSidebar(width+(e.key==='ArrowRight'?10:-10)*(side==='left'?1:-1)));}}}/>;
}
type ExplorerProps={layout:Layout;sites:{id:string;name:string}[];selected:string[];chain:string;onSelect:(node:ExplorerNode,mode:'replace'|'add'|'toggle',locate:boolean)=>void;onHide:()=>void};
export function DesignExplorer({layout,sites,selected,chain,onSelect,onHide}:ExplorerProps){
 const [query,setQuery]=useState(''),[expanded,setExpanded]=useState<Set<string>>(()=>new Set(['sites','electrical','inverters','combiners','strings'])),[limits,setLimits]=useState<Record<string,number>>({});
 const nodes=useMemo(()=>buildExplorer(layout,sites),[layout,sites]);
 const search=query.trim().toLowerCase();const picked=new Set(selected);
 const filter=(n:ExplorerNode):ExplorerNode|null=>{if(!search||`${n.label} ${n.detail??''} ${n.id}`.toLowerCase().includes(search))return n;const children=n.children?.map(filter).filter((v):v is ExplorerNode=>!!v);return children?.length?{...n,children}:null;};
 const filtered=nodes.map(filter).filter((n):n is ExplorerNode=>!!n);
 const toggle=(key:string)=>setExpanded(old=>{const next=new Set(old);if(next.has(key))next.delete(key);else next.add(key);return next;});
 function render(n:ExplorerNode,depth=0):React.ReactNode{
  const children=n.children??[],open=!!search||expanded.has(n.key),limit=limits[n.key]??40,active=n.kind==='string'?chain===n.id:!!n.ids?.length&&n.ids.every(id=>picked.has(id));
  const choose=(e:React.MouseEvent<HTMLButtonElement>,locate=false)=>onSelect(n,e.ctrlKey||e.metaKey?'toggle':e.shiftKey?'add':'replace',locate);
  return <div key={n.key} className="vd2-tree-node"><div className={`vd2-tree-line${active?' is-selected':''}`} style={{paddingLeft:depth*11}}>
    {children.length>0?<button type="button" className="vd2-tree-toggle" aria-label={`${open?'Collapse':'Expand'} ${n.label}`} aria-expanded={open} onClick={()=>toggle(n.key)}>{open?'▾':'▸'}</button>:<span className="vd2-tree-spacer"/>}
    <button type="button" className="vd2-tree-item" aria-label={`Select ${n.label}`} aria-pressed={n.kind==='group'?undefined:active} title={`${n.label}${n.detail?' · '+n.detail:''}${n.kind==='group'?'':' · Double-click to locate'}`} onClick={e=>n.kind==='group'?toggle(n.key):choose(e)} onDoubleClick={e=>{if(n.kind!=='group')choose(e,true);}}><span className="vd2-tree-icon" aria-hidden="true">{({group:'▦',site:'⌂',structure:'▤',row:'≡',panel:'▥',mppt:'↳',inverter:'ϟ',combiner:'◇',string:'↗',roof:'□',obstacle:'▧',annotation:'T'} as const)[n.kind]}</span><span className="vd2-tree-text">{n.label}{n.detail&&<small>{n.detail}</small>}</span></button>
   </div>{open&&children.slice(0,limit).map(c=>render(c,depth+1))}{open&&children.length>limit&&<button type="button" className="vd2-tree-more" onClick={()=>setLimits(v=>({...v,[n.key]:limit+40}))}>Show {Math.min(40,children.length-limit)} more ({children.length-limit} remaining)</button>}</div>;
 }
 return <div className="vd2-explorer"><div className="vd2-panel-title"><strong>Design Explorer</strong><button type="button" aria-label="Collapse design explorer" onClick={onHide}>«</button></div><input type="search" aria-label="Search design objects" placeholder="Search objects…" value={query} onChange={e=>setQuery(e.target.value)}/><div className="vd2-tree" aria-label="Design object list">{filtered.length?filtered.map(n=>render(n)):<p>No matching objects.</p>}</div><small>Click to select · Shift/Ctrl to multi-select · double-click to locate. Existing object IDs are unchanged.</small></div>;
}
export type InspectorInfo={kind:string;name:string;details:[string,string][];shape?:Shape;points?:Point[]};
export function PropertiesSummary({info,selectedCount,readOnly,onLocate,onHide}:{info:InspectorInfo;selectedCount:number;readOnly:boolean;onLocate:()=>void;onHide:()=>void}){
 return <div className="vd2-inspector"><div className="vd2-panel-title"><strong>Properties Inspector</strong><button type="button" aria-label="Collapse properties inspector" onClick={onHide}>»</button></div><div className="vd2-inspector-heading"><span>{info.kind}</span><b>{info.name}</b><small>{readOnly?'Read-only drawing':selectedCount>1?`${selectedCount} objects selected`:'Selection details'}</small></div><dl>{info.details.map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}</dl>{(info.shape||info.points?.length||selectedCount>0)&&<button type="button" className="secondary" onClick={onLocate}>Locate selection</button>}</div>;
}
export type WorkspaceCommand={id:string;label:string;shortcut?:string;enabled:boolean;run:()=>void};
export function CommandSearch({commands,onClose}:{commands:WorkspaceCommand[];onClose:()=>void}){
 const [query,setQuery]=useState('');const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{input.current?.focus();},[]);
 const filtered=commands.filter(c=>`${c.label} ${c.shortcut??''}`.toLowerCase().includes(query.trim().toLowerCase()));
 function run(c:WorkspaceCommand){if(c.enabled){onClose();c.run();}}
 return <div className="vd2-command-search" role="region" aria-label="Designer command search" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}if(e.key==='Enter'&&e.target===input.current){e.preventDefault();const c=filtered.find(v=>v.enabled);if(c)run(c);}}}><div className="vd2-panel-title"><strong>Find a command</strong><button type="button" aria-label="Close command search" onClick={onClose}>×</button></div><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search Designer commands" placeholder="Find drawing tools…"/><div className="vd2-command-list">{filtered.map(c=><button type="button" key={c.id} disabled={!c.enabled} onClick={()=>run(c)}><span>{c.label}</span><kbd>{c.shortcut}</kbd></button>)}{!filtered.length&&<p>No commands match.</p>}</div></div>;
}

export function RememberedDetails({name,initialOpen=false,className,children}:{name:string;initialOpen?:boolean;className?:string;children:React.ReactNode}){
 const key=`solarwise.designer.section.${name}`;const [open,setOpen]=useState(()=>{try{const v=localStorage.getItem(key);return v===null?initialOpen:v==='true';}catch{return initialOpen;}});
 return <details className={className} open={open} onToggle={e=>{const value=e.currentTarget.open;setOpen(value);try{localStorage.setItem(key,String(value));}catch{/* preference only */}}}>{children}</details>;
}
