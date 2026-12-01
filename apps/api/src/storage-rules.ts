import {createHash} from 'node:crypto';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function objectKey(company:string,project:string,file:string){if(![company,project,file].every(v=>uuid.test(v)))throw Error('Invalid storage scope');return `${company}/${project}/${file}`;}
export function assertIntegrity(bytes:Buffer,size:number,sha:string){if(bytes.length!==size||createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('File integrity check failed');return bytes;}
export function storageConfig(env:NodeJS.ProcessEnv){
 const backend=env.FILE_STORAGE_BACKEND||'LOCAL',scan=env.UPLOAD_SCAN_MODE||'OFF';
 if(!['LOCAL','S3'].includes(backend)||!['OFF','REQUIRED'].includes(scan))throw Error('Invalid storage or scan mode');
 if(env.NODE_ENV==='production'&&scan!=='REQUIRED')throw Error('Production uploads require malware scanning');
 const port=Number(env.CLAMD_PORT||3310);if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid scanner port');
 if(backend==='S3'&&!env.S3_BUCKET)throw Error('S3_BUCKET required');
 const endpoint=env.S3_ENDPOINT?new URL(env.S3_ENDPOINT):undefined;
 if(endpoint&&(endpoint.username||endpoint.password||endpoint.search||endpoint.hash||!['http:','https:'].includes(endpoint.protocol)))throw Error('Invalid S3 endpoint');
 if(endpoint?.protocol==='http:'&&(env.NODE_ENV==='production'||!['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname)))throw Error('S3 endpoint must use TLS (except loopback development)');
 return {backend:backend as 'LOCAL'|'S3',scan,port,host:env.CLAMD_HOST||'127.0.0.1',bucket:env.S3_BUCKET,endpoint:endpoint?.toString(),region:env.S3_REGION||'us-east-1',forcePathStyle:env.S3_FORCE_PATH_STYLE==='true'};
}
export function clamResult(reply:string){return /^stream: OK\u0000?$/.test(reply);}
