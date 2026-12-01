export type ReportStatus='DRAFT'|'RETURNED'|'SUBMITTED'|'REVIEWED'|'APPROVED';
export function reportTransition(state:string,action:string,reason?:string):ReportStatus|null {
 if(action==='submit'&&['DRAFT','RETURNED'].includes(state))return 'SUBMITTED';
 if(action==='review'&&state==='SUBMITTED')return 'REVIEWED';
 if(action==='approve'&&state==='REVIEWED')return 'APPROVED';
 if(action==='return'&&['SUBMITTED','REVIEWED'].includes(state)&&reason?.trim())return 'RETURNED';
 return null;
}
export const MAX_FILE_BYTES=8*1024*1024;
export function decodeFile(value:string,mime:string):Buffer {
 if(value.length>Math.ceil(MAX_FILE_BYTES/3)*4||value.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw new Error('Invalid or oversized file');
 const b=Buffer.from(value,'base64');if(!b.length||b.length>MAX_FILE_BYTES||b.toString('base64')!==value)throw new Error('Invalid or oversized file');
 const valid=mime==='application/pdf'?b.subarray(0,5).toString()==='%PDF-':mime==='image/png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):mime==='image/jpeg'?b.subarray(0,3).equals(Buffer.from([255,216,255])):false;
 if(!valid)throw new Error('Unsupported file or file signature mismatch');return b;
}
export function safeFileName(name:string){return name.replace(/[^a-zA-Z0-9._ -]/g,'_').replace(/^\.+/,'_').slice(0,160)||'file';}
