export type Measurement={result:'PASS'|'FAIL'|'NOT_APPLICABLE',numericValue?:number,textValue?:string,booleanValue?:boolean,criteria?:string,remarks?:string,instrument?:string};
export function measurementError(kind:string,required:boolean,m:Measurement):string|null{
 const count=[m.numericValue,m.textValue,m.booleanValue].filter(v=>v!==undefined).length;
 if(m.result==='NOT_APPLICABLE')return required?'Required tests cannot be marked not applicable':count||!m.remarks?.trim()?'Explain non-applicability without a measurement':null;
 if(count!==1||kind==='NUMERIC'&&(!Number.isFinite(m.numericValue)||!m.instrument?.trim())||kind==='TEXT'&&!m.textValue?.trim()||kind==='BOOLEAN'&&typeof m.booleanValue!=='boolean')return 'Provide the expected measurement type and instrument for numeric tests';
 if(!m.criteria?.trim())return 'Record project-specific acceptance criteria; no default limits are assumed';
 return null;
}
export function packageReady(rows:{required:boolean,result:string|null}[]){return rows.length>0&&rows.some(r=>r.required)&&rows.every(r=>r.required?r.result==='PASS':r.result===null||r.result==='PASS'||r.result==='NOT_APPLICABLE');}
export function handoverReady(rows:{required:boolean,status:string}[]){return rows.length>0&&rows.some(r=>r.required)&&rows.every(r=>r.required?r.status==='VERIFIED':['VERIFIED','NOT_APPLICABLE','PENDING'].includes(r.status));}
