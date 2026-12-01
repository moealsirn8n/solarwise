// This validation is intentionally strict: never use company records or external services.
export function testWebPort(env){
 const port=Number(env.SOLARWISE_TEST_WEB_PORT??5173);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local test web port');
 return port;
}
export function assertDisposable(env){
 if(env.SOLARWISE_TEST_DISPOSABLE!=='1')throw Error('Set SOLARWISE_TEST_DISPOSABLE=1 only for disposable local data.');
 if(env.NODE_ENV==='production')throw Error('Never run release verification in production.');
 for(const key of ['DATABASE_URL','AUTH_DATABASE_URL']){const u=new URL(env[key]??'');if(!['localhost','127.0.0.1'].includes(u.hostname)||u.pathname!=='/solarwise')throw Error('Only local solarwise test database allowed.');}
 if(env.APP_ORIGIN!=='http://localhost:'+testWebPort(env))throw Error('Use the configured localhost test origin for verification.');
 if(env.COOKIE_SECURE!=='false')throw Error('Use local development cookies for verification.');
 if((env.FILE_STORAGE_BACKEND||'LOCAL')!=='LOCAL'||(env.UPLOAD_SCAN_MODE||'OFF')!=='OFF')throw Error('Live service verification is separate; core test suite uses local files without scanner.');
 if(!['localhost','127.0.0.1'].includes(env.SMTP_HOST||'127.0.0.1')||env.SMTP_USER||env.SMTP_PASSWORD||env.SCHEDULED_EMAIL_ENABLED==='true')throw Error('Use local unauthenticated Mailpit with email scheduling off.');
}
