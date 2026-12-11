// Disposable local UI smoke test. Run via verify:release:browser, which owns the API and built Nest web server.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import dotenv from 'dotenv';
import {chromium} from 'playwright';
import {assertDisposable} from '../scripts/test-environment.mjs';
import {checkElectricalBookmarks} from './electrical-bookmarks.browser.mjs';
import {checkMaterialBookmarks,checkPanelOrientation} from './material-bookmarks.browser.mjs';
import {checkAttachmentBookmarks} from './attachment-bookmarks.browser.mjs';
import {checkEquipmentBookmark} from './equipment-bookmark.browser.mjs';
import {checkFieldBookmarks} from './field-bookmarks.browser.mjs';
import {checkDrawingBookmarks} from './drawing-bookmarks.browser.mjs';
import {checkProjectRecords} from './project-records.browser.mjs';
import {measureScreen} from './routing-measurements.mjs';
dotenv.config();assertDisposable(process.env);
const base=process.env.APP_ORIGIN,suffix=randomUUID().slice(0,8),project='Browser solar '+suffix,client='Browser client '+suffix,requirement='Urgent cable requirement '+suffix;
const browser=await chromium.launch({headless:true});const context=await browser.newContext({viewport:{width:1280,height:800}});const page=await context.newPage();page.setDefaultTimeout(15000);const exceptions=[];page.on('pageerror',e=>exceptions.push(e.message));
const btn=(name)=>page.getByRole('button',{name,exact:true});const sidebar=name=>page.locator('aside').getByRole('link',{name,exact:true});const waitText=async(t)=>page.getByText(t,{exact:true}).first().waitFor({state:'visible'});
let step='Registration';
try{
 // A fragment invite must open its own form even before session restoration.
 const invitePage=await context.newPage();
 await invitePage.goto(base+'/#invite=disposable-ui-fixture');
 await invitePage.getByRole('heading',{name:'Accept invitation',exact:true}).waitFor();
 await invitePage.close();
 await page.goto(base);await btn('Create a company').click();
 await page.getByLabel('Email',{exact:true}).fill(`browser-${suffix}@example.test`);await page.getByLabel('Your name',{exact:true}).fill('Browser supervisor');await page.getByLabel('Company name',{exact:true}).fill('Browser test '+suffix);await page.getByLabel('Company slug',{exact:true}).fill('browser-'+suffix);await page.getByLabel('Password',{exact:true}).fill('Sw!123');
 await btn('Show password').click();assert.equal(await page.locator('input[name=password]').getAttribute('type'),'text');await btn('Hide password').click();await btn('Create workspace').click();await page.getByRole('heading',{name:'Project control center',exact:true}).waitFor({state:'visible'});
 step='Create project';
 await sidebar('Projects').click();await btn('+ New project').click();
 const drawer=page.getByRole('dialog',{name:'Create project',exact:true});await drawer.waitFor({state:'visible'});
 await drawer.locator('input[name="name"]').fill(project);
 // The wrapping label also contains option text; exact getByLabel does not match it.
 const clientMode=drawer.locator('label').filter({hasText:/^Client method/}).locator('select');
 await clientMode.selectOption('new');assert.equal(await clientMode.inputValue(),'new');
 await drawer.locator('input[name="newClientName"]').fill(client);
 await drawer.locator('input[name="contactPerson"]').fill('Site contact');
 await drawer.locator('select[name="application"]').selectOption('COMMERCIAL');
 await drawer.locator('select[name="systemType"]').selectOption('ON_GRID');
 // Site name (defaults to project name) is the visible label; use the stable field name.
 await drawer.locator('input[name="siteName"]').fill('Test roof');
 await drawer.locator('input[name="address"]').fill('Test site address');
 await drawer.locator('input[name="area"]').fill('Test area');
 await drawer.getByRole('button',{name:'Create project',exact:true}).click();
 await drawer.waitFor({state:'hidden'});
 await page.locator('.pw-header').getByRole('heading',{name:project,exact:true}).waitFor({state:'visible'});
 await page.locator('.pw-context').getByText(client,{exact:true}).waitFor({state:'visible'});
 await page.locator('.pw-site-list').getByText('Test roof',{exact:true}).waitFor({state:'visible'});
 const sectionNav=page.getByRole('navigation',{name:'Project sections'});
 step='Site readiness and linked task';
 const readiness=page.getByRole('region',{name:'Site readiness',exact:true});
 await readiness.getByText('No open site task recorded.').waitFor();
 await readiness.getByRole('button',{name:'Add task'}).click();
 const fieldTask=page.getByRole('dialog',{name:'New site task'});
 await fieldTask.getByLabel('Task name').waitFor({state:'visible'});
 assert.equal(await fieldTask.locator('input:visible,select:visible,textarea:visible').count(),1);
 await fieldTask.getByText('Add details',{exact:true}).click();
 await fieldTask.getByLabel('Due date').fill('2027-04-01');
 await fieldTask.getByLabel('Assigned project member').selectOption({label:'Browser supervisor'});
 await fieldTask.getByText('Add details',{exact:true}).click();
 await fieldTask.getByLabel('Task name').fill('Confirm roof access');
 await fieldTask.getByRole('button',{name:'Save task'}).click();
 await fieldTask.waitFor({state:'hidden'});
 await btn('Start project').click();
 const summary=readiness.getByRole('button',{name:/Test roof.*Confirm roof access/});
 await summary.click();
 await readiness.getByText('Due 2027-04-01').waitFor();
 await readiness.getByRole('button',{name:'Open task · Confirm roof access'}).click();
 const focused=page.locator('article.rc8-focused');
 await focused.getByRole('button',{name:'Update status'}).click();
 await focused.locator('select').first().selectOption('BLOCKED');
 await focused.getByLabel('Reason (required)').fill('Permit pending');
 const [blockedResponse]=await Promise.all([
  page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/status')),
  focused.getByRole('button',{name:'Record progress',exact:true}).click()
 ]);
 assert.equal(blockedResponse.status(),201);
 await sectionNav.getByRole('button',{name:'Overview',exact:true}).click();
 await summary.click();
 await readiness.getByText('Permit pending',{exact:true}).waitFor();
 await readiness.getByLabel('Work notes (optional)').fill('Permit signed');
 await readiness.getByRole('button',{name:'Resume task'}).click();
 await readiness.getByRole('button',{name:/Confirm roof access.*In progress/}).waitFor();
 assert.equal(await readiness.getByRole('button',{name:'Resume task'}).count(),0);
 await summary.click();
 await readiness.getByRole('button',{name:'Open task · Confirm roof access'}).click();
 await focused.getByText('Task history',{exact:true}).click();
 await focused.getByText('Permit signed',{exact:true}).waitFor();
 await focused.getByText('Permit pending',{exact:true}).waitFor();
 step='Create urgent workflow requirement';
 await sectionNav.getByRole('button',{name:'Workflow',exact:true}).click();
 const requirementPanel=page.locator('section.panel').filter({has:page.getByRole('heading',{name:'Add to-do / technical requirement',exact:true})});
 await requirementPanel.waitFor({state:'visible'});
 await requirementPanel.locator('select[name="stageId"]').selectOption({label:'Project Registration'});
 await requirementPanel.locator('input[name="title"]').fill(requirement);
 await requirementPanel.locator('select[name="priority"]').selectOption('URGENT');
 await requirementPanel.getByRole('button',{name:'Add requirement',exact:true}).click();await waitText(requirement);
 step='Daily activity views';
 await sectionNav.getByRole('button',{name:'Daily Activities',exact:true}).click();await page.getByRole('heading',{name:'Site activity log',exact:true}).waitFor({state:'visible'});
 for(const mode of ['Weekly','Calendar','Photos','Table','Timeline']){const toggle=page.getByRole('group',{name:'Activity view'}).getByRole('button',{name:mode,exact:true});await toggle.click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');}
 step='Dashboard requirements queue';
 await sidebar('Dashboard').click();await page.getByRole('heading',{name:'Project control center',exact:true}).waitFor({state:'visible'});await btn('View all requirements').click();await page.getByRole('heading',{name:'All project requirements',exact:true}).waitFor({state:'visible'});
 const queueRows=page.locator('.dash-area section').filter({has:page.getByRole('heading',{name:'All project requirements',exact:true})}).locator('table tbody tr');const urgentRow=queueRows.filter({hasText:requirement});
 try{await urgentRow.waitFor({state:'visible'});assert.equal(await urgentRow.count(),1);await urgentRow.getByRole('cell',{name:'URGENT',exact:true}).waitFor({state:'visible'});assert.ok((await queueRows.first().innerText()).includes(requirement),'Urgent requirement must be first in the queue');}catch(error){console.error('Dashboard queue diagnostics:',JSON.stringify({alerts:await page.locator('.dash-area [role="alert"]').allTextContents(),rows:await queueRows.allTextContents()}));throw error;}
 step='Workspace routing measurements';
 // A fresh context reuses the synthetic session and starts with an empty HTTP cache.
 const cold=await browser.newContext({storageState:await context.storageState(),viewport:{width:1280,height:800}});
 try{
  const measured=await cold.newPage();
  await measureScreen(measured,'dashboard (cold)',()=>measured.goto(base,{waitUntil:'commit'}),()=>
   measured.getByRole('heading',{name:'Project control center',exact:true}).waitFor());
  await measured.locator('aside').getByRole('link',{name:'Projects',exact:true}).click();
  const projectRow=measured.getByRole('row').filter({hasText:project});
  await projectRow.waitFor();
  const href=await projectRow.getByRole('link',{name:'Open',exact:true}).getAttribute('href');
  assert.match(href,/^\/projects\/[\da-f-]{36}\/overview$/);
  await measured.waitForLoadState('networkidle');
  await measureScreen(measured,'project overview (from list)',()=>projectRow.getByRole('link',{name:'Open',exact:true}).click(),()=>
   measured.locator('.pw-site-list').getByText('Test roof',{exact:true}).waitFor());
  assert.equal(new URL(measured.url()).pathname,href);
  await measured.reload();
  await measured.getByRole('heading',{name:project,exact:true}).waitFor();
  await measured.goBack();
  await projectRow.waitFor();
  await measured.goForward();
  await measured.getByRole('heading',{name:project,exact:true}).waitFor();
  const csrf=(await (await cold.request.get(base+'/api/v1/auth/csrf')).json()).data.csrfToken;
  const clients=(await (await cold.request.get(base+'/api/v1/clients')).json()).data;
  const second=await cold.request.post(base+'/api/v1/projects',{headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()},
   data:{name:'Second '+project,clientId:clients.find(c=>c.name===client).id,application:'COMMERCIAL',systemType:'ON_GRID',site:{name:'Second roof',address:'Fixture address',area:'Fixture area'}}});
  assert.equal(second.status(),201);
  const secondId=(await second.json()).data.id;
  const other=await cold.newPage();
  await other.goto(base+'/projects/'+secondId);
  await other.getByRole('heading',{name:'Second '+project,exact:true}).waitFor();
  assert.equal(new URL(other.url()).pathname,'/projects/'+secondId+'/overview');
  assert.equal(new URL(measured.url()).pathname,href);
  await other.goto(base+'/projects/not-a-uuid');
  await other.getByText('Page not found.',{exact:true}).waitFor();
  await other.goto(base+'/projects/'+randomUUID()+'/overview');
  await other.locator('.project-area [role="alert"]').waitFor();
  await other.close();
  step='Individual project record bookmarks';
  const documentBookmark=await checkProjectRecords(cold,base,href.slice(0,-'/overview'.length),secondId,csrf,requirement);
  step='Saved drawing bookmarks';
  const diagramBookmark=await checkDrawingBookmarks(cold,base,href.slice(0,-'/overview'.length),secondId,csrf);
  step='Activity and historical observation bookmarks';
  const observationBookmark=await checkFieldBookmarks(cold,base,href.slice(0,-'/overview'.length),secondId,csrf);
  step='Equipment catalog bookmarks';
  const equipmentBookmark=await checkEquipmentBookmark(cold,base,csrf);
  step='Electrical configuration bookmarks';
  const mpptBookmark=await checkElectricalBookmarks(cold,base,href.slice(0,-'/overview'.length),secondId,csrf);
  step='Attachment bookmarks';
  const attachmentBookmark=await checkAttachmentBookmarks(cold,base,href.slice(0,-'/overview'.length),secondId,documentBookmark,equipmentBookmark,csrf);
  step='Independent panel orientation';
  await checkPanelOrientation(cold,base,mpptBookmark.split('/mppts/')[0]);
  step='Material and request bookmarks';
  const requestBookmark=await checkMaterialBookmarks(cold,base,href.slice(0,-'/overview'.length),secondId,csrf);
  step='Inspection bookmarks and workspace link styles';
  const projectPath=href.slice(0,-'/overview'.length);
  const siteList=await cold.request.get(base+'/api/v1'+projectPath+'/sites');
  const survey=await cold.request.post(base+'/api/v1'+projectPath+'/inspections',{
   headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()},
   data:{siteId:(await siteList.json()).data[0].id,inspectionType:'ROOF',details:{roofType:'Flat',condition:'Recorded',accessSafety:'Reviewed'},notes:'Bookmark inspection notes'}
  });
  assert.equal(survey.status(),201,await survey.text());
  const inspectionBookmark=projectPath+'/inspections/'+(await survey.json()).data.inspection.id;
  const inspectionPage=await cold.newPage();
  await inspectionPage.goto(base+projectPath+'/inspections');
  const inspectionLink=inspectionPage.locator('a[href="'+inspectionBookmark+'"]');
  await inspectionLink.waitFor();
  const navLink=inspectionPage.locator('aside a').first();
  for(const link of [navLink,inspectionLink]){
   await link.hover();
   assert.equal(await link.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
  }
  await inspectionLink.click();
  await inspectionPage.reload();
  await inspectionPage.getByText('Bookmark inspection notes',{exact:true}).waitFor();
  await inspectionPage.close();
  step='Issue, approval and handover bookmarks';
  const closeoutPage=await cold.newPage();
  for(const [section,endpoint,body] of [
   ['issues','issues',{title:'Bookmark issue',description:'Inspection follow-up',severity:'HIGH'}],
   ['approvals','approvals',{title:'Bookmark approval',authority:'Test utility',kind:'GRID'}],
   ['handover','handovers',{reference:'Bookmark handover',clientName:'Fixture client',handoverDate:'2026-12-11'}],
  ]){
   const response=await cold.request.post(base+'/api/v1'+projectPath+'/'+endpoint,{
    headers:{Origin:base,'X-CSRF-Token':csrf,'Idempotency-Key':randomUUID()},data:body,
   });
   assert.equal(response.status(),201,await response.text());
   const {data}=await response.json();
   const id=data.record?.id??data.id;
   const path=projectPath+'/'+section+'/'+id;
   const heading=body.title??body.reference+' · v'+data.record.versionNo;
   await closeoutPage.goto(base+projectPath+'/'+section);
   await closeoutPage.locator('a[href="'+path+'"]').click();
   await closeoutPage.getByRole('heading',{name:heading,exact:true}).waitFor();
   await closeoutPage.reload();
   await closeoutPage.getByRole('heading',{name:heading,exact:true}).waitFor();
   assert.equal(closeoutPage.url(),base+path);
   await closeoutPage.goto(base+'/projects/'+secondId+'/'+section+'/'+id);
   await closeoutPage.getByText('Record unavailable in this project.',{exact:true}).waitFor();
  }
  await closeoutPage.close();
  for(const path of [documentBookmark,diagramBookmark,observationBookmark,equipmentBookmark,mpptBookmark,attachmentBookmark,requestBookmark,inspectionBookmark]){
   const anonymous=await browser.newContext();
   try{
    const bookmark=await anonymous.newPage();
    await bookmark.goto(base+path);
    await bookmark.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
    await bookmark.waitForURL(base+'/login');
    await bookmark.reload();
    await bookmark.getByLabel('Email',{exact:true}).fill(`browser-${suffix}@example.test`);
    await bookmark.getByLabel('Password',{exact:true}).fill('Sw!123');
    await bookmark.getByRole('button',{name:'Sign in',exact:true}).click();
    if(path===documentBookmark)await bookmark.getByRole('heading',{name:'Roof drawing',exact:true}).waitFor();
    else if(path===inspectionBookmark)await bookmark.getByText('Bookmark inspection notes',{exact:true}).waitFor();
    else if(path===attachmentBookmark)await bookmark.getByRole('heading',{name:'Datasheet.pdf',exact:true}).waitFor();
    else if(path===requestBookmark)await bookmark.getByRole('heading',{name:'Material request · Bookmark rail',exact:true}).waitFor();
    else if(path===mpptBookmark)await bookmark.getByRole('heading',{name:'East inverter · MPPT 1',exact:true}).waitFor();
    else if(path===equipmentBookmark)await bookmark.getByRole('heading',{name:'Bookmark PV620 · Revision 1',exact:true}).waitFor();
    else if(path===observationBookmark)await bookmark.getByText('in progress',{exact:true}).waitFor();
    else await bookmark.getByText(/This SLD is retained for history/).waitFor();
    assert.equal(bookmark.url(),base+path);
   }finally{await anonymous.close();}
  }
  for(const path of ['/api/v1/no-such-handler','/assets/missing.js','/private-files/test']){
   const missing=await cold.request.get(base+path,{headers:{Accept:'text/html'}});
   assert.equal(missing.status(),404,path);
   assert.doesNotMatch(missing.headers()['content-type'],/text\/html/,path);
  }
  const site=measured.getByRole('region',{name:'Site readiness',exact:true});
  await site.getByRole('button',{name:/Test roof.*Confirm roof access/}).click();
  const target=site.getByRole('button',{name:'Open task · Confirm roof access'});
  await target.waitFor();
  await measured.waitForLoadState('networkidle');
  await measureScreen(measured,'site task (from overview)',()=>target.click(),()=>
   measured.locator('article.rc8-focused').getByRole('button',{name:'Update status'}).waitFor());
 }finally{await cold.close();}
 step='Mobile overflow';
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);const widths=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));assert.ok(widths.scroll<=widths.client+2,`Mobile page overflow: ${JSON.stringify(widths)}`);
 step='Sign out and browser exceptions';
 await btn('Sign out').click();await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor();assert.deepEqual(exceptions,[]);console.log('Browser smoke passed: register, client, project, priority, timeline views, dashboard, mobile width, sign out.');
}catch(e){
 console.error('Browser acceptance failed at step:',step);
 await mkdir('test-results',{recursive:true});
 await page.screenshot({path:'test-results/browser-failure.png',fullPage:true}).catch(()=>{});
 const diagnostics=await page.evaluate(()=>({path:location.pathname,headings:Array.from(document.querySelectorAll('h1,h2,h3')).map(e=>e.textContent),alerts:Array.from(document.querySelectorAll('[role=alert],.error')).map(e=>e.textContent),dialogs:Array.from(document.querySelectorAll('dialog[open]')).map(e=>({labels:Array.from(e.querySelectorAll('label')).map(l=>l.textContent),fields:Array.from(e.querySelectorAll('input,select')).map(f=>({name:f.getAttribute('name'),type:f.tagName==='SELECT'?'select':f.getAttribute('type')}))}))})).catch(()=>({unavailable:true}));
 const detail={step,error:String(e),diagnostics,pageErrors:exceptions};
 await writeFile('test-results/browser-failure.json',JSON.stringify(detail,null,2)+'\n').catch(()=>{});
 console.error('Browser diagnostics:',JSON.stringify(detail));
 throw e;
}finally{await browser.close();}
