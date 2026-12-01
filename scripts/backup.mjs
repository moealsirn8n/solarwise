// Run from repository root, with all application writers stopped.
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,existsSync,statSync,openSync,closeSync,renameSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import dotenv from 'dotenv';
dotenv.config();
if(process.env.SOLARWISE_BACKUP_WRITERS_STOPPED!=='1')throw Error('Stop all API processes and storage writers, then set SOLARWISE_BACKUP_WRITERS_STOPPED=1.');
process.umask(0o077);
const base=resolve(process.argv[2]??'backups');const stamp=new Date().toISOString().replace(/[:.]/g,'-');const out=resolve(base,stamp),temp=out+'.partial';
const storage=resolve(process.env.PRIVATE_FILE_ROOT||'private-files');if(base===storage||base.startsWith(storage+'/')||base.startsWith(storage+'\\'))throw Error('Backup location must be outside private storage.');
mkdirSync(temp,{recursive:true,mode:0o700});
const run=(program,args,file)=>{const fd=file?openSync(file,'wx',0o600):null;try{const r=spawnSync(program,args,{stdio:['ignore',fd??'inherit','inherit']});if(r.error||r.status!==0)throw r.error??Error(program+' failed');}finally{if(fd!==null)closeSync(fd);}};
run('docker',['compose','exec','-T','postgres','pg_dump','-U','postgres','-d','solarwise','-Fc','--no-password'],resolve(temp,'database.dump'));
if(!statSync(resolve(temp,'database.dump')).size)throw Error('Empty database dump');
const dumpFd=openSync(resolve(temp,'database.dump'),'r');try{const r=spawnSync('docker',['compose','exec','-T','postgres','pg_restore','--list'],{stdio:[dumpFd,'ignore','inherit']});if(r.error||r.status!==0)throw r.error??Error('Dump catalog is unreadable');}finally{closeSync(dumpFd);}
if(!existsSync(storage)){throw Error('Private file directory not found. Set PRIVATE_FILE_ROOT correctly or create the empty directory for a fresh installation.');}
run('tar',['-czf',resolve(temp,'private-files.tar.gz'),'-C',storage,'.']);
run('tar',['-tzf',resolve(temp,'private-files.tar.gz')],resolve(temp,'file-list.txt'));
const digest=async file=>{const hash=createHash('sha256');for await(const chunk of createReadStream(resolve(temp,file)))hash.update(chunk);return hash.digest('hex');};
const manifest={createdAt:new Date().toISOString(),format:2,writersStoppedAttested:true,files:[]};
// Query only immutable storage references from the stopped database, not the whole bucket.
const refs=spawnSync('docker',['compose','exec','-T','postgres','psql','-X','-A','-t','-v','ON_ERROR_STOP=1','-U','postgres','-d','solarwise','-c',"SELECT json_build_object('key',storage_key,'size',byte_size,'sha256',sha256) FROM (SELECT storage_key,byte_size,sha256 FROM solarwise.file_objects WHERE storage_backend='S3' AND state='READY' UNION ALL SELECT storage_key,byte_size,sha256 FROM solarwise.workspace_attachments WHERE storage_backend='S3') f ORDER BY storage_key"],{encoding:'utf8',maxBuffer:64*1024*1024});
if(refs.error||refs.status!==0)throw refs.error??Error('Cannot enumerate S3 objects; use the v0.8 backup script before migration 013');
const objects=refs.stdout.trim()?refs.stdout.trim().split('\n').map(line=>JSON.parse(line)):[];
if(objects.length&&!process.env.S3_BUCKET)throw Error('S3_BUCKET required to back up existing S3 objects');
for(const obj of objects){if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(obj.key)||!/^[a-f0-9]{64}$/i.test(obj.sha256)||!Number.isSafeInteger(Number(obj.size)))throw Error('Invalid S3 backup metadata');const file='s3-objects/'+obj.key,target=resolve(temp,file);mkdirSync(resolve(target,'..'),{recursive:true,mode:0o700});const args=['s3api','get-object','--bucket',process.env.S3_BUCKET,'--key',obj.key,'--region',process.env.S3_REGION||'us-east-1',...(process.env.S3_ENDPOINT?['--endpoint-url',process.env.S3_ENDPOINT]:[]),target];const result=spawnSync('aws',args,{stdio:['ignore','ignore','inherit']});if(result.error||result.status!==0)throw result.error??Error('S3 object backup failed');const sha256=await digest(file);if(statSync(target).size!==Number(obj.size)||sha256!==obj.sha256)throw Error('S3 backup integrity mismatch');manifest.files.push({file,bytes:Number(obj.size),sha256});}
manifest.s3={bucket:process.env.S3_BUCKET||null,objectCount:objects.length};for(const file of ['database.dump','private-files.tar.gz','file-list.txt'])manifest.files.push({file,bytes:statSync(resolve(temp,file)).size,sha256:await digest(file)});
writeFileSync(resolve(temp,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600});renameSync(temp,out);console.log('Backup completed: '+out+' (restore rehearsal still required)');
