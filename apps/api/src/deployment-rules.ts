// Validate before listening in production; development is deliberately unchanged.
export function validateDeployment(env:NodeJS.ProcessEnv){
 if(env.NODE_ENV!=='production')return;
 const origin=new URL(env.APP_ORIGIN??'');
 if(origin.protocol!=='https:'||origin.origin!==env.APP_ORIGIN||origin.username||origin.password||['localhost','127.0.0.1','[::1]'].includes(origin.hostname))throw Error('APP_ORIGIN must be the exact public HTTPS origin');
 if(env.COOKIE_SECURE!=='true')throw Error('COOKIE_SECURE=true required in production');
 if(!env.READINESS_TOKEN||env.READINESS_TOKEN.length<32||env.READINESS_TOKEN==='local-readiness-change-me')throw Error('A non-default readiness token of at least 32 characters is required');
 for(const key of ['DATABASE_URL','AUTH_DATABASE_URL']){
  const url=new URL(env[key]??'');
  const password=decodeURIComponent(url.password);
  if(!['postgres:','postgresql:'].includes(url.protocol)||password.length<16||/^local-.*-only$/.test(password))throw Error('Production database URLs require strong non-default role passwords');
 }
 if(env.DATABASE_URL===env.AUTH_DATABASE_URL)throw Error('Separate database roles required');
 const runtime=new URL(env.DATABASE_URL!),auth=new URL(env.AUTH_DATABASE_URL!);
 if(runtime.username===auth.username)throw Error('Separate database roles required');
}
