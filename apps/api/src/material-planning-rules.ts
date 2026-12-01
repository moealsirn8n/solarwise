// Quantity calculations use exact six-decimal ledger units. Null means no approved target.
const scale=1000000n;
function units(value:string|number):bigint {const s=String(value);if(!/^\d+(?:\.\d{1,6})?$/.test(s))throw Error('Invalid planning quantity');const [a,b='']=s.split('.');return BigInt(a)*scale+BigInt(b.padEnd(6,'0'));}
function format(n:bigint):string {return `${n/scale}.${String(n%scale).padStart(6,'0')}`;}
const positive=(n:bigint)=>n>0n?n:0n;
export function planningGaps(required:string|number|null,installed:string|number,siteStock:string|number,reserved:string|number,openOrders:string|number){
 if(required===null)return {remainingToInstall:null,siteShortage:null,uncoveredShortage:null,afterOpenOrders:null};
 const remaining=positive(units(required)-units(installed)),site=positive(remaining-units(siteStock)),uncovered=positive(site-units(reserved));
 return {remainingToInstall:format(remaining),siteShortage:format(site),uncoveredShortage:format(uncovered),afterOpenOrders:format(positive(uncovered-units(openOrders)))};
}
