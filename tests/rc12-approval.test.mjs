import test from 'node:test';
import assert from 'node:assert/strict';
import {approvalChecks} from '../apps/api/src/approval-checks.ts';

function fixture(){
  const panel={vocV:49,vmpV:41,impA:13,iscA:14,vocTempCoeffPct:-0.3,vmpTempCoeffPct:-0.4};
  const inverter={maxDcVoltageV:1100,mpptMinVoltageV:70,mpptMaxVoltageV:1000,pvInputsPerMppt:[2,1],mpptMaxInputCurrentA:[26,13],mpptMaxShortCircuitCurrentA:[28,14]};
  const equipment=[{label:'PV',equipment_id:'module',spec_snapshot:panel},{label:'INV',equipment_id:'inverter',spec_snapshot:inverter}];
  const strings=[1,2].map(string_no=>({module_label:'PV',inverter_label:'INV',mppt_no:1,string_no,module_count:20}));
  return {equipment,strings,panel,inverter};
}
test('Approval uses independent operating and short-circuit ratings for each physical tracker',()=>{
  const {equipment,strings,inverter}=fixture();
  strings.push({...strings[0],mppt_no:2,module_count:12});
  assert.deepEqual(approvalChecks(equipment,strings).findings,[]);
  inverter.mpptMaxInputCurrentA=[25,13];inverter.mpptMaxShortCircuitCurrentA=[];
  const findings=approvalChecks(equipment,strings).findings;
  assert.ok(findings.some(f=>f.includes('combined IMP')));
  assert.ok(findings.some(f=>f.includes('missing ISC')));
  inverter.mpptMaxInputCurrentA=[];inverter.mpptMaxShortCircuitCurrentA=[27,14];
  assert.ok(approvalChecks(equipment,strings).findings.some(f=>f.includes('combined ISC')));
  inverter.pvInputsPerMppt=[];
  assert.ok(approvalChecks(equipment,strings).findings.some(f=>f.includes('physical input count missing')));
});
test('Thermal reference case uses module temperatures, series length and percent per degree',()=>{
  const {equipment,strings,panel,inverter}=fixture();
  const climate={coldC:5,hotC:65};
  const result=approvalChecks(equipment,strings,climate);
  assert.deepEqual(result.findings,[]);
  const first=result.thermal[0];
  for(const [actual,expected] of [[first.coldVoc,1038.8],[first.coldVmp,885.6],[first.hotVmp,688.8]]) assert.ok(Math.abs(actual-expected)<1e-8);
  inverter.maxDcVoltageV=1000;inverter.mpptMaxVoltageV=880;inverter.mpptMinVoltageV=700;
  const findings=approvalChecks(equipment,strings,climate).findings.join();
  for(const issue of ['cold Voc exceeds','cold Vmp exceeds','hot Vmp below']) assert.ok(findings.includes(issue));
  delete panel.vocTempCoeffPct;
  assert.ok(approvalChecks(equipment,strings,climate).findings.some(f=>f.includes('incomplete temperature coefficients')));
});
