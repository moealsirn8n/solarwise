import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {lstat,readFile,realpath,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';

const required=['database.dump','private-files.tar.gz','file-list.txt'];
const objectPattern=/^s3-objects\/[a-f0-9-]{36}\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/i;
export async function verifyBackup(folder){
 const root=await realpath(folder);
 if(!(await lstat(root)).isDirectory()||root.endsWith('.partial'))throw Error('Expected a completed backup directory');
 async function checkedFile(relative){
  let current=root;
  for(const component of relative.split('/')){current=join(current,component);const st=await lstat(current);if(st.isSymbolicLink())throw Error('Unexpected symbolic link: '+relative);}
  const st=await lstat(current);if(!st.isFile())throw Error('Not a regular file: '+relative);return {path:current,st};
 }
 const manifest=JSON.parse(await readFile((await checkedFile('manifest.json')).path,'utf8'));
 if(manifest.format!==2||manifest.writersStoppedAttested!==true||!Array.isArray(manifest.files))throw Error('Unsupported or incomplete backup manifest');
 const seen=new Set();let objectCount=0;let totalBytes=0;
 for(const item of manifest.files){
  if(!item||typeof item.file!=='string'||(!required.includes(item.file)&&!objectPattern.test(item.file))||seen.has(item.file)||!Number.isSafeInteger(item.bytes)||item.bytes<0||typeof item.sha256!=='string'||!/^[a-f0-9]{64}$/i.test(item.sha256))throw Error('Invalid or duplicate manifest entry');
  seen.add(item.file);if(objectPattern.test(item.file))objectCount++;
  const {path,st}=await checkedFile(item.file);
  if(st.size!==item.bytes||(item.file==='database.dump'&&st.size===0))throw Error('Size mismatch: '+item.file);
  const hash=createHash('sha256');for await(const chunk of createReadStream(path))hash.update(chunk);
  if(hash.digest('hex')!==item.sha256.toLowerCase())throw Error('Checksum mismatch: '+item.file);
  totalBytes+=st.size;
 }
 if(required.some(f=>!seen.has(f))||manifest.s3?.objectCount!==objectCount||(objectCount>0&&!manifest.s3?.bucket))throw Error('Missing required file or inconsistent S3 manifest');
 async function walk(dir,prefix=''){for(const entry of await readdir(dir,{withFileTypes:true})){const name=prefix+entry.name;if(entry.isSymbolicLink())throw Error('Unexpected symbolic link: '+name);if(entry.isDirectory()){if(!name.startsWith('s3-objects')||!(name==='s3-objects'||[...seen].some(f=>f.startsWith(name+'/'))))throw Error('Unexpected directory: '+name);await walk(join(dir,entry.name),name+'/');}else if(!entry.isFile()||(!seen.has(name)&&name!=='manifest.json'))throw Error('Unlisted file: '+name);}}
 await walk(root);
 return {fileCount:seen.size,objectCount,totalBytes};
}
