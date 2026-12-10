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
export function equipmentPath(id:string){
 if(!validId(id))throw Error('Invalid catalog item');
 return '/equipment/'+id;
}
export const projectResources={
 activities:{label:'Daily activity',section:'Daily Activities',permission:'report.read',api:'activities'},
 observations:{label:'Installation observation',section:'Visual Designer',permission:'engineering.read',api:'observations'},
 tasks:{label:'Workflow task',section:'Workflow',permission:'project.read',api:'tasks'},
 'site-tasks':{label:'Site task',section:'Site Operations',permission:'project.site.read',api:'site-operations/tasks'},
 documents:{label:'Document',section:'Project Library',permission:'document.read',api:'library/documents'},
 photos:{label:'Photo',section:'Project Library',permission:'photo.read',api:'library/photos'},
} as const;
export type ProjectResource=keyof typeof projectResources;
export const validRecordId=(kind:ProjectResource|undefined,id:string)=>kind==='observations'
 ? /^[1-9][0-9]{0,18}$/.test(id)&&(id.length<19||id<='9223372036854775807')
 : validId(id);
export const activityPath=(project:string|null|undefined,id:string)=>project?resourcePath(project,'activities',id):'/activities/'+id;
export function resourcePath(project:string,kind:ProjectResource,id:string){
 if(!validId(project)||!validRecordId(kind,id))throw Error('Invalid project record');
 return '/projects/'+project+'/'+kind+'/'+id;
}
export type DrawingKind='designs'|'sld';
export type DrawingTarget={kind:DrawingKind;id:string};
export function drawingPath(project:string,target:DrawingTarget){
 if(!validId(project)||!validId(target.id))throw Error('Invalid drawing destination');
 return '/projects/'+project+'/'+target.kind+'/'+target.id;
}
export const libraryFilePath=(project:string,file:string)=>'/api/v1/projects/'+project+'/library/files/'+file;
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
 const equipment=/^\/equipment\/([^/?#]+)\/?$/.exec(value);
 if(equipment&&validId(equipment[1]))return equipmentPath(equipment[1]);
 const general=/^\/activities\/([^/?#]+)\/?$/.exec(value);
 if(general&&validId(general[1]))return activityPath(null,general[1]);
 const record=/^\/projects\/([^/]+)\/([a-z-]+)\/([^/?#]+)\/?$/.exec(value);
 if(record&&(record[2]==='designs'||record[2]==='sld')&&validId(record[1])&&validId(record[3]))
  return drawingPath(record[1],{kind:record[2],id:record[3]});
 if(record&&validId(record[1])&&Object.hasOwn(projectResources,record[2])&&validRecordId(record[2] as ProjectResource,record[3]))
  return resourcePath(record[1],record[2] as ProjectResource,record[3]);
 const photos=/^\/projects\/([^/]+)\/documents\?view=photos$/.exec(value);
 if(photos&&validId(photos[1]))return value;
 const match=/^\/projects\/([^/?#]+)(?:\/([a-z-]+))?\/?(?:\?task=([^&#]+))?$/.exec(value);
 if(!match||!validId(match[1]))return null;
 const section=Object.keys(projectSections).find(key=>projectSections[key]===(match[2]||'overview'));
 if(!section||(match[3]&&!validId(match[3])))return null;
 return projectPath(match[1],section,match[3]);
}
