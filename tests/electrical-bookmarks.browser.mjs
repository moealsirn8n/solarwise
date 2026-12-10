import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

export async function checkElectricalBookmarks(context,base,project,other,csrf){
 const api=base+'/api/v1';
 const headers=()=>({Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()});
 async function post(path,data){
  const r=await context.request.post(api+path,{data,headers:headers()});
  assert.equal(r.status(),201,await r.text());
  return (await r.json()).data;
 }
 const panel=await post('/equipment-catalog',{category:'PV_MODULE',manufacturer:'Electrical fixture',model:'P550',
  ratedPowerW:550,vocV:49,iscA:14,vmpV:41,impA:13,vocTempCoeffPct:-0.3,vmpTempCoeffPct:-0.3});
 const inverter=await post('/equipment-catalog',{category:'INVERTER',manufacturer:'Electrical fixture',model:'I10',
  ratedPowerKw:10,maxDcVoltageV:1000,mpptCount:2,inverterType:'STRING',pvInputsPerMppt:[2,1],mpptMinVoltageV:80,mpptMaxVoltageV:800,mpptMaxInputCurrentA:[28,14],mpptMaxShortCircuitCurrentA:[30,15]});
 const designs=project+'/designs',label='Roof / A & B';
 const tableBody={equipment:[{equipmentId:panel.id,label:'Modules',quantity:4},{equipmentId:inverter.id,label,quantity:1}],
  strings:[{inverterLabel:label,moduleLabel:'Modules',mpptNo:1,stringNo:1,moduleCount:4}]};
 const table=await post(designs,tableBody);
 const site=(await (await context.request.get(api+project+'/sites')).json()).data[0];
 const shape=(x,y,w,h)=>({x,y,w,h,id:randomUUID(),rotation:0});
 const rail={...shape(0,0,200,100),name:'Rail',kind:'rail',siteId:site.id};
 const modules=[10,60].map(x=>({...shape(x,10,42,65),structureId:rail.id,equipmentId:panel.id}));
 const inv={...shape(250,0,150,100),name:'East inverter',equipmentId:inverter.id};
 const chain={id:randomUUID(),name:'East roof string',inverterId:inv.id,mpptNo:1,inputNo:2,
  panelIds:modules.map(p=>p.id),positivePath:[],negativePath:[]};
 const visual=await post(designs,{layout:{structures:[rail],panels:modules,inverters:[inv],strings:[chain]}});
 const page=await context.newPage();
 try{
  await page.goto(base+designs+'/'+table.revision.id);
  await page.getByRole('link',{name:'String 1',exact:true}).click();
  const tablePath=new URL(page.url());
  await page.getByRole('heading',{name:'String 1',exact:true}).waitFor();
  const patch=await context.request.patch(api+designs+'/'+table.revision.id,{headers:{...headers(),'If-Match':'"'+table.revision.rowVersion+'"'},data:{...tableBody,notes:'Retain electrical slots'}});
  assert.equal(patch.status(),200,await patch.text());
  await page.reload();
  await page.getByRole('link',{name:label+' · MPPT 1',exact:true}).click();
  await page.getByRole('heading',{name:label+' · MPPT 1',exact:true}).waitFor();
  await page.getByRole('link',{name:'String 1',exact:true}).click();
  assert.equal(page.url(),tablePath.href);
  const root=designs+'/'+visual.revision.id;
  await page.goto(base+root+'/strings/'+chain.id);
  await page.getByRole('heading',{name:chain.name,exact:true}).waitFor();
  await page.getByText('P1 → P2',{exact:true}).waitFor();
  await page.getByRole('link',{name:'East inverter · MPPT 1',exact:true}).click();
  const mpptPath=root+'/mppts/1?inverter='+inv.id;
  await page.waitForURL(base+mpptPath);
  await page.reload();
  await page.getByRole('link',{name:chain.name,exact:true}).waitFor();
  await page.goto(base+root+'/mppts/2?inverter='+inv.id);
  await page.getByText('No strings assigned.',{exact:true}).waitFor();
  await page.goto(base+root+'/strings/'+randomUUID());
  await page.getByRole('alert').filter({hasText:'PV string unavailable'}).waitFor();
  await page.goto(base+mpptPath.replace(project,'/projects/'+other));
  await page.getByRole('alert').filter({hasText:'Design revision unavailable'}).waitFor();
  return mpptPath;
 }finally{await page.close();}
}
