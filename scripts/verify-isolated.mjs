// Creates only a randomly named disposable Compose project. Does not reuse .env or company volumes.
import {spawnSync} from 'node:child_process';
import {randomBytes,randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import {expectedMigrations,assertMigrationLedger,assertRestoreSnapshot} from './release-evidence.mjs';
import {testWebPort} from './test-environment.mjs';
const webPort=testWebPort(process.env);
const project='solarwise-verify-'+randomUUID().slice(0,12);
const secret=()=>randomBytes(24).toString('hex');
const runtime=secret(),auth=secret();
const env={...process.env,COMPOSE_PROJECT_NAME:project,POSTGRES_HOST_PORT:'55435',SMTP_HOST_PORT:'11025',MAILPIT_WEB_PORT:'18025',POSTGRES_PASSWORD:secret(),RUNTIME_PASSWORD:runtime,AUTH_PASSWORD:auth,DATABASE_URL:`postgresql://sw_runtime:${runtime}@127.0.0.1:55435/solarwise`,AUTH_DATABASE_URL:`postgresql://sw_auth:${auth}@127.0.0.1:55435/solarwise`,APP_ORIGIN:'http://localhost:'+webPort,COOKIE_SECURE:'false',SMTP_HOST:'127.0.0.1',SMTP_PORT:'11025',SMTP_SECURITY:'NONE',SMTP_USER:'',SMTP_PASSWORD:'',SMTP_FROM:'SolarWise <no-reply@solarwise.local>',PORT:'3000',READINESS_TOKEN:secret(),FILE_STORAGE_BACKEND:'LOCAL',UPLOAD_SCAN_MODE:'OFF',SCHEDULED_EMAIL_ENABLED:'false',TRUST_LOOPBACK_PROXY:'false',S3_ENDPOINT:'',S3_BUCKET:'',CLAMD_PORT:'3310',NODE_ENV:'development',SOLARWISE_TEST_DISPOSABLE:'1'};
const args=['compose','--env-file','.env.example','-f','compose.yaml','-p',project];
function invoke(command,argv,allowFailure=false){const r=spawnSync(command,argv,{stdio:'inherit',env,shell:process.platform==='win32'&&command==='npm.cmd'});if(r.status!==0||r.error){if(!allowFailure)throw Error(`${command} failed`);return false;}return true;}
async function free(port){const s=createServer();await new Promise((resolve,reject)=>{s.once('error',()=>reject(Error(`Port ${port} is in use. Stop the development application or other listener before verification.`)));s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
for(const port of [3000,webPort,55435,11025,18025])await free(port);
function capture(argv){const r=spawnSync('docker',[...args,'exec','-T','postgres',...argv],{encoding:'utf8',env,maxBuffer:2*1024*1024});if(r.status!==0||r.error)throw Error('Disposable postgres command failed: '+argv[0]);return r.stdout;}
const ledger=db=>capture(['psql','-X','-At','-v','ON_ERROR_STOP=1','-U','postgres','-d',db,'-c','SELECT version FROM solarwise.schema_migrations ORDER BY version']);
const snapshot=db=>capture(['psql','-X','-At','-v','ON_ERROR_STOP=1','-U','postgres','-d',db,'-c',`SELECT json_build_array((SELECT count(*) FROM solarwise.companies),(SELECT count(*) FROM solarwise.projects),(SELECT count(*) FROM solarwise.file_objects),(SELECT count(*) FROM solarwise.commissioning_assets),(SELECT count(*) FROM solarwise.design_revisions),(SELECT count(*) FROM solarwise.activity_entries),(SELECT count(*) FROM solarwise.material_requests),(SELECT count(*) FROM solarwise.single_line_diagrams))`]);
function restoreRehearsal(){
 // Both source and destination exist only inside this randomly named disposable Compose project.
 const backup='/tmp/solarwise-verification.dump',destination='solarwise_restore';
 const before=snapshot('solarwise');
 invoke('docker',[...args,'exec','-T','postgres','pg_dump','-U','postgres','-d','solarwise','-Fc','-f',backup]);
 invoke('docker',[...args,'exec','-T','postgres','createdb','-U','postgres','-T','template0',destination]);
 invoke('docker',[...args,'exec','-T','postgres','pg_restore','-U','postgres','--exit-on-error','--single-transaction','-d',destination,backup]);
 assertMigrationLedger(ledger(destination),expectedMigrations(process.cwd()));assertRestoreSnapshot(before,snapshot(destination));
 console.log('Disposable database restore passed (migration ledger and eight representative table counts). Private-file restore and behavioral restore checks remain manual.');
}
let clean=false;
try{invoke('docker',['compose','version']);clean=true;invoke('docker',[...args,'up','-d','--wait']);assertMigrationLedger(ledger('solarwise'),expectedMigrations(process.cwd()));invoke(process.platform==='win32'?'npm.cmd':'npm',['run','verify:release:browser']);restoreRehearsal();}finally{if(clean&&!invoke('docker',[...args,'down','-v'],true)){console.error('Disposable project cleanup failed. Inspect only '+project+' with Docker Compose.');process.exitCode=1;}}
