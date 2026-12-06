import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../apps/web/src/project-schedule.tsx',import.meta.url),'utf8');
test('UI13.2 a valid drop uses the save path, never opens the manual editor',()=>{
 const drop=s.slice(s.indexOf('onDrop={'),s.indexOf('}>{windowRange.spans',s.indexOf('onDrop={')));
 assert.match(drop,/void saveDates\(\{\.\.\.draftOf\(t\),plannedStartDate:next.plannedStartDate,dueDate:next.dueDate\}\)/);
 assert.doesNotMatch(drop,/setDraft|scrollIntoView|revealEditor/);
 assert.match(drop,/if\(!next\)/);assert.match(drop,/next.plannedStartDate===t.plannedStartDate&&next.dueDate===t.dueDate/);
});
test('UI13.2 uses one PATCH path with current version, preserves metadata and refreshes only after success',()=>{
 const save=s.slice(s.indexOf('const saveDates='),s.indexOf('const finishDrag='));
 assert.match(save,/if\(busy\|\|saving.current\|\|!canEdit\(draft.task\)\)return/);
 assert.match(save,/saving.current=true/);assert.match(save,/await api\(.*'PATCH'.*assignedTo:.*scheduleMilestone:.*scheduleNote:.*draft.task.rowVersion/);
 assert.match(save,/setRefresh\(n=>n\+1\)/);assert.match(save,/catch\(e\)\{setNotice\(''\);setError/);
 assert.doesNotMatch(save,/setData\(/);assert.match(save,/finally\{saving.current=false/);
 assert.match(save,/if\(draft\)void saveDates\(draft\)/);
});
test('UI13.2 manual editor opens only from explicit Edit dates control',()=>{
 const invocations=s.match(/setDraft\(draftOf\(t\)\)/g)||[];
 const explicitControls=s.match(/onClick=\{\(\)=>setDraft\(draftOf\(t\)\)\}>Edit dates/g)||[];
 assert.equal(invocations.length,4);
 assert.equal(explicitControls.length,invocations.length);
 assert.match(s,/onClick=\{\(\)=>setDraft\(draftOf\(t\)\)\}>Edit dates/);
 assert.match(s,/Changes save automatically after you drop/);
});
