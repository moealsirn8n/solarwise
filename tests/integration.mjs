// Run only against a disposable development database and live local API.
import assert from 'node:assert/strict';import {randomUUID,randomBytes,createHash} from 'node:crypto';import pg from 'pg';import dotenv from 'dotenv';
dotenv.config();if(process.env.SOLARWISE_TEST_DISPOSABLE!=='1')throw new Error('Set SOLARWISE_TEST_DISPOSABLE=1 only for an isolated disposable local database.');for(const k of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(process.env[k]??'');if(!['localhost','127.0.0.1'].includes(u.hostname)||u.pathname!=='/solarwise')throw new Error('Local solarwise test database required: '+k);}const base='http://127.0.0.1:3000/api/v1';const origin=process.env.APP_ORIGIN;const suffix=randomUUID().slice(0,8);const actors={};
async function call(actor,path,method='GET',body,options={}){const a=actors[actor]??={};const headers={Origin:origin,...(a.cookie?{Cookie:a.cookie}:{}),...(method!=='GET'?{'Content-Type':'application/json','X-CSRF-Token':a.csrf??'','Idempotency-Key':randomUUID()}:{}),...options};const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined});const cookie=r.headers.get('set-cookie');if(cookie)a.cookie=cookie.split(';')[0];const content=r.status===204?null:await r.json();if(content?.data?.csrfToken)a.csrf=content.data.csrfToken;return {status:r.status,data:content?.data,error:content?.error,page:content?.page};}
const reg=n=>({email:`${n}-${suffix}@example.test`,password:'SolarWise-long-password-1',displayName:n,companyName:'Test '+n,slug:`test-${n.toLowerCase()}-${suffix}`,timezone:'Asia/Dubai',currency:'AED'});
let a=await call('a','/auth/register','POST',reg('A'));assert.equal(a.status,201,JSON.stringify(a.error));let b=await call('b','/auth/register','POST',reg('B'));assert.equal(b.status,201,JSON.stringify(b.error));const ca=a.data.activeCompanyId,cb=b.data.activeCompanyId;assert.notEqual(ca,cb);assert.equal((await call('a','/company')).data.id,ca);assert.equal((await call('b','/company')).data.id,cb);
const ar=await call('a','/company/roles');const br=await call('b','/company/roles');assert.equal(ar.status,200);assert.equal(br.status,200);assert.equal((await call('a','/company/roles/'+br.data[0].id)).status,404);assert.equal((await call('a','/auth/select-company','POST',{companyId:cb})).status,403);
const company=(await call('a','/company')).data;let r=await call('a','/company','PATCH',{name:'Updated A'},{'If-Match':`"${company.rowVersion}"`,'X-CSRF-Token':'bad'});assert.equal(r.status,403);r=await call('a','/company','PATCH',{name:'Updated A'},{'If-Match':`"${company.rowVersion}"`});assert.equal(r.status,200);assert.equal((await call('a','/company','PATCH',{name:'Stale'},{'If-Match':`"${company.rowVersion}"`})).status,412);assert.equal((await call('a','/company','PATCH',{companyId:cb},{'If-Match':`"${r.data.rowVersion}"`})).status,400);
const key=randomUUID(),roleBody={name:'Integration test role',permissionCodes:['company.read']};r=await call('a','/company/roles','POST',roleBody,{'Idempotency-Key':key});assert.equal(r.status,201);const again=await call('a','/company/roles','POST',roleBody,{'Idempotency-Key':key});assert.equal(again.data.id,r.data.id);assert.equal((await call('a','/company/roles','POST',{...roleBody,name:'Changed'},{'Idempotency-Key':key})).status,409);
const own=ar.data.find(x=>x.isOwner);assert.equal((await call('a','/company/roles/'+own.id,'PATCH',{name:'Not Owner'},{'If-Match':`"${own.rowVersion}"`})).status,403);
const cursor=(await call('a','/company/roles?limit=1')).page.nextCursor;assert.ok(cursor);assert.equal((await call('b','/company/roles?limit=1&cursor='+encodeURIComponent(cursor))).status,400);
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});const conn=await pool.connect();try{assert.equal((await conn.query('SELECT id FROM solarwise.companies')).rowCount,0);await conn.query('BEGIN');await conn.query("SELECT set_config('app.company_id',$1,true)",[ca]);assert.equal((await conn.query('SELECT id FROM solarwise.companies')).rows[0].id,ca);assert.equal((await conn.query('SELECT id FROM solarwise.companies WHERE id=$1',[cb])).rowCount,0);await conn.query('COMMIT');assert.equal((await conn.query('SELECT id FROM solarwise.companies')).rowCount,0);await assert.rejects(conn.query('SELECT email_normalized FROM solarwise.users'),e=>e.code==='42501');}finally{conn.release();await pool.end();}
// Test invitation acceptance with known-token fixtures created under the restricted tenant role.
// SMTP delivery itself is tested manually via Mailpit; this avoids exposing tokens through the API.
const fixtures=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
async function fixture(company,owner,role,email,state='pending'){
 const token=randomBytes(32).toString('hex');const c=await fixtures.connect();
 try{await c.query('BEGIN');await c.query("SELECT set_config('app.company_id',$1,true)",[company]);
 const result=await c.query(`INSERT INTO solarwise.membership_invites(company_id,role_id,email_normalized,token_hash,expires_at,invited_by,revoked_at) VALUES($1,$2,$3,$4,CASE WHEN $6='expired' THEN now()-interval '1 hour' ELSE now()+interval '1 hour' END,$5,CASE WHEN $6='revoked' THEN now() ELSE NULL END) RETURNING id`,[company,role,email.trim().toLowerCase(),createHash('sha256').update(token).digest('hex'),owner,state]);
 await c.query('COMMIT');return {token,id:result.rows[0].id};}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
try{
 const ownerA=a.data.memberships.find(m=>m.companyId===ca).id,ownerB=b.data.memberships.find(m=>m.companyId===cb).id;
 const supervisorA=ar.data.find(r=>r.name==='Site Supervisor').id,supervisorB=br.data.find(r=>r.name==='Site Supervisor').id;
 const userEmail=`crew-${suffix}@example.test`,pw='SolarWise-long-password-2';
 const data={displayName:'Crew',password:pw};
 for(const state of ['expired','revoked']){const inv=await fixture(ca,ownerA,supervisorA,userEmail,state);assert.equal((await call(state,'/auth/accept-invite','POST',{...data,token:inv.token})).status,403);}
 const pending=await fixture(ca,ownerA,supervisorA,userEmail);
 const results=await Promise.all(['race1','race2'].map(actor=>call(actor,'/auth/accept-invite','POST',{...data,token:pending.token})));
 assert.deepEqual(results.map(r=>r.status).sort((a,b)=>a-b),[200,403]);
 const crew=results.find(r=>r.status===200).data.memberId;
 assert.equal((await call('crew','/auth/login','POST',{email:userEmail,password:pw})).status,200);
 assert.equal((await call('crew','/company')).data.id,ca);
 const companyAgain=(await call('crew','/company')).data;
 assert.equal((await call('crew','/company','PATCH',{name:'Unauthorized'},{'If-Match':`"${companyAgain.rowVersion}"`})).status,403);
 const staff=(await call('a','/company/members/'+crew)).data;
 assert.equal((await call('a','/company/members/'+crew+'/suspend','POST',{reason:'Test suspension'},{'If-Match':`"${staff.rowVersion}"`})).status,200);
 assert.equal((await call('crew','/auth/me')).status,401);
 const second=await fixture(cb,ownerB,supervisorB,reg('A').email);
 assert.equal((await call('a','/auth/accept-invite','POST',{token:second.token})).status,200);
 assert.equal((await call('a','/auth/select-company','POST',{companyId:cb})).status,200);
 assert.equal((await call('a','/company')).data.id,cb);
 assert.equal((await call('a','/company','GET',undefined,{'X-SolarWise-Company':ca})).status,409);
 assert.equal((await call('a','/company','GET',undefined,{'X-SolarWise-Company':cb,'X-SolarWise-Member':ownerA})).status,409);
 assert.equal((await call('a','/auth/select-company','POST',{companyId:ca})).status,200);
 assert.equal((await call('a','/company')).data.id,ca);
}finally{await fixtures.end();}
assert.equal((await call('a','/auth/select-company','POST',{companyId:ca},{Origin:'http://untrusted.invalid'})).status,403);
const preRotate=actors.a.cookie;assert.equal((await call('a','/auth/select-company','POST',{companyId:ca})).status,200);const rotated=actors.a.cookie;actors.a.cookie=preRotate;assert.equal((await call('a','/auth/me')).status,401);actors.a.cookie=rotated;
const old=actors.a.cookie;assert.equal((await call('a','/auth/logout','POST',{})).status,204);actors.a.cookie=old;assert.equal((await call('a','/auth/me')).status,401);assert.equal((await call('a','/auth/login','POST',{email:reg('A').email,password:'bad-password'})).status,401);const loginAgain=await call('a','/auth/login','POST',{email:reg('A').email,password:reg('A').password});assert.equal(loginAgain.status,200);assert.equal(loginAgain.data.activeCompanyId,null);assert.equal((await call('a','/auth/select-company','POST',{companyId:ca})).status,200);assert.equal((await call('a','/company')).data.id,ca);console.log('Live foundation smoke checks passed. Test tenant records remain in disposable database.');
