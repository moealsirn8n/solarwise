import {z} from 'zod';
import {BadRequestException} from '@nestjs/common';
const code=z.string().regex(/^[A-Z][A-Z0-9_]{0,49}$/);
const title=z.string().trim().min(1).max(200);
const common={code,title,weight:z.number().positive().max(10000).default(1),mandatory:z.boolean().default(true)};
export const graphSchema=z.object({stages:z.array(z.object({...common,dependsOn:z.array(code).max(50).default([])}).strict()).min(1).max(50),tasks:z.array(z.object({...common,stage:code,category:title.default('GENERAL'),requiresVerification:z.literal(true).default(true),dependsOn:z.array(code).max(100).default([])}).strict()).max(300).default([])}).strict();
export type Graph=z.infer<typeof graphSchema>;
export function validateGraph(g:Graph){
 function dag(items:{code:string;dependsOn:string[]}[]){const m=new Map(items.map(x=>[x.code,x.dependsOn]));if(m.size!==items.length)throw new BadRequestException('Duplicate workflow code');const done=new Set<string>(),active=new Set<string>();function visit(k:string){if(active.has(k))throw new BadRequestException('Cyclic workflow dependency');if(done.has(k))return;const deps=m.get(k);if(!deps)throw new BadRequestException('Unknown workflow dependency');if(new Set(deps).size!==deps.length)throw new BadRequestException('Duplicate dependency');active.add(k);deps.forEach(visit);active.delete(k);done.add(k);}items.forEach(x=>visit(x.code));}
 dag(g.stages);dag(g.tasks);
 const stages=new Map(g.stages.map(s=>[s.code,s]));const tasks=new Map(g.tasks.map(t=>[t.code,t]));
 function precedes(current:string,previous:string,seen=new Set<string>()):boolean{if(seen.has(current))return false;seen.add(current);return stages.get(current)!.dependsOn.some(d=>d===previous||precedes(d,previous,seen));}
 for(const t of g.tasks){if(!stages.has(t.stage))throw new BadRequestException('Unknown task stage');for(const d of t.dependsOn){const p=tasks.get(d)!;if(p.stage!==t.stage&&!precedes(t.stage,p.stage))throw new BadRequestException('Cross-stage task dependency must follow the stage graph');}}
 return g;
}
const defaultStages=[['REGISTER','Project Registration'],['INSPECT','Site Inspection'],['DESIGN','Engineering & Design'],['APPROVALS','Approvals & Documentation'],['MATERIALS','Material Preparation'],['INSTALL','Installation Execution'],['TEST','Testing & Commissioning'],['HANDOVER','Handover & Closure']];
export const defaultGraph:Graph=graphSchema.parse({stages:defaultStages.map(([code,title],i)=>({code,title,dependsOn:i?[defaultStages[i-1][0]]:[]})),tasks:defaultStages.map(([code,title])=>({code:code+"_CHECK",title:title+" — verify required work",stage:code}))});
export const isDone=(s:string)=>s==='COMPLETED'||s==='NOT_APPLICABLE';
