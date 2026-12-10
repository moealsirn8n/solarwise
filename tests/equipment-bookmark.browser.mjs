import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkEquipmentBookmark(context,base,csrf){
 const endpoint=base+'/api/v1/equipment-catalog';
 const headers=()=>({Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()});
 const spec={manufacturer:'Bookmark',model:'PV620',category:'PV_MODULE',ratedPowerW:620,vocV:50,iscA:15,vmpV:42,impA:14,vocTempCoeffPct:-0.25,vmpTempCoeffPct:-0.3};
 const first=await context.request.post(endpoint,{headers:headers(),data:spec});
 assert.equal(first.status(),201,await first.text());
 const oldId=(await first.json()).data.id;
 const second=await context.request.patch(endpoint+'/'+oldId,{headers:headers(),data:{...spec,ratedPowerW:625}});
 assert.equal(second.status(),200,await second.text());
 const currentId=(await second.json()).data.id;
 assert.notEqual(oldId,currentId);
 const page=await context.newPage();
 try{
  await page.goto(base+'/equipment');
  const currentPath='/equipment/'+currentId,oldPath='/equipment/'+oldId;
  const link=page.getByRole('link',{name:'Open model'}).and(page.locator('[href="'+currentPath+'"]'));
  await link.click();
  await page.getByRole('heading',{name:'Bookmark PV620 · Revision 2',exact:true}).waitFor();
  await page.getByText(/^Revision history and usage \(/).click();
  await page.locator('a[href="'+oldPath+'"]').click();
  const heading=page.getByRole('heading',{name:'Bookmark PV620 · Revision 1',exact:true});
  await heading.waitFor();
  await page.reload();
  await heading.waitFor();
  assert.equal(new URL(page.url()).pathname,oldPath);
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base});
  await page.getByRole('button',{name:'Copy equipment link'}).click();
  await page.getByText('Equipment link copied.',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),base+oldPath);
  await page.goBack();
  await page.getByRole('heading',{name:'Bookmark PV620 · Revision 2',exact:true}).waitFor();
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.waitForURL(base+'/equipment');
  await page.goto(base+'/equipment/'+randomUUID());
  await page.getByRole('alert').filter({hasText:'Catalog item unavailable in this company.'}).waitFor();
  await page.goto(base+'/equipment/invalid');
  await page.getByText('Page not found.',{exact:true}).waitFor();
  return oldPath;
 }finally{await page.close();}
}
