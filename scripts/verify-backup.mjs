import {verifyBackup} from './backup-integrity.mjs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {openSync,closeSync} from 'node:fs';
try{
 if(!process.argv[2]||process.argv.length>4||(process.argv[3]&&process.argv[3]!=='--catalogs'))throw Error('Usage: npm run backup:verify -- <backup-directory> [--catalogs]');
 const root=resolve(process.argv[2]);const result=await verifyBackup(root);
 if(process.argv[3]==='--catalogs'){
  const fd=openSync(resolve(root,'database.dump'),'r');try{const result=spawnSync('docker',['compose','exec','-T','postgres','pg_restore','--list'],{stdio:[fd,'ignore','inherit']});if(result.error||result.status!==0)throw Error('Database dump catalog check failed');}finally{closeSync(fd);}
  const result=spawnSync('tar',['-tzf',resolve(root,'private-files.tar.gz')],{stdio:['ignore','ignore','inherit']});if(result.error||result.status!==0)throw Error('Private file archive catalog check failed');
 }
 console.log('Backup integrity verified:',JSON.stringify(result));console.log('Integrity is not proof of authenticity or successful restore; perform an isolated restore rehearsal.');
}catch(e){console.error(e.message);process.exitCode=1;}
