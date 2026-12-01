export type IconName='sun'|'dashboard'|'projects'|'calendar'|'search'|'equipment'|'materials'|'clients'|'workflow'|'profile'|'members'|'roles'|'invitations'|'audit'|'collapse'|'expand'|'menu'|'close'|'logout'|'chevron';
export type NavItem={tab:string;label:string;icon:IconName};
export type NavGroup={label:string;items:NavItem[]};
// Keep existing route identifiers and permission behavior. Server authorization remains authoritative.
export function workspaceNavigation(codes:readonly string[]):NavGroup[]{
 const has=(code:string)=>codes.includes(code);
 const project:NavItem[]=[];
 if(has('dashboard.read')&&has('project.read'))project.push({tab:'Dashboard',label:'Dashboard',icon:'dashboard'});
 project.push({tab:'Projects',label:'Projects',icon:'projects'});
 if(has('report.read'))project.push({tab:'Daily activities',label:'Global daily activities',icon:'calendar'});
 if(has('project.read'))project.push({tab:'Reports',label:'Reports',icon:'audit'});
 if(has('project.read'))project.push({tab:'Search',label:'Search',icon:'search'});
 return [{label:'Workspace',items:project},{label:'Resources',items:[{tab:'Equipment',label:'Equipment',icon:'equipment'},{tab:'Inventory',label:'Materials & procurement',icon:'materials'},{tab:'Clients',label:'Clients',icon:'clients'}]},{label:'Company settings',items:[{tab:'Profile',label:'Profile',icon:'profile'},{tab:'Members',label:'Members',icon:'members'},{tab:'Roles',label:'Roles',icon:'roles'},{tab:'Invitations',label:'Invitations',icon:'invitations'},{tab:'Workflows',label:'Workflows',icon:'workflow'},{tab:'Audit',label:'Audit',icon:'audit'}]}];
}
export function workspaceTitle(tab:string){return tab==='Inventory'?'Materials & procurement':tab==='Daily activities'?'Daily activities':tab;}
export function userInitials(name:string){return name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]?.toUpperCase()??'').join('')||'SW';}
export const SIDEBAR_PREF='solarwise.ui.sidebar.compact';
export function readCompact(storage?:Pick<Storage,'getItem'>){try{return storage?.getItem(SIDEBAR_PREF)==='1';}catch{return false;}}
export function writeCompact(storage:Pick<Storage,'setItem'>|undefined,value:boolean){try{storage?.setItem(SIDEBAR_PREF,value?'1':'0');}catch{/* private browsers may deny storage */}}
