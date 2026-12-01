// Read-only check of the original Compose database. Does not migrate or reset data.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expectedMigrations,assertMigrationLedger} from './release-evidence.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
try{
 const expected=expectedMigrations(root);
 const result=spawnSync('docker',['compose','exec','-T','postgres','psql','-X','-At','-v','ON_ERROR_STOP=1','-U','postgres','-d','solarwise','-c','SELECT version FROM solarwise.schema_migrations ORDER BY version'],{cwd:root,encoding:'utf8',timeout:30000});
 if(result.error||result.status!==0)throw Error('Cannot read migration ledger. Start the original Compose database and check Docker.');
 try{assertMigrationLedger(result.stdout,expected);}catch(e){const actual=result.stdout.trim().split(/\r?\n/).filter(Boolean);console.error('Missing: '+expected.filter(v=>!actual.includes(v)).join(', '));console.error('Unexpected: '+actual.filter(v=>!expected.includes(v)).join(', '));throw e;}
 console.log('Verified all '+expected.length+' migration entries. No database changes made.');
}catch(e){console.error(e.message);process.exitCode=1;}
