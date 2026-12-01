/** Pure presentation helpers. Server filtering and access decisions remain on the API. */
export const dashboardFilterLabels: Record<string,string> = {
 progressMin:'Min verified progress %',progressMax:'Max verified progress %',search:'Project',client:'Client',stage:'Current stage',status:'Status',application:'Application',systemType:'System',area:'Area',location:'Location',inverterManufacturer:'Inverter manufacturer',inverterModel:'Inverter model',inverterType:'Inverter type',inverterKw:'Inverter kW',panelManufacturer:'Panel manufacturer',panelModel:'Panel model',panelW:'Panel wattage',dcMin:'Min DC kWp',dcMax:'Max DC kWp',acMin:'Min AC kW',acMax:'Max AC kW'
};
export function projectProgress(value:unknown):number|null {
 if(value===null||value===undefined||value===''||typeof value==='boolean')return null;
 if(typeof value!=='number'&&typeof value!=='string')return null;
 const n=Number(value);return Number.isFinite(n)&&n>=0&&n<=100?n:null;
}
export function projectViewPreference(value:unknown):'table'|'cards'{return value==='cards'?'cards':'table';}
