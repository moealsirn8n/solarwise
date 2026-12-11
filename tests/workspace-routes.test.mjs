import test from 'node:test';
import assert from 'node:assert/strict';
import {inventoryPath, attachmentPath, electricalPath, parseElectricalPath, equipmentPath, drawingPath, projectPath, projectSections, projectResources, resourcePath, safeReturnPath, workspacePaths} from '../apps/web/src/workspace-routes.ts';
import {projectGroups} from '../apps/web/src/project-workspace-model.ts';

const project='f74fecef-7476-41d3-8346-b51451c83441';
const task='0e087221-3df0-4171-91f2-cf1b98f26daa';

test('record bookmarks restore the two owner IDs and record type',()=>{
 for(const kind of Object.keys(projectResources)){
  const record=kind==='observations'?'9223372036854775807':task;
  const url=resourcePath(project,kind,record);
  assert.equal(safeReturnPath(url),url);
  assert.equal(safeReturnPath(url.replace(record,'missing')),null);
  assert.equal(safeReturnPath(url+'?token=secret'),null);
 }
 assert.equal(safeReturnPath('/projects/'+project+'/documents?view=photos'),'/projects/'+project+'/documents?view=photos');
});

test('every current project section has a unique bookmark and survives login',()=>{
 const names=projectGroups.flatMap(group=>group.sections);
 assert.deepEqual(Object.keys(projectSections).sort(),names.sort());
 const paths=names.map(name=>projectPath(project,name));
 assert.equal(paths.length,new Set(paths).size);
 for(const path of [...paths,...Object.values(workspacePaths)])assert.equal(safeReturnPath(path),path);
 assert.equal(safeReturnPath('/projects/'+project),projectPath(project));
 assert.equal(safeReturnPath(projectPath(project,'Workflow',task)),projectPath(project,'Workflow',task));
});

test('login restoration accepts only recognized internal destinations',()=>{
 for(const path of ['https://example.test/projects','//example.test','/api/v1/projects','/login','/#invite=secret',
  '/projects/invalid','/projects/'+project+'/unknown','/projects/'+project+'/overview?task=invalid',
  '/projects/'+project+'/overview?token=secret',null])assert.equal(safeReturnPath(path),null);
 assert.throws(()=>projectPath('invalid'));
 assert.throws(()=>projectPath(project,'constructor'));
});

test('only valid project and drawing IDs survive sign-in restoration',()=>{
 for(const kind of ['designs','sld']){
  const url=drawingPath(project,{kind,id:task});
  assert.equal(safeReturnPath(url),url);
  for(const invalid of [url.replace(project,'bad'),url.replace(task,'missing'),url+'?extra=1'])assert.equal(safeReturnPath(invalid),null);
 }
});

test('catalog bookmarks retain the exact equipment ID across login',()=>{
 const path=equipmentPath(task);
 assert.equal(path,'/equipment/'+task);
 assert.equal(safeReturnPath(path),path);
 for(const bad of ['/equipment/bad',path+'/files',path+'?company=other'])assert.equal(safeReturnPath(bad),null);
});

test('electrical bookmarks retain the revision, inverter and slot across sign-in',()=>{
 for(const target of [{kind:'string',id:task},{kind:'mppt',inverter:'Roof / A #1',mppt:2},
  {kind:'table-string',inverter:'PV & شرق',mppt:2,stringNo:1}]){
  const url=electricalPath(project,task,target);
  assert.deepEqual(parseElectricalPath(url),{project,revision:task,target});
  assert.equal(safeReturnPath(url),url);
  for(const invalid of [url.replace(project,'wrong'),url+'#extra',url+(url.includes('?')?'&':'?')+'token=other'])
   assert.equal(safeReturnPath(invalid),null);
 }
 const prefix='/projects/'+project+'/designs/'+task+'/mppts/';
 for(const suffix of ['0?inverter=A','2','1?inverter=A&inverter=B','01?inverter=A'])
  assert.equal(safeReturnPath(prefix+suffix),null);
});

test('attachment bookmarks restore only recognized owners and file IDs',()=>{
 for(const kind of ['activity','equipment','project']){
  const path=attachmentPath(kind,project,task);
  assert.equal(safeReturnPath(path),path);
  for(const bad of [path.replace(project,'invalid'),path.replace(task,'no-file'),path+'?owner=other'])assert.equal(safeReturnPath(bad),null);
 }
});

test('material and procurement or project request bookmarks preserve their scope',()=>{
 for(const path of [inventoryPath('materials',task),inventoryPath('material-requests',task),inventoryPath('material-requests',task,project)]){
  assert.equal(safeReturnPath(path),path);
  for(const bad of [path.replace(task,'invalid'),path+'?project=other'])assert.equal(safeReturnPath(bad),null);
 }
 assert.equal(safeReturnPath('/projects/'+project+'/materials/'+task),null);
});
