import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkAttachmentBookmarks(context,base,project,otherProject,documentPath,equipmentPath,csrf){
 const api=base+'/api/v1';
 async function post(path,data){
  const response=await context.request.post(api+path,{data,headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()}});
  assert.equal(response.status(),201,await response.text());
  return (await response.json()).data;
 }
 const site=(await (await context.request.get(api+project+'/sites')).json()).data[0];
 const activity=await post('/activities',{siteId:site.id,title:'Attachment fixture',activityDate:'2026-12-10',activityTime:null,category:'Site visit',description:''});
 const png={name:'Evidence.png',mime:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5l8AAAAASUVORK5CYII='};
 const activityBase='/workspace-files/activity/'+activity.id;
 const image=await post(activityBase,{...png,kind:'PHOTO'});
 const pdf={name:'Datasheet.pdf',mime:'application/pdf',base64:Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF').toString('base64')};
 const modelBase='/workspace-files/equipment/'+equipmentPath.split('/').at(-1);
 const sheet=await post(modelBase,{...pdf,kind:'DATASHEET'});
 const page=await context.newPage();
 try{
  for(const [parent,expected,file,name] of [
   [project+'/activities/'+activity.id,'/activities/'+activity.id+'/attachments/'+image.id,png,png.name],
   [equipmentPath,equipmentPath+'/attachments/'+sheet.id,pdf,pdf.name],
  ]){
   await page.goto(base+parent);
   const link=page.locator('.attachment-row a').filter({hasText:name});
   await link.waitFor();
   assert.equal(await link.getAttribute('href'),expected);
   await page.goto(base+expected);
   await page.reload();
   await page.getByRole('heading',{name,exact:true}).waitFor();
   const original=await page.getByRole('link',{name:'Open original file'}).getAttribute('href');
   assert.deepEqual(await (await context.request.get(base+original)).body(),Buffer.from(file.base64,'base64'));
   assert.equal(await page.locator('nav[aria-label="Attachment breadcrumb"] a').getAttribute('href'),parent);
   const metadata=(await (await context.request.get(base+original+'/metadata')).json()).data;
   assert.deepEqual(Object.keys(metadata).sort(),['byteSize','contentType','kind','originalName','projectId'].sort());
   if(file===png)await page.waitForFunction(()=>document.querySelector('img[alt="Evidence.png"]')?.naturalWidth>0);
  }
  await page.goto(base+documentPath);
  const projectFile=await page.getByRole('link',{name:'Open attachment',exact:true}).getAttribute('href');
  await page.getByRole('link',{name:'Open attachment',exact:true}).click();
  await page.getByRole('heading',{name:'bookmark.png',exact:true}).waitFor();
  await page.goto(base+projectFile.replace(project,'/projects/'+otherProject));
  await page.getByRole('alert').filter({hasText:'Attachment unavailable.'}).waitFor();
  const mismatch=await context.request.get(api+activityBase+'/'+sheet.id+'/metadata');
  assert.equal(mismatch.status(),404);
  await post(activityBase+'/'+image.id+'/archive',{});
  await page.goto(base+'/activities/'+activity.id+'/attachments/'+image.id);
  await page.getByRole('alert').filter({hasText:'Attachment unavailable.'}).waitFor();
  return equipmentPath+'/attachments/'+sheet.id;
 }finally{await page.close();}
}
