/** Site coordinates and Google Maps links. Never fetch or resolve user-supplied URLs. */
export type GeoPoint={lat:number;lng:number};
export function geoPoint(lat:unknown,lng:unknown):GeoPoint|null{
 if(!['string','number'].includes(typeof lat)||!['string','number'].includes(typeof lng)||String(lat).trim()===''||String(lng).trim()==='')return null;
 const a=Number(lat),b=Number(lng);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?{lat:a,lng:b}:null;
}
export function googleMapUrl(value:unknown):string|null{
 if(typeof value!=='string'||!value.trim()||value.length>2048)return null;
 try{const u=new URL(value.trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 const host=u.hostname.toLowerCase(),path=u.pathname;
 if(host==='maps.app.goo.gl'&&/^\/[A-Za-z0-9_-]+\/?$/.test(path))return u.href;
 if(host==='goo.gl'&&/^\/maps\/[A-Za-z0-9_-]+\/?$/.test(path))return u.href;
 if(['google.com','www.google.com','google.ae','www.google.ae','google.co.uk','www.google.co.uk'].includes(host)&&/^\/maps(?:\/|$)/.test(path))return u.href;
 if(['maps.google.com','maps.google.ae','maps.google.co.uk'].includes(host)&&(path==='/'||/^\/maps(?:\/|$)/.test(path)))return u.href;
 }catch{}return null;
}
