import {mkdirSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {spawn} from 'node:child_process';
if (!process.env.PRIVATE_FILE_ROOT || !isAbsolute(process.env.PRIVATE_FILE_ROOT)) throw Error('Set PRIVATE_FILE_ROOT to an absolute persistent directory outside the deployment checkout');
mkdirSync(process.env.PRIVATE_FILE_ROOT,{recursive:true,mode:0o700});
const child=spawn(process.execPath,['apps/api/dist/main.js'],{stdio:'inherit',env:{...process.env,SERVE_WEB:'true',PORT:process.env.PORT||'3005'}});
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>child.kill(signal));
child.on('error',err=>{console.error(err.message);process.exitCode=1;});
child.on('exit',(code,signal)=>{process.exitCode=code??(signal?1:0);});
