// Browser regression of the actual Designer, using only in-memory fixtures.
// Run from the project root after npm install; no API, DB, or customer data is used.
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium} from 'playwright';
const root=fileURLToPath(new URL('../apps/web/',import.meta.url));
const server=await createServer({root,configFile:false,plugins:[react()],server:{host:'127.0.0.1',strictPort:false},clearScreen:false});
let browser;
try{
 await server.listen();
 const address=server.httpServer.address();assert.ok(address&&typeof address==='object');
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(15000);
 const exceptions=[],keyWarnings=[];
 page.on('pageerror',e=>exceptions.push(e.message));page.on('console',m=>{if(/Encountered two children with the same key/i.test(m.text()))keyWarnings.push(m.text());});
 await page.goto(`http://127.0.0.1:${address.port}/tests/designer-controls-fixture.html`);
 await page.getByLabel('Open revision').waitFor();
 await page.waitForFunction(()=>document.querySelector('select[aria-label="Open revision"]')?.value==='rev-a');
 const button=name=>page.getByRole('button',{name,exact:true});
 const byText=regex=>page.locator('button').filter({hasText:regex});
 let actions=0;
 async function check(label){
  await page.waitForTimeout(35); // allow React's event and render commit
  for(const [slot,css] of [['combiner','.combiner-tools'],['roof','.roof-layout-box'],['sld','.sld-tools']]){
   assert.equal(await page.locator(css).count(),1,`${label}: ${slot} duplicated`);
   assert.equal(await page.locator(`[data-designer-tool="${slot}"] ${css}`).count(),1,`${label}: ${slot} not isolated`);
  }
  assert.equal(await page.getByRole('heading',{name:'DC combiner boxes (1)',exact:true,includeHidden:true}).count(),1,label);
  assert.equal(await page.locator('.designer-dirty').count(),0,`${label}: read-only drawing changed`);
  actions++;
 }
 await check('initial saved drawing');
 const tab=label=>page.locator('.vd2-workspace-tabs button').filter({hasText:label});
 const drawing=page.locator('.designer-canvas svg').first();
 const originalCamera=await drawing.getAttribute('viewBox');
 for(const [label,mode] of [['Electrical Design','electrical'],['Single-line Diagram','sld'],['Validation','validation'],['2D Layout','layout']]){
  await tab(label).click();
  assert.equal(await page.locator('.designer-v2').getAttribute('data-workspace'),mode);
  assert.equal(await tab(label).getAttribute('aria-pressed'),'true');
  assert.equal(await drawing.isVisible(),mode==='layout'||mode==='electrical');
  await check('workspace '+mode);
 }
 assert.equal(await drawing.getAttribute('viewBox'),originalCamera,'Workspace changes must preserve camera');
 // VD-01B/C: exercise the read-only explorer, selection inspector and workspace controls.
 const search=page.getByLabel('Search design objects');
 await search.fill('Inverter 1');
 await page.getByRole('button',{name:'Select Inverter 1',exact:true}).click();
 assert.match(await page.locator('.vd2-inspector-heading').innerText(),/Inverter 1/);
 assert.match(await page.locator('.vd2-inspector-heading').innerText(),/Read-only/);
 const beforeLocate=await drawing.getAttribute('viewBox');
 await page.getByRole('button',{name:'Locate selection',exact:true}).click();
 assert.notEqual(await drawing.getAttribute('viewBox'),beforeLocate);
 await search.fill('no-such-object');assert.equal(await page.getByText('No matching objects.',{exact:true}).count(),1);
 await search.clear();
 const resize=page.getByRole('separator',{name:'Resize explorer'});
 const width=Number(await resize.getAttribute('aria-valuenow'));await resize.focus();await page.keyboard.press('ArrowRight');
 assert.equal(Number(await resize.getAttribute('aria-valuenow')),Math.min(420,width+10));
 await button('Canvas only').click();assert.equal(await page.locator('.designer-left').isVisible(),false);assert.equal(await page.locator('.designer-right').isVisible(),false);
 await button('Exit canvas-only').click();assert.equal(await page.locator('.designer-left').isVisible(),true);assert.equal(await page.locator('.designer-right').isVisible(),true);
 await page.getByRole('button',{name:'Collapse design explorer'}).click();assert.equal(await page.locator('.designer-left').isVisible(),false);await button('Show components').click();
 await page.getByRole('button',{name:'Collapse properties inspector'}).click();assert.equal(await page.locator('.designer-right').isVisible(),false);await button('Show inspector').click();
 await button('Commands · Ctrl+K').click();await page.getByLabel('Search Designer commands').fill('Fit drawing');
 await page.getByRole('button',{name:'Fit drawing F',exact:true}).click();assert.equal(await page.getByLabel('Search Designer commands').count(),0);
 await check('workspace explorer and controls');
 await tab('Electrical Design').click();
 for(let i=0;i<5;i++){
  await byText(/^Zoom \+$/).click();await check('zoom in');
  await byText(/^Zoom −$/).click();await check('zoom out');
  await button('Open combiner controls').click();await check('open');
  await button('Hide combiner controls').click();await check('close');
  await button('Fit').click();await check('fit');
 }
 const canvas=page.locator('.designer-canvas svg').first();await canvas.scrollIntoViewIfNeeded();const box=await canvas.boundingBox();assert.ok(box);
 const x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x,y);const beforeWheel=await canvas.getAttribute('viewBox');
 for(let i=0;i<10;i++){await page.mouse.wheel(0,120);await check('wheel');}
 assert.notEqual(await canvas.getAttribute('viewBox'),beforeWheel,'Wheel must actually zoom');
 const beforePan=await canvas.getAttribute('viewBox');await page.mouse.down({button:'middle'});await page.mouse.move(x+60,y+30,{steps:8});await page.mouse.up({button:'middle'});await check('middle pan');assert.notEqual(await canvas.getAttribute('viewBox'),beforePan,'Middle button must actually pan');
 for(let i=0;i<4;i++){
  await button('Installation progress').click();await check('installation view');
  await button('Exit installation view').click();await check('exit installation view');
 }
 for(const revision of ['rev-b','rev-a','rev-b','rev-a']){await page.getByLabel('Open revision').selectOption(revision);await page.waitForFunction(id=>document.querySelector('select[aria-label="Open revision"]')?.value===id,revision);await check('switch '+revision);}
 await tab('2D Layout').click();
 for(let i=0;i<3;i++){await button('Open layout planner').click();await check('open roof');await button('Close layout planner').click();await check('close roof');}
 assert.deepEqual(exceptions,[]);assert.deepEqual(keyWarnings,[]);
 console.log(`Designer controls browser regression passed: ${actions} checks, exactly one of each tool, no drawing mutations.`);
}finally{try{await browser?.close();}finally{await server.close();}}
