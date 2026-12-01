// Run from repository root after npm install, on disposable local data only.
import {spawnSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import dotenv from 'dotenv';
import pg from 'pg';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {assertDisposable} from './test-environment.mjs';
dotenv.config();
assertDisposable(process.env);
// Only this disposable local test harness expires limiter windows between suites.
async function expireFixtureLimits(){const pool=new pg.Pool({connectionString:process.env.AUTH_DATABASE_URL,max:1});try{await pool.query("UPDATE solarwise.auth_rate_limits SET window_start=now()-interval '16 minutes'");}finally{await pool.end();}}
const npm=process.platform==='win32'?'npm.cmd':'npm';
function run(args){const r=spawnSync(npm,args,{stdio:'inherit',shell:process.platform==='win32'});if(r.error)throw r.error;if(r.status!==0)throw Error('Failed: npm '+args.join(' '));}
run(['test']);run(['run','build']);run(['run','schema:validate']);if(process.argv.includes('--workspace'))run(['run','audit:database']);
const base='http://127.0.0.1:3000/api/v1/health';
try{const r=await fetch(base+'/live',{signal:AbortSignal.timeout(1000)});if(r.ok)throw Error('Stop the existing API before running this verification.');}catch(e){if(e.message==='Stop the existing API before running this verification.')throw e;}
const testFiles=await mkdtemp(join(tmpdir(),'solarwise-release-'));
const child=spawn(process.execPath,['apps/api/dist/main.js'],{stdio:'inherit',env:{...process.env,PORT:'3000',PRIVATE_FILE_ROOT:testFiles}});
try{
 let ready=false;
 for(let i=0;i<30;i++){if(child.exitCode!==null)throw Error('API exited before readiness');try{const r=await fetch(base+'/ready',{headers:{Authorization:'Bearer '+process.env.READINESS_TOKEN},signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}
 if(!ready)throw Error('API/database not ready. Check Docker status and migrations.');
 await expireFixtureLimits();run(['run','test:integration']);
 if(process.argv.includes('--phase2')){await expireFixtureLimits();run(['run','test:phase2']);}
 if(process.argv.includes('--phase3')){await expireFixtureLimits();run(['run','test:phase3']);}
 if(process.argv.includes('--designer')){await expireFixtureLimits();run(['run','test:designer']);}
 if(process.argv.includes('--inventory')){await expireFixtureLimits();run(['run','test:inventory']);}
 if(process.argv.includes('--library')){await expireFixtureLimits();run(['run','test:library']);}
 if(process.argv.includes('--commissioning')){await expireFixtureLimits();run(['run','test:commissioning']);}
 if(process.argv.includes('--dashboard')){await expireFixtureLimits();run(['run','test:dashboard']);}
 if(process.argv.includes('--workspace')){await expireFixtureLimits();run(['run','test:workspace']);await expireFixtureLimits();run(['run','test:rc5']);await expireFixtureLimits();run(['run','test:rc6']);await expireFixtureLimits();run(['run','test:rc7']);await expireFixtureLimits();run(['run','test:rc8']);}
 if(process.argv.includes('--workspace')){await expireFixtureLimits();const result=spawnSync(process.execPath,['tests/ui07-sites.integration.mjs'],{stdio:'inherit'});if(result.error)throw result.error;if(result.status!==0)throw Error('UI07 site integration failed');}
 if(process.argv.includes('--browser')){
  await expireFixtureLimits();
  const webUrl=process.env.APP_ORIGIN;
  const webPort=new URL(webUrl).port;
  let occupied=false;try{await fetch(webUrl,{signal:AbortSignal.timeout(1000)});occupied=true;}catch{}if(occupied)throw Error('Stop the existing web server before browser verification.');
  const web=spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port',webPort,'--strictPort'],{cwd:'apps/web',stdio:'inherit'});
  try{let ready=false;for(let i=0;i<30;i++){if(web.exitCode!==null||web.signalCode!==null)throw Error('Web preview exited');try{if((await fetch(webUrl,{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}if(!ready)throw Error('Web preview not ready');run(['run','test:browser:live']);}finally{if(web.exitCode===null&&web.signalCode===null){web.kill();await once(web,'exit');}}
  const controls=spawnSync(process.execPath,['tests/designer-controls.browser.mjs'],{stdio:'inherit'});if(controls.error)throw controls.error;if(controls.status!==0)throw Error('Designer controls browser regression failed');
 }
 console.log('Automated verification subset passed. Complete the remaining manual acceptance checklist before closure.');
}finally{if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}await rm(testFiles,{recursive:true,force:true});}
