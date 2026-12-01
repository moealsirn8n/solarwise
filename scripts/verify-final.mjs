// Evidence runner for the release candidate. Never promotes the release or touches real company data.
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,openSync,closeSync,existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {releaseFingerprint} from './release-evidence.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const out=join(root,'test-results','final-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,8));mkdirSync(out,{recursive:true});
const npm=process.platform==='win32'?'npm.cmd':'npm';
const report={version:JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version,startedAt:new Date().toISOString(),node:process.version,platform:process.platform,inputs:releaseFingerprint(root),stages:[],status:'NOT_VERIFIED',manualGates:['Upgrade from populated RC11/UI07 through migrations 022–028 on a disposable copy','UI-18 cross-module acceptance checklist (UI18_RELEASE_GUIDE.md)','Production staging TLS, private files, S3, scanner and SMTP','Full private-file backup and restore rehearsal','Desktop/mobile usability, CRUD and representative large-design performance','Independent security review and release sign-off']};
const save=()=>writeFileSync(join(out,'evidence.json'),JSON.stringify(report,null,2)+'\n');
save();
function stage(name,command,args){const log=name+'.log';const fd=openSync(join(out,log),'wx');console.log('Running '+name+' (log: '+log+')');let r;try{r=spawnSync(command,args,{cwd:root,stdio:['ignore',fd,fd],shell:process.platform==='win32'&&command===npm});}finally{closeSync(fd);}const passed=r.status===0&&!r.error;report.stages.push({name,status:passed?'PASS':'FAIL',exitCode:r.status,signal:r.signal??null,log,...(r.error?{error:r.error.code??'SPAWN_FAILED'}:{})});save();if(!passed)throw Error(name+' failed; inspect '+join(out,log));}
try{
 if(Number(process.versions.node.split('.')[0])!==22)throw Error('Use Node.js 22 LTS for this verified toolchain.');
 stage('unit-tests',npm,['test']);
 if(!existsSync(join(root,'package-lock.json')))throw Error('No package-lock.json. Run npm install, review and retain the lockfile, then npm ci before verification.');
 stage('source-syntax',npm,['run','verify:source']);
 stage('schema-validation',npm,['run','schema:validate']);
 stage('full-build',npm,['run','build']);
 stage('dependency-audit',npm,['audit','--audit-level=high']);
 stage('isolated-verification',npm,['run','verify:release:isolated']);
 if(releaseFingerprint(root).sha256!==report.inputs.sha256)throw Error('Release inputs changed during verification. Run again on an unchanged checkout.');
 report.status='AUTOMATED_GATES_PASSED_MANUAL_SIGNOFF_PENDING';
}catch(e){report.failure=e.message;process.exitCode=1;console.error(e.message);}finally{report.finishedAt=new Date().toISOString();save();console.log('Verification evidence: '+join(out,'evidence.json'));console.log('Status: '+report.status+'; stable release requires documented manual sign-off.');}
