/** Browser-local preferences: never an access-control decision. */
export const widgets=['metrics','attention','upcoming','projects','map'] as const;
export type Widget=typeof widgets[number];
export type SavedFilter={name:string;filters:Record<string,string>};
export function preferenceKey(user:string,company:string){return `solarwise.ui08.${encodeURIComponent(user)}.${encodeURIComponent(company)}`;}
export function visibleWidgets(raw:unknown):Widget[]{return Array.isArray(raw)?widgets.filter(w=>raw.includes(w)):widgets.filter(w=>w!=='map');}
export function permittedFilters(raw:unknown,cap:{engineering?:boolean;sites?:boolean}):Record<string,string>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const allowed=['search','client','status','application','stage','systemType','progressMin','progressMax',...(cap.sites?['area','location']:[]),...(cap.engineering?['inverterManufacturer','inverterModel','inverterType','inverterKw','panelManufacturer','panelModel','panelW','dcMin','dcMax','acMin','acMax']:[])];
 return Object.fromEntries(Object.entries(raw).filter(([k,v])=>allowed.includes(k)&&typeof v==='string'&&v.trim()!==''&&v.length<=160)) as Record<string,string>;
}
export function savedFilters(raw:unknown):SavedFilter[]{if(!Array.isArray(raw))return [];return raw.filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&x.filters&&typeof x.filters==='object'&&!Array.isArray(x.filters)).slice(0,20).map(x=>({name:x.name.slice(0,60),filters:Object.fromEntries(Object.entries(x.filters).filter(([,v])=>typeof v==='string')) as Record<string,string>}));}
export function toggleComparison(ids:string[],id:string):string[]{return ids.includes(id)?ids.filter(x=>x!==id):ids.length<4?[...ids,id]:ids;}
/** All pages, not just displayed rows. Fail closed on a stalled cursor or duplicate record. */
export async function collectPages<T>(read:(offset:number)=>Promise<{data:T[];page:{nextOffset:number|null}}>,key:(row:T)=>string,stillCurrent:()=>boolean=()=>true,progress:(count:number)=>void=()=>{},max=100000):Promise<T[]>{
 const rows:T[]=[],seen=new Set<string>();let offset=0;
 while(true){if(!stillCurrent())throw Error('Export cancelled because workspace or filters changed');const page=await read(offset);if(!stillCurrent())throw Error('Export cancelled because workspace or filters changed');if(!Array.isArray(page.data))throw Error('Invalid export page');for(const row of page.data){const id=key(row);if(seen.has(id))throw Error('Records changed during export; refresh and try again');seen.add(id);rows.push(row);if(rows.length>max)throw Error(`Export exceeds ${max} rows; narrow your filters`);}progress(rows.length);const next=page.page.nextOffset;if(next===null)return rows;if(!Number.isSafeInteger(next)||next!==offset+page.data.length||next<=offset)throw Error('Export pagination did not advance');offset=next;}
}
