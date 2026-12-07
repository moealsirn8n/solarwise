import React from 'react';

export type DesignerWorkspaceMode = 'layout' | 'electrical' | 'sld' | 'validation';
const modes: ReadonlyArray<{id:DesignerWorkspaceMode; label:string; detail:string}> = [
  {id:'layout',label:'2D Layout',detail:'Physical geometry and roof layout'},
  {id:'electrical',label:'Electrical Design',detail:'Strings, inverter inputs and combiners'},
  {id:'sld',label:'Single-line Diagram',detail:'Generate and edit saved electrical drawings'},
  {id:'validation',label:'Validation',detail:'Engineering checks and allocation summaries'},
];
export function DesignerWorkspaceTabs({value,onChange}:{value:DesignerWorkspaceMode;onChange:(mode:DesignerWorkspaceMode)=>void}){
  return <nav className="vd2-workspace-tabs" aria-label="Designer workspaces">
    {modes.map((mode,index)=><button key={mode.id} type="button" className="vd2-tab" aria-pressed={mode.id===value} onClick={()=>onChange(mode.id)} title={mode.detail}>
      <span className="vd2-tab-number" aria-hidden="true">0{index+1}</span><span>{mode.label}<small>{mode.detail}</small></span>
    </button>)}
  </nav>;
}

type Status = {failed?:boolean;ready:boolean;busy:boolean;dirty:boolean;saved:boolean;readOnly:boolean;panels:number;structures:number;inverters:number;strings:number;unassigned:number;terminated:number;kwp:number;errors:number;warnings:number};
export function DesignerWorkspaceStatus(p:Status){
  const label=p.busy?'Working…':p.failed?'Save failed':!p.ready?'Not loaded':p.dirty?'Unsaved changes':p.readOnly?'Read-only':p.saved?'Saved':'New draft';
  return <div className="vd2-status" aria-label="Design summary">
    <span className={`vd2-save-state${p.dirty?' is-dirty':''}`} role="status"><i aria-hidden="true"/>{label}</span>
    <span><b>{p.panels}</b> panels</span><span><b>{p.structures}</b> structures</span><span><b>{p.inverters}</b> inverters</span><span><b>{p.strings}</b> strings ({p.terminated} terminated)</span><span><b>{p.unassigned}</b> unassigned</span><span><b>{Number.isFinite(p.kwp)?p.kwp.toFixed(3):'—'}</b> kWp</span>
    <span className={p.errors?'vd2-errors':''}><b>{p.errors}</b> errors</span><span className={p.warnings?'vd2-warnings':''}><b>{p.warnings}</b> warnings</span>
  </div>;
}
