export type Camera={x:number;y:number;w:number;h:number};
export const defaultCamera=():Camera=>({x:0,y:0,w:1100,h:740});
export const MIN_WIDTH=100,MAX_WIDTH=20000;
export function zoomCamera(c:Camera,factor:number,anchor={x:c.x+c.w/2,y:c.y+c.h/2}):Camera {if(!Number.isFinite(factor)||factor<=0)return c;const w=Math.max(MIN_WIDTH,Math.min(MAX_WIDTH,c.w*factor)),scale=w/c.w;return {x:anchor.x+(c.x-anchor.x)*scale,y:anchor.y+(c.y-anchor.y)*scale,w,h:c.h*scale};}
export function panCamera(c:Camera,dx:number,dy:number,unitsPerPixel:number):Camera{return {...c,x:c.x-dx*unitsPerPixel,y:c.y-dy*unitsPerPixel};}
export function fitCamera(c:Camera):Camera{const ratio=1100/740,w=Math.max(c.w,c.h*ratio),h=w/ratio;return {x:c.x+(c.w-w)/2,y:c.y+(c.h-h)/2,w,h};}
