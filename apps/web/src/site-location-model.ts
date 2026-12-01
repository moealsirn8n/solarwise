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
export function pointFromGoogleLink(value:unknown):GeoPoint|null{
 const valid=googleMapUrl(value);if(!valid)return null;const u=new URL(valid);
 for(const key of ['query','q']){const v=u.searchParams.get(key);const m=v?.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);if(m)return geoPoint(m[1],m[2]);}
 // Explicit place coordinates, not the @lat,lng map viewport, which may not be the selected site.
 const matches=[...u.pathname.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
 return matches.length===1?geoPoint(matches[0][1],matches[0][2]):null;
}
export function googleDirections(p:GeoPoint){return 'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(`${p.lat},${p.lng}`);}
export function googleSearch(p:GeoPoint){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(`${p.lat},${p.lng}`);}
export const MERCATOR_LIMIT=85.05112878;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function projectPoint(p:GeoPoint,z:number){const world=256*2**z,rad=clamp(p.lat,-MERCATOR_LIMIT,MERCATOR_LIMIT)*Math.PI/180;return {x:(p.lng+180)/360*world,y:(1-Math.asinh(Math.tan(rad))/Math.PI)/2*world};}
export function unprojectPoint(x:number,y:number,z:number):GeoPoint{const world=256*2**z;return {lat:clamp(Math.atan(Math.sinh(Math.PI*(1-2*clamp(y,0,world)/world)))*180/Math.PI,-MERCATOR_LIMIT,MERCATOR_LIMIT),lng:((x/world*360)%360+360)%360-180};}
export function wrappedDelta(x:number,center:number,world:number){return ((x-center+world/2)%world+world)%world-world/2;}
export function fitPoints(points:GeoPoint[],width:number,height:number){if(!points.length)return {center:{lat:24.5,lng:54.5},zoom:7};if(points.length===1)return {center:points[0],zoom:16};const world=256,ps=points.map(p=>projectPoint(p,0));const xs=ps.map(p=>((p.x%world)+world)%world).sort((a,b)=>a-b);let gap=-1,start=xs[0];for(let i=0;i<xs.length;i++){const next=i+1<xs.length?xs[i+1]:xs[0]+world;if(next-xs[i]>gap){gap=next-xs[i];start=next%world;}}const spanX=world-gap,ys=ps.map(p=>p.y),minY=Math.min(...ys),maxY=Math.max(...ys);const zoom=clamp(Math.floor(Math.log2(Math.min(Math.max(80,width-90)/Math.max(spanX,.00001),Math.max(80,height-90)/Math.max(maxY-minY,.00001)))),1,17);return {center:unprojectPoint(start+spanX/2,(minY+maxY)/2,0),zoom};}
export function viewportTiles(center:GeoPoint,z:number,width:number,height:number){const c=projectPoint(center,z),n=2**z,ox=c.x-width/2,oy=c.y-height/2;const list:{x:number;y:number;left:number;top:number;key:string}[]=[];for(let y=Math.max(0,Math.floor(oy/256));y<=Math.min(n-1,Math.floor((oy+height-1)/256));y++){for(let x=Math.floor(ox/256);x<=Math.floor((ox+width-1)/256);x++){list.push({x:(x%n+n)%n,y,left:x*256-ox,top:y*256-oy,key:`${z}/${x}/${y}`});}}return list;}
