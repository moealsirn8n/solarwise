import {config} from 'dotenv';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {Pool,PoolClient} from 'pg';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {BadRequestException,ConflictException,ForbiddenException,NotFoundException,PreconditionFailedException,HttpException} from '@nestjs/common';
import {z} from 'zod';
config({path:existsSync(resolve(process.cwd(),'.env'))?resolve(process.cwd(),'.env'):resolve(process.cwd(),'../../.env')});
if(!process.env.DATABASE_URL||!process.env.AUTH_DATABASE_URL||!process.env.APP_ORIGIN)throw new Error('Missing environment configuration');
if(process.env.COOKIE_SECURE==='false'&&!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(process.env.APP_ORIGIN))throw new Error('Insecure cookies only allowed on loopback');
export const runtime=new Pool({connectionString:process.env.DATABASE_URL,max:10});
export const auth=new Pool({connectionString:process.env.AUTH_DATABASE_URL,max:5});
export async function tx<T>(pool:Pool,fn:(c:PoolClient)=>Promise<T>):Promise<T>{const c=await pool.connect();try{await c.query('BEGIN');const v=await fn(c);await c.query('COMMIT');return v;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
export async function lockCompany(c:PoolClient,id:string){await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);}
export const token=()=>randomBytes(32).toString('hex');
export const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
export function safeEqual(a:any,b:any){return typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));}
export const uuid=z.string().uuid();
export const text=z.string().trim().min(1).max(200);
export const email=z.string().trim().email().max(254).transform(s=>s.toLowerCase());
export const password=z.string().min(6,'Password must contain at least 6 characters').max(128,'Password must contain at most 128 characters');
export const timezone=z.string().max(80).refine(s=>{try{new Intl.DateTimeFormat('en',{timeZone:s});return true;}catch{return false;}});
export const currency=z.string().regex(/^[A-Z]{3}$/);
export function parse<S extends z.ZodType>(schema:S,v:unknown):z.output<S>{const r=z.safeParse(schema,v);if(!r.success)throw new BadRequestException({message:'Invalid request',fields:r.error.issues.map(i=>i.path.join('.')),fieldErrors:r.error.issues.map(i=>({field:i.path.join('.'),message:i.message}))});return r.data;}
export function one(rows:any[]){if(!rows.length)throw new NotFoundException('Resource not found');return rows[0];}
export function etag(req:any,row:any){if(!req.headers['if-match'])throw new HttpException('If-Match required',428);if(req.headers['if-match']!==`"${row.row_version}"`)throw new PreconditionFailedException('Missing or stale If-Match');}
export function permitted(ok:boolean){if(!ok)throw new ForbiddenException('Permission denied');}
export async function audit(c:PoolClient,actor:any,action:string,entity:string,id:string,before:any,after:any,reason?:string,requestId?:string){await c.query('INSERT INTO audit_logs(company_id,actor_id,action,entity_type,entity_id,before_data,after_data,reason,request_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[actor.company_id,actor.id,action,entity,id,before==null?null:JSON.stringify(before),after==null?null:JSON.stringify(after),reason??null,requestId??null]);}
export function conflict(message:string):never{throw new ConflictException(message);}
export const stable=(v:any):string=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?`[${v.map(stable).join(',')}]`:`{${Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')}}`;
