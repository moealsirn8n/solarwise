// Explicit TLS modes: NONE only for local Mailpit, STARTTLS or TLS for external providers.
export function smtpOptions(env:NodeJS.ProcessEnv){
 const host=env.SMTP_HOST||'127.0.0.1',mode=env.SMTP_SECURITY||'NONE',local=['127.0.0.1','localhost','::1'].includes(host);
 if(!['NONE','STARTTLS','TLS'].includes(mode))throw Error('Invalid SMTP_SECURITY');
 if(mode==='NONE'&&(!local||env.SMTP_USER||env.SMTP_PASSWORD))throw Error('Plain SMTP is only allowed for unauthenticated loopback development');
 if(Boolean(env.SMTP_USER)!==Boolean(env.SMTP_PASSWORD))throw Error('Both SMTP_USER and SMTP_PASSWORD are required');
 const port=Number(env.SMTP_PORT||(mode==='TLS'?465:mode==='STARTTLS'?587:1025));if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid SMTP port');
 return {host,port,secure:mode==='TLS',requireTLS:mode==='STARTTLS',...(mode!=='NONE'?{tls:{minVersion:'TLSv1.2' as const,rejectUnauthorized:true}}:{}),...(env.SMTP_USER?{auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD!}}:{}),connectionTimeout:5000,greetingTimeout:5000,socketTimeout:5000};
}
