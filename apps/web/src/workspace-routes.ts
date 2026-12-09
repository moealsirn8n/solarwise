export const workspacePaths:Record<string,string>={
 Dashboard:'/dashboard', Projects:'/projects', Profile:'/profile', Clients:'/clients',
 Workflows:'/settings/workflows', Equipment:'/equipment', Inventory:'/materials',
 'Daily activities':'/activities', Search:'/search', Reminders:'/notifications', Reports:'/reports',
 Members:'/settings/members', Roles:'/settings/roles', Invitations:'/settings/invitations', Audit:'/settings/audit',
};

export const projectSections:Record<string,string>={
 Overview:'overview', Reports:'reports', Workflow:'workflow', Schedule:'schedule',
 Engineering:'engineering', 'Visual Designer':'designer', 'Site Operations':'site-operations',
 'Daily Activities':'activities', Materials:'materials', Inspections:'inspections', Issues:'issues',
 Approvals:'approvals', Testing:'commissioning', Handover:'handover', 'Project Library':'documents',
 Sites:'sites', Team:'team', History:'history',
};

export const validId=(value:string)=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
export function projectPath(id:string,section='Overview',taskId?:string){
 const segment=projectSections[section];
 if(!Object.hasOwn(projectSections,section)||!validId(id))throw Error('Invalid project destination');
 const query=taskId&&validId(taskId)?'?task='+taskId:'';
 return '/projects/'+id+'/'+segment+query;
}

// Reconstruct only recognized application addresses when restoring a login.
export function safeReturnPath(value:unknown):string|null{
 if(typeof value!=='string')return null;
 if(Object.values(workspacePaths).includes(value))return value;
 const match=/^\/projects\/([^/?#]+)(?:\/([a-z-]+))?\/?(?:\?task=([^&#]+))?$/.exec(value);
 if(!match||!validId(match[1]))return null;
 const section=Object.keys(projectSections).find(key=>projectSections[key]===(match[2]||'overview'));
 if(!section||(match[3]&&!validId(match[3])))return null;
 return projectPath(match[1],section,match[3]);
}
