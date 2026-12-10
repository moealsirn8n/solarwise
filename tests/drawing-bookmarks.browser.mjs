import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkDrawingBookmarks(context,base,project,otherProject,csrf){
 const designs=project+'/designs';
 async function post(path,data){
  const result=await context.request.post(base+'/api/v1'+path,{data,headers:{
   Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID(),
  }});
  assert.equal(result.status(),201,await result.text());
  return (await result.json()).data;
 }
 const layout={structures:[],panels:[],inverters:[],strings:[]};
 const first=(await post(designs,{layout})).revision;
 const second=(await post(designs,{layout})).revision;
 const table=(await post(designs,{equipment:[],strings:[]})).revision;
 const source=(await (await context.request.get(base+'/api/v1'+designs+'/'+first.id+'/sld-source')).json()).data;
 const graph={...source.graph,title:'First saved single-line diagram',nodes:[...source.graph.nodes,{
  id:'m:'+randomUUID(),kind:'note',label:'Historic roof note',detail:'Field measurement',x:200,y:100,generated:false,
 }]};
 const diagram=await post(designs+'/'+first.id+'/sld-revisions',{sourceRowVersion:source.sourceRowVersion,graph});
 await post(designs+'/'+first.id+'/sld-revisions',{sourceRowVersion:source.sourceRowVersion,graph:source.graph});
 const page=await context.newPage();
 try{
  await page.goto(base+designs+'/'+table.id);
  await page.getByRole('heading',{name:'String configuration'}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Open revision link'}).getAttribute('href'),designs+'/'+table.id);
  await page.goto(base+designs+'/'+first.id);
  const picker=page.getByRole('combobox',{name:'Open revision',exact:true});
  await page.getByRole('link',{name:'Open revision link'}).waitFor();
  assert.equal(await picker.inputValue(),first.id);
  await picker.selectOption(second.id);
  await page.waitForURL(base+designs+'/'+second.id);
  await page.reload();
  await page.getByRole('link',{name:'Open revision link'}).waitFor();
  assert.equal(await picker.inputValue(),second.id);
  const path=project+'/sld/'+diagram.id;
  await page.goto(base+path);
  await page.reload();
  await page.locator('.sld-canvas svg').waitFor();
  assert.match(await page.locator('.sld-canvas svg').textContent(),/Historic roof note/);
  assert.equal(await page.getByRole('link',{name:'Open SLD link'}).getAttribute('href'),path);
  await page.getByRole('link',{name:'Open revision link'}).waitFor();
  assert.equal(await picker.inputValue(),first.id);
  const update=await context.request.patch(base+'/api/v1'+designs+'/'+first.id,{data:{layout,notes:'Updated source'},
   headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID(),'If-Match':'"'+first.rowVersion+'"'}});
  assert.equal(update.status(),200,await update.text());
  await page.reload();
  await page.getByText(/This SLD is retained for history/).waitFor();
  assert.match(await page.locator('.sld-canvas svg').textContent(),/Historic roof note/);
  for(const suffix of ['/designs/'+first.id,'/sld/'+diagram.id]){
   await page.goto(base+'/projects/'+otherProject+suffix);
   await page.locator('.project-area [role="alert"]').waitFor();
   assert.equal(await page.locator('.designer').count(),0);
  }
  return project+'/sld/'+diagram.id;
 }finally{await page.close();}
}
