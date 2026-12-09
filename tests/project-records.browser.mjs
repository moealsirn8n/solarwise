import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// The caller owns the authenticated disposable workspace and its private file root.
export async function checkProjectRecords(context,base,projectUrl,otherProjectId,csrf,requirement){
 const api=base+'/api/v1'+projectUrl;
 async function get(path){
  const response=await context.request.get(api+path);
  assert.equal(response.status(),200,path);
  return (await response.json()).data;
 }
 const png={name:'bookmark.png',mime:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5l8AAAAASUVORK5CYII='};
 async function upload(collection,data){
  const response=await context.request.post(api+'/library/'+collection,{data:{...data,file:png},
   headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()}});
  assert.equal(response.status(),201,collection);
  return (await response.json()).data;
 }
 const doc=await upload('documents',{title:'Roof drawing',category:'DRAWING'});
 const photo=await upload('photos',{description:'Fixture roof photo',category:'ROOF',siteId:(await get('/sites'))[0].id});
 const task=(await get('/workflow')).tasks.find(t=>t.title===requirement);
 const siteTask=(await get('/site-operations/tasks')).find(t=>t.title==='Confirm roof access');
 const records=[
  ['workflow','tasks',task.id,requirement,requirement],
  ['site-operations','site-tasks',siteTask.id,siteTask.title,siteTask.title],
  ['documents','documents',doc.document.id,doc.document.title,doc.document.title],
  ['documents?view=photos','photos',photo.id,'Open photo: '+photo.description,photo.description],
 ];
 const page=await context.newPage();
 try{
  for(const [parent,kind,id,link,title] of records){
   await page.goto(base+projectUrl+'/'+parent);
   const recordLink=page.getByRole('link',{name:link,exact:true});
   const href=projectUrl+'/'+kind+'/'+id;
   await recordLink.waitFor();
   assert.equal(await recordLink.getAttribute('href'),href);
   await recordLink.click();
   await page.getByRole('heading',{name:title,exact:true}).waitFor();
   assert.equal(new URL(page.url()).pathname,href);
   await page.reload();
   await page.getByRole('heading',{name:title,exact:true}).waitFor();
   if(kind==='photos')await page.waitForFunction(()=>document.querySelector('img[alt="Fixture roof photo"]')?.naturalWidth>0);
   if(kind==='documents'){
    const original=page.getByRole('link',{name:'bookmark.png'});
    const download=await context.request.get(base+await original.getAttribute('href'));
    assert.equal(download.status(),200);
    assert.deepEqual(await download.body(),Buffer.from(png.base64,'base64'));
   }
   await page.goBack();
   await recordLink.waitFor();
   await page.goto(base+'/projects/'+otherProjectId+'/'+kind+'/'+id);
   await page.getByRole('alert').filter({hasText:'Record unavailable in this project.'}).waitFor();
  }
  return projectUrl+'/documents/'+doc.document.id;
 }finally{await page.close();}
}
