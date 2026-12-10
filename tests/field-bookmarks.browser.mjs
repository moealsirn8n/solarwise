import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkFieldBookmarks(context,base,project,other,csrf){
 const api=base+'/api/v1';
 async function post(path,data,version){
  const res=await context.request.post(api+path,{data,headers:{Origin:base,'X-CSRF-Token':csrf,
   'Idempotency-Key':randomUUID(),...(version?{'If-Match':'"'+version+'"'}:{})}});
  assert.equal(res.status(),201,await res.text());
  return (await res.json()).data;
 }
 const site=(await (await context.request.get(api+project+'/sites')).json()).data[0];
 const activity={siteId:site.id,title:'Roof installation log',description:'Checked rail alignment',category:'Installation',activityDate:'2026-12-10',activityTime:null};
 const general=await post('/activities',{...activity,siteId:null,title:'Office log'});
 const module=await post('/equipment-catalog',{manufacturer:'Field fixture',model:'PV620',category:'PV_MODULE',
  ratedPowerW:620,vocV:50,iscA:15,vmpV:42,impA:14,vocTempCoeffPct:-0.25,vmpTempCoeffPct:-0.3});
 const structure={id:randomUUID(),x:0,y:0,w:150,h:120,rotation:0,name:'Array',kind:'rail',siteId:site.id};
 const panel={id:randomUUID(),x:10,y:10,w:42,h:65,rotation:0,structureId:structure.id,equipmentId:module.id};
 const design=(await post(project+'/designs',{layout:{structures:[structure],panels:[panel],strings:[],inverters:[]}})).revision;
 await post(project+'/designs/'+design.id+'/manage',{action:'publish',acknowledgeWarnings:true},design.rowVersion);
 const entry=await post('/activities/daily',{activity,installation:{revisionId:design.id,observations:[{componentIds:[panel.id],status:'IN_PROGRESS'}]}});
 await post(project+'/design-integration/'+design.id+'/progress',{componentIds:[panel.id],status:'INSTALLED',observedDate:activity.activityDate});
 const page=await context.newPage();
 try{
  await page.goto(base+'/activities');
  await page.getByRole('link',{name:general.title,exact:true}).click();
  await page.getByRole('heading',{name:general.title,exact:true}).waitFor();
  assert.equal(new URL(page.url()).pathname,'/activities/'+general.id);
  await page.goto(base+project+'/activities');
  await page.getByRole('link',{name:activity.title,exact:true}).click();
  const entryPath=project+'/activities/'+entry.id;
  await page.waitForURL(base+entryPath);
  await page.reload();
  await page.getByRole('link',{name:/^Observation [0-9]+$/}).click();
  const path=new URL(page.url()).pathname;
  assert.match(path,/\/observations\/[1-9][0-9]*$/);
  await page.reload();
  await page.getByText('in progress',{exact:true}).waitFor();
  await page.getByText(panel.id,{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Open linked daily activity'}).getAttribute('href'),entryPath);
  for(const url of [path,entryPath]){
   await page.goto(base+url.replace(project,'/projects/'+other));
   await page.getByRole('alert').filter({hasText:'Record unavailable in this project.'}).waitFor();
  }
  return path;
 }finally{await page.close();}
}
