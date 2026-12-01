const DAY=86400000;
export function day(value:unknown):string|null{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value))return null;const v=value.slice(0,10),n=Date.parse(v+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v?v:null;}
export function addDays(date:string,amount:number){return new Date(Date.parse(date+'T00:00:00Z')+amount*DAY).toISOString().slice(0,10);}
export function daysBetween(a:string,b:string){return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/DAY);}
export function shiftMonth(date:string,amount:number){const d=new Date(date.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+amount);return d.toISOString().slice(0,10);}
export type Zoom='Day'|'Week'|'Month';
export function timeline(start:string,zoom:Zoom){let first=start;const spans:{start:string;end:string;label:string}[]=[];if(zoom==='Month'){first=start.slice(0,7)+'-01';const base=new Date(first+'T00:00:00Z');for(let i=0;i<6;i++){const date=new Date(base);date.setUTCMonth(base.getUTCMonth()+i);const next=new Date(date);next.setUTCMonth(date.getUTCMonth()+1);spans.push({start:date.toISOString().slice(0,10),end:next.toISOString().slice(0,10),label:date.toLocaleDateString('en-GB',{month:'short',year:'2-digit',timeZone:'UTC'})});}}else{const size=zoom==='Day'?1:7;for(let i=0;i<(zoom==='Day'?14:12);i++){const d=addDays(first,i*size);spans.push({start:d,end:addDays(d,size),label:d.slice(5)+(size===7?' wk':'')});}}const end=spans[spans.length-1].end;return {start:first,end,days:daysBetween(first,end),spans};}
export function bar(start:string|null,end:string|null,windowStart:string,count:number){if(!start&&!end)return null;const a=start??end!,b=end??start!;if(a>b||count<=0)return null;const left=Math.max(0,daysBetween(windowStart,a)),right=Math.min(count,daysBetween(windowStart,b)+1);return right>left?{left:100*left/count,width:100*(right-left)/count}:null;}
export type ScheduleItem={id:string;title:string;kind:'WORKFLOW'|'SITE';groupName:string;status:string;priority:string;rowVersion:number;assignedTo:string|null;assigneeName:string|null;plannedStartDate:string|null;dueDate:string|null;scheduleMilestone:boolean;scheduleNote:string;actualStart:string|null;actualFinish:string|null};
export type Dependency={taskId:string;prerequisiteId:string};
export function finished(t:ScheduleItem){return ['COMPLETE','AWAITING_VERIFICATION','VERIFIED','NOT_APPLICABLE'].includes(t.status);}
export function delayed(t:ScheduleItem,today:string){return t.status!=='NOT_APPLICABLE'&&!!t.dueDate&&(t.actualFinish? t.actualFinish>t.dueDate:!finished(t)&&t.dueDate<today);}
export function dependencyWarnings(tasks:ScheduleItem[],deps:Dependency[]){const map=new Map(tasks.filter(t=>t.kind==='WORKFLOW').map(t=>[t.id,t]));return deps.filter(d=>{const a=map.get(d.prerequisiteId),b=map.get(d.taskId);return !!(a&&b&&a.status!=='NOT_APPLICABLE'&&b.status!=='NOT_APPLICABLE'&&a.dueDate&&b.plannedStartDate&&a.dueDate>b.plannedStartDate);});}
export function proposedShift(t:ScheduleItem,delta:number){return {plannedStartDate:t.plannedStartDate?addDays(t.plannedStartDate,delta):null,dueDate:t.dueDate?addDays(t.dueDate,delta):null};}

export type ScheduleDragMode='place'|'move'|'start'|'end';
// Inclusive dates: dragging an undated task creates an explicit one-day proposal.
// A partial task retains its existing date; invalid ranges are never silently reversed.
export function scheduleDrop(t:Pick<ScheduleItem,'plannedStartDate'|'dueDate'|'scheduleMilestone'>,mode:ScheduleDragMode,windowStart:string,cell:number,originCell:number){
 if(!day(windowStart)||!Number.isInteger(cell)||!Number.isInteger(originCell))return null;
 const a=t.plannedStartDate,b=t.dueDate,delta=cell-originCell,date=addDays(windowStart,cell);
 if(mode==='place'){
  if(a&&b)return null;
  const start=a??date,end=b??date;
  if(start>end)return null;
  if(t.scheduleMilestone&&start!==end)return null;
  return {plannedStartDate:start,dueDate:end};
 }
 if(!a||!b||a>b)return null;
 if(mode==='move')return {plannedStartDate:addDays(a,delta),dueDate:addDays(b,delta)};
 if(t.scheduleMilestone)return null;
 const start=mode==='start'?addDays(a,delta):a,end=mode==='end'?addDays(b,delta):b;
 return start<=end?{plannedStartDate:start,dueDate:end}:null;
}
export function scheduleCell(clientX:number,left:number,width:number,count:number){
 if(!Number.isFinite(clientX)||!Number.isFinite(left)||!Number.isFinite(width)||width<=0||!Number.isInteger(count)||count<=0)return null;
 return Math.min(count-1,Math.max(0,Math.floor((clientX-left)/width*count)));
}
