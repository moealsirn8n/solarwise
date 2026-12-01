// Both editors persist one row per string and frozen specifications per equipment group.
type Spec = {
  vocV?:number; vmpV?:number; impA?:number; iscA?:number;
  vocTempCoeffPct?:number; vmpTempCoeffPct?:number;
  maxDcVoltageV?:number; mpptMinVoltageV?:number; mpptMaxVoltageV?:number;
  pvInputsPerMppt?:number[]; mpptMaxInputCurrentA?:number[]; mpptMaxShortCircuitCurrentA?:number[];
};
export type ApprovalEquipment = {label:string; spec_snapshot:Spec; equipment_id:string};
export type ApprovalString = {inverter_label:string; module_label:string; mppt_no:number; string_no:number; module_count:number};
type Climate = {coldC:number; hotC:number};
const positive = (n:unknown):n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

function corrected(voltage:unknown, coefficient:unknown, count:number, temperature:number) {
  if (!positive(voltage) || typeof coefficient !== 'number' || !Number.isFinite(coefficient) || coefficient < -2 || coefficient > 0) return null;
  const result = count * voltage * (1 + coefficient * (temperature - 25) / 100);
  return positive(result) ? result : null;
}

export function approvalChecks(equipment:ApprovalEquipment[], strings:ApprovalString[], climate?:Climate) {
  const models = new Map(equipment.map(e => [e.label, e]));
  const findings = new Set<string>();
  const trackers = new Map<string, {imp:number; isc:number; spec:Spec; index:number; model:string; length:number}>();
  const thermal = [];
  for (const string of strings) {
    const module = models.get(string.module_label);
    const inverter = models.get(string.inverter_label);
    if (!module || !inverter) {
      findings.add('String references missing equipment');
      continue;
    }
    const pv = module.spec_snapshot, spec = inverter.spec_snapshot;
    const index = string.mppt_no - 1;
    const key = string.inverter_label + ' / MPPT ' + string.mppt_no;
    const name = key + ' / string ' + string.string_no;
    const group = trackers.get(key) ?? {imp:0, isc:0, spec, index, model:module.equipment_id, length:string.module_count};
    if (group.model !== module.equipment_id || group.length !== string.module_count) findings.add(key + ': unequal parallel strings require review');
    if (!positive(spec.pvInputsPerMppt?.[index])) findings.add(key + ': physical input count missing');
    for (const [field,total] of [['impA','imp'],['iscA','isc']] as const) {
      if (positive(pv[field])) group[total] += Math.round(pv[field] * 1_000_000);
      else findings.add(name + ': missing module ' + field);
    }
    trackers.set(key, group);
    if (!positive(spec.maxDcVoltageV) || !positive(pv.vocV)) findings.add(name + ': missing DC voltage rating');
    if (!positive(spec.mpptMinVoltageV) || !positive(spec.mpptMaxVoltageV) || spec.mpptMaxVoltageV < spec.mpptMinVoltageV || !positive(pv.vmpV)) {
      findings.add(name + ': missing or invalid operating voltage range');
    } else {
      const vmp = pv.vmpV * string.module_count;
      if (vmp < spec.mpptMinVoltageV || vmp > spec.mpptMaxVoltageV) findings.add(name + ': STC Vmp outside MPPT voltage range');
    }
    if (!climate) continue;
    const coldVoc = corrected(pv.vocV, pv.vocTempCoeffPct, string.module_count, climate.coldC);
    const coldVmp = corrected(pv.vmpV, pv.vmpTempCoeffPct, string.module_count, climate.coldC);
    const hotVmp = corrected(pv.vmpV, pv.vmpTempCoeffPct, string.module_count, climate.hotC);
    thermal.push({name,coldVoc,coldVmp,hotVmp});
    if (coldVoc === null || coldVmp === null || hotVmp === null) findings.add(name + ': incomplete temperature coefficients or invalid corrected voltage');
    if (coldVoc !== null && positive(spec.maxDcVoltageV) && coldVoc > spec.maxDcVoltageV) findings.add(name + ': cold Voc exceeds maximum DC voltage');
    if (coldVmp !== null && positive(spec.mpptMaxVoltageV) && coldVmp > spec.mpptMaxVoltageV) findings.add(name + ': cold Vmp exceeds maximum MPPT voltage');
    if (hotVmp !== null && positive(spec.mpptMinVoltageV) && hotVmp < spec.mpptMinVoltageV) findings.add(name + ': hot Vmp below minimum MPPT voltage');
  }
  for (const [key,group] of trackers) {
    for (const [total,field] of [['imp','mpptMaxInputCurrentA'],['isc','mpptMaxShortCircuitCurrentA']] as const) {
      const limit = group.spec[field]?.[group.index];
      if (!positive(limit)) findings.add(key + ': missing ' + total.toUpperCase() + ' current limit');
      else if (group[total] > Math.round(limit * 1_000_000)) findings.add(key + ': combined ' + total.toUpperCase() + ' exceeds MPPT limit');
    }
  }
  return {findings:[...findings],thermal};
}
