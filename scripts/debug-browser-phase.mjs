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
run(['run','build']);run(['run','schema:validate']);
const base='http://127.0.0.1:3000/api/v1/health';
try{const r=await fetch(base+'/live',{signal:AbortSignal.timeout(1000)});if(r.ok)throw Error('Stop the existing API before running this verification.');}catch(e){if(e.message==='Stop the existing API before running this verification.')throw e;}
const testFiles=await mkdtemp(join(tmpdir(),'solarwise-release-'));
const child=spawn(process.execPath,['apps/api/dist/main.js'],{stdio:'inherit',env:{...process.env,PORT:'3000',PRIVATE_FILE_ROOT:testFiles}});
try{
 let ready=false;
 for(let i=0;i<30;i++){if(child.exitCode!==null)throw Error('API exited before readiness');try{const r=await fetch(base+'/ready',{headers:{Authorization:'Bearer '+process.env.READINESS_TOKEN},signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}
 if(!ready)throw Error('API/database not ready. Check Docker status and migrations.');
 console.log('Browser-only diagnostics: backend suites intentionally not run; this is not full release verification.');
 if(process.argv.includes('--browser')){
  await expireFixtureLimits();
  const webUrl='http://localhost:5173';
  let occupied=false;try{await fetch(webUrl,{signal:AbortSignal.timeout(1000)});occupied=true;}catch{}if(occupied)throw Error('Stop the existing web server before browser verification.');
  const web=spawn(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','5173','--strictPort'],{cwd:'apps/web',stdio:'inherit'});
  try{let ready=false;for(let i=0;i<30;i++){if(web.exitCode!==null||web.signalCode!==null)throw Error('Web preview exited');try{if((await fetch(webUrl,{signal:AbortSignal.timeout(1000)})).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}if(!ready)throw Error('Web preview not ready');run(['run','test:browser:live']);}finally{if(web.exitCode===null&&web.signalCode===null){web.kill();await once(web,'exit');}}
 }
 console.log('Browser-only diagnostic passed. Full release verification is still required.');
}finally{if(child.exitCode===null&&child.signalCode===null){child.kill();await once(child,'exit');}await rm(testFiles,{recursive:true,force:true});}
