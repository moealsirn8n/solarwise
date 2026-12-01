export const referencePrefixPattern=/^[A-Z0-9][A-Z0-9-]{0,23}$/;
export function defaultReferencePrefix(slug:string){return slug.toUpperCase().slice(0,24).replace(/-+$/,'');}
export function nextProjectReference(prefix:string,width:number,highest:string){
 if(!referencePrefixPattern.test(prefix)||!Number.isInteger(width)||width<3||width>8||!/^\d+$/.test(highest))throw Error('Invalid reference settings');
 const result=prefix+'-'+(BigInt(highest)+1n).toString().padStart(width,'0');
 if(result.length>200)throw Error('Reference sequence exhausted');
 return result;
}
