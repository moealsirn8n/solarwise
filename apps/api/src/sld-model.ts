import type {Layout,Point} from './designer-rules';
export const manualKinds=['isolator','breaker','fuse','spd','meter','board','grid','earth','note'] as const;
export type ManualKind=typeof manualKinds[number];
export type SldKind='string'|'combiner'|'routing'|'inverter'|ManualKind;
export type SldNode={id:string;kind:SldKind;label:string;detail:string;x:number;y:number;generated:boolean};
export type SldEdge={id:string;from:string;to:string;label:string;cableLabel?:string;generated:boolean;bends:Point[]};
export type SldGraph={nodes:SldNode[];edges:SldEdge[];title:string;company:string;drawingNo:string;preparedBy:string;notes:string;sourceFindingCount:number};
export type Snapshot={equipmentId:string;spec:Record<string,unknown>};
const clean=(v:unknown)=>typeof v==='string'?v:'';
const number=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:null;
const modelName=(s:Record<string,unknown>)=>[clean(s.manufacturer),clean(s.model)].filter(Boolean).join(' ');
const rating=(v:unknown,u:string)=>number(v)!==null?`${v} ${u}`:'Not recorded';
export const symbolNames:Record<SldKind,string>={string:'PV string',combiner:'DC combiner',routing:'Separate DC channel',inverter:'Inverter',isolator:'Isolator',breaker:'Circuit breaker',fuse:'Fuse',spd:'Surge protection',meter:'Meter',board:'Distribution board',grid:'Grid',earth:'Earthing',note:'Annotation'};
export function generateSld(layout:Layout,snapshots:Snapshot[],title:string):SldGraph{
 const specs=new Map(snapshots.map(s=>[s.equipmentId,s.spec])),panels=new Map(layout.panels.map(p=>[p.id,p]));
 const nodes:SldNode[]=[],edges:SldEdge[]=[];
 const add=(id:string,kind:SldKind,label:string,detail:string,x:number,y:number)=>nodes.push({id,kind,label,detail,x,y,generated:true});
 const connect=(id:string,from:string,to:string,label:string)=>edges.push({id,from,to,label,generated:true,bends:[]});
 // Combined boxes use one output; each separate routed string is its own isolated SLD channel.
 let cursor=100;
 const used=new Set<string>();
 const drawString=(s:Layout['strings'][number],y:number)=>{used.add(s.id);const ps=s.panelIds.map(id=>specs.get(panels.get(id)?.equipmentId??'')??{}),first=ps[0]??{};const powers=ps.map(p=>number(p.ratedPowerW)),voc=ps.map(p=>number(p.vocV));const total=(v:(number|null)[])=>v.length&&v.every(n=>n!==null)?v.reduce<number>((a,b)=>a+(b??0),0):null;const watts=total(powers),voltage=total(voc);add('s:'+s.id,'string',s.name,`${s.panelIds.length} modules ${modelName(first)}\n${watts===null?'DC power not recorded':(watts/1000).toFixed(3)+' kWp'} · ${voltage===null?'Voc not recorded':voltage.toFixed(2)+' V Voc (STC)'}${s.inverterId?'':' · UNCONNECTED'}`,40,y);};
 for(const inv of layout.inverters){const start=cursor;for(const box of (layout.combiners??[]).filter(b=>b.mode!=='routed'&&b.inverterId===inv.id)){const startBox=cursor;const ss=layout.strings.filter(s=>s.combinerId===box.id);for(const s of ss){drawString(s,cursor);connect('wire:'+s.id,'s:'+s.id,'c:'+box.id,`IN ${s.combinerInputNo??'?'} · DC`);cursor+=118;}if(!ss.length)cursor+=118;add('c:'+box.id,'combiner',box.name,`${ss.length}/${box.inputCount} strings · one output\n${rating(box.maxVoltageV,'V')} / ${rating(box.maxCurrentA,'A')} · Isc ${rating(box.maxShortCircuitA,'A')}`,410,(startBox+cursor-118)/2);connect('output:'+box.id,'c:'+box.id,'i:'+inv.id,`MPPT ${box.mpptNo} / PV ${box.inputNo}`);}
 for(const s of layout.strings.filter(s=>s.inverterId===inv.id&&layout.combiners?.some(b=>b.id===s.combinerId&&b.mode==='routed'))){const box=layout.combiners!.find(b=>b.id===s.combinerId)!,n=s.combinerInputNo??1,channel='r:'+s.id;drawString(s,cursor);add(channel,'routing',`${box.name.slice(0,100)} / CH ${n}`,`IN ${n} → OUT ${n} · isolated routing\n${rating(box.maxVoltageV,'V')} / ${rating(box.maxCurrentA,'A')} per circuit · Isc ${rating(box.maxShortCircuitA,'A')}`,410,cursor);connect('wire:'+s.id,'s:'+s.id,channel,`IN ${n} · DC`);connect('output:'+s.id,channel,'i:'+inv.id,`OUT ${n} · MPPT ${s.mpptNo} / PV ${s.inputNo}`);cursor+=118;}
 for(const s of layout.strings.filter(s=>s.inverterId===inv.id&&!s.combinerId)){drawString(s,cursor);connect('wire:'+s.id,'s:'+s.id,'i:'+inv.id,`MPPT ${s.mpptNo} / PV ${s.inputNo}`);cursor+=118;}if(cursor===start)cursor+=118;const spec=specs.get(inv.equipmentId)??{};add('i:'+inv.id,'inverter',inv.name,`${modelName(spec)}\n${rating(spec.ratedPowerKw,'kW')} · ${rating(spec.maxDcVoltageV,'V DC max')}`,790,(start+cursor-118)/2);cursor+=50;}
 for(const s of layout.strings.filter(s=>!used.has(s.id))){drawString(s,cursor);cursor+=118;}
 for(const box of (layout.combiners??[]).filter(b=>b.mode==='routed'&&!layout.strings.some(s=>s.combinerId===b.id))){add('c:'+box.id,'routing',box.name,`${box.inputCount} separate circuits · UNCONNECTED`,410,cursor);cursor+=118;}
 return {nodes,edges,title,company:layout.branding?.company??'',drawingNo:layout.branding?.drawingNo??'',preparedBy:layout.branding?.preparedBy??'',notes:'',sourceFindingCount:0};
}
export function validateSld(base:SldGraph,edited:SldGraph){
 if(base.sourceFindingCount!==edited.sourceFindingCount)throw Error('Source electrical findings cannot be modified in the SLD.');
 const byId=new Map(edited.nodes.map(n=>[n.id,n])),byEdge=new Map(edited.edges.map(e=>[e.id,e]));
 if(byId.size!==edited.nodes.length||byEdge.size!==edited.edges.length)throw Error('Duplicate diagram identity');
 if(edited.nodes.length>700||edited.edges.length>650)throw Error('Diagram size limit exceeded');
 for(const n of base.nodes){const e=byId.get(n.id);if(!e||!e.generated||e.kind!==n.kind||e.label!==n.label||e.detail!==n.detail)throw Error('Generated components must retain source specifications. Regenerate from the solar design instead.');}
 for(const e of base.edges){const v=byEdge.get(e.id);if(!v||!v.generated||v.from!==e.from||v.to!==e.to||v.label!==e.label)throw Error('Generated connections must retain source topology.');}
 const originalNodes=new Set(base.nodes.map(n=>n.id)),originalEdges=new Set(base.edges.map(e=>e.id));
 for(const n of edited.nodes){if(n.generated!==originalNodes.has(n.id)||(!n.generated&&(!n.id.startsWith('m:')||!manualKinds.includes(n.kind as ManualKind))))throw Error('Invalid custom component');if(![n.x,n.y].every(v=>Number.isFinite(v)&&v>=0&&v<=60000))throw Error('Invalid diagram position');}
 for(const e of edited.edges){if(e.generated!==originalEdges.has(e.id)||(!e.generated&&!e.id.startsWith('m:'))||!byId.has(e.from)||!byId.has(e.to)||e.from===e.to)throw Error('Invalid diagram connection');if(!e.generated&&(byId.get(e.from)?.kind==='string'||byId.get(e.from)?.kind==='combiner'||byId.get(e.from)?.kind==='routing'||byId.get(e.to)?.generated))throw Error('Manual connections cannot modify the generated DC topology.');if(e.bends.length>20||e.bends.some(p=>![p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=60000)))throw Error('Invalid connection route');}
}
export const NODE_W=250,NODE_H=88;
export function edgePoints(g:SldGraph,e:SldEdge):Point[]{const a=g.nodes.find(n=>n.id===e.from),b=g.nodes.find(n=>n.id===e.to);if(!a||!b)return [];const p={x:a.x+NODE_W,y:a.y+NODE_H/2},q={x:b.x,y:b.y+NODE_H/2};if(e.bends.length)return [p,...e.bends,q];const x=(p.x+q.x)/2;return [p,{x,y:p.y},{x,y:q.y},q];}
export function edgeLabelPoint(points:Point[]):Point|undefined {if(points.length<2)return points[0];return {x:(points[0].x+points[1].x)/2,y:(points[0].y+points[1].y)/2};}
export function diagramSize(g:SldGraph){return {width:Math.max(1200,...g.nodes.map(n=>n.x+NODE_W+40),...g.edges.flatMap(e=>e.bends.map(p=>p.x+40))),height:Math.max(440,...g.nodes.map(n=>n.y+NODE_H+45),...g.edges.flatMap(e=>e.bends.map(p=>p.y+45)))};}
export const xml=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
export function wrapLines(s:string,max=38){return s.split('\n').flatMap(line=>{const out:string[]=[];while(line.length>max){let at=line.lastIndexOf(' ',max);if(at<1)at=max;out.push(line.slice(0,at));line=line.slice(at).trimStart();}out.push(line);return out;});}
// Simplified, conceptual electrical symbols, not a standards certification.
export function symbolPath(kind:SldKind):string {switch(kind){case 'string':return 'M2 4 H25 V24 H2 Z M13.5 4 V24 M2 14 H25';case 'combiner':return 'M2 4 H25 V24 H2 Z M6 8 H18 V20 M6 14 H18 M6 20 H18 H25';case 'routing':return 'M2 4 H25 V24 H2 Z M2 14 H25';case 'inverter':return 'M2 4 H25 V24 H2 Z M2 24 L25 4 M5 9 H12 M13 18 Q16 12 19 18 T25 18';case 'isolator':return 'M2 14 H9 M9 14 L21 5 M21 14 H27';case 'breaker':return 'M2 14 H7 M7 7 H21 V21 H7 Z M21 14 H27 M9 18 L19 10';case 'fuse':return 'M2 14 H7 M7 8 H21 V20 H7 Z M7 14 H21 M21 14 H27';case 'spd':return 'M14 2 V7 H5 V20 H23 V7 H14 M9 17 L19 10 M14 20 V26';case 'meter':return 'M14 3 A11 11 0 1 1 13.99 3 M9 17 L14 10 L19 17';case 'board':return 'M2 5 H25 V23 H2 Z M6 11 H21 M8 11 V20 M14 11 V20 M20 11 V20';case 'grid':return 'M2 5 H25 M5 11 H22 M8 17 H19 M11 23 H16 M14 5 V23';case 'earth':return 'M14 2 V12 M3 12 H25 M6 17 H22 M10 22 H18';default:return 'M4 3 H24 V25 H4 Z M8 9 H20 M8 14 H20 M8 19 H17';}}
export function svgExport(g:SldGraph,source:string,project:string){
 const {width,height}=diagramSize(g);const heading=(s:string,x:number,y:number,size=13,weight=400)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="#172b39">${xml(s)}</text>`;
 const max=Math.max(30,Math.floor((width-70)/8));const schedule=[`Company: ${g.company||'Not recorded'} | Drawing No: ${g.drawingNo||'Not recorded'} | Prepared by: ${g.preparedBy||'Not recorded'}`,`Conceptual drawing — engineering review required. Source findings: ${g.sourceFindingCount}. Manual connections/ratings are not validated.`,...wrapLines(g.notes,max),'COMPONENT SPECIFICATIONS',...g.nodes.flatMap(n=>wrapLines(`${n.label} — ${n.detail||'Not recorded'}`,max)),'CONNECTION SCHEDULE',...g.edges.flatMap(e=>wrapLines(`${g.nodes.find(n=>n.id===e.from)?.label??'?'} → ${g.nodes.find(n=>n.id===e.to)?.label??'?'}: ${e.label}${e.cableLabel?' · '+e.cableLabel:''}`,max))];
 const lines=schedule.flatMap(s=>wrapLines(s,max));const fullHeight=height+lines.length*17+55;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${fullHeight}" viewBox="0 0 ${width} ${fullHeight}" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="white"/>${heading(g.title,30,30,23,700)}${heading(project+' · '+source,30,53)}${g.edges.map(e=>{const pts=edgePoints(g,e);if(!pts.length)return '';const mid=edgeLabelPoint(pts)!;return `<g><title>${xml(e.label+' '+(e.cableLabel??''))}</title><polyline points="${pts.map(p=>`${p.x},${p.y}`).join(' ')}" fill="none" stroke="${e.generated?'#1e526b':'#64748b'}" stroke-width="2"/>${heading(e.label,mid.x+5,mid.y-5,11)}${e.cableLabel?heading(e.cableLabel,mid.x+5,mid.y+14,10):''}</g>`;}).join('')}${g.nodes.map(n=>`<g transform="translate(${n.x} ${n.y})"><title>${xml(n.label+' — '+n.detail)}</title><rect width="${NODE_W}" height="${NODE_H}" rx="5" fill="#f4f8fa" stroke="#456c7d"/><path d="${symbolPath(n.kind)}" transform="translate(8 11)" fill="none" stroke="#234e61" stroke-width="1.5"/>${heading(n.label.slice(0,34),42,19,13,700)}${wrapLines(n.detail,43).slice(0,4).map((l,i)=>heading(l,10,36+13*i,11)).join('')}</g>`).join('')}<rect x="20" y="${height}" width="${width-40}" height="${fullHeight-height-15}" fill="none" stroke="#64748b"/>${lines.map((line,i)=>heading(line,30,height+25+i*17,12,i===1||line==='COMPONENT SPECIFICATIONS'||line==='CONNECTION SCHEDULE'?700:400)).join('')}</svg>`;
}

