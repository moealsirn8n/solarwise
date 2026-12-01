// Creates only a randomly named disposable Compose project. Does not reuse .env or company volumes.
import {spawnSync} from 'node:child_process';
import {randomBytes,randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import {expectedMigrations,assertMigrationLedger} from './release-evidence.mjs';
const project='solarwise-verify-browser-'+randomUUID().slice(0,12);
const secret=()=>randomBytes(24).toString('hex');
const runtime=secret(),auth=secret();
const env={...process.env,COMPOSE_PROJECT_NAME:project,POSTGRES_HOST_PORT:'55435',SMTP_HOST_PORT:'11025',MAILPIT_WEB_PORT:'18025',POSTGRES_PASSWORD:secret(),RUNTIME_PASSWORD:runtime,AUTH_PASSWORD:auth,DATABASE_URL:`postgresql://sw_runtime:${runtime}@127.0.0.1:55435/solarwise`,AUTH_DATABASE_URL:`postgresql://sw_auth:${auth}@127.0.0.1:55435/solarwise`,APP_ORIGIN:'http://localhost:5173',COOKIE_SECURE:'false',SMTP_HOST:'127.0.0.1',SMTP_PORT:'11025',SMTP_SECURITY:'NONE',SMTP_USER:'',SMTP_PASSWORD:'',SMTP_FROM:'SolarWise <no-reply@solarwise.local>',PORT:'3000',READINESS_TOKEN:secret(),FILE_STORAGE_BACKEND:'LOCAL',UPLOAD_SCAN_MODE:'OFF',SCHEDULED_EMAIL_ENABLED:'false',TRUST_LOOPBACK_PROXY:'false',S3_ENDPOINT:'',S3_BUCKET:'',CLAMD_PORT:'3310',NODE_ENV:'development',SOLARWISE_TEST_DISPOSABLE:'1'};
const args=['compose','--env-file','.env.example','-f','compose.yaml','-p',project];
function invoke(command,argv,allowFailure=false){const r=spawnSync(command,argv,{stdio:'inherit',env,shell:process.platform==='win32'&&command==='npm.cmd'});if(r.status!==0||r.error){if(!allowFailure)throw Error(`${command} failed`);return false;}return true;}
async function free(port){const s=createServer();await new Promise((resolve,reject)=>{s.once('error',()=>reject(Error(`Port ${port} is in use. Stop the development application or other listener before verification.`)));s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
for(const port of [3000,5173,55435,11025,18025])await free(port);
function capture(argv){const r=spawnSync('docker',[...args,'exec','-T','postgres',...argv],{encoding:'utf8',env,maxBuffer:2*1024*1024});if(r.status!==0||r.error)throw Error('Disposable postgres command failed: '+argv[0]);return r.stdout;}
const ledger=db=>capture(['psql','-X','-At','-v','ON_ERROR_STOP=1','-U','postgres','-d',db,'-c','SELECT version FROM solarwise.schema_migrations ORDER BY version']);
let clean=false;
try{invoke('docker',['compose','version']);clean=true;invoke('docker',[...args,'up','-d','--wait']);assertMigrationLedger(ledger('solarwise'),expectedMigrations(process.cwd()));invoke(process.execPath,['scripts/debug-browser-phase.mjs','--browser']);}finally{if(clean&&!invoke('docker',[...args,'down','-v'],true)){console.error('Disposable project cleanup failed. Inspect only '+project+' with Docker Compose.');process.exitCode=1;}}
