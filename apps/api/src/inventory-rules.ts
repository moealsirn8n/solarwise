export type Scope={scope:string,project_id:string|null};
export function validDirection(kind:string,p:string|null,from:Scope|null,to:Scope|null):boolean{
 const shared=(l:Scope|null)=>l?.scope==='COMPANY'&&l.project_id===null;
 const own=(l:Scope|null)=>!!p&&l?.scope==='PROJECT'&&l.project_id===p;
 switch(kind){
 case 'RECEIPT':return !from&&(shared(to)||own(to));
 case 'ISSUE':return shared(from)&&own(to);
 case 'RETURN':return own(from)&&shared(to);
 case 'INSTALL':return own(from)&&!to;
 case 'TRANSFER':return p?own(from)&&own(to):shared(from)&&shared(to);
 case 'ADJUST_IN':return !p&&!from&&shared(to);
 case 'ADJUST_OUT':return !p&&shared(from)&&!to;
 default:return false;
 }
}
// Fixed six-place decimal quantities, no implicit rounding or scientific notation.
export function quantityUnits(s:string):bigint{if(!/^\d{1,12}(?:\.\d{1,6})?$/.test(s))throw Error('Use a positive decimal with up to six places');const [whole,fraction='']=s.split('.');const n=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,'0'));if(n<=0n)throw Error('Quantity must be positive');return n;}
export function subtractQty(a:string,b:string):string{const n=quantityUnits(a)-quantityUnits(b);if(n<0n)throw Error('Quantity exceeds balance');return `${n/1000000n}.${String(n%1000000n).padStart(6,'0')}`;}

// No storage equipment in the standard ON_GRID product configuration.
export function batteryAllowed(systemType:string,category:string):boolean{return systemType!=='ON_GRID'||category!=='BATTERY';}
export function requestFits(requested:string,already:string,next:string):boolean{return quantityUnits(next)+(Number(already)===0?0n:quantityUnits(already))<=quantityUnits(requested);}
