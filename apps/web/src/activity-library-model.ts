export type ActivityView='Timeline'|'Table'|'Photos'|'Weekly'|'Calendar';
type Row=Record<string,any>;
export const dayKey=(v:unknown)=>String(v??'').slice(0,10);
export function weekKey(v:unknown){const d=new Date(dayKey(v)+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return 'Undated';d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);}
export function matchesLoaded(row:Row,keys:string[],query:string){const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);const hay=keys.map(k=>String(row[k]??'')).join(' ').toLowerCase();return terms.every(t=>hay.includes(t));}
export function groupDays<T>(rows:T[],key:(r:T)=>string){const groups=new Map<string,T[]>();for(const r of rows){const k=key(r)||'Undated';const group=groups.get(k);if(group)group.push(r);else groups.set(k,[r]);}return [...groups.entries()];}
export function pageQuery(filters:Record<string,string|boolean|undefined>,limit:number,offset=0){const q=new URLSearchParams({limit:String(limit),offset:String(offset)});for(const [k,v] of Object.entries(filters))if(v!==undefined&&v!==''&&v!==false)q.set(k,String(v));return q.toString();}
export function outstandingQty(row:Row){const n=Number(row.requestedQty)-Number(row.deliveredQty);return Number.isFinite(n)&&n>0?Number(n.toFixed(6)):0;}
export function openFieldTask(row:Row){return !row.archivedAt&&!['COMPLETE','COMPLETED','VERIFIED','CANCELLED','NOT_APPLICABLE'].includes(String(row.status));}
export function monthCells(month:string){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return [];const [y,m]=month.split('-').map(Number);const leading=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(y,m,0)).getUTCDate();return [...Array.from({length:leading},()=>''),...Array.from({length:days},(_,i)=>month+'-'+String(i+1).padStart(2,'0'))];}
