// Avoid surfacing proxy HTML, raw response bodies or low-level JSON errors.
export async function decodeApiResponse(response:Response):Promise<any> {
 if(response.status===204&&response.ok)return undefined;
 const type=response.headers.get('content-type')??'';
 if(!type.toLowerCase().includes('application/json'))throw new Error(response.ok?'Unexpected server response. Please refresh and try again.':`Request failed (${response.status}). Please try again.`);
 let payload:any;
 try{payload=await response.json();}catch{throw new Error('Invalid server response. Please refresh and try again.');}
 if(!response.ok){const error=new Error(typeof payload?.error?.message==='string'?payload.error.message:`Request failed (${response.status}).`);const fields=Array.isArray(payload?.error?.fieldErrors)?payload.error.fieldErrors.filter((f:any)=>typeof f?.field==='string'&&typeof f?.message==='string'):[];throw Object.assign(error,{fieldErrors:fields,status:response.status});}
 if(!payload||typeof payload!=='object')throw new Error('Invalid server response.');
 return payload;
}
