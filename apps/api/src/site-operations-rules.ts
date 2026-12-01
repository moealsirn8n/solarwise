export const fieldStatuses=['NOT_STARTED','IN_PROGRESS','BLOCKED','COMPLETE'] as const;
export type FieldStatus=typeof fieldStatuses[number];
export function validDate(s:string){const d=new Date(s+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
export function weekRange(start:string){if(!validDate(start))throw new Error('Invalid week start');const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+6);return {from:start,to:d.toISOString().slice(0,10)};}
export function checkTransition(from:FieldStatus,to:FieldStatus,notes:string){if(from===to)throw new Error('Choose a different status');if(from==='COMPLETE'&&to!=='IN_PROGRESS')throw new Error('Reopen completed tasks to In progress');if((to==='BLOCKED'||from==='COMPLETE')&&!notes.trim())throw new Error('Record a reason for blocking or reopening');}