// Reflow presentation only. Generated IDs, specifications and topology remain unchanged.
// Clear custom bends only after explicit confirmation in the UI.
export function arrangeSld(g:SldGraph):SldGraph {
 const rank=new Map<string,number>();
 for(const n of g.nodes)rank.set(n.id,n.kind==='string'?0:n.kind==='combiner'||n.kind==='routing'?1:n.kind==='inverter'?2:3);
 // Bounded propagation for downstream manual circuits, including cyclic user-created graphs.
 for(let i=0;i<Math.min(g.nodes.length,12);i++){
  let changed=false;
  for(const e of g.edges){const to=g.nodes.find(n=>n.id===e.to);if(!to||to.generated)continue;const next=Math.min(12,(rank.get(e.from)??0)+1);if(next>(rank.get(e.to)??0)){rank.set(e.to,next);changed=true;}}
  if(!changed)break;
 }
 const rows=new Map<number,number>();
 const nodes=g.nodes.map(n=>{const col=rank.get(n.id)??0,row=rows.get(col)??0;rows.set(col,row+1);return {...n,x:40+col*370,y:100+row*118};});
 // Very large graphs can exceed the allowed coordinate range; fail instead of overlapping nodes.
 if(nodes.some(n=>n.y>60000))throw Error('Too many components in a single column. Arrange manually.');
 return {...g,nodes,edges:g.edges.map(e=>({...e,bends:[]}))};
}
