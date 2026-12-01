import {createHash} from 'node:crypto';
export type ReminderCandidate={kind:string,id:string,priority?:string|null,status:string,overdue:boolean,due_date?:string|Date|null,today:string|Date,is_open:boolean};
const day=(v:string|Date)=>typeof v==='string'?v.slice(0,10):v.toISOString().slice(0,10);
export function reminderReason(r:ReminderCandidate):string|null{
 if(!r.is_open)return null;
 if(r.overdue)return r.kind==='MATERIAL'?'DELIVERY_OVERDUE':'OVERDUE';
 if(r.priority==='URGENT')return 'URGENT';
 if(r.status==='BLOCKED')return 'BLOCKED';
 if(r.due_date){const gap=(Date.parse(day(r.due_date))-Date.parse(day(r.today)))/86400000;if(gap>=0&&gap<=3)return r.kind==='MATERIAL'?'DELIVERY_DUE':'DUE_SOON';}
 if(r.status==='AWAITING_VERIFICATION')return 'VERIFY';
 return null;
}
// New company-local day or changed state/due date renews the reminder.
export function reminderKey(r:ReminderCandidate,reason:string){return createHash('sha256').update([r.kind,r.id,reason,day(r.today),r.status,r.priority??'',r.due_date?day(r.due_date):''].join('|')).digest('hex');}

// SQL equivalent: fixed enum values and UUIDs contain no separator.
export const reminderReasonSql=`CASE WHEN overdue THEN CASE WHEN kind='MATERIAL' THEN 'DELIVERY_OVERDUE' ELSE 'OVERDUE' END WHEN priority='URGENT' THEN 'URGENT' WHEN status='BLOCKED' THEN 'BLOCKED' WHEN due_date BETWEEN today AND today+3 THEN CASE WHEN kind='MATERIAL' THEN 'DELIVERY_DUE' ELSE 'DUE_SOON' END WHEN status='AWAITING_VERIFICATION' THEN 'VERIFY' ELSE NULL END`;
export const reminderKeySql=`encode(sha256(convert_to(concat_ws('|',kind,id::text,reason,to_char(today,'YYYY-MM-DD'),status,coalesce(priority,''),coalesce(to_char(due_date,'YYYY-MM-DD'),'')),'UTF8')),'hex')`;
