export type SelectOption=[string,string];
/** Search only loaded options; keep the selected option visible even when it does not match. */
export function filterOptions(options:SelectOption[],query:string,selected:string):SelectOption[]{
 const terms=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 return options.filter(([id,label])=>id===selected||terms.every(term=>label.toLocaleLowerCase().includes(term)));
}
export function mayDismiss(busy:boolean,dirty:boolean,confirmDiscard:()=>boolean):boolean{
 return !busy&&(!dirty||confirmDiscard());
}
