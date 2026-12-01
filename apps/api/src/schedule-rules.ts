export type ScheduleDates={start:string|null,end:string|null,milestone:boolean};
export function validateSchedule(d:ScheduleDates){
 if(d.start&&d.end&&d.start>d.end)throw Error('Planned start must not follow the due date.');
 if(d.milestone&&(!d.start||!d.end||d.start!==d.end))throw Error('A milestone needs the same planned start and due date.');
}
export type ScheduleEdge={prerequisiteId:string,taskId:string};
export type ScheduleTask={id:string,start:string|null,end:string|null,status:string};
/** Date-only finish-to-start: same-day handoff is permitted. Unknown dates are not guessed. */
export function scheduleConflicts(tasks:ScheduleTask[],edges:ScheduleEdge[]){
 const map=new Map(tasks.map(t=>[t.id,t]));
 return edges.filter(e=>{const before=map.get(e.prerequisiteId),after=map.get(e.taskId);return !!(before&&after&&before.status!=='NOT_APPLICABLE'&&after.status!=='NOT_APPLICABLE'&&before.end&&after.start&&before.end>after.start);});
}
