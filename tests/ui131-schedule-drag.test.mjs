import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scheduleDrop,scheduleCell} from '../apps/web/src/schedule-model.ts';
const start='2026-11-20';
const make=(a=null,b=null,m=false)=>({plannedStartDate:a,dueDate:b,scheduleMilestone:m});
test('UI13.1 drops a completely undated task as an explicit one-day proposal',()=>{
 assert.deepEqual(scheduleDrop(make(),'place',start,3,0),{plannedStartDate:'2026-11-23',dueDate:'2026-11-23'});
 assert.equal(scheduleDrop(make('2026-11-21','2026-11-23'),'place',start,3,0),null);
});
test('UI13.1 completes missing dates without altering the known date or reversing the range',()=>{
 assert.deepEqual(scheduleDrop(make(null,'2026-11-25'),'place',start,2,0),{plannedStartDate:'2026-11-22',dueDate:'2026-11-25'});
 assert.deepEqual(scheduleDrop(make('2026-11-22'),'place',start,6,0),{plannedStartDate:'2026-11-22',dueDate:'2026-11-26'});
 assert.equal(scheduleDrop(make(null,'2026-11-21'),'place',start,3,0),null);
});
test('UI13.1 moving preserves duration and relative grab offset',()=>{
 assert.deepEqual(scheduleDrop(make('2026-11-21','2026-11-24'),'move',start,9,3),{plannedStartDate:'2026-11-27',dueDate:'2026-11-30'});
 assert.deepEqual(scheduleDrop(make('2026-11-22','2026-11-22',true),'move',start,5,2),{plannedStartDate:'2026-11-25',dueDate:'2026-11-25'});
});
test('UI13.1 each handle changes only its edge and does not resize milestones or cross the other edge',()=>{
 const t=make('2026-11-22','2026-11-25');
 assert.deepEqual(scheduleDrop(t,'start',start,1,2),{plannedStartDate:'2026-11-21',dueDate:'2026-11-25'});
 assert.deepEqual(scheduleDrop(t,'end',start,7,5),{plannedStartDate:'2026-11-22',dueDate:'2026-11-27'});
 assert.equal(scheduleDrop(t,'start',start,9,2),null);
 assert.equal(scheduleDrop(make(start,start,true),'end',start,2,0),null);
});
test('UI13.1 drop coordinates are clamped and scale across different timeline windows',()=>{
 assert.equal(scheduleCell(100,100,140,14),0);
 assert.equal(scheduleCell(240,100,140,14),13);
 assert.equal(scheduleCell(90,100,140,14),0);
 assert.equal(scheduleCell(170,100,140,14),7);
 assert.equal(scheduleCell(170,100,140,84),42);
 assert.equal(scheduleCell(0,0,0,14),null);
});
test('UI13.1 drag/drop retains same-row, permission, direct saving and optimistic concurrency guards',()=>{
 const s=readFileSync(new URL('../apps/web/src/project-schedule.tsx',import.meta.url),'utf8');
 assert.match(s,/Drag to schedule/);assert.match(s,/d.key!==key\|\|!canEdit\(t\)\|\|draft/);
 assert.match(s,/scheduleDrop\(t,d.mode,windowRange.start,cell,d.origin\)/);
 assert.match(s,/void saveDates\(\{\.\.\.draftOf\(t\),plannedStartDate:next.plannedStartDate/);
 assert.match(s,/onSubmit=\{save\}/);assert.match(s,/draft.task.rowVersion/);assert.match(s,/ss-resize-/);
});
