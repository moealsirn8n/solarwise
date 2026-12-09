// Standalone browser fixture: no network API or customer data. Render the actual VisualDesigner.
import React from 'react';
import '../src/style.css';
import '../src/responsive.css';
import {createRoot} from 'react-dom/client';
import {VisualDesigner} from '../src/designer';
import type {Layout} from '../src/designer-rules';
const revisions=[{id:'rev-a',versionNo:3,status:'PUBLISHED',hasLayout:true,isProjectDesign:true,rowVersion:1,title:'Revision 3 - Project design'},{id:'rev-b',versionNo:2,status:'PUBLISHED',hasLayout:true,isProjectDesign:false,rowVersion:1,title:'Revision 2'}];
const shape=(id:string,x:number,y:number,w:number,h:number)=>({id,x,y,w,h,rotation:0});
const layout:Layout={structures:[],panels:[],inverters:[{...shape('inverter',600,100,100,150),equipmentId:'inv-model',name:'Inverter 1'}],strings:[],combiners:[{...shape('combiner',300,100,155,160),name:'Combiner 1',inputCount:4,mode:'routed',inverterId:'inverter',mpptNo:1,inputNo:1}]};
const catalog=[{id:'inv-model',category:'INVERTER',manufacturer:'Fixture',model:'Inverter',revisionNo:1,specifications:{mpptCount:2,pvInputsPerMppt:[2,2],mpptMaxInputCurrentA:[32,32],mpptMaxShortCircuitCurrentA:[48,48]}}];
if(new URLSearchParams(location.search).get('size')==='large'){
 layout.structures.push({...shape('roof',0,0,1650,1750),name:'Fixture roof',siteId:'site',kind:'ROOF'});
 for(let i=0;i<400;i++){
  layout.panels.push({...shape('panel-'+i,(i%20)*80,Math.floor(i/20)*85,65,75),equipmentId:'module-model',structureId:'roof'});
 }
}
const base='/projects/fixture/designs';
async function api(path:string,method='GET'){
 if(method!=='GET')throw Error('The regression fixture does not permit writes');
 if(path.startsWith('/equipment-catalog?'))return {data:layout.panels.length?[...catalog,{id:'module-model',category:'PV_MODULE',manufacturer:'Fixture',model:'Module',revisionNo:1,specifications:{ratedPowerW:410,vocV:37,iscA:14,vmpV:31,impA:13}}]:catalog,page:{nextCursor:null}};
 if(path.startsWith('/projects/fixture/sites?'))return {data:[{id:'site',name:'Fixture roof'}],page:{nextCursor:null}};
 if(path===base)return {data:revisions};
 if(path===base+'/sld-history')return {data:[]};
 const rev=revisions.find(r=>path===base+'/'+r.id);
 if(rev)return {data:{revision:rev,layout,cables:[]}};
 if(path.endsWith('/progress'))return {data:{revisionId:path.split('/').at(-2),states:[],summary:[]}};
 throw Error('Unexpected fixture request '+path);
}
createRoot(document.getElementById('root')!).render(<VisualDesigner api={api} projectId="fixture" projectName="Controls regression"/>);
