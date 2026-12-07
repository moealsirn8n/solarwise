import type {Layout,PanelSerial} from './designer-rules';
export function serialIssues(layout:Layout):string[]{
 const panels=new Set(layout.panels.map(p=>p.id)),ids=new Set<string>(),modules=new Set<string>(),optimizers=new Set<string>(),issues:string[]=[];
 for(const row of layout.panelSerials??[]){
  if(!panels.has(row.panelId)||ids.has(row.panelId))issues.push('Unknown or repeated panel ID: '+row.panelId);ids.add(row.panelId);
  if(!row.moduleSerial&&!row.optimizerSerial)issues.push('Empty serial record: '+row.panelId);
  for(const [value,seen,label] of [[row.moduleSerial,modules,'Module'],[row.optimizerSerial,optimizers,'Optimizer']] as const){
   if(value===undefined)continue;
   if(!value||value!==value.trim()||value.length>120||/[\x00-\x1f\x7f]/.test(value)){issues.push(label+' serial is invalid: '+row.panelId);continue;}
   const key=value.toUpperCase();if(seen.has(key))issues.push('Duplicate '+label.toLowerCase()+' serial: '+value);seen.add(key);
  }
 }
 return issues;
}
export function pruneSerials(layout:Layout):Layout{
 if(!layout.panelSerials)return layout;
 const ids=new Set(layout.panels.map(p=>p.id));return {...layout,panelSerials:layout.panelSerials.filter(s=>ids.has(s.panelId))};
}
export function setPanelSerial(layout:Layout,panelId:string,moduleSerial:string,optimizerSerial:string):Layout{
 if(!layout.panels.some(p=>p.id===panelId))throw Error('Select an existing panel.');
 const row:PanelSerial={panelId,...(moduleSerial.trim()?{moduleSerial:moduleSerial.trim()}:{}),...(optimizerSerial.trim()?{optimizerSerial:optimizerSerial.trim()}: {})};
 const next={...layout,panelSerials:[...(layout.panelSerials??[]).filter(p=>p.panelId!==panelId),...(row.moduleSerial||row.optimizerSerial?[row]:[])]};
 const issues=serialIssues(next);if(issues.length)throw Error(issues.join('; '));return next;
}
export function importSerials(layout:Layout,text:string):Layout{
 if(text.length>2000000)throw Error('Serial file exceeds 2 MB.');
 const parsed:unknown=JSON.parse(text);if(!Array.isArray(parsed)||parsed.length>5000)throw Error('Expected an array of up to 5,000 serial records.');
 const rows:PanelSerial[]=parsed.map((r:unknown)=>{
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Invalid serial record.');const p=r as Record<string,unknown>;
  if(Object.keys(p).some(k=>!['panelId','moduleSerial','optimizerSerial'].includes(k))||typeof p.panelId!=='string'||(p.moduleSerial!==undefined&&typeof p.moduleSerial!=='string')||(p.optimizerSerial!==undefined&&typeof p.optimizerSerial!=='string'))throw Error('Invalid serial record fields.');
  return {panelId:p.panelId,...(typeof p.moduleSerial==='string'&&p.moduleSerial.trim()?{moduleSerial:p.moduleSerial.trim()}:{}),...(typeof p.optimizerSerial==='string'&&p.optimizerSerial.trim()?{optimizerSerial:p.optimizerSerial.trim()}: {})};
 });
 const incoming=new Set(rows.map(r=>r.panelId));const next={...layout,panelSerials:[...(layout.panelSerials??[]).filter(r=>!incoming.has(r.panelId)),...rows]};
 const issues=serialIssues(next);if(issues.length)throw Error(issues.join('; '));return next;
}
