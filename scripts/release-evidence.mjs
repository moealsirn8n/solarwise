// Read only release inputs; never read .env, private files or databases.
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,lstatSync,existsSync} from 'node:fs';
import {join} from 'node:path';
export function releaseFingerprint(root){
 const hash=createHash('sha256');let files=0;
 function visit(rel){const p=join(root,rel);const st=lstatSync(p);if(st.isSymbolicLink())throw Error('Unexpected symlink in release input: '+rel);if(st.isDirectory()){for(const name of readdirSync(p).sort()){if(['node_modules','dist','.git','test-results','backups','private-files'].includes(name)||name==='.env'||name.startsWith('.env.')&&name!=='.env.example')continue;visit(rel+'/'+name);}return;}if(!st.isFile())throw Error('Unexpected release input: '+rel);hash.update(rel+'\0'+createHash('sha256').update(readFileSync(p)).digest('hex')+'\n');files++;}
 for(const rel of ['apps','database','scripts','tests','deploy','.github','solarwise_api/v1.2.0-operations.txt','package.json','compose.yaml','.env.example','package-lock.json'])if(existsSync(join(root,rel)))visit(rel);
 return {sha256:hash.digest('hex'),files,lockfile:existsSync(join(root,'package-lock.json'))};
}
export function expectedMigrations(root){return readdirSync(join(root,'database/migrations')).filter(v=>/^\d{3}_.+\.sql$/.test(v)).sort().map(v=>v.slice(0,-4));}
export function assertMigrationLedger(output,expected){const actual=output.trim().split(/\r?\n/).filter(Boolean);if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Disposable database migration ledger differs from packaged SQL files');}
export function assertRestoreSnapshot(before,after){if(!before.trim()||before.trim()!==after.trim())throw Error('Disposable restore snapshot mismatch');}
