import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkMaterialBookmarks(context,base,project,otherProject,csrf){
 const api=base+'/api/v1';
 async function post(path,data){
  const response=await context.request.post(api+path,{data,headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()}});
  assert.equal(response.status(),201,await response.text());
  return (await response.json()).data;
 }
 const material=await post('/materials',{code:'BM-RAIL',name:'Bookmark rail',unit:'pcs',category:'Mounting'});
 const site=(await (await context.request.get(api+project+'/sites')).json()).data[0];
 const request=await post(project+'/material-requests',{materialId:material.id,siteId:site.id,quantity:'3',notes:'North array mounting'});
 const page=await context.newPage();
 try{
  for(const parent of ['/materials',project+'/materials']){
   await page.goto(base+parent);
   await page.getByRole('button',{name:'Requests',exact:true}).first().click();
   const path=(parent==='/materials'?'':project)+'/material-requests/'+request.id;
   await page.locator('a[href="'+path+'"]').click();
   await page.reload();
   await page.getByRole('heading',{name:'Material request · Bookmark rail',exact:true}).waitFor();
   await page.getByText('North array mounting',{exact:true}).waitFor();
   await page.getByRole('link',{name:'Open material · Bookmark rail'}).click();
   await page.waitForURL(base+'/materials/'+material.id);
   await page.getByText('BM-RAIL',{exact:true}).waitFor();
  }
  await page.goto(base+'/materials');
  await page.getByRole('button',{name:'Catalog',exact:true}).click();
  await page.getByRole('link',{name:'Bookmark rail',exact:true}).click();
  await page.getByRole('button',{name:'Copy material link'}).waitFor();
  await page.goto(base+'/projects/'+otherProject+'/material-requests/'+request.id);
  await page.getByRole('alert').filter({hasText:'Record unavailable.'}).waitFor();
  return project+'/material-requests/'+request.id;
 }finally{await page.close();}
}

export async function checkPanelOrientation(context,base,designPath){
 const page=await context.newPage();
 try{
  const url=base+'/api/v1'+designPath;
  const read=async()=>(await (await context.request.get(url)).json()).data.layout;
  const before=await read();
  await page.goto(base+designPath);
  await page.getByRole('button',{name:'Turn all panels on structure 90°',exact:true}).click();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  const saved=page.waitForResponse(r=>r.url()===url&&r.request().method()==='PATCH');
  await page.getByRole('button',{name:'Save draft',exact:true}).click();
  assert.equal((await saved).status(),200);
  await page.reload();
  await page.getByRole('link',{name:'Open revision link'}).waitFor();
  const after=await read();
  assert.deepEqual(after.panels.map(p=>[p.id,p.rotation]),before.panels.map(p=>[p.id,(p.rotation+90)%360]));
  assert.deepEqual(after.structures.map(s=>s.rotation),before.structures.map(s=>s.rotation));
  assert.deepEqual(after.strings,before.strings);
 }finally{await page.close();}
}
